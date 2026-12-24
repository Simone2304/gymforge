import { z } from 'zod'
import { cleanInline } from './sanitize.ts'
import type { GeneratorParams } from './schemas.ts'

/**
 * Formato della scheda prodotta dal modello. Condiviso: la Edge Function lo usa per
 * validare l'output dell'AI, il frontend per ri-validarlo prima di costruire la scheda.
 */
const REPS_RE = /^\d{1,2}(?:-\d{1,2})?(?: ?s)?$/

const num = (min: number, max: number) => z.coerce.number().int().min(min).max(max)

export const AiPlanSchema = z.object({
  days: z
    .array(
      z.object({
        exercises: z
          .array(
            z.object({
              id: z.string().max(140),
              sets: num(1, 6),
              reps: z
                .union([z.number(), z.string()])
                .transform((v) => String(v).trim().replace(/\s+/g, ' '))
                .pipe(z.string().regex(REPS_RE)),
              rest: num(20, 300),
              note: z.string().max(400).optional(),
            }),
          )
          .min(1)
          .max(12),
      }),
    )
    .min(1)
    .max(6),
  tips: z.array(z.string().max(400)).max(6).optional(),
})

export interface PlanExercise {
  id: string
  sets: number
  reps: string
  rest: number
  note?: string
}
export interface AiPlan {
  days: { exercises: PlanExercise[] }[]
  tips: string[]
}

export const MIN_PLAN_EXERCISES = 3
export const MAX_PLAN_EXERCISES = 9

/**
 * Valida e normalizza un piano: tiene solo esercizi ammessi, senza duplicati nello
 * stesso giorno, e ripulisce i testi. Restituisce null se il risultato non è utilizzabile.
 */
export function normalizePlan(raw: unknown, allowedIds: ReadonlySet<string>, expectedDays: number): AiPlan | null {
  const parsed = AiPlanSchema.safeParse(raw)
  if (!parsed.success) return null
  const days = parsed.data.days.slice(0, expectedDays).map((d) => {
    const seen = new Set<string>()
    const exercises: PlanExercise[] = []
    for (const e of d.exercises) {
      if (!allowedIds.has(e.id) || seen.has(e.id) || exercises.length >= MAX_PLAN_EXERCISES) continue
      seen.add(e.id)
      const note = e.note ? cleanInline(e.note, 120) : ''
      exercises.push({ id: e.id, sets: e.sets, reps: e.reps.slice(0, 12), rest: e.rest, ...(note ? { note } : {}) })
    }
    return { exercises }
  })
  if (days.length !== expectedDays || days.some((d) => d.exercises.length < MIN_PLAN_EXERCISES)) return null
  const tips = (parsed.data.tips ?? []).map((t) => cleanInline(t, 180)).filter(Boolean).slice(0, 4)
  return { days, tips }
}

/** Estrae il JSON dalla risposta del modello (che a volte aggiunge ```json o testo attorno). */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}

const MUSCLE_IT: Record<string, string> = {
  chest: 'Petto', back: 'Dorso', shoulders: 'Spalle', traps: 'Trapezi', biceps: 'Bicipiti', triceps: 'Tricipiti',
  forearms: 'Avambracci', abs: 'Addome', lower_back: 'Lombari', glutes: 'Glutei', quads: 'Quadricipiti',
  hamstrings: 'Femorali', adductors: 'Adduttori', abductors: 'Abduttori', calves: 'Polpacci', full_body: 'Total body',
}
export const muscleLabel = (m: string) => MUSCLE_IT[m] ?? m

/** Nomi dei giorni decisi dal codice, non dal modello. */
export function dayNames(p: Pick<GeneratorParams, 'split' | 'days'>): string[] {
  switch (p.split) {
    case 'full_body':
      return ['Full Body A', 'Full Body B', 'Full Body C'].slice(0, p.days)
    case 'upper_lower':
      return p.days === 4 ? ['Upper A', 'Lower A', 'Upper B', 'Lower B'] : ['Upper', 'Lower']
    case 'ppl':
      return p.days === 6
        ? ['Push A', 'Pull A', 'Legs A', 'Push B', 'Pull B', 'Legs B']
        : ['Push', 'Pull', 'Legs']
    case 'custom':
      return ['Seduta']
  }
}

/** Esercizi indicativi per seduta in base alla durata. */
export const exercisesForDuration = (min: number) => Math.max(3, Math.min(MAX_PLAN_EXERCISES, Math.round(min / 11)))

import { z } from 'zod'
import { cleanInline } from './sanitize.ts'
import type { GeneratorParams } from './schemas.ts'

/**
 * Formato della scheda prodotta dal modello. Condiviso: la Edge Function lo usa per
 * validare l'output dell'AI, il frontend per ri-validarlo prima di costruire la scheda.
 */
const REPS_RE = /^\d{1,2}(?:-\d{1,2})?(?: ?s)?$/

const num = (min: number, max: number) => z.coerce.number().int().min(min).max(max)

/** Un esercizio: validato singolarmente, così un campo sbagliato scarta solo quell'esercizio. */
export const PlanExerciseSchema = z.object({
  id: z.string().max(140),
  sets: num(1, 6),
  reps: z
    .union([z.number(), z.string()])
    // "8-10 per gamba" → "8-10"; "30-45 s" resta; "AMRAP" viene scartato
    .transform((v) => (/^\d{1,2}(?:\s*-\s*\d{1,2})?(?:\s?s\b)?/.exec(String(v).trim())?.[0] ?? '').replace(/\s*-\s*/, '-'))
    .pipe(z.string().regex(REPS_RE)),
  rest: num(20, 300),
  note: z.string().max(400).optional(),
})

/** Struttura esterna: tollerante; il contenuto passa da PlanExerciseSchema in normalizePlan. */
export const AiPlanSchema = z.object({
  days: z
    .array(z.object({ exercises: z.array(z.unknown()).max(20) }))
    .min(1)
    .max(8),
  tips: z.array(z.unknown()).max(10).optional(),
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
export const MAX_PLAN_EXERCISES = 10

/**
 * Valida e normalizza un piano: tiene solo esercizi ammessi, senza duplicati nello
 * stesso giorno, e ripulisce i testi. Restituisce null se il risultato non è utilizzabile.
 */
/**
 * allowed: un unico insieme di id per tutti i giorni, oppure uno per giorno
 * (vedi dayAllowedIds: niente squat in un giorno "Upper").
 */
export function normalizePlan(
  raw: unknown,
  allowed: ReadonlySet<string> | readonly ReadonlySet<string>[],
  expectedDays: number,
  /** Esercizi massimi per giorno (es. il numero scelto dall'utente) */
  maxPerDay: number = MAX_PLAN_EXERCISES,
): AiPlan | null {
  const cap = Math.min(MAX_PLAN_EXERCISES, Math.max(MIN_PLAN_EXERCISES, maxPerDay))
  const parsed = AiPlanSchema.safeParse(raw)
  if (!parsed.success) return null
  const allowedFor = (i: number) => (Array.isArray(allowed) ? allowed[i] : (allowed as ReadonlySet<string>)) ?? new Set<string>()
  const rawDays = Array.isArray(allowed) ? matchDays(parsed.data.days, allowed) : parsed.data.days
  const days = rawDays.slice(0, expectedDays).map((d, i) => {
    const allowedIds = allowedFor(i)
    const seen = new Set<string>()
    const exercises: PlanExercise[] = []
    for (const rawEx of d.exercises) {
      const ex = PlanExerciseSchema.safeParse(rawEx)
      if (!ex.success) continue
      const e = ex.data
      if (!allowedIds.has(e.id) || seen.has(e.id) || exercises.length >= cap) continue
      seen.add(e.id)
      const note = e.note ? cleanInline(e.note, 120) : ''
      exercises.push({ id: e.id, sets: e.sets, reps: e.reps.slice(0, 12), rest: e.rest, ...(note ? { note } : {}) })
    }
    return { exercises }
  })
  if (days.length !== expectedDays || days.some((d) => d.exercises.length < MIN_PLAN_EXERCISES)) return null
  const tips = (parsed.data.tips ?? [])
    .filter((t): t is string => typeof t === 'string' && t.length <= 400)
    .map((t) => cleanInline(t, 180))
    .filter(Boolean)
    .slice(0, 4)
  return { days, tips }
}

/**
 * Il modello a volte inverte l'ordine dei giorni (es. Lower prima di Upper).
 * Ogni giornata prevista prende, in ordine, il giorno ricevuto più coerente con i suoi vincoli;
 * a parità resta l'ordine originale.
 */
function matchDays<T extends { exercises: unknown[] }>(raw: T[], allowed: readonly ReadonlySet<string>[]): T[] {
  const used = new Set<number>()
  return allowed.map((set) => {
    let best = -1
    let bestScore = -1
    raw.forEach((d, j) => {
      if (used.has(j)) return
      const score = d.exercises.filter((e) => set.has(String((e as { id?: unknown } | null)?.id))).length
      if (score > bestScore) [best, bestScore] = [j, score]
    })
    if (best === -1) return { exercises: [] } as unknown as T
    used.add(best)
    return raw[best]
  })
}

/**
 * Estrae il piano dalla risposta del modello. Se il JSON completo è rotto (parentesi sbagliate,
 * "tips" infilati dentro un giorno…) recupera i singoli esercizi giorno per giorno: ogni oggetto
 * viene comunque validato da normalizePlan, quindi il recupero non allarga ciò che è ammesso.
 */
export function extractPlan(text: string): unknown {
  const whole = extractJson(text) as { days?: unknown } | null
  if (whole && Array.isArray(whole.days)) return whole

  const segments = text.split(/"exercises"\s*:\s*\[/).slice(1)
  const days = segments
    .map((seg) => {
      const exercises: unknown[] = []
      // Oggetti piatti (senza graffe annidate) che contengono un id
      for (const m of seg.split(/"exercises"/)[0].matchAll(/\{[^{}]*"id"\s*:\s*"[^"]*"[^{}]*\}/g)) {
        try {
          exercises.push(JSON.parse(m[0]))
        } catch {
          /* oggetto illeggibile: scartato */
        }
      }
      return { exercises }
    })
    .filter((d) => d.exercises.length > 0)
  if (days.length === 0) return null

  const tipsMatch = /"tips"\s*:\s*\[((?:\s*"(?:[^"\\]|\\.)*"\s*,?)*)\s*\]/.exec(text)
  let tips: unknown[] = []
  try {
    tips = tipsMatch ? (JSON.parse(`[${tipsMatch[1].replace(/,\s*$/, '')}]`) as unknown[]) : []
  } catch {
    tips = []
  }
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
  forearms: 'Avambracci', abs: 'Addome / Core', lower_back: 'Lombari', glutes: 'Glutei', quads: 'Quadricipiti',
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
export const exercisesForDuration = (min: number) => Math.max(3, Math.min(9, Math.round(min / 11)))

/** Esercizi per seduta: quelli scelti dall'utente (Avanzate) oppure in base alla durata. */
export const exercisesPerDay = (p: Pick<GeneratorParams, 'durationMin' | 'exerciseCount'>) =>
  p.exerciseCount ?? exercisesForDuration(p.durationMin)

/** Tipo di giornata: decide quali schemi motori sono coerenti con il nome del giorno. */
export type DayKind = 'full' | 'upper' | 'lower' | 'push' | 'pull' | 'custom'

const KIND_PATTERNS: Record<'upper' | 'lower' | 'push' | 'pull', ReadonlySet<string>> = {
  upper: new Set(['horizontal_push', 'incline_push', 'vertical_push', 'fly', 'lateral_raise', 'rear_delt', 'shrug', 'vertical_pull', 'horizontal_pull', 'elbow_flex', 'elbow_ext', 'core']),
  lower: new Set(['squat', 'lunge', 'hinge', 'glute', 'knee_ext', 'knee_flex', 'hip_abd', 'hip_add', 'calf', 'core', 'lower_back']),
  push: new Set(['horizontal_push', 'incline_push', 'vertical_push', 'fly', 'lateral_raise', 'elbow_ext', 'core']),
  pull: new Set(['vertical_pull', 'horizontal_pull', 'rear_delt', 'shrug', 'elbow_flex', 'core', 'lower_back']),
}

/** Descrizione per il prompt */
export const KIND_FOCUS: Record<DayKind, string> = {
  full: 'tutto il corpo: gambe, spinta e tirata',
  upper: 'solo parte alta: petto, dorso, spalle, braccia (addome facoltativo). Niente esercizi per le gambe',
  lower: 'solo gambe e glutei: quadricipiti, femorali, glutei, polpacci (addome facoltativo). Niente petto, dorso o braccia',
  push: 'solo spinta: petto, spalle, tricipiti (addome facoltativo)',
  pull: 'solo tirata: dorso, deltoidi posteriori, bicipiti (addome facoltativo)',
  custom: 'solo i gruppi muscolari richiesti',
}

export function dayKinds(p: Pick<GeneratorParams, 'split' | 'days'>): DayKind[] {
  return dayNames(p).map((n) => {
    if (n.startsWith('Upper')) return 'upper'
    if (n.startsWith('Lower') || n.startsWith('Legs')) return 'lower'
    if (n.startsWith('Push')) return 'push'
    if (n.startsWith('Pull')) return 'pull'
    if (n === 'Seduta') return 'custom'
    return 'full'
  })
}

export function fitsDay(
  kind: DayKind,
  ex: { patterns: readonly string[]; primary: readonly string[] },
  muscles: readonly string[] = [],
): boolean {
  if (kind === 'full') return true
  if (kind === 'custom') return muscles.length === 0 || ex.primary.some((m) => muscles.includes(m))
  return ex.patterns.some((pt) => KIND_PATTERNS[kind].has(pt))
}

/**
 * Esercizi ammessi giorno per giorno. Se con gli attrezzi dell'utente un giorno resterebbe
 * con meno di MIN_PLAN_EXERCISES esercizi, per quel giorno il vincolo viene allentato.
 */
export function dayAllowedIds(
  p: Pick<GeneratorParams, 'split' | 'days' | 'muscles'>,
  pool: readonly { id: string; patterns: readonly string[]; primary: readonly string[] }[],
): Set<string>[] {
  const all = new Set(pool.map((e) => e.id))
  return dayKinds(p).map((kind) => {
    const ids = new Set(pool.filter((e) => fitsDay(kind, e, p.muscles)).map((e) => e.id))
    return ids.size >= MIN_PLAN_EXERCISES ? ids : all
  })
}

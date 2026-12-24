import { z } from 'zod'
import { EXERCISE_LIBRARY } from '../../data/exercises'
import { isUuid } from '../../lib/id'

/**
 * Registro dei progressi: ogni voce è UNA serie eseguita (carico, ripetizioni o secondi).
 * Dati dell'utente → sempre validati prima di usarli o salvarli.
 */

export const MAX_LOGS = 3000
export const MAX_WEIGHT_KG = 1000
export const MAX_REPS = 1000
export const MAX_SECONDS = 3600
export const NOTE_MAX = 120

// oxlint-disable-next-line no-control-regex -- intenzionale: li rifiutiamo
const UNSAFE = /[\u0000-\u001f\u007f<>]/
const safeText = (max: number) => z.string().trim().min(1).max(max).refine((s) => !UNSAFE.test(s), 'Caratteri non ammessi')

export const ExerciseLogSchema = z
  .object({
    id: z.string().refine(isUuid, 'id non valido'),
    exerciseId: z.string().regex(/^(x|m):[a-z0-9-]{1,100}$/),
    exerciseName: safeText(80),
    workoutId: z.string().refine(isUuid).optional(),
    performedAt: z.number().int().min(Date.UTC(2020, 0, 1)),
    weightKg: z.number().min(0).max(MAX_WEIGHT_KG).optional(),
    reps: z.number().int().min(1).max(MAX_REPS).optional(),
    seconds: z.number().int().min(1).max(MAX_SECONDS).optional(),
    note: safeText(NOTE_MAX).optional(),
  })
  .refine((l) => l.reps !== undefined || l.seconds !== undefined, { message: 'Ripetizioni o secondi mancanti' })

export type ExerciseLog = z.infer<typeof ExerciseLogSchema>

/** Più recenti prima, senza duplicati, al massimo MAX_LOGS. */
export function sortLogs(list: readonly ExerciseLog[]): ExerciseLog[] {
  const byId = new Map<string, ExerciseLog>()
  for (const l of list) if (!byId.has(l.id)) byId.set(l.id, l)
  return [...byId.values()].sort((a, b) => b.performedAt - a.performedAt).slice(0, MAX_LOGS)
}

export function parseLogs(raw: unknown): ExerciseLog[] {
  if (!Array.isArray(raw)) return []
  const out: ExerciseLog[] = []
  for (const item of raw.slice(0, MAX_LOGS)) {
    const r = ExerciseLogSchema.safeParse(item)
    if (r.success) out.push(r.data)
  }
  return sortLogs(out)
}

export const mergeLogs = (local: readonly ExerciseLog[], remote: readonly ExerciseLog[]) => sortLogs([...remote, ...local])

// ---------------------------------------------------------------------------
// Tipo di misura per esercizio
// ---------------------------------------------------------------------------

export type LogMode = 'weight' | 'bodyweight' | 'timed'
const LIBRARY = new Map(EXERCISE_LIBRARY.map((e) => [e.id, e]))

/** Macchine e pesi: kg × rep. Corpo libero: rep (+ zavorra facoltativa). A tempo: secondi. */
export function logMode(exerciseId: string): LogMode {
  const ex = LIBRARY.get(exerciseId)
  if (!ex) return 'weight' // macchine "m:..."
  if (ex.timed) return 'timed'
  return ex.kind === 'bodyweight' ? 'bodyweight' : 'weight'
}

// ---------------------------------------------------------------------------
// Input dell'utente → numeri validi
// ---------------------------------------------------------------------------

/** "62,5" o "62.5" → 62.5 (arrotondato a 0,25 kg). Vuoto → undefined; non valido → null. */
export function parseWeight(s: string): number | undefined | null {
  const t = s.trim().replace(',', '.')
  if (!t) return undefined
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return null
  const n = Math.round(Number(t) * 4) / 4
  return n <= MAX_WEIGHT_KG ? n : null
}

export function parseCount(s: string, max: number): number | undefined | null {
  const t = s.trim()
  if (!t) return undefined
  if (!/^\d{1,4}$/.test(t)) return null
  const n = Number(t)
  return n >= 1 && n <= max ? n : null
}

// ---------------------------------------------------------------------------
// Lettura dello storico
// ---------------------------------------------------------------------------

const kgFmt = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 })

/** "60 kg × 10", "15 rep", "45 s", "15 rep · +10 kg" */
export function formatSet(l: Pick<ExerciseLog, 'weightKg' | 'reps' | 'seconds'>, mode: LogMode = 'weight'): string {
  const kg = l.weightKg !== undefined ? `${kgFmt.format(l.weightKg)} kg` : null
  if (l.seconds !== undefined) return kg && l.weightKg! > 0 ? `${l.seconds} s · ${kg}` : `${l.seconds} s`
  if (mode === 'bodyweight') return kg && l.weightKg! > 0 ? `${l.reps} rep · +${kg}` : `${l.reps} rep`
  return kg ? `${kg} × ${l.reps}` : `${l.reps} rep`
}

/** Chiave del giorno locale (le serie dello stesso giorno formano una sessione). */
export const dayKey = (t: number) => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Serie migliore: carico più alto, poi più ripetizioni / secondi. */
export function bestSet<T extends Pick<ExerciseLog, 'weightKg' | 'reps' | 'seconds'>>(sets: readonly T[]): T | undefined {
  return [...sets].sort(
    (a, b) => (b.weightKg ?? 0) - (a.weightKg ?? 0) || (b.reps ?? 0) - (a.reps ?? 0) || (b.seconds ?? 0) - (a.seconds ?? 0),
  )[0]
}

export interface Session {
  day: string
  at: number
  sets: ExerciseLog[] // in ordine di esecuzione
}

/** Sessioni di un esercizio, dalla più recente. */
export function sessions(logs: readonly ExerciseLog[], exerciseId: string): Session[] {
  const out = new Map<string, Session>()
  for (const l of logs) {
    if (l.exerciseId !== exerciseId) continue
    const k = dayKey(l.performedAt)
    const s = out.get(k)
    if (s) s.sets.unshift(l)
    else out.set(k, { day: k, at: l.performedAt, sets: [l] })
  }
  return [...out.values()].sort((a, b) => b.at - a.at)
}

/** Per la scheda: le serie di oggi e la sessione precedente da superare. */
export function exerciseStatus(logs: readonly ExerciseLog[], exerciseId: string, now = Date.now()) {
  const all = sessions(logs, exerciseId)
  const today = all[0]?.day === dayKey(now) ? all[0] : undefined
  const previous = today ? all[1] : all[0]
  return { today, previous, previousBest: previous && bestSet(previous.sets) }
}

export type Metric = 'weight' | 'reps' | 'seconds'

/** Andamento: valore migliore di ogni sessione (in ordine cronologico) per il mini-grafico. */
export function trend(list: readonly Session[], limit = 20): { metric: Metric; points: { at: number; value: number }[] } {
  const all = list.flatMap((s) => s.sets)
  const metric: Metric = all.some((l) => (l.weightKg ?? 0) > 0) ? 'weight' : all.some((l) => l.reps) ? 'reps' : 'seconds'
  const pick = (l: ExerciseLog) => (metric === 'weight' ? (l.weightKg ?? 0) : metric === 'reps' ? (l.reps ?? 0) : (l.seconds ?? 0))
  const points = list
    .slice(0, limit)
    .map((s) => ({ at: s.at, value: Math.max(...s.sets.map(pick)) }))
    .reverse()
  return { metric, points }
}

/** Esercizi con almeno una serie, dal più recente: per la pagina Progressi. */
export function loggedExercises(logs: readonly ExerciseLog[]) {
  const out = new Map<string, { exerciseId: string; name: string; lastAt: number; count: number }>()
  for (const l of logs) {
    const e = out.get(l.exerciseId)
    if (e) e.count++
    else out.set(l.exerciseId, { exerciseId: l.exerciseId, name: l.exerciseName, lastAt: l.performedAt, count: 1 })
  }
  return [...out.values()]
}

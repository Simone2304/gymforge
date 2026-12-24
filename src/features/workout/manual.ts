import { CATALOG, CATALOG_BY_ID, type MuscleGroup } from '../../data/catalog'
import { availableExercises, type AvailableExercise } from '../../data/exercises'
import { uuid } from '../../lib/id'
import { estimateMinutes, prescribe, WARMUP_MIN } from './prescription'
import { WorkoutSchema, type Workout, type WorkoutExercise } from './schema'

/** Builder manuale: logica pura, la pagina si occupa solo dell'interfaccia. */

export const MAX_DAYS = 6
export const MAX_DAY_EXERCISES = 12
export const DEFAULT_MANUAL_TITLE = 'Scheda personalizzata'
export const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300] as const

export interface DraftDay {
  /** Chiave stabile per React (i nomi possono ripetersi) */
  key: string
  name: string
  exercises: WorkoutExercise[]
}

export interface Draft {
  title: string
  notes: string
  days: DraftDay[]
}

export const newDay = (index: number): DraftDay => ({ key: uuid(), name: `Giorno ${String.fromCharCode(65 + index)}`, exercises: [] })
export const emptyDraft = (): Draft => ({ title: '', notes: '', days: [newDay(0)] })

export function draftFromWorkout(w: Workout): Draft {
  return {
    title: w.title,
    notes: w.notes ?? '',
    days: w.days.map((d) => ({ key: uuid(), name: d.name, exercises: d.exercises.map((e) => ({ ...e })) })),
  }
}

/** Esercizi tra cui scegliere: quelli della palestra o tutto il catalogo. */
export function pickerPool(scope: 'gym' | 'catalog', gymEquipmentIds: readonly string[]): AvailableExercise[] {
  const list = availableExercises(scope === 'gym' ? gymEquipmentIds : CATALOG.map((m) => m.id))
  return [...list].sort((a, b) => a.name.localeCompare(b.name, 'it'))
}

/** Prescrizione iniziale sensata (ipertrofia, intermedio): l'utente poi la modifica. */
export function exerciseFromAvailable(ex: AvailableExercise): WorkoutExercise {
  const p = prescribe(ex, 'hypertrophy', 'intermediate')
  return {
    exerciseId: ex.id,
    name: ex.name,
    equipment: ex.equipmentIds.map((id) => CATALOG_BY_ID.get(id)?.name ?? id).join(' + ').slice(0, 160),
    equipmentIds: ex.equipmentIds.slice(0, 4),
    primary: ex.primary.slice(0, 4),
    sets: p.sets,
    reps: p.reps,
    restSec: p.restSec,
    ...(ex.unilateral ? { note: 'Ripetizioni per lato' } : {}),
  }
}

export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return [...list]
  const next = [...list]
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}

export const removeAt = <T,>(list: readonly T[], i: number): T[] => list.filter((_, j) => j !== i)

export type BuildResult = { ok: true; workout: Workout } | { ok: false; error: string }

/**
 * Bozza → scheda validata con lo stesso schema di quelle generate (stesso archivio,
 * stessa sincronizzazione). Se `existing` è indicato, la scheda viene aggiornata.
 */
export function buildManualWorkout(
  draft: Draft,
  gym: { id: string; name: string },
  existing?: Workout,
  now = Date.now(),
): BuildResult {
  const days = draft.days.filter((d) => d.exercises.length > 0)
  if (days.length === 0) return { ok: false, error: 'Aggiungi almeno un esercizio.' }

  const workoutDays = days.map((d, i) => {
    const focus = [...new Set(d.exercises.flatMap((e) => e.primary))].slice(0, 6) as MuscleGroup[]
    const minutes = d.exercises.reduce(
      (n, e) => n + estimateMinutes({ sets: e.sets, reps: e.reps, restSec: e.restSec }, e.note === 'Ripetizioni per lato'),
      WARMUP_MIN,
    )
    return {
      name: d.name.trim() || `Giorno ${String.fromCharCode(65 + i)}`,
      focus,
      exercises: d.exercises.map((e) => ({ ...e, reps: e.reps.trim() })),
      estimatedMin: Math.min(240, Math.round(minutes)),
    }
  })

  const notes = draft.notes.trim()
  const candidate = {
    id: existing?.id ?? uuid(),
    createdAt: existing?.createdAt ?? now,
    title: draft.title.trim() || DEFAULT_MANUAL_TITLE,
    gymId: existing?.gymId ?? gym.id,
    gymName: existing?.gymName ?? gym.name,
    // Una scheda generata e poi modificata mantiene origine e parametri
    ...(existing?.params ? { params: existing.params } : {}),
    days: workoutDays,
    tips: existing?.tips ?? [],
    source: existing?.source ?? 'manual',
    ...(existing ? { updatedAt: Math.max(now, existing.createdAt) } : {}),
    ...(notes ? { notes } : {}),
  }
  const parsed = WorkoutSchema.safeParse(candidate)
  if (parsed.success) return { ok: true, workout: parsed.data }

  const issue = parsed.error.issues[0]
  const path = issue.path.join('.')
  if (path.includes('reps')) return { ok: false, error: 'Controlla le ripetizioni: es. "10", "8-12" o "30 s".' }
  if (path.startsWith('title') || path.includes('name')) return { ok: false, error: 'Nome non valido.' }
  if (path.startsWith('notes')) return { ok: false, error: 'Nota non valida.' }
  return { ok: false, error: 'Controlla i dati della scheda.' }
}

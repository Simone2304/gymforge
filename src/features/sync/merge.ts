import { isUuid, uuid } from '../../lib/id'
import { MAX_GYMS, cleanName, parseGymState, type Gym, type GymState } from '../gym/gymState'
import { ExerciseLogSchema, MAX_LOGS, sortLogs, type ExerciseLog } from '../progress/logs'
import { WorkoutSchema, type Workout } from '../workout/schema'
import { MAX_SAVED_WORKOUTS } from '../workout/workoutState'

// ---------------------------------------------------------------------------
// Righe del DB → stato dell'app (sempre validate: il DB è "remoto", quindi non fidato)
// ---------------------------------------------------------------------------

export interface GymRow {
  id: string
  name: string
  updated_at: string
}
export interface EquipmentRow {
  gym_id: string
  equipment_id: string
}
export interface WorkoutRow {
  id: string
  data: unknown
}

export function rowsToGyms(gyms: GymRow[], equipment: EquipmentRow[], knownIds: ReadonlySet<string>): Gym[] {
  const valid = gyms.filter((g) => typeof g.id === 'string' && isUuid(g.id)).slice(0, MAX_GYMS)
  if (valid.length === 0) return []
  const state = parseGymState(
    {
      gyms: valid.map((g) => ({
        id: g.id,
        name: cleanName(String(g.name ?? '')),
        equipmentIds: equipment.filter((e) => e.gym_id === g.id).map((e) => e.equipment_id),
        updatedAt: Math.max(0, Date.parse(g.updated_at) || 0),
      })),
      activeGymId: valid[0].id,
    },
    knownIds,
  )
  return state.gyms
}

export interface LogRow {
  id: string
  exercise_id: string
  exercise_name: string
  workout_id: string | null
  performed_at: string
  weight_kg: number | string | null
  reps: number | null
  duration_sec: number | null
  note: string | null
}

export function rowsToLogs(rows: LogRow[]): ExerciseLog[] {
  const out: ExerciseLog[] = []
  for (const r of rows.slice(0, MAX_LOGS)) {
    const p = ExerciseLogSchema.safeParse({
      id: r.id,
      exerciseId: r.exercise_id,
      exerciseName: r.exercise_name,
      workoutId: r.workout_id ?? undefined,
      performedAt: Date.parse(r.performed_at),
      // PostgREST può restituire numeric come stringa
      weightKg: r.weight_kg === null ? undefined : Number(r.weight_kg),
      reps: r.reps ?? undefined,
      seconds: r.duration_sec ?? undefined,
      note: r.note ?? undefined,
    })
    if (p.success) out.push(p.data)
  }
  return sortLogs(out)
}

export const logToRow = (l: ExerciseLog) => ({
  id: l.id,
  exercise_id: l.exerciseId,
  exercise_name: l.exerciseName,
  workout_id: l.workoutId ?? null,
  performed_at: new Date(l.performedAt).toISOString(),
  weight_kg: l.weightKg ?? null,
  reps: l.reps ?? null,
  duration_sec: l.seconds ?? null,
  note: l.note ?? null,
})

/** Versione di una scheda: cambia quando viene modificata. */
export const workoutVersion = (w: Workout) => w.updatedAt ?? w.createdAt

export function rowsToWorkouts(rows: WorkoutRow[]): Workout[] {
  return rows
    .flatMap((r) => {
      const p = WorkoutSchema.safeParse(r.data)
      return p.success && p.data.id === r.id ? [p.data] : []
    })
    .slice(0, MAX_SAVED_WORKOUTS)
}

/** Ricostruisce lo stato locale dalle palestre remote, mantenendo se possibile la palestra attiva. */
export function withGyms(gyms: Gym[], preferredActive: string): GymState | null {
  if (gyms.length === 0) return null
  return { gyms, activeGymId: gyms.some((g) => g.id === preferredActive) ? preferredActive : gyms[0].id }
}

// ---------------------------------------------------------------------------
// Primo login su questo dispositivo: unione dei dati ospite con quelli dell'account
// ---------------------------------------------------------------------------

const isPristine = (g: Gym) => g.equipmentIds.length === 0 && g.name === 'La mia palestra'

export function mergeFirstLogin(local: GymState, remote: Gym[]): GymState {
  // id non-UUID (vecchie versioni) → nuovo UUID, così possono diventare chiavi primarie
  const remap = new Map(local.gyms.filter((g) => !isUuid(g.id)).map((g) => [g.id, uuid()]))
  const localGyms = local.gyms.map((g) => (remap.has(g.id) ? { ...g, id: remap.get(g.id)! } : g))
  const activeLocal = remap.get(local.activeGymId) ?? local.activeGymId

  const byId = new Map(remote.map((g) => [g.id, g]))
  for (const g of localGyms) {
    if (remote.length > 0 && isPristine(g)) continue // la palestra vuota di default non serve
    const r = byId.get(g.id)
    if (!r || g.updatedAt > r.updatedAt) byId.set(g.id, g)
  }
  const gyms = [...byId.values()].slice(0, MAX_GYMS)
  return withGyms(gyms, activeLocal) ?? local
}

export function mergeWorkouts(local: Workout[], remote: Workout[]): Workout[] {
  const byId = new Map<string, Workout>()
  for (const w of [...remote, ...local]) if (!byId.has(w.id)) byId.set(w.id, w)
  return [...byId.values()].sort((a, b) => b.createdAt - a.createdAt).slice(0, MAX_SAVED_WORKOUTS)
}

// ---------------------------------------------------------------------------
// Diff: cosa inviare al server per passare da `base` (ultimo stato confermato) a `next`
// ---------------------------------------------------------------------------

export type GymOp =
  | { type: 'deleteGyms'; ids: string[] }
  | { type: 'upsertGyms'; gyms: { id: string; name: string }[] }
  | { type: 'removeEquipment'; gymId: string; ids: string[] }
  | { type: 'addEquipment'; gymId: string; ids: string[] }

export function diffGyms(base: readonly Gym[], next: readonly Gym[]): GymOp[] {
  const baseById = new Map(base.map((g) => [g.id, g]))
  const nextIds = new Set(next.map((g) => g.id))
  const ops: GymOp[] = []

  const deleted = base.filter((g) => !nextIds.has(g.id)).map((g) => g.id)
  if (deleted.length) ops.push({ type: 'deleteGyms', ids: deleted })

  const upserts = next.filter((g) => baseById.get(g.id)?.name !== g.name).map(({ id, name }) => ({ id, name }))
  if (upserts.length) ops.push({ type: 'upsertGyms', gyms: upserts })

  for (const g of next) {
    const before = new Set(baseById.get(g.id)?.equipmentIds ?? [])
    const after = new Set(g.equipmentIds)
    const removed = [...before].filter((id) => !after.has(id))
    const added = [...after].filter((id) => !before.has(id))
    if (removed.length) ops.push({ type: 'removeEquipment', gymId: g.id, ids: removed })
    if (added.length) ops.push({ type: 'addEquipment', gymId: g.id, ids: added })
  }
  return ops
}

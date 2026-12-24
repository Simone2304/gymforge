import { DEFAULT_PARAMS, GeneratorParamsSchema, WorkoutSchema, type GeneratorParams, type Workout } from './schema'

export const MAX_SAVED_WORKOUTS = 30

/** Le schede valide vengono tenute, quelle corrotte scartate singolarmente. */
export function parseWorkouts(raw: unknown): Workout[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const out: Workout[] = []
  for (const item of raw.slice(0, MAX_SAVED_WORKOUTS)) {
    const r = WorkoutSchema.safeParse(item)
    if (r.success && !seen.has(r.data.id)) {
      seen.add(r.data.id)
      out.push(r.data)
    }
  }
  return out
}

export function saveWorkout(list: Workout[], w: Workout): Workout[] {
  return [w, ...list.filter((x) => x.id !== w.id)].slice(0, MAX_SAVED_WORKOUTS)
}

export function deleteWorkout(list: Workout[], id: string): Workout[] {
  return list.filter((w) => w.id !== id)
}

export function parseParams(raw: unknown): GeneratorParams {
  const r = GeneratorParamsSchema.safeParse(raw)
  return r.success ? r.data : DEFAULT_PARAMS
}

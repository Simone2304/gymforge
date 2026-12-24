import { dayAllowedIds, dayNames, normalizePlan } from '../../../supabase/functions/_shared/plan.ts'
import { availableExercises } from '../../data/exercises'
import { uuid } from '../../lib/id'
import { makeTitle } from './generator'
import { WARMUP_MIN, estimateMinutes, sessionTips } from './prescription'
import { WorkoutSchema, type GeneratorParams, type Workout, type WorkoutDay } from './schema'
import { CATALOG_BY_ID } from '../../data/catalog'

/**
 * Converte il piano dell'AI in una scheda. Il piano viene RI-validato qui:
 * - solo esercizi possibili con l'attrezzatura dell'utente (calcolati dal client)
 * - nomi, attrezzi e muscoli presi dal nostro catalogo, mai dal testo del modello
 * - numeri nei limiti, note ripulite, schema finale verificato con Zod
 */
export function workoutFromAiPlan(
  rawPlan: unknown,
  params: GeneratorParams,
  equipmentIds: readonly string[],
  gym: { id: string; name: string },
  /** Nome scelto dall'utente; altrimenti quello predefinito */
  title?: string,
): Workout | null {
  const pool = new Map(availableExercises(equipmentIds).map((e) => [e.id, e]))
  const names = dayNames(params)
  const plan = normalizePlan(rawPlan, dayAllowedIds(params, [...pool.values()]), names.length, params.exerciseCount)
  if (!plan) return null

  const days: WorkoutDay[] = plan.days.map((d, i) => {
    const exercises = d.exercises.map((pe) => {
      const ex = pool.get(pe.id)!
      return {
        exerciseId: ex.id,
        name: ex.name,
        equipment: ex.equipmentIds.map((id) => CATALOG_BY_ID.get(id)?.name ?? id).join(' + ').slice(0, 160),
        equipmentIds: ex.equipmentIds,
        primary: ex.primary.slice(0, 4),
        sets: pe.sets,
        reps: pe.reps,
        restSec: pe.rest,
        ...(pe.note ? { note: pe.note } : ex.unilateral ? { note: 'Ripetizioni per lato' } : {}),
      }
    })
    const minutes = exercises.reduce(
      (n, e) => n + estimateMinutes({ sets: e.sets, reps: e.reps, restSec: e.restSec }, pool.get(e.exerciseId)?.unilateral),
      WARMUP_MIN,
    )
    const focus = [...new Set(exercises.flatMap((e) => e.primary))].slice(0, 6)
    return { name: names[i], focus, exercises, estimatedMin: Math.min(240, Math.round(minutes)) }
  })

  const result = WorkoutSchema.safeParse({
    id: uuid(),
    createdAt: Date.now(),
    title: (title?.trim() || `${makeTitle(params)} · AI`).slice(0, 80),
    gymId: gym.id,
    gymName: gym.name,
    params,
    days,
    tips: plan.tips.length ? plan.tips : sessionTips(params.goal, params.level),
    source: 'ai',
  })
  return result.success ? result.data : null
}

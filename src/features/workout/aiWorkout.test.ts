import { describe, expect, it } from 'vitest'
import { STARTER_IDS } from '../../data/catalog'
import { workoutFromAiPlan } from './aiWorkout'
import { DEFAULT_PARAMS, WorkoutSchema } from './schema'

const gym = { id: 'g', name: 'Casa' }
const ex = (id: string, extra = {}) => ({ id, sets: 3, reps: '8-10', rest: 90, ...extra })

describe('workoutFromAiPlan', () => {
  const params = { ...DEFAULT_PARAMS, split: 'full_body' as const, days: 1 }

  it("costruisce una scheda valida con nomi e attrezzi dal catalogo, non dall'AI", () => {
    const w = workoutFromAiPlan(
      {
        days: [
          {
            exercises: [
              ex('x:panca-piana-bilanciere', { note: 'Scapole addotte' }),
              ex('x:squat-bilanciere'),
              ex('x:trazioni'),
              ex('x:plank', { reps: '30-45 s', rest: 60 }),
            ],
          },
        ],
        tips: ['Riscaldati bene'],
      },
      params,
      STARTER_IDS,
      gym,
    )
    expect(w).not.toBeNull()
    expect(() => WorkoutSchema.parse(w)).not.toThrow()
    expect(w!.source).toBe('ai')
    expect(w!.days[0].name).toBe('Full Body A')
    expect(w!.days[0].exercises[0]).toMatchObject({
      name: 'Panca piana con bilanciere',
      equipment: 'Bilanciere olimpico e dischi + Panca piana',
      note: 'Scapole addotte',
    })
    expect(w!.tips).toEqual(['Riscaldati bene'])
  })

  it("scarta esercizi che l'utente non può fare anche se il server li avesse accettati", () => {
    const owned = new Set<string>(STARTER_IDS)
    const w = workoutFromAiPlan(
      { days: [{ exercises: [ex('x:goblet-squat'), ex('m:technogym-selection-900-leg-press'), ex('x:trazioni'), ex('x:crunch'), ex('x:kettlebell-swing')] }] },
      params,
      STARTER_IDS,
      gym,
    )
    const used = w!.days[0].exercises.flatMap((e) => e.equipmentIds)
    expect(used.every((id) => owned.has(id))).toBe(true)
    expect(w!.days[0].exercises.map((e) => e.exerciseId)).toEqual(['x:goblet-squat', 'x:trazioni', 'x:crunch'])
  })

  it('piano non valido o insufficiente → null', () => {
    expect(workoutFromAiPlan({ days: [] }, params, STARTER_IDS, gym)).toBeNull()
    expect(workoutFromAiPlan('ciao', params, STARTER_IDS, gym)).toBeNull()
    expect(workoutFromAiPlan({ days: [{ exercises: [ex('x:inventato'), ex('x:trazioni')] }] }, params, STARTER_IDS, gym)).toBeNull()
  })
})

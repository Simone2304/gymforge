import { describe, expect, it } from 'vitest'
import { STARTER_IDS } from '../../data/catalog'
import { generateWorkout } from './generator'
import { DEFAULT_PARAMS, type Workout } from './schema'
import { MAX_SAVED_WORKOUTS, deleteWorkout, parseParams, parseWorkouts, saveWorkout } from './workoutState'

function make(id: string): Workout {
  const r = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym: { id: 'g', name: 'Casa' }, seed: 1, id, now: 1 })
  if (!r.ok) throw new Error(r.reason)
  return r.workout
}

describe('schede salvate', () => {
  it('scarta solo le voci corrotte e i duplicati', () => {
    const good = make('a')
    const tampered = { ...make('b'), title: '<img src=x onerror=alert(1)>' }
    const wrongSets = structuredClone(make('c'))
    wrongSets.days[0].exercises[0].sets = 999
    const list = parseWorkouts([good, tampered, wrongSets, good, 'spazzatura', null])
    expect(list.map((w) => w.id)).toEqual(['a'])
  })

  it('input non array → lista vuota', () => {
    expect(parseWorkouts({ a: 1 })).toEqual([])
    expect(parseWorkouts(null)).toEqual([])
  })

  it('salva in testa, sostituisce per id, rispetta il limite', () => {
    let list: Workout[] = []
    for (let i = 0; i < MAX_SAVED_WORKOUTS + 5; i++) list = saveWorkout(list, make(`w${i}`))
    expect(list).toHaveLength(MAX_SAVED_WORKOUTS)
    expect(list[0].id).toBe(`w${MAX_SAVED_WORKOUTS + 4}`)
    list = saveWorkout(list, make(list[3].id))
    expect(list).toHaveLength(MAX_SAVED_WORKOUTS)
    expect(deleteWorkout(list, list[0].id)).toHaveLength(MAX_SAVED_WORKOUTS - 1)
  })

  it('parametri non validi → default', () => {
    expect(parseParams({ split: 'ppl', days: 4 })).toEqual(DEFAULT_PARAMS)
    expect(parseParams({ ...DEFAULT_PARAMS, level: 'advanced' }).level).toBe('advanced')
  })
})

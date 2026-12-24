import { describe, expect, it } from 'vitest'
import { uuid } from '../../lib/id'
import {
  bestSet,
  exerciseStatus,
  formatSet,
  loggedExercises,
  logMode,
  MAX_LOGS,
  parseCount,
  parseLogs,
  parseWeight,
  sessions,
  trend,
  type ExerciseLog,
} from './logs'

const day = (d: number, h = 18) => new Date(2026, 11, d, h).getTime()
const log = (exerciseId: string, at: number, extra: Partial<ExerciseLog> = {}): ExerciseLog => ({
  id: uuid(),
  exerciseId,
  exerciseName: 'Chest press',
  performedAt: at,
  reps: 10,
  ...extra,
})
const CP = 'm:generic-macchine-chest-press'

describe('registro dei progressi', () => {
  it('modalità di misura in base all’esercizio', () => {
    expect(logMode(CP)).toBe('weight')
    expect(logMode('x:panca-piana-bilanciere')).toBe('weight')
    expect(logMode('x:trazioni')).toBe('bodyweight')
    expect(logMode('x:plank')).toBe('timed')
  })

  it('formato leggibile', () => {
    expect(formatSet({ weightKg: 60, reps: 10 })).toBe('60 kg × 10')
    expect(formatSet({ weightKg: 62.5, reps: 8 })).toBe('62,5 kg × 8')
    expect(formatSet({ reps: 15 }, 'bodyweight')).toBe('15 rep')
    expect(formatSet({ reps: 8, weightKg: 10 }, 'bodyweight')).toBe('8 rep · +10 kg')
    expect(formatSet({ seconds: 45 }, 'timed')).toBe('45 s')
  })

  it('input: virgola decimale, arrotondamento a 0,25 kg, valori assurdi rifiutati', () => {
    expect(parseWeight('62,5')).toBe(62.5)
    expect(parseWeight('22.6')).toBe(22.5)
    expect(parseWeight('')).toBeUndefined()
    expect(parseWeight('abc')).toBeNull()
    expect(parseWeight('5000')).toBeNull()
    expect(parseWeight('-5')).toBeNull()
    expect(parseCount('12', 1000)).toBe(12)
    expect(parseCount('0', 1000)).toBeNull()
    expect(parseCount('3601', 3600)).toBeNull()
  })

  it('dati salvati non fidati: validati, deduplicati, ordinati e limitati', () => {
    const ok = log(CP, day(10))
    const raw = [
      ok,
      ok,
      { ...log(CP, day(11)), exerciseName: '<img onerror=x>' },
      { ...log(CP, day(12)), reps: undefined }, // né rep né secondi
      { ...log(CP, day(13)), weightKg: -1 },
      'spazzatura',
      log(CP, day(14)),
    ]
    const parsed = parseLogs(raw)
    expect(parsed).toHaveLength(2)
    expect(parsed[0].performedAt).toBe(day(14))
    expect(parseLogs('x')).toEqual([])
    expect(parseLogs(Array.from({ length: MAX_LOGS + 50 }, (_, i) => log(CP, day(1) + i)))).toHaveLength(MAX_LOGS)
  })

  it('“Ultima volta”: la sessione precedente a oggi e la serie migliore', () => {
    const logs = parseLogs([
      log(CP, day(10, 18), { weightKg: 55, reps: 10 }),
      log(CP, day(10, 19), { weightKg: 60, reps: 8 }),
      log(CP, day(12, 18), { weightKg: 60, reps: 10 }),
      log(CP, day(12, 19), { weightKg: 60, reps: 9 }),
      log(CP, day(20, 18), { weightKg: 62.5, reps: 8 }), // oggi
      log('x:trazioni', day(12), { reps: 12 }),
    ])
    const s = exerciseStatus(logs, CP, day(20, 20))
    expect(s.today?.sets.map((l) => l.weightKg)).toEqual([62.5])
    expect(s.previous?.day).toBe('2026-12-12')
    expect(s.previousBest).toMatchObject({ weightKg: 60, reps: 10 })
    // senza serie oggi, "ultima volta" è la sessione più recente
    expect(exerciseStatus(logs, CP, day(25)).previousBest).toMatchObject({ weightKg: 62.5 })
    expect(exerciseStatus(logs, 'x:dip', day(25)).previous).toBeUndefined()
  })

  it('sessioni in ordine di esecuzione e andamento cronologico', () => {
    const logs = parseLogs([
      log(CP, day(10, 18), { weightKg: 50 }),
      log(CP, day(10, 19), { weightKg: 55 }),
      log(CP, day(12), { weightKg: 57.5 }),
      log(CP, day(14), { weightKg: 60 }),
    ])
    const list = sessions(logs, CP)
    expect(list.map((s) => s.day)).toEqual(['2026-12-14', '2026-12-12', '2026-12-10'])
    expect(list[2].sets.map((l) => l.weightKg)).toEqual([50, 55])
    expect(trend(list)).toEqual({
      metric: 'weight',
      points: [
        { at: day(10, 19), value: 55 }, // ora della serie più recente della sessione
        { at: day(12), value: 57.5 },
        { at: day(14), value: 60 },
      ],
    })
    // corpo libero senza zavorra: andamento sulle ripetizioni
    const pull = sessions(parseLogs([log('x:trazioni', day(1), { reps: 6 }), log('x:trazioni', day(3), { reps: 8 })]), 'x:trazioni')
    expect(trend(pull).metric).toBe('reps')
  })

  it('serie migliore e riepilogo per esercizio', () => {
    expect(bestSet([{ weightKg: 60, reps: 8 }, { weightKg: 60, reps: 10 }, { weightKg: 55, reps: 12 }])).toEqual({ weightKg: 60, reps: 10 })
    const logs = parseLogs([log(CP, day(1)), log(CP, day(2)), log('x:plank', day(3), { reps: undefined, seconds: 60, exerciseName: 'Plank' })])
    expect(loggedExercises(logs)).toEqual([
      { exerciseId: 'x:plank', name: 'Plank', lastAt: day(3), count: 1 },
      { exerciseId: CP, name: 'Chest press', lastAt: day(2), count: 2 },
    ])
  })
})

import { describe, expect, it } from 'vitest'
import { CATALOG, MUSCLE_GROUPS, STARTER_IDS } from '../../data/catalog'
import { seededRandom } from '../../lib/random'
import { generateWorkout, MAX_EXERCISES, MIN_EXERCISES } from './generator'
import { DAYS_BY_SPLIT, DEFAULT_PARAMS, DURATIONS, GOALS, LEVELS, SPLITS, WorkoutSchema, type GeneratorParams } from './schema'

const gym = { id: 'g1', name: 'Test' }
const run = (equipmentIds: readonly string[], params: Partial<GeneratorParams> = {}, seed = 1) =>
  generateWorkout({ params: { ...DEFAULT_PARAMS, ...params }, equipmentIds, gym, seed, now: 0, id: 'w1' })

const FULL_GYM = CATALOG.map((m) => m.id)

describe('generateWorkout', () => {
  it('rifiuta parametri non validi', () => {
    expect(run(STARTER_IDS, { days: 5 })).toEqual({ ok: false, reason: 'invalid_params' })
    expect(run(STARTER_IDS, { split: 'custom', days: 1, muscles: [] })).toEqual({ ok: false, reason: 'invalid_params' })
    expect(run(STARTER_IDS, { durationMin: 9999 })).toEqual({ ok: false, reason: 'invalid_params' })
  })

  it('palestra vuota → errore esplicito', () => {
    expect(run([])).toEqual({ ok: false, reason: 'no_equipment' })
  })

  it('numero di giorni coerente con lo split', () => {
    const cases: [GeneratorParams['split'], number][] = [
      ['full_body', 3],
      ['upper_lower', 4],
      ['ppl', 3],
      ['ppl', 6],
    ]
    for (const [split, days] of cases) {
      const r = run(FULL_GYM, { split, days })
      expect(r.ok && r.workout.days.length, `${split}/${days}`).toBe(days)
    }
  })

  it('stesso seed → stessa scheda; seed diverso → di solito diversa', () => {
    const a = run(FULL_GYM, {}, 42)
    const b = run(FULL_GYM, {}, 42)
    const c = run(FULL_GYM, {}, 43)
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })

  it('la durata limita il numero di esercizi', () => {
    const short = run(FULL_GYM, { durationMin: 30 })
    const long = run(FULL_GYM, { durationMin: 90 })
    if (!short.ok || !long.ok) throw new Error('attesa una scheda')
    const n = (w: typeof short.workout) => w.days[0].exercises.length
    expect(n(short.workout)).toBeLessThan(n(long.workout))
    expect(n(short.workout)).toBeGreaterThanOrEqual(MIN_EXERCISES)
    expect(n(long.workout)).toBeLessThanOrEqual(MAX_EXERCISES)
  })

  it('nessun esercizio ripetuto nello stesso giorno', () => {
    const r = run(FULL_GYM, { split: 'ppl', days: 6 })
    if (!r.ok) throw new Error()
    for (const d of r.workout.days) {
      const ids = d.exercises.map((e) => e.exerciseId)
      expect(new Set(ids).size, d.name).toBe(ids.length)
    }
  })

  it('muscoli specifici: gli esercizi colpiscono i muscoli scelti', () => {
    const r = run(FULL_GYM, { split: 'custom', days: 1, muscles: ['chest', 'triceps'] })
    if (!r.ok) throw new Error()
    for (const e of r.workout.days[0].exercises) {
      expect(e.primary.some((m) => m === 'chest' || m === 'triceps'), e.name).toBe(true)
    }
  })

  it('segnala gli schemi fondamentali mancanti', () => {
    // solo macchine per le gambe → niente spinte/tirate
    const legsOnly = CATALOG.filter((m) => m.id.startsWith('technogym-selection-900-leg')).map((m) => m.id)
    const r = run(legsOnly, { split: 'full_body', days: 1 })
    if (!r.ok) throw new Error(r.reason)
    expect(r.missing).toContain('horizontal_push')
  })

  it('palestra con troppo poco → not_enough_exercises', () => {
    expect(run(['technogym-selection-900-leg-extension'])).toEqual({ ok: false, reason: 'not_enough_exercises' })
  })
})

describe('proprietà: usa ESCLUSIVAMENTE l’attrezzatura selezionata', () => {
  it('su 400 palestre e parametri casuali', () => {
    const rand = seededRandom(2026)
    const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]
    let generated = 0

    for (let i = 0; i < 400; i++) {
      const equipment = FULL_GYM.filter(() => rand() < 0.08 + rand() * 0.3)
      const split = pick(SPLITS)
      const params: GeneratorParams = {
        split,
        days: pick(DAYS_BY_SPLIT[split]),
        level: pick(LEVELS),
        goal: pick(GOALS),
        durationMin: pick(DURATIONS),
        muscles: split === 'custom' ? MUSCLE_GROUPS.filter(() => rand() < 0.2).slice(0, 6).concat('chest').slice(0, 6) : [],
      }
      const r = generateWorkout({ params, equipmentIds: equipment, gym, seed: i })
      if (!r.ok) continue
      generated++
      const owned = new Set(equipment)
      expect(() => WorkoutSchema.parse(r.workout)).not.toThrow()
      for (const day of r.workout.days) {
        for (const ex of day.exercises) {
          for (const id of ex.equipmentIds) expect(owned.has(id), `${ex.name} usa ${id}`).toBe(true)
        }
      }
    }
    expect(generated).toBeGreaterThan(200)
  })
})

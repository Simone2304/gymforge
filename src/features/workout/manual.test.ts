import { describe, expect, it } from 'vitest'
import { STARTER_IDS } from '../../data/catalog'
import { buildManualWorkout, draftFromWorkout, emptyDraft, exerciseFromAvailable, moveItem, pickerPool, removeAt, DEFAULT_MANUAL_TITLE } from './manual'
import { WorkoutSchema } from './schema'
import { generateWorkout } from './generator'
import { DEFAULT_PARAMS } from './schema'

const gym = { id: 'g1', name: 'Casa' }
const pool = pickerPool('gym', STARTER_IDS)
const ex = (id: string) => exerciseFromAvailable(pool.find((e) => e.id === id)!)

describe('builder manuale', () => {
  it('la palestra limita gli esercizi; il catalogo completo ne offre di più', () => {
    expect(pool.some((e) => e.id === 'x:panca-piana-bilanciere')).toBe(true)
    expect(pool.some((e) => e.id === 'x:kettlebell-swing')).toBe(false)
    expect(pickerPool('catalog', []).some((e) => e.id === 'x:kettlebell-swing')).toBe(true)
  })

  it('salva una scheda valida con nome, nota e più giorni, senza parametri del generatore', () => {
    const draft = emptyDraft()
    draft.title = 'La mia forza'
    draft.notes = 'Riga 1\nRiga 2'
    draft.days[0].exercises = [ex('x:squat-bilanciere'), ex('x:panca-piana-bilanciere')]
    draft.days.push({ key: 'k2', name: 'Tirata', exercises: [{ ...ex('x:trazioni'), sets: 5, reps: '5', restSec: 180 }] })
    const r = buildManualWorkout(draft, gym, undefined, 1000)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(() => WorkoutSchema.parse(r.workout)).not.toThrow()
    expect(r.workout).toMatchObject({ title: 'La mia forza', notes: 'Riga 1\nRiga 2', source: 'manual', gymId: 'g1', createdAt: 1000 })
    expect(r.workout.params).toBeUndefined()
    expect(r.workout.days.map((d) => d.name)).toEqual(['Giorno A', 'Tirata'])
    expect(r.workout.days[1].exercises[0]).toMatchObject({ sets: 5, reps: '5', restSec: 180 })
  })

  it('nome vuoto → predefinito; giorni vuoti ignorati; nessun esercizio → errore', () => {
    const draft = emptyDraft()
    expect(buildManualWorkout(draft, gym)).toEqual({ ok: false, error: 'Aggiungi almeno un esercizio.' })
    draft.days[0].exercises = [ex('x:plank')]
    draft.days.push({ key: 'vuoto', name: 'Vuoto', exercises: [] })
    const r = buildManualWorkout(draft, gym)
    expect(r.ok && r.workout.title).toBe(DEFAULT_MANUAL_TITLE)
    expect(r.ok && r.workout.days.length).toBe(1)
  })

  it('rifiuta markup e ripetizioni vuote', () => {
    const draft = emptyDraft()
    draft.days[0].exercises = [{ ...ex('x:plank'), reps: '  ' }]
    expect(buildManualWorkout(draft, gym)).toMatchObject({ ok: false, error: expect.stringMatching(/ripetizioni/) })
    draft.days[0].exercises = [ex('x:plank')]
    draft.title = '<img src=x onerror=alert(1)>'
    expect(buildManualWorkout(draft, gym)).toMatchObject({ ok: false })
  })

  it('modificare una scheda generata mantiene id, origine e parametri', () => {
    const g = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym, seed: 1 })
    if (!g.ok) throw new Error('generazione fallita')
    const draft = draftFromWorkout(g.workout)
    draft.title = 'Rinominata'
    draft.days[0].exercises = removeAt(draft.days[0].exercises, 0)
    const r = buildManualWorkout(draft, gym, g.workout)
    expect(r.ok && r.workout).toMatchObject({ id: g.workout.id, source: 'local', params: g.workout.params, title: 'Rinominata' })
  })

  it('moveItem / removeAt', () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1])
    expect(moveItem([1, 2, 3], 0, -1)).toEqual([1, 2, 3])
    expect(removeAt([1, 2, 3], 1)).toEqual([1, 3])
  })

  it('le schede generate senza parametri restano non valide', () => {
    const g = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym, seed: 2 })
    if (!g.ok) throw new Error('generazione fallita')
    const { params: _p, ...noParams } = g.workout
    expect(WorkoutSchema.safeParse(noParams).success).toBe(false)
  })
})

describe('generatore: nome e numero di esercizi', () => {
  it('rispetta il numero esatto di esercizi per seduta', () => {
    for (const exerciseCount of [3, 6, 10]) {
      const r = generateWorkout({ params: { ...DEFAULT_PARAMS, durationMin: 30, exerciseCount }, equipmentIds: STARTER_IDS, gym, seed: 3 })
      expect(r.ok).toBe(true)
      if (r.ok) for (const d of r.workout.days) expect(d.exercises).toHaveLength(exerciseCount)
    }
  })

  it('senza numero esatto decide la durata', () => {
    const short = generateWorkout({ params: { ...DEFAULT_PARAMS, durationMin: 30 }, equipmentIds: STARTER_IDS, gym, seed: 4 })
    const long = generateWorkout({ params: { ...DEFAULT_PARAMS, durationMin: 90 }, equipmentIds: STARTER_IDS, gym, seed: 4 })
    if (!short.ok || !long.ok) throw new Error('generazione fallita')
    expect(long.workout.days[0].exercises.length).toBeGreaterThan(short.workout.days[0].exercises.length)
  })

  it('usa il nome scelto, altrimenti quello predefinito', () => {
    const named = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym, seed: 5, title: '  Estate 2027 ' })
    const auto = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym, seed: 5, title: '   ' })
    expect(named.ok && named.workout.title).toBe('Estate 2027')
    expect(auto.ok && auto.workout.title).toBe('Full Body · Ipertrofia')
  })
})

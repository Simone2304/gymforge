import { describe, expect, it } from 'vitest'
import {
  MAX_GYM_NAME,
  MAX_GYMS,
  activeGym,
  addEquipment,
  addGym,
  clearEquipment,
  createInitialState,
  parseGymState,
  removeActiveGym,
  renameGym,
  setActiveGym,
  toggleEquipment,
} from './gymState'

const known = new Set(['a', 'b', 'c'])

describe('parseGymState (dati non fidati)', () => {
  it.each([null, undefined, 42, 'x', [], {}, { gyms: [], activeGymId: 'x' }, { gyms: 'nope', activeGymId: 1 }])(
    'forma non valida → stato iniziale (%j)',
    (raw) => {
      const s = parseGymState(raw, known)
      expect(s.gyms).toHaveLength(1)
      expect(activeGym(s).equipmentIds).toEqual([])
    },
  )

  it('scarta id sconosciuti e duplicati, ripara activeGymId', () => {
    const s = parseGymState(
      { gyms: [{ id: 'g1', name: 'Casa', equipmentIds: ['a', 'zzz', 'a', 'b'], updatedAt: 1 }], activeGymId: 'ghost' },
      known,
    )
    expect(s.activeGymId).toBe('g1')
    expect(activeGym(s).equipmentIds).toEqual(['a', 'b'])
  })

  it('rifiuta nomi troppo lunghi e troppe palestre', () => {
    const gym = (i: number) => ({ id: `g${i}`, name: 'ok', equipmentIds: [], updatedAt: 1 })
    expect(parseGymState({ gyms: [{ ...gym(1), name: 'x'.repeat(500) }], activeGymId: 'g1' }, known).gyms[0].id).not.toBe(
      'g1',
    )
    const many = Array.from({ length: MAX_GYMS + 1 }, (_, i) => gym(i))
    expect(parseGymState({ gyms: many, activeGymId: 'g0' }, known).gyms).toHaveLength(1)
  })
})

describe('operazioni', () => {
  it('toggle aggiunge e rimuove', () => {
    let s = createInitialState(0)
    s = toggleEquipment(s, 'a')
    expect(activeGym(s).equipmentIds).toEqual(['a'])
    s = toggleEquipment(s, 'a')
    expect(activeGym(s).equipmentIds).toEqual([])
  })

  it('addEquipment non duplica, clear svuota', () => {
    let s = addEquipment(createInitialState(0), ['a', 'b'])
    s = addEquipment(s, ['b', 'c'])
    expect(activeGym(s).equipmentIds).toEqual(['a', 'b', 'c'])
    expect(activeGym(clearEquipment(s)).equipmentIds).toEqual([])
  })

  it('più palestre: ognuna ha la sua attrezzatura', () => {
    let s = addEquipment(createInitialState(0), ['a'])
    const first = s.activeGymId
    s = addGym(s, '  Palestra   ufficio ')
    expect(activeGym(s).name).toBe('Palestra ufficio')
    expect(activeGym(s).equipmentIds).toEqual([])
    s = setActiveGym(s, first)
    expect(activeGym(s).equipmentIds).toEqual(['a'])
  })

  it('rinomina con pulizia e limite di lunghezza; nome vuoto mantiene il precedente', () => {
    let s = renameGym(createInitialState(0), 'x'.repeat(100))
    expect(activeGym(s).name).toHaveLength(MAX_GYM_NAME)
    s = renameGym(s, '   ')
    expect(activeGym(s).name).toHaveLength(MAX_GYM_NAME)
  })

  it('non elimina l’ultima palestra e rispetta il limite massimo', () => {
    const s = createInitialState(0)
    expect(removeActiveGym(s)).toBe(s)
    let many = s
    for (let i = 0; i < MAX_GYMS + 3; i++) many = addGym(many, `g${i}`)
    expect(many.gyms).toHaveLength(MAX_GYMS)
  })
})

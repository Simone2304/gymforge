import { describe, expect, it } from 'vitest'
import { CATALOG } from '../../data/catalog'
import { EMPTY_FILTERS, filterMachines, groupByBrand, normalize } from './filterMachines'

const none = new Set<string>()

describe('filterMachines', () => {
  it('senza filtri restituisce tutto', () => {
    expect(filterMachines(CATALOG, EMPTY_FILTERS, none)).toHaveLength(CATALOG.length)
  })

  it('cerca ignorando maiuscole, accenti e punteggiatura', () => {
    expect(normalize('Leg Press 45°')).toBe('leg press 45')
    const r = filterMachines(CATALOG, { ...EMPTY_FILTERS, query: 'LEG press 45' }, none)
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((m) => normalize(m.name).includes('leg press'))).toBe(true)
  })

  it('cerca anche per brand e muscolo in italiano', () => {
    const r = filterMachines(CATALOG, { ...EMPTY_FILTERS, query: 'hammer femorali' }, none)
    expect(r.map((m) => m.id)).toContain('hammer-strength-plate-loaded-iso-lateral-kneeling-leg-curl')
  })

  it('combina brand, categoria e muscolo', () => {
    const r = filterMachines(
      CATALOG,
      { ...EMPTY_FILTERS, brand: 'technogym', category: 'selectorized', muscle: 'chest' },
      none,
    )
    expect(r.length).toBeGreaterThan(0)
    expect(r.every((m) => m.brand === 'technogym' && m.category === 'selectorized' && m.primary.includes('chest'))).toBe(
      true,
    )
  })

  it('"solo selezionati" filtra per id', () => {
    const sel = new Set([CATALOG[0].id, CATALOG[5].id])
    expect(filterMachines(CATALOG, { ...EMPTY_FILTERS, onlySelected: true }, sel)).toHaveLength(2)
  })

  it('gestisce query enormi senza errori', () => {
    expect(() => filterMachines(CATALOG, { ...EMPTY_FILTERS, query: 'a'.repeat(100_000) }, none)).not.toThrow()
  })

  it('raggruppa per brand mantenendo l’ordine', () => {
    const groups = groupByBrand(CATALOG)
    expect(groups[0][0]).toBe('generic')
    expect(groups.reduce((n, [, ms]) => n + ms.length, 0)).toBe(CATALOG.length)
  })
})

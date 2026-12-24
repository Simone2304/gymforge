import { describe, expect, it } from 'vitest'
import { z } from 'zod'
import { safeImageUrl } from '../../lib/imageUrl'
import { BRANDS, CATALOG, CATEGORIES, MUSCLE_GROUPS, STARTER_IDS, CATALOG_BY_ID } from './index'

const MachineSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/).max(100),
  name: z.string().min(2).max(80),
  brand: z.enum(BRANDS),
  line: z.string().max(60).optional(),
  category: z.enum(CATEGORIES),
  primary: z.array(z.enum(MUSCLE_GROUPS)).min(1),
  secondary: z.array(z.enum(MUSCLE_GROUPS)),
  imageUrl: z.string().optional(),
  imageCredit: z.string().optional(),
})

describe('catalogo macchinari', () => {
  it('ogni voce rispetta lo schema', () => {
    for (const m of CATALOG) expect(() => MachineSchema.parse(m), m.id).not.toThrow()
  })

  it('gli id sono univoci', () => {
    const ids = CATALOG.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('ogni brand richiesto è presente', () => {
    for (const b of BRANDS) expect(CATALOG.some((m) => m.brand === b), b).toBe(true)
  })

  it('primari e secondari non si sovrappongono', () => {
    for (const m of CATALOG) expect(m.secondary.filter((s) => m.primary.includes(s)), m.id).toEqual([])
  })

  it('ogni immagine presente è un URL sicuro, e quelle esterne hanno un credito', () => {
    for (const m of CATALOG.filter((x) => x.imageUrl)) {
      expect(safeImageUrl(m.imageUrl), m.id).not.toBeNull()
      if (m.imageUrl?.startsWith('https://')) expect(m.imageCredit, m.id).toBeTruthy()
    }
  })

  it('il preset starter punta a id esistenti', () => {
    for (const id of STARTER_IDS) expect(CATALOG_BY_ID.has(id), id).toBe(true)
  })
})

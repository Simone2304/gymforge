import { describe, expect, it } from 'vitest'
import { CATALOG } from '../catalog'
import { EXERCISE_LIBRARY, availableExercises } from '../exercises'
import { safeImageUrl } from '../../lib/imageUrl'
import { exerciseGuide, LIBRARY_GUIDES, LIBRARY_MEDIA, machineMediaId, MEDIA_BASE, youtubeSearchUrl } from '.'

describe('foto e guide degli esercizi', () => {
  it('ogni esercizio della libreria ha foto e spiegazione', () => {
    for (const ex of EXERCISE_LIBRARY) {
      const slug = ex.id.slice(2)
      expect(LIBRARY_MEDIA[slug], slug).toBeTruthy()
      expect(LIBRARY_GUIDES[slug], slug).toBeTruthy()
    }
  })

  it('ogni macchinario del catalogo ha una foto https valida dal dataset', () => {
    for (const m of CATALOG) {
      expect(machineMediaId(m), m.name).toBeTruthy()
      expect(m.imageUrl?.startsWith(MEDIA_BASE), m.name).toBe(true)
      expect(safeImageUrl(m.imageUrl)).toBe(m.imageUrl)
    }
  })

  it('anche gli esercizi alle macchine hanno una spiegazione specifica', () => {
    const machines = availableExercises(CATALOG.map((m) => m.id)).filter((e) => e.kind === 'machine')
    for (const e of machines) expect(exerciseGuide(e.id, e.patterns)).not.toMatch(/^Esegui il movimento lentamente/)
  })

  it('link YouTube: solo ricerca su youtube.com, testo codificato', () => {
    const url = new URL(youtubeSearchUrl('Technogym Selection 900 Leg Press'))
    expect(url.origin).toBe('https://www.youtube.com')
    expect(url.pathname).toBe('/results')
    expect(url.searchParams.get('search_query')).toBe('Technogym Selection 900 Leg Press esecuzione')
    expect(youtubeSearchUrl('a&b<script>')).not.toMatch(/[<&]script/)
  })
})

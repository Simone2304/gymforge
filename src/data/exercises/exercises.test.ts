import { describe, expect, it } from 'vitest'
import { CATALOG, CATALOG_BY_ID } from '../catalog'
import { EQUIPMENT_CAPABILITIES, EXERCISE_LIBRARY, availableExercises, machinePatterns } from './index'

const isMachine = (c: string) => c === 'selectorized' || c === 'plate_loaded'

describe('copertura del catalogo', () => {
  it('ogni macchina ha uno schema motorio', () => {
    const unmapped = CATALOG.filter((m) => isMachine(m.category) && machinePatterns(m).length === 0).map((m) => m.id)
    expect(unmapped).toEqual([])
  })

  it('ogni attrezzo multiuso ha delle capacità, e le chiavi esistono nel catalogo', () => {
    const unmapped = CATALOG.filter((m) => !isMachine(m.category) && !EQUIPMENT_CAPABILITIES[m.id]).map((m) => m.id)
    expect(unmapped).toEqual([])
    for (const id of Object.keys(EQUIPMENT_CAPABILITIES)) expect(CATALOG_BY_ID.has(id), id).toBe(true)
  })

  it('classifica correttamente i casi ambigui', () => {
    const p = (name: string) => machinePatterns({ name })
    expect(p('Seated Leg Curl')).toEqual(['knee_flex'])
    expect(p('Arm Curl')).toEqual(['elbow_flex'])
    expect(p('Leg Extension')).toEqual(['knee_ext'])
    expect(p('Back Extension')).toEqual(['lower_back'])
    expect(p('Abdominal Crunch')).toEqual(['core'])
    expect(p('Hip Abduction')).toEqual(['hip_abd'])
    expect(p('Pectoral Fly / Rear Delt')).toEqual(['fly', 'rear_delt'])
    expect(p('Iso-Lateral Incline Press')).toEqual(['incline_push'])
    expect(p('Lower Back')).toEqual(['lower_back'])
  })

  it('gli id della libreria sono univoci', () => {
    const ids = EXERCISE_LIBRARY.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('availableExercises', () => {
  it('nessun attrezzo → nessun esercizio; id sconosciuti ignorati', () => {
    expect(availableExercises([])).toEqual([])
    expect(availableExercises(['non-esiste', '<script>'])).toEqual([])
  })

  it('le combinazioni richiedono TUTTE le capacità', () => {
    const onlyBarbell = availableExercises(['generic-pesi-liberi-bilanciere-olimpico']).map((e) => e.id)
    expect(onlyBarbell).toContain('x:stacco-rumeno-bilanciere')
    expect(onlyBarbell).not.toContain('x:squat-bilanciere') // serve anche il rack
    expect(onlyBarbell).not.toContain('x:panca-piana-bilanciere') // serve anche la panca

    const withRack = availableExercises([
      'generic-pesi-liberi-bilanciere-olimpico',
      'generic-panche-e-rack-power-rack',
    ]).map((e) => e.id)
    expect(withRack).toContain('x:squat-bilanciere')
  })

  it('una macchina diventa un esercizio che usa solo quella macchina', () => {
    const [ex] = availableExercises(['technogym-selection-900-leg-extension'])
    expect(ex).toMatchObject({ id: 'm:technogym-selection-900-leg-extension', patterns: ['knee_ext'] })
    expect(ex.equipmentIds).toEqual(['technogym-selection-900-leg-extension'])
  })
})

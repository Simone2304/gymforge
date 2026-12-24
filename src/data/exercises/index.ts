import { CATALOG_BY_ID } from '../catalog'
import { EQUIPMENT_CAPABILITIES } from './capabilities'
import { EXERCISE_LIBRARY } from './library'
import { machinePatterns } from './machinePatterns'
import type { AvailableExercise, Capability } from './types'

export * from './types'
export { EXERCISE_LIBRARY } from './library'
export { EQUIPMENT_CAPABILITIES } from './capabilities'
export { machinePatterns } from './machinePatterns'

/**
 * Esercizi eseguibili con l'attrezzatura selezionata. È l'UNICA fonte di esercizi
 * per il generatore: tutto ciò che non passa di qui non può finire in una scheda.
 */
export function availableExercises(equipmentIds: Iterable<string>): AvailableExercise[] {
  const owned = [...new Set(equipmentIds)].filter((id) => CATALOG_BY_ID.has(id))
  const result: AvailableExercise[] = []

  // 1. Ogni macchina a pacco pesi / a dischi è un esercizio
  for (const id of owned) {
    const m = CATALOG_BY_ID.get(id)!
    if (m.category !== 'selectorized' && m.category !== 'plate_loaded') continue
    const patterns = machinePatterns(m)
    if (patterns.length === 0) continue
    result.push({
      id: `m:${m.id}`,
      name: m.name,
      kind: 'machine',
      patterns,
      primary: m.primary,
      secondary: m.secondary,
      equipmentIds: [m.id],
    })
  }

  // 2. Esercizi della libreria resi possibili dalle capacità disponibili
  const providers = new Map<Capability, string[]>()
  for (const id of owned) {
    for (const cap of EQUIPMENT_CAPABILITIES[id] ?? []) {
      providers.set(cap, [...(providers.get(cap) ?? []), id])
    }
  }
  for (const ex of EXERCISE_LIBRARY) {
    const combo = ex.requires.find((caps) => caps.every((c) => providers.has(c)))
    if (!combo) continue
    const { requires: _requires, ...rest } = ex
    result.push({ ...rest, equipmentIds: [...new Set(combo.map((c) => providers.get(c)![0]))] })
  }

  return result
}

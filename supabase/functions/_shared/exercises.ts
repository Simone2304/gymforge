import { CAPABILITIES, LIBRARY, MACHINES } from './catalog.generated.ts'

export interface EdgeExercise {
  id: string
  name: string
  patterns: readonly string[]
  primary: readonly string[]
}

const MACHINE_BY_ID = new Map<string, (typeof MACHINES)[number]>(MACHINES.map((m) => [m.id, m]))

export const isKnownEquipment = (id: string) => MACHINE_BY_ID.has(id)
export const equipmentName = (id: string): string | null => MACHINE_BY_ID.get(id)?.name ?? null

/**
 * Stessa logica di src/data/exercises (verificata da un test di parità):
 * esercizi eseguibili con l'attrezzatura indicata.
 */
export function availableExercises(equipmentIds: readonly string[]): EdgeExercise[] {
  const owned = [...new Set(equipmentIds)].filter((id) => MACHINE_BY_ID.has(id))
  const out: EdgeExercise[] = []
  for (const id of owned) {
    const m = MACHINE_BY_ID.get(id)!
    if (m.patterns.length) out.push({ id: `m:${m.id}`, name: m.name, patterns: m.patterns, primary: m.primary })
  }
  const caps = new Set(owned.flatMap((id) => CAPABILITIES[id] ?? []))
  for (const ex of LIBRARY) {
    if ((ex.requires as readonly (readonly string[])[]).some((combo) => combo.every((c) => caps.has(c)))) {
      out.push({ id: ex.id, name: ex.name, patterns: ex.patterns, primary: ex.primary })
    }
  }
  return out
}

import { z } from 'zod'
import { uuid } from '../../lib/id'

export const MAX_GYMS = 10
export const MAX_GYM_NAME = 40
export const MAX_EQUIPMENT = 400

const GymSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(MAX_GYM_NAME),
  equipmentIds: z.array(z.string().max(120)).max(MAX_EQUIPMENT),
  updatedAt: z.number().int().nonnegative(),
})

export const GymStateSchema = z.object({
  gyms: z.array(GymSchema).min(1).max(MAX_GYMS),
  activeGymId: z.string(),
})

export type Gym = z.infer<typeof GymSchema>
export type GymState = z.infer<typeof GymStateSchema>

const newId = uuid

export const cleanName = (name: string, fallback = 'La mia palestra') =>
  name.replace(/\s+/g, ' ').trim().slice(0, MAX_GYM_NAME) || fallback

export function createInitialState(now = Date.now()): GymState {
  const gym: Gym = { id: newId(), name: 'La mia palestra', equipmentIds: [], updatedAt: now }
  return { gyms: [gym], activeGymId: gym.id }
}

/**
 * Valida dati non fidati (localStorage, in futuro il DB): forma sbagliata → stato iniziale;
 * id di attrezzi che non esistono più nel catalogo → scartati; duplicati → rimossi.
 */
export function parseGymState(raw: unknown, knownIds: ReadonlySet<string>): GymState {
  const result = GymStateSchema.safeParse(raw)
  if (!result.success) return createInitialState()
  const gyms = result.data.gyms.map((g) => ({
    ...g,
    equipmentIds: [...new Set(g.equipmentIds.filter((id) => knownIds.has(id)))],
  }))
  const activeGymId = gyms.some((g) => g.id === result.data.activeGymId) ? result.data.activeGymId : gyms[0].id
  return { gyms, activeGymId }
}

export const activeGym = (s: GymState): Gym => s.gyms.find((g) => g.id === s.activeGymId) ?? s.gyms[0]

function updateActive(s: GymState, fn: (g: Gym) => Gym): GymState {
  return { ...s, gyms: s.gyms.map((g) => (g.id === s.activeGymId ? fn(g) : g)) }
}

export function toggleEquipment(s: GymState, id: string, now = Date.now()): GymState {
  return updateActive(s, (g) => {
    const has = g.equipmentIds.includes(id)
    if (!has && g.equipmentIds.length >= MAX_EQUIPMENT) return g
    return {
      ...g,
      equipmentIds: has ? g.equipmentIds.filter((x) => x !== id) : [...g.equipmentIds, id],
      updatedAt: now,
    }
  })
}

export function addEquipment(s: GymState, ids: readonly string[], now = Date.now()): GymState {
  return updateActive(s, (g) => ({
    ...g,
    equipmentIds: [...new Set([...g.equipmentIds, ...ids])].slice(0, MAX_EQUIPMENT),
    updatedAt: now,
  }))
}

export function clearEquipment(s: GymState, now = Date.now()): GymState {
  return updateActive(s, (g) => ({ ...g, equipmentIds: [], updatedAt: now }))
}

export function addGym(s: GymState, name: string, now = Date.now()): GymState {
  if (s.gyms.length >= MAX_GYMS) return s
  const gym: Gym = { id: newId(), name: cleanName(name, `Palestra ${s.gyms.length + 1}`), equipmentIds: [], updatedAt: now }
  return { gyms: [...s.gyms, gym], activeGymId: gym.id }
}

export function renameGym(s: GymState, name: string, now = Date.now()): GymState {
  return updateActive(s, (g) => ({ ...g, name: cleanName(name, g.name), updatedAt: now }))
}

export function removeActiveGym(s: GymState): GymState {
  if (s.gyms.length <= 1) return s
  const gyms = s.gyms.filter((g) => g.id !== s.activeGymId)
  return { gyms, activeGymId: gyms[0].id }
}

export function setActiveGym(s: GymState, id: string): GymState {
  return s.gyms.some((g) => g.id === id) ? { ...s, activeGymId: id } : s
}

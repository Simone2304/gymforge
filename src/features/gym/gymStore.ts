import { CATALOG_BY_ID } from '../../data/catalog'
import { createPersistentStore } from '../../lib/persistentStore'
import { parseGymState, type GymState } from './gymState'

/**
 * Store della palestra: stato in memoria + localStorage.
 * Per gli utenti loggati il motore di sync (features/sync) lo allinea con Supabase.
 */
export const KNOWN_EQUIPMENT_IDS: ReadonlySet<string> = new Set(CATALOG_BY_ID.keys())
export const gymStore = createPersistentStore('gyms', (raw) => parseGymState(raw, KNOWN_EQUIPMENT_IDS))

export const updateGymState = gymStore.update
export const getGymState = gymStore.get
export const useGymState = (): GymState => gymStore.use()

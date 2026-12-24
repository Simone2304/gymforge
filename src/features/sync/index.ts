import { createPersistentStore, createStore } from '../../lib/persistentStore'
import { getSupabase } from '../../lib/supabase'
import { gymStore } from '../gym/gymStore'
import { logsStore } from '../progress/logStore'
import { workoutsStore } from '../workout/workoutStore'
import { createSyncEngine, parseSyncMeta, type SyncStatus } from './engine'
import { supabaseRemote } from './supabaseRemote'

export const syncStatusStore = createStore<SyncStatus>({ state: 'idle' })
const syncMetaStore = createPersistentStore('sync-meta', parseSyncMeta)

export const syncEngine = createSyncEngine({
  gyms: gymStore,
  workouts: workoutsStore,
  logs: logsStore,
  meta: syncMetaStore,
  status: syncStatusStore,
  remote: supabaseRemote(async () => {
    const sb = await getSupabase()
    if (!sb) throw new Error('Supabase non configurato')
    return sb
  }),
})

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => void syncEngine.retry())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncEngine.refresh()
  })
}

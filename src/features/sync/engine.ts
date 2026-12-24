import { z } from 'zod'
import type { Store } from '../../lib/persistentStore'
import { createInitialState, type Gym, type GymState } from '../gym/gymState'
import { MAX_LOGS, mergeLogs, type ExerciseLog } from '../progress/logs'
import type { Workout } from '../workout/schema'
import { diffGyms, mergeFirstLogin, mergeWorkouts, withGyms, workoutVersion, type GymOp } from './merge'

/** Backend astratto: l'implementazione reale è su Supabase, nei test è in memoria. */
export interface RemoteAdapter {
  pull(): Promise<{ gyms: Gym[]; workouts: Workout[]; logs: ExerciseLog[] }>
  applyGymOps(ops: GymOp[]): Promise<void>
  /** Nuove schede. `gymIds`: palestre esistenti lato server (le altre vengono scollegate dalla scheda) */
  upsertWorkouts(workouts: Workout[], gymIds: ReadonlySet<string>): Promise<void>
  /** Schede già sul server e modificate qui (sovrascrive) */
  updateWorkouts(workouts: Workout[], gymIds: ReadonlySet<string>): Promise<void>
  deleteWorkouts(ids: string[]): Promise<void>
  /** Serie registrate: solo inserimento ed eliminazione (mai modificate) */
  insertLogs(logs: ExerciseLog[]): Promise<void>
  deleteLogs(ids: string[]): Promise<void>
}

/**
 * Metadati di sync persistiti: ultimo stato confermato dal server.
 * Servono a capire cosa è cambiato localmente (anche offline) senza resuscitare
 * dati eliminati da un altro dispositivo.
 */
export const SyncMetaSchema = z.object({
  uid: z.string().max(64),
  gyms: z.array(z.any()).nullable(), // validato di nuovo quando serve, è solo una base di confronto
  workoutIds: z.array(z.string().max(64)).max(500),
  pendingDeletes: z.array(z.string().max(64)).max(500),
  /** Versione (updatedAt ?? createdAt) di ogni scheda confermata dal server */
  workoutVersions: z.record(z.string().max(64), z.number()).default({}),
  logIds: z.array(z.string().max(64)).max(MAX_LOGS).default([]),
  pendingLogDeletes: z.array(z.string().max(64)).max(MAX_LOGS).default([]),
})
export type SyncMeta = {
  uid: string
  gyms: Gym[] | null
  workoutIds: string[]
  pendingDeletes: string[]
  workoutVersions: Record<string, number>
  logIds: string[]
  pendingLogDeletes: string[]
}
const emptyMeta = (uid: string): SyncMeta => ({
  uid,
  gyms: null,
  workoutIds: [],
  pendingDeletes: [],
  workoutVersions: {},
  logIds: [],
  pendingLogDeletes: [],
})
const versionsOf = (list: readonly Workout[]) => Object.fromEntries(list.map((w) => [w.id, workoutVersion(w)]))
export const parseSyncMeta = (raw: unknown): SyncMeta | null => {
  const r = SyncMetaSchema.safeParse(raw)
  return r.success ? (r.data as SyncMeta) : null
}

export type SyncStatus = { state: 'idle' | 'syncing' | 'synced' | 'error'; at?: number }

interface EngineDeps {
  gyms: Store<GymState>
  workouts: Store<Workout[]>
  logs: Store<ExerciseLog[]>
  meta: Store<SyncMeta | null>
  status: Store<SyncStatus>
  remote: RemoteAdapter
  debounceMs?: number
  now?: () => number
}

export function createSyncEngine({ gyms, workouts, logs, meta, status, remote, debounceMs = 800, now = Date.now }: EngineDeps) {
  let uid: string | null = null
  let unsubscribe: (() => void)[] = []
  let timer: ReturnType<typeof setTimeout> | null = null
  let chain: Promise<void> = Promise.resolve()
  let lastPull = 0

  /** Operazioni di rete in fila, una alla volta: niente scritture concorrenti. */
  const enqueue = (task: () => Promise<void>) => {
    const run = async () => {
      if (!uid) return
      status.set({ state: 'syncing', at: status.get().at })
      try {
        await task()
        status.set({ state: 'synced', at: now() })
      } catch (err) {
        console.warn('[sync]', err)
        status.set({ state: 'error', at: status.get().at })
      }
    }
    chain = chain.then(run)
    return chain
  }

  const currentMeta = (): SyncMeta => meta.get() ?? emptyMeta(uid!)

  async function pushPending() {
    const m = currentMeta()
    const localGyms = gyms.get().gyms
    const ops = diffGyms(m.gyms ?? [], localGyms)
    if (ops.length) {
      await remote.applyGymOps(ops)
      meta.set({ ...currentMeta(), gyms: localGyms })
    }

    const gymIds = new Set(localGyms.map((g) => g.id))
    const confirmed = new Set(currentMeta().workoutIds)
    const fresh = workouts.get().filter((w) => !confirmed.has(w.id))
    if (fresh.length) {
      await remote.upsertWorkouts(fresh, gymIds)
      const mm = currentMeta()
      meta.set({
        ...mm,
        workoutIds: [...new Set([...mm.workoutIds, ...fresh.map((w) => w.id)])],
        workoutVersions: { ...mm.workoutVersions, ...versionsOf(fresh) },
      })
    }

    // Schede modificate qui dopo l'ultima conferma del server
    const versions = currentMeta().workoutVersions
    const changed = workouts
      .get()
      .filter((w) => confirmed.has(w.id) && workoutVersion(w) !== (versions[w.id] ?? w.createdAt))
    if (changed.length) {
      await remote.updateWorkouts(changed, gymIds)
      const mm = currentMeta()
      meta.set({ ...mm, workoutVersions: { ...mm.workoutVersions, ...versionsOf(changed) } })
    }

    const confirmedLogs = new Set(currentMeta().logIds)
    const freshLogs = logs.get().filter((l) => !confirmedLogs.has(l.id))
    if (freshLogs.length) {
      await remote.insertLogs(freshLogs)
      const mm = currentMeta()
      meta.set({ ...mm, logIds: [...new Set([...mm.logIds, ...freshLogs.map((l) => l.id)])].slice(-MAX_LOGS) })
    }

    const logDeletes = currentMeta().pendingLogDeletes
    if (logDeletes.length) {
      await remote.deleteLogs(logDeletes)
      const mm = currentMeta()
      const gone = new Set(logDeletes)
      meta.set({
        ...mm,
        pendingLogDeletes: mm.pendingLogDeletes.filter((id) => !gone.has(id)),
        logIds: mm.logIds.filter((id) => !gone.has(id)),
      })
    }

    const deletes = currentMeta().pendingDeletes
    if (deletes.length) {
      await remote.deleteWorkouts(deletes)
      const mm = currentMeta()
      meta.set({
        ...mm,
        pendingDeletes: mm.pendingDeletes.filter((id) => !deletes.includes(id)),
        workoutIds: mm.workoutIds.filter((id) => !deletes.includes(id)),
      })
    }
  }

  /** Allinea locale e server; il server è la fonte di verità per ciò che non è cambiato qui. */
  async function reconcile() {
    const m = currentMeta()
    if (m.gyms === null) {
      // Primo sync di questo account su questo dispositivo: unisci i dati ospite
      const r = await remote.pull()
      const mergedGyms = mergeFirstLogin(gyms.get(), r.gyms)
      const mergedWorkouts = mergeWorkouts(workouts.get(), r.workouts)
      gyms.set(mergedGyms)
      workouts.set(mergedWorkouts)
      logs.set(mergeLogs(logs.get(), r.logs))
      meta.set({
        ...m,
        gyms: r.gyms,
        workoutIds: r.workouts.map((w) => w.id),
        workoutVersions: versionsOf(r.workouts),
        logIds: r.logs.map((l) => l.id),
      })
    }
    await pushPending()

    const localGymsAtPull = gyms.get()
    const localWorkoutsAtPull = workouts.get()
    const localLogsAtPull = logs.get()
    const r = await remote.pull()
    lastPull = now()
    // Se l'utente ha modificato qualcosa mentre eravamo in rete, non sovrascriviamo:
    // il push in coda invierà quelle modifiche.
    if (gyms.get() === localGymsAtPull) {
      const next = withGyms(r.gyms, localGymsAtPull.activeGymId)
      if (next) gyms.set(next)
    }
    if (workouts.get() === localWorkoutsAtPull) workouts.set(r.workouts)
    if (logs.get() === localLogsAtPull) logs.set(r.logs)
    meta.set({
      ...currentMeta(),
      gyms: r.gyms.length ? r.gyms : [],
      workoutIds: r.workouts.map((w) => w.id),
      workoutVersions: versionsOf(r.workouts),
      logIds: r.logs.map((l) => l.id),
    })
  }

  const schedule = () => {
    if (!uid) return
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      void enqueue(pushPending)
    }, debounceMs)
  }

  return {
    start(nextUid: string) {
      if (uid === nextUid) return chain
      if (uid) this.stop({ clearLocal: false })
      uid = nextUid
      const m = meta.get()
      if (!m || m.uid !== nextUid) meta.set(emptyMeta(nextUid))
      unsubscribe = [gyms.subscribe(schedule), workouts.subscribe(schedule), logs.subscribe(schedule)]
      return enqueue(reconcile)
    },

    /** Riallinea col server (es. al ritorno sull'app), al massimo ogni `minIntervalMs`. */
    refresh(minIntervalMs = 120_000) {
      if (!uid || now() - lastPull < minIntervalMs) return chain
      return enqueue(reconcile)
    },

    retry() {
      return uid ? enqueue(reconcile) : chain
    },

    /** Elimina una scheda in locale e, se loggato, anche sul server. */
    deleteWorkout(id: string) {
      workouts.update((list) => list.filter((w) => w.id !== id))
      if (!uid) return
      const m = currentMeta()
      if (m.workoutIds.includes(id)) meta.set({ ...m, pendingDeletes: [...new Set([...m.pendingDeletes, id])] })
    },

    /** Elimina una serie registrata in locale e, se loggato, anche sul server. */
    deleteLog(id: string) {
      logs.update((list) => list.filter((l) => l.id !== id))
      if (!uid) return
      const m = currentMeta()
      if (m.logIds.includes(id)) meta.set({ ...m, pendingLogDeletes: [...new Set([...m.pendingLogDeletes, id])] })
    },

    /** Invia subito le modifiche in sospeso (es. prima del logout). */
    async flush() {
      if (timer) {
        clearTimeout(timer)
        timer = null
        void enqueue(pushPending)
      }
      await chain
    },

    stop({ clearLocal }: { clearLocal: boolean }) {
      uid = null
      unsubscribe.forEach((u) => u())
      unsubscribe = []
      if (timer) clearTimeout(timer)
      timer = null
      if (clearLocal) {
        // Dispositivi condivisi: dopo il logout non restano dati dell'account
        gyms.set(createInitialState())
        workouts.set([])
        logs.set([])
        meta.set(null)
      }
      status.set({ state: 'idle' })
    },

    get uid() {
      return uid
    },
  }
}

export type SyncEngine = ReturnType<typeof createSyncEngine>

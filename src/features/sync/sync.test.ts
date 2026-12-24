import { describe, expect, it } from 'vitest'
import { STARTER_IDS } from '../../data/catalog'
import { createStore } from '../../lib/persistentStore'
import { addEquipment, addGym, activeGym, createInitialState, removeActiveGym, renameGym, toggleEquipment, type Gym, type GymState } from '../gym/gymState'
import { KNOWN_EQUIPMENT_IDS } from '../gym/gymStore'
import { generateWorkout } from '../workout/generator'
import { DEFAULT_PARAMS, type Workout } from '../workout/schema'
import { createSyncEngine, type RemoteAdapter, type SyncMeta, type SyncStatus } from './engine'
import { diffGyms, mergeFirstLogin, rowsToGyms, rowsToWorkouts } from './merge'

// ---------------------------------------------------------------------------
// Server finto in memoria (un solo utente), stessa semantica dell'adapter Supabase
// ---------------------------------------------------------------------------
function fakeServer() {
  const db = { gyms: new Map<string, Gym>(), workouts: new Map<string, Workout>() }
  let offline = false
  const guard = () => {
    if (offline) throw new Error('offline')
  }
  const remote: RemoteAdapter = {
    async pull() {
      guard()
      return {
        gyms: [...db.gyms.values()].map((g) => structuredClone(g)),
        workouts: [...db.workouts.values()].sort((a, b) => b.createdAt - a.createdAt),
      }
    },
    async applyGymOps(ops) {
      guard()
      for (const op of ops) {
        if (op.type === 'deleteGyms') op.ids.forEach((id) => db.gyms.delete(id))
        if (op.type === 'upsertGyms')
          for (const g of op.gyms) {
            const prev = db.gyms.get(g.id)
            db.gyms.set(g.id, { id: g.id, name: g.name, equipmentIds: prev?.equipmentIds ?? [], updatedAt: Date.now() })
          }
        if (op.type === 'addEquipment') {
          const g = db.gyms.get(op.gymId)!
          g.equipmentIds = [...new Set([...g.equipmentIds, ...op.ids])]
        }
        if (op.type === 'removeEquipment') {
          const g = db.gyms.get(op.gymId)!
          g.equipmentIds = g.equipmentIds.filter((id) => !op.ids.includes(id))
        }
      }
    },
    async upsertWorkouts(ws) {
      guard()
      ws.forEach((w) => db.workouts.set(w.id, w))
    },
    async deleteWorkouts(ids) {
      guard()
      ids.forEach((id) => db.workouts.delete(id))
    },
  }
  return { db, remote, setOffline: (v: boolean) => (offline = v) }
}

function device(remote: RemoteAdapter, initial: GymState = createInitialState(), initialWorkouts: Workout[] = []) {
  const gyms = createStore(initial)
  const workouts = createStore(initialWorkouts)
  const meta = createStore<SyncMeta | null>(null)
  const status = createStore<SyncStatus>({ state: 'idle' })
  const engine = createSyncEngine({ gyms, workouts, meta, status, remote, debounceMs: 0 })
  return { gyms, workouts, meta, status, engine }
}

const workoutFor = (state: GymState, seed = 1): Workout => {
  const r = generateWorkout({ params: DEFAULT_PARAMS, equipmentIds: STARTER_IDS, gym: activeGym(state), seed })
  if (!r.ok) throw new Error(r.reason)
  return r.workout
}

const UID = 'user-1'

describe('merge e diff (funzioni pure)', () => {
  it('diffGyms produce solo le operazioni necessarie', () => {
    const base: Gym[] = [
      { id: 'a', name: 'A', equipmentIds: ['x', 'y'], updatedAt: 0 },
      { id: 'b', name: 'B', equipmentIds: [], updatedAt: 0 },
    ]
    const next: Gym[] = [
      { id: 'a', name: 'A2', equipmentIds: ['y', 'z'], updatedAt: 1 },
      { id: 'c', name: 'C', equipmentIds: ['x'], updatedAt: 1 },
    ]
    expect(diffGyms(base, next)).toEqual([
      { type: 'deleteGyms', ids: ['b'] },
      { type: 'upsertGyms', gyms: [{ id: 'a', name: 'A2' }, { id: 'c', name: 'C' }] },
      { type: 'removeEquipment', gymId: 'a', ids: ['x'] },
      { type: 'addEquipment', gymId: 'a', ids: ['z'] },
      { type: 'addEquipment', gymId: 'c', ids: ['x'] },
    ])
    expect(diffGyms(next, next)).toEqual([])
  })

  it('mergeFirstLogin rimappa id non-UUID e scarta la palestra vuota di default', () => {
    const local: GymState = {
      gyms: [
        { id: 'gym-legacy', name: 'Casa', equipmentIds: ['generic-pesi-liberi-manubri'], updatedAt: 5 },
        { ...createInitialState().gyms[0] },
      ],
      activeGymId: 'gym-legacy',
    }
    const remote: Gym[] = [{ id: '11111111-1111-4111-8111-111111111111', name: 'Ufficio', equipmentIds: [], updatedAt: 1 }]
    const merged = mergeFirstLogin(local, remote)
    expect(merged.gyms.map((g) => g.name)).toEqual(['Ufficio', 'Casa'])
    expect(merged.gyms.every((g) => /^[0-9a-f-]{36}$/.test(g.id))).toBe(true)
    expect(activeGym(merged).name).toBe('Casa')
  })

  it('i dati remoti sono validati come dati non fidati', () => {
    const gyms = rowsToGyms(
      [
        { id: '11111111-1111-4111-8111-111111111111', name: '  Palestra  ', updated_at: '2026-01-01T00:00:00Z' },
        { id: 'non-uuid', name: 'x', updated_at: 'boh' },
      ],
      [
        { gym_id: '11111111-1111-4111-8111-111111111111', equipment_id: 'generic-pesi-liberi-manubri' },
        { gym_id: '11111111-1111-4111-8111-111111111111', equipment_id: 'non-esiste' },
      ],
      KNOWN_EQUIPMENT_IDS,
    )
    expect(gyms).toHaveLength(1)
    expect(gyms[0]).toMatchObject({ name: 'Palestra', equipmentIds: ['generic-pesi-liberi-manubri'] })

    const w = workoutFor(createInitialState())
    expect(rowsToWorkouts([{ id: w.id, data: w }, { id: 'altro-id', data: w }, { id: 'x', data: { evil: true } }])).toEqual([w])
  })
})

describe('motore di sync', () => {
  it('al primo login carica sul server i dati ospite', async () => {
    const server = fakeServer()
    let local = addEquipment(createInitialState(), ['generic-pesi-liberi-manubri'])
    local = renameGym(local, 'Casa')
    const w = workoutFor(local)
    const d = device(server.remote, local, [w])

    await d.engine.start(UID)

    expect([...server.db.gyms.values()].map((g) => [g.name, g.equipmentIds])).toEqual([['Casa', ['generic-pesi-liberi-manubri']]])
    expect([...server.db.workouts.keys()]).toEqual([w.id])
    expect(d.status.get().state).toBe('synced')
    expect(activeGym(d.gyms.get()).name).toBe('Casa')
  })

  it('se l’account ha già dati, la palestra vuota di default non viene caricata', async () => {
    const server = fakeServer()
    await device(server.remote, renameGym(createInitialState(), 'Ufficio')).engine.start(UID)
    const d2 = device(server.remote) // nuovo dispositivo, nessun dato
    await d2.engine.start(UID)
    expect(server.db.gyms.size).toBe(1)
    expect(d2.gyms.get().gyms.map((g) => g.name)).toEqual(['Ufficio'])
  })

  it('le modifiche locali dopo il login arrivano sul server', async () => {
    const server = fakeServer()
    const d = device(server.remote)
    await d.engine.start(UID)

    d.gyms.update((s) => toggleEquipment(s, 'generic-cavi-lat-machine'))
    d.gyms.update((s) => addGym(s, 'Seconda'))
    d.gyms.update((s) => renameGym(s, 'Seconda palestra'))
    const w = workoutFor(d.gyms.get())
    d.workouts.update((l) => [w, ...l])
    await new Promise((r) => setTimeout(r, 5))
    await d.engine.flush()

    const names = [...server.db.gyms.values()].map((g) => g.name).sort()
    expect(names).toEqual(['La mia palestra', 'Seconda palestra'])
    expect([...server.db.gyms.values()].find((g) => g.name === 'La mia palestra')!.equipmentIds).toEqual([
      'generic-cavi-lat-machine',
    ])
    expect(server.db.workouts.has(w.id)).toBe(true)

    d.engine.deleteWorkout(w.id)
    d.gyms.update(removeActiveGym)
    await new Promise((r) => setTimeout(r, 5))
    await d.engine.flush()
    expect(server.db.workouts.size).toBe(0)
    expect([...server.db.gyms.values()].map((g) => g.name)).toEqual(['La mia palestra'])
  })

  it('due dispositivi: ciò che è eliminato su uno non “resuscita” dall’altro', async () => {
    const server = fakeServer()
    const phone = device(server.remote)
    await phone.engine.start(UID)
    phone.gyms.update((s) => addGym(s, 'Da eliminare'))
    await new Promise((r) => setTimeout(r, 5))
    await phone.engine.flush()

    const laptop = device(server.remote)
    await laptop.engine.start(UID)
    expect(laptop.gyms.get().gyms).toHaveLength(2)

    // il telefono elimina la palestra
    phone.gyms.update((s) => removeActiveGym({ ...s, activeGymId: s.gyms.find((g) => g.name === 'Da eliminare')!.id }))
    await new Promise((r) => setTimeout(r, 5))
    await phone.engine.flush()
    expect(server.db.gyms.size).toBe(1)

    // il laptop si riallinea: la palestra sparisce anche lì e non viene ricaricata sul server
    await laptop.engine.refresh(0)
    expect(laptop.gyms.get().gyms.map((g) => g.name)).toEqual(['La mia palestra'])
    expect(server.db.gyms.size).toBe(1)
  })

  it('offline: le modifiche restano in coda e partono al ritorno della rete', async () => {
    const server = fakeServer()
    const d = device(server.remote)
    await d.engine.start(UID)

    server.setOffline(true)
    d.gyms.update((s) => toggleEquipment(s, 'generic-pesi-liberi-kettlebell'))
    await new Promise((r) => setTimeout(r, 5))
    await d.engine.flush()
    expect(d.status.get().state).toBe('error')

    server.setOffline(false)
    await d.engine.retry()
    expect(d.status.get().state).toBe('synced')
    expect([...server.db.gyms.values()][0].equipmentIds).toEqual(['generic-pesi-liberi-kettlebell'])
  })

  it('al logout i dati dell’account vengono rimossi dal dispositivo', async () => {
    const server = fakeServer()
    const d = device(server.remote, addEquipment(createInitialState(), ['generic-pesi-liberi-manubri']))
    await d.engine.start(UID)
    d.engine.stop({ clearLocal: true })
    expect(activeGym(d.gyms.get()).equipmentIds).toEqual([])
    expect(d.workouts.get()).toEqual([])
    expect(d.meta.get()).toBeNull()
    // e il server li conserva
    expect([...server.db.gyms.values()][0].equipmentIds).toEqual(['generic-pesi-liberi-manubri'])
  })
})

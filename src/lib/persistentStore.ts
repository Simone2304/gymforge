import { useSyncExternalStore } from 'react'
import { readStorage, storageKey, writeStorage } from './storage'

export interface Store<T> {
  get: () => T
  set: (value: T) => void
  update: (fn: (s: T) => T) => void
  subscribe: (listener: () => void) => () => void
  use: () => T
}

/** Store in memoria, osservabile da React e dal motore di sync. */
export function createStore<T>(initial: T, onChange?: (value: T) => void): Store<T> {
  let state = initial
  const listeners = new Set<() => void>()
  const subscribe = (l: () => void) => {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }
  const set = (next: T) => {
    if (Object.is(next, state)) return
    state = next
    onChange?.(state)
    listeners.forEach((l) => l())
  }
  return {
    get: () => state,
    set,
    update: (fn) => set(fn(state)),
    subscribe,
    use: () => useSyncExternalStore(subscribe, () => state),
  }
}

/**
 * Store persistito in localStorage.
 * `parse` riceve dati NON fidati e deve sempre restituire uno stato valido.
 */
export function createPersistentStore<T>(key: string, parse: (raw: unknown) => T): Store<T> {
  const store = createStore(parse(readStorage<unknown>(key, null)), (value) => writeStorage(key, value))

  // Sincronizza tra più tab aperte sullo stesso dispositivo
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key !== storageKey(key)) return
      const next = parse(readStorage<unknown>(key, null))
      // set() riscriverebbe lo stesso valore: innocuo ma evitabile
      store.set(next)
    })
  }
  return store
}

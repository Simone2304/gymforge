/**
 * Wrapper minimale e sicuro su localStorage per la modalità ospite.
 * - chiavi con namespace + versione, per poter migrare i dati in futuro
 * - mai eccezioni: storage pieno, disabilitato (Safari privato) o JSON corrotto → fallback
 * - un validatore opzionale scarta i dati con forma inattesa (Zod dalla Fase 2/3)
 */

const NAMESPACE = 'gymforge'
const VERSION = 'v1'

export const storageKey = (key: string) => `${NAMESPACE}:${VERSION}:${key}`

type Validator<T> = (value: unknown) => value is T

function getStore(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    return null
  }
}

export function readStorage<T>(key: string, fallback: T, validate?: Validator<T>, store = getStore()): T {
  if (!store) return fallback
  try {
    const raw = store.getItem(storageKey(key))
    if (raw === null) return fallback
    const parsed: unknown = JSON.parse(raw)
    if (validate && !validate(parsed)) return fallback
    return parsed as T
  } catch {
    return fallback
  }
}

export function writeStorage<T>(key: string, value: T, store = getStore()): boolean {
  if (!store) return false
  try {
    store.setItem(storageKey(key), JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export function removeStorage(key: string, store = getStore()): void {
  try {
    store?.removeItem(storageKey(key))
  } catch {
    /* ignorato */
  }
}

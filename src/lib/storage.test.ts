import { describe, expect, it } from 'vitest'
import { readStorage, removeStorage, storageKey, writeStorage } from './storage'

class MemoryStorage implements Storage {
  private map = new Map<string, string>()
  get length() {
    return this.map.size
  }
  clear() {
    this.map.clear()
  }
  getItem(k: string) {
    return this.map.get(k) ?? null
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null
  }
  removeItem(k: string) {
    this.map.delete(k)
  }
  setItem(k: string, v: string) {
    this.map.set(k, v)
  }
}

const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

describe('storage', () => {
  it('scrive e rilegge con chiave namespaced', () => {
    const s = new MemoryStorage()
    expect(writeStorage('gym', ['a', 'b'], s)).toBe(true)
    expect(s.getItem(storageKey('gym'))).toBe('["a","b"]')
    expect(readStorage('gym', [], isStringArray, s)).toEqual(['a', 'b'])
  })

  it('restituisce il fallback su JSON corrotto', () => {
    const s = new MemoryStorage()
    s.setItem(storageKey('gym'), '{non json')
    expect(readStorage('gym', ['fallback'], undefined, s)).toEqual(['fallback'])
  })

  it('scarta i dati che non passano la validazione', () => {
    const s = new MemoryStorage()
    s.setItem(storageKey('gym'), JSON.stringify([1, { evil: true }]))
    expect(readStorage('gym', [], isStringArray, s)).toEqual([])
  })

  it('non lancia se lo storage non è disponibile o è pieno', () => {
    const full = new MemoryStorage()
    full.setItem = () => {
      throw new Error('QuotaExceededError')
    }
    expect(writeStorage('x', 1, full)).toBe(false)
    expect(readStorage('x', 42, undefined, null)).toBe(42)
    expect(() => removeStorage('x', null)).not.toThrow()
  })
})

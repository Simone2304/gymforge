/**
 * Validazione della configurazione pubblica di Supabase.
 * Rete di sicurezza: se per errore viene messa una chiave SEGRETA (service_role / sb_secret_)
 * nel frontend, la rifiutiamo invece di usarla. (La build fallisce comunque: vedi vite.config.ts)
 */

export type SupabaseConfig = { url: string; key: string }
export type ConfigResult = { ok: true; config: SupabaseConfig } | { ok: false; reason: 'missing' | 'invalid_url' | 'secret_key' | 'invalid_key' }

const URL_RE = /^https:\/\/[a-z0-9-]{3,63}\.supabase\.co$/
const PUBLISHABLE_RE = /^sb_publishable_[A-Za-z0-9_-]{10,}$/
const JWT_RE = /^eyJ[\w-]+\.([\w-]+)\.[\w-]+$/

export function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true
  const m = JWT_RE.exec(key)
  if (!m) return false
  try {
    const b64 = m[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), '='))) as { role?: unknown }
    return payload.role !== 'anon'
  } catch {
    return true // JWT illeggibile: meglio non usarlo
  }
}

export function parseSupabaseConfig(url: string | undefined, key: string | undefined): ConfigResult {
  const u = url?.trim().replace(/\/+$/, '')
  const k = key?.trim()
  if (!u || !k) return { ok: false, reason: 'missing' }
  if (!URL_RE.test(u)) return { ok: false, reason: 'invalid_url' }
  if (isSecretKey(k)) return { ok: false, reason: 'secret_key' }
  if (!PUBLISHABLE_RE.test(k) && !JWT_RE.test(k)) return { ok: false, reason: 'invalid_key' }
  return { ok: true, config: { url: u, key: k } }
}

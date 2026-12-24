import { describe, expect, it } from 'vitest'
import { isSecretKey, parseSupabaseConfig } from './supabaseConfig'

const jwt = (payload: object) =>
  `eyJhbGciOiJIUzI1NiJ9.${btoa(JSON.stringify(payload)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')}.c2lnbmF0dXJl`

const URL = 'https://abcdefghijkl.supabase.co'

describe('parseSupabaseConfig', () => {
  it('accetta publishable key e anon JWT', () => {
    expect(parseSupabaseConfig(URL, 'sb_publishable_abcDEF123_xyz').ok).toBe(true)
    expect(parseSupabaseConfig(`${URL}/`, jwt({ role: 'anon' })).ok).toBe(true)
  })

  it('assenza di configurazione → modalità solo ospite', () => {
    expect(parseSupabaseConfig(undefined, undefined)).toEqual({ ok: false, reason: 'missing' })
    expect(parseSupabaseConfig(URL, '  ')).toEqual({ ok: false, reason: 'missing' })
  })

  it('rifiuta le chiavi segrete', () => {
    expect(parseSupabaseConfig(URL, 'sb_secret_abcdef1234567890')).toEqual({ ok: false, reason: 'secret_key' })
    expect(parseSupabaseConfig(URL, jwt({ role: 'service_role' }))).toEqual({ ok: false, reason: 'secret_key' })
    expect(isSecretKey(jwt({ role: 'authenticated' }))).toBe(true)
    expect(isSecretKey('eyJx.@@@.y')).toBe(false) // non è un JWT: lo scarta il controllo di formato
  })

  it('rifiuta URL non Supabase o non https', () => {
    for (const u of ['http://abcdefghijkl.supabase.co', 'https://evil.com', 'https://abc.supabase.co.evil.com', 'javascript:alert(1)'])
      expect(parseSupabaseConfig(u, 'sb_publishable_abcDEF123_xyz')).toEqual({ ok: false, reason: 'invalid_url' })
  })
})

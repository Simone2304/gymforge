import { describe, expect, it } from 'vitest'
import { errorFromResponse } from './aiClient'

describe('errorFromResponse', () => {
  it('usa il codice della nostra funzione quando presente', () => {
    expect(errorFromResponse(502, { error: 'ai_auth_failed' })).toBe('ai_auth_failed')
    expect(errorFromResponse(429, { error: 'rate_limited' })).toBe('rate_limited')
  })
  it('riconosce gli errori del gateway Supabase', () => {
    expect(errorFromResponse(404, { code: 'NOT_FOUND', message: 'Requested function was not found' })).toBe('function_not_found')
    expect(errorFromResponse(401, { code: 'UNAUTHORIZED_INVALID_JWT_FORMAT' })).toBe('unauthorized')
  })
  it('codici sconosciuti non vengono riflessi in UI', () => {
    expect(errorFromResponse(500, { error: '<script>' })).toBe('internal')
    expect(errorFromResponse(418, null)).toBe('unexpected')
  })
})

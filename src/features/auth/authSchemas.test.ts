import { describe, expect, it } from 'vitest'
import { authErrorMessage, SignInSchema, SignUpSchema } from './authSchemas'

describe('validazione auth', () => {
  it('normalizza e valida le email', () => {
    expect(SignInSchema.parse({ email: '  Mario@Example.COM ', password: 'x' }).email).toBe('mario@example.com')
    for (const email of ['', 'non-email', 'a@b', `${'a'.repeat(250)}@x.it`, '<script>@x.it'])
      expect(SignInSchema.safeParse({ email, password: 'x' }).success, email).toBe(false)
  })

  it('password di registrazione: 8-72 caratteri, lettere e numeri', () => {
    expect(SignUpSchema.safeParse({ email: 'a@b.it', password: 'abc12345' }).success).toBe(true)
    for (const password of ['abc123', 'abcdefghij', '1234567890', `a1${'x'.repeat(80)}`])
      expect(SignUpSchema.safeParse({ email: 'a@b.it', password }).success, password).toBe(false)
  })

  it('i messaggi di errore non rivelano se un utente esiste', () => {
    expect(authErrorMessage('user_not_found')).toBe(authErrorMessage(undefined))
    expect(authErrorMessage('user_already_exists')).toBe(authErrorMessage(undefined))
    expect(authErrorMessage('invalid_credentials')).toMatch(/Email o password/)
  })
})

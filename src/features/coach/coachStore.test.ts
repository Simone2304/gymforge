import { describe, expect, it } from 'vitest'
import { ChatRequestSchema, LIMITS } from '../../../supabase/functions/_shared/schemas.ts'
import { trimHistory, type CoachMessage } from './coachStore'

const msg = (role: CoachMessage['role'], n: number): CoachMessage => ({ role, content: 'x'.repeat(n) })

describe('trimHistory', () => {
  it('produce sempre una richiesta accettata dalla Edge Function', () => {
    const long: CoachMessage[] = Array.from({ length: 40 }, (_, i) => msg(i % 2 ? 'assistant' : 'user', 900))
    long.push(msg('user', 50))
    const trimmed = trimHistory(long)
    expect(trimmed.length).toBeLessThanOrEqual(LIMITS.messages)
    expect(trimmed[0].role).toBe('user')
    expect(ChatRequestSchema.safeParse({ mode: 'chat', messages: trimmed }).success).toBe(true)
  })

  it('tronca le risposte lunghe del coach', () => {
    const trimmed = trimHistory([msg('user', 10), msg('assistant', 3000), msg('user', 10)])
    expect(trimmed.every((m) => m.content.length <= LIMITS.messageChars)).toBe(true)
  })
})

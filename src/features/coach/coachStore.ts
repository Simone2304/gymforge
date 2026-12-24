import { LIMITS } from '../../../supabase/functions/_shared/schemas.ts'
import { createStore } from '../../lib/persistentStore'
import { callAi } from '../ai/aiClient'
import { activeGym } from '../gym/gymState'
import { getGymState } from '../gym/gymStore'

export interface CoachMessage {
  role: 'user' | 'assistant'
  content: string
}
interface CoachState {
  messages: CoachMessage[]
  pending: boolean
  error: string | null
  remaining: number | null
}

/** Conversazione solo in memoria: non viene salvata né sul dispositivo né sul server. */
export const coachStore = createStore<CoachState>({ messages: [], pending: false, error: null, remaining: null })

/** Ultimi messaggi entro i limiti della Edge Function (numero e caratteri totali). */
export function trimHistory(messages: CoachMessage[]): CoachMessage[] {
  const out: CoachMessage[] = []
  let chars = 0
  for (let i = messages.length - 1; i >= 0 && out.length < LIMITS.messages; i--) {
    const m = { ...messages[i], content: messages[i].content.slice(0, LIMITS.messageChars) }
    if (chars + m.content.length > LIMITS.totalChars) break
    chars += m.content.length
    out.unshift(m)
  }
  while (out.length && out[0].role !== 'user') out.shift() // la conversazione inizia sempre dall'utente
  return out
}

let controller: AbortController | null = null

export async function sendCoachMessage(text: string) {
  const content = text.trim().slice(0, LIMITS.messageChars)
  if (!content || coachStore.get().pending) return
  const messages = [...coachStore.get().messages, { role: 'user' as const, content }]
  coachStore.update((s) => ({ ...s, messages, pending: true, error: null }))

  const equipmentIds = activeGym(getGymState()).equipmentIds.slice(0, LIMITS.equipment)
  controller = new AbortController()
  const res = await callAi<{ reply: string }>(
    { mode: 'chat', messages: trimHistory(messages), ...(equipmentIds.length ? { equipmentIds } : {}) },
    controller.signal,
  )
  controller = null

  if (res.ok && typeof res.data.reply === 'string') {
    coachStore.update((s) => ({
      ...s,
      pending: false,
      remaining: res.remaining,
      messages: [...s.messages, { role: 'assistant', content: res.data.reply.slice(0, LIMITS.replyChars) }],
    }))
  } else {
    coachStore.update((s) => ({ ...s, pending: false, error: res.ok ? 'Risposta non valida.' : res.message }))
  }
}

export function resetCoach() {
  controller?.abort()
  coachStore.set({ messages: [], pending: false, error: null, remaining: null })
}

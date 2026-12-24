import { describe, expect, it, vi } from 'vitest'
import { callModel, DEFAULT_BASE_URL, ModelError } from './nim.ts'

const cfg = { apiKey: 'nvapi-SECRET123', baseUrl: DEFAULT_BASE_URL, model: 'm' }
const ok = (content: unknown) => new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })
const msgs = [{ role: 'user' as const, content: 'ciao' }]
const opts = { maxTokens: 10, temperature: 0 }

describe('callModel', () => {
  it('su NVIDIA disattiva il ragionamento; su altri provider no', async () => {
    const f = vi.fn(async () => ok('ok'))
    await callModel(cfg, msgs, opts, f as unknown as typeof fetch)
    const body = JSON.parse((f.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)
    expect(body.chat_template_kwargs).toEqual({ enable_thinking: false, thinking: false })
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe('https://integrate.api.nvidia.com/v1/chat/completions')

    const g = vi.fn(async () => ok('ok'))
    await callModel({ ...cfg, baseUrl: 'https://openrouter.ai/api/v1' }, msgs, opts, g as unknown as typeof fetch)
    expect(JSON.parse((g.mock.calls[0] as unknown as [string, RequestInit])[1].body as string).chat_template_kwargs).toBeUndefined()
  })

  it('toglie i blocchi <think> e rifiuta risposte vuote', async () => {
    expect(await callModel(cfg, msgs, opts, (async () => ok('<think>bla bla</think>\nRisposta')) as typeof fetch)).toBe('Risposta')
    await expect(callModel(cfg, msgs, opts, (async () => ok('<think>solo pensieri')) as typeof fetch)).rejects.toThrow('empty response')
    await expect(callModel(cfg, msgs, opts, (async () => ok(null)) as typeof fetch)).rejects.toThrow('empty response')
  })

  it('errore del provider: stato + dettaglio con le chiavi oscurate', async () => {
    const f = (async () => new Response('{"detail":"model reached end of life; key nvapi-SECRET123"}', { status: 410 })) as typeof fetch
    const err = await callModel(cfg, msgs, opts, f).catch((e) => e)
    expect(err).toBeInstanceOf(ModelError)
    expect(err.status).toBe(410)
    expect(err.detail).toContain('end of life')
    expect(err.detail).not.toContain('SECRET123')
  })
})

import type { ChatMessage } from './prompts.ts'

/**
 * Client minimale per un endpoint OpenAI-compatible (NVIDIA NIM di default, oppure OpenRouter).
 * Timeout, limite sulla dimensione della risposta, errori senza dettagli verso il client.
 */
export interface ModelConfig {
  apiKey: string
  baseUrl: string
  model: string
}

export class ModelError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message)
  }
}

export const DEFAULT_BASE_URL = 'https://integrate.api.nvidia.com/v1'
export const DEFAULT_MODEL = 'meta/llama-3.3-70b-instruct'
const MAX_RESPONSE_BYTES = 200_000

export async function callModel(
  cfg: ModelConfig,
  messages: ChatMessage[],
  opts: { maxTokens: number; temperature: number; timeoutMs?: number },
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  let res: Response
  try {
    res = await fetchImpl(`${cfg.baseUrl.replace(/\/+$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        model: cfg.model,
        messages,
        max_tokens: opts.maxTokens,
        temperature: opts.temperature,
        top_p: 0.9,
        stream: false,
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 45_000),
    })
  } catch (err) {
    throw new ModelError(err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'network')
  }
  if (!res.ok) {
    await res.body?.cancel()
    throw new ModelError(`upstream ${res.status}`, res.status)
  }
  const text = await res.text()
  if (text.length > MAX_RESPONSE_BYTES) throw new ModelError('response too large')
  let content: unknown
  try {
    content = (JSON.parse(text) as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]?.message?.content
  } catch {
    throw new ModelError('invalid json')
  }
  if (typeof content !== 'string' || !content.trim()) throw new ModelError('empty response')
  return content
}

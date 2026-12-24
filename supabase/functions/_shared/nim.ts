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
    /** Estratto della risposta del provider, SOLO per i log del server (chiavi oscurate) */
    readonly detail?: string,
  ) {
    super(message)
  }
}

/** Oscura qualunque cosa somigli a una chiave prima di loggare. */
export const redactSecrets = (s: string) =>
  s.replace(/nvapi-[\w-]+/g, 'nvapi-***').replace(/sk-[\w-]{8,}/g, 'sk-***').replace(/Bearer\s+[\w.-]+/gi, 'Bearer ***')

export const DEFAULT_BASE_URL = 'https://integrate.api.nvidia.com/v1'
// meta/llama-3.3-70b-instruct è stato ritirato da NVIDIA il 26/08/2026 (risponde 410 Gone)
export const DEFAULT_MODEL = 'nvidia/nemotron-3.5-lightning-30b-a3b'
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
        // Modelli "a ragionamento" su NIM: senza questo spendono tutti i token pensando e content resta vuoto
        ...(cfg.baseUrl.includes('integrate.api.nvidia.com') ? { chat_template_kwargs: { enable_thinking: false, thinking: false } } : {}),
      }),
      signal: AbortSignal.timeout(opts.timeoutMs ?? 45_000),
    })
  } catch (err) {
    throw new ModelError(err instanceof Error && err.name === 'TimeoutError' ? 'timeout' : 'network')
  }
  if (!res.ok) {
    let detail = ''
    try {
      detail = redactSecrets((await res.text()).slice(0, 500))
    } catch {
      /* corpo illeggibile */
    }
    throw new ModelError(`upstream ${res.status}`, res.status, detail)
  }
  const text = await res.text()
  if (text.length > MAX_RESPONSE_BYTES) throw new ModelError('response too large')
  let content: unknown
  try {
    content = (JSON.parse(text) as { choices?: { message?: { content?: unknown } }[] }).choices?.[0]?.message?.content
  } catch {
    throw new ModelError('invalid json')
  }
  if (typeof content !== 'string') throw new ModelError('empty response')
  // Alcuni modelli includono comunque il ragionamento nel testo
  const answer = content.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim()
  if (!answer) throw new ModelError('empty response')
  return answer
}

import { corsHeaders } from './cors.ts'
import { ModelError, type ModelConfig } from './nim.ts'
import { extractPlan, normalizePlan } from './plan.ts'
import { buildChatMessages, buildGenerateMessages, INJECTION_REPLY, type ChatMessage } from './prompts.ts'
import { cleanModelText, looksLikeInjection } from './sanitize.ts'
import { AiRequestSchema, LIMITS, type ErrorCode } from './schemas.ts'

export interface Quotas {
  chatPerHour: number
  generatePerHour: number
  perDay: number
  globalPerHour: number
}

export interface HandlerDeps {
  allowedOrigins: ReadonlySet<string>
  /** Verifica il JWT con Supabase Auth; null se non valido/scaduto/anonimo */
  verifyUser: (token: string) => Promise<{ id: string } | null>
  /** Restituisce le richieste rimaste (>=0) o un codice negativo (vedi consume_ai_quota) */
  consumeQuota: (userId: string, kind: 'chat' | 'generate', q: Quotas) => Promise<number>
  callModel: (
    cfg: ModelConfig,
    messages: ChatMessage[],
    opts: { maxTokens: number; temperature: number; timeoutMs?: number },
  ) => Promise<string>
  model: ModelConfig | null
  quotas: Quotas
  log?: (event: string, data?: Record<string, unknown>) => void
}

const STATUS: Record<ErrorCode, number> = {
  origin_not_allowed: 403,
  method_not_allowed: 405,
  payload_too_large: 413,
  unauthorized: 401,
  invalid_request: 400,
  rate_limited: 429,
  daily_limit: 429,
  service_busy: 503,
  ai_not_configured: 503,
  server_misconfigured: 503,
  ai_auth_failed: 502,
  ai_model_not_found: 502,
  ai_upstream_busy: 503,
  ai_timeout: 504,
  ai_unavailable: 502,
  ai_invalid_output: 502,
  internal: 500,
}

const BASE_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
}

async function readBody(req: Request, max: number): Promise<string | null> {
  const declared = Number(req.headers.get('content-length') ?? '0')
  if (declared > max) return null
  if (!req.body) return ''
  const reader = req.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null // il content-length può mentire: contiamo i byte veri
    }
    chunks.push(value)
  }
  const buf = new Uint8Array(size)
  let offset = 0
  for (const c of chunks) {
    buf.set(c, offset)
    offset += c.byteLength
  }
  return new TextDecoder().decode(buf)
}

export function modelErrorCode(e: ModelError | null): ErrorCode {
  if (!e) return 'ai_unavailable'
  if (e.status === 401 || e.status === 403) return 'ai_auth_failed' // chiave NVIDIA non valida o senza crediti
  if (e.status === 404 || e.status === 410 || e.status === 422) return 'ai_model_not_found' // NVIDIA_MODEL sbagliato o ritirato
  if (e.status === 429 || e.status === 503) return 'ai_upstream_busy'
  if (e.message === 'timeout') return 'ai_timeout'
  return 'ai_unavailable'
}

export function createHandler(deps: HandlerDeps) {
  const log = deps.log ?? (() => {})

  return async function handle(req: Request): Promise<Response> {
    const origin = req.headers.get('origin')
    const cors = corsHeaders(origin, deps.allowedOrigins)

    const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
      new Response(JSON.stringify(body), { status, headers: { ...BASE_HEADERS, ...(cors ?? {}), ...extra } })
    const fail = (code: ErrorCode, extra: Record<string, string> = {}) => json({ error: code }, STATUS[code], extra)

    // 1. CORS: un browser da un'origine non ammessa non arriva oltre
    if (req.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} })
    if (origin && !cors) return fail('origin_not_allowed')
    if (req.method !== 'POST') return fail('method_not_allowed', { Allow: 'POST, OPTIONS' })

    // 2. Autenticazione obbligatoria (JWT di Supabase Auth)
    const auth = req.headers.get('authorization') ?? ''
    const token = /^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/.exec(auth)?.[1]
    if (!token) return fail('unauthorized')
    let user: { id: string } | null
    try {
      user = await deps.verifyUser(token)
    } catch {
      user = null
    }
    if (!user) return fail('unauthorized')

    // 3. Dimensione e validazione dell'input
    const raw = await readBody(req, LIMITS.bodyBytes)
    if (raw === null) return fail('payload_too_large')
    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return fail('invalid_request')
    }
    const parsed = AiRequestSchema.safeParse(body)
    if (!parsed.success) return fail('invalid_request')
    const request = parsed.data

    if (!deps.model) return fail('ai_not_configured')

    // 4. Rate limit per utente (atomico, lato DB)
    let remaining: number
    try {
      remaining = await deps.consumeQuota(user.id, request.mode, deps.quotas)
    } catch (err) {
      // Di solito: migration 20261224160000_ai_rate_limit.sql non applicata
      log('quota_error', { message: err instanceof Error ? err.message : 'unknown', hint: 'migration ai_rate_limit applicata?' })
      return fail('server_misconfigured')
    }
    if (remaining === -1) return fail('rate_limited', { 'Retry-After': '3600' })
    if (remaining === -2) return fail('daily_limit', { 'Retry-After': '86400' })
    if (remaining === -3) return fail('service_busy', { 'Retry-After': '600' })
    const rl = { 'X-RateLimit-Remaining': String(remaining) }

    try {
      if (request.mode === 'chat') {
        const last = request.messages.at(-1)!.content
        if (looksLikeInjection(last)) {
          log('injection_blocked', { user: user.id })
          return json({ reply: INJECTION_REPLY, flagged: true }, 200, rl)
        }
        const text = await deps.callModel(deps.model, buildChatMessages(request), {
          maxTokens: LIMITS.chatMaxTokens,
          temperature: 0.6,
          timeoutMs: 45_000,
        })
        const reply = cleanModelText(text, LIMITS.replyChars)
        if (!reply) return fail('ai_invalid_output', rl)
        return json({ reply }, 200, rl)
      }

      const { messages, allowedIds, dayAllowed, expectedDays } = buildGenerateMessages(request)
      if (allowedIds.size < 3) return fail('invalid_request', rl)
      const text = await deps.callModel(deps.model, messages, {
        maxTokens: LIMITS.generateMaxTokens,
        temperature: 0.4,
        // Una scheda da 6 giorni può richiedere ~50 s; il limite di Supabase è 150 s
        timeoutMs: 110_000,
      })
      const plan = normalizePlan(extractPlan(text), dayAllowed, expectedDays, request.params.exerciseCount)
      if (!plan) {
        log('invalid_plan', { user: user.id })
        return fail('ai_invalid_output', rl)
      }
      return json({ plan }, 200, rl)
    } catch (err) {
      // Al client solo un codice; nei log il dettaglio del provider (chiavi oscurate), mai i messaggi dell'utente
      const e = err instanceof ModelError ? err : null
      log('model_error', { message: e?.message ?? 'unknown', status: e?.status, detail: e?.detail, model: deps.model.model })
      return fail(modelErrorCode(e), rl)
    }
  }
}

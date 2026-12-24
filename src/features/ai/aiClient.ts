import type { ErrorCode } from '../../../supabase/functions/_shared/schemas.ts'
import { functionsEndpoint, getSupabase } from '../../lib/supabase'

type ClientCode = ErrorCode | 'not_signed_in' | 'offline' | 'unreachable' | 'function_not_found' | 'unexpected'

export type AiResult<T> = { ok: true; data: T; remaining: number | null } | { ok: false; code: ClientCode; message: string }

const MESSAGES: Record<ClientCode, string> = {
  not_signed_in: "Devi effettuare l'accesso per usare l'AI.",
  offline: 'Sei offline: controlla la connessione e riprova.',
  unreachable: 'Il servizio AI non è raggiungibile. Errore di configurazione del server (funzione non pubblicata o CORS).',
  function_not_found: 'Il servizio AI non è ancora pubblicato sul server.',
  unexpected: 'Risposta inattesa dal server AI. Riprova.',
  origin_not_allowed: 'Errore di configurazione del server: questo sito non è autorizzato (CORS).',
  method_not_allowed: 'Richiesta non valida.',
  payload_too_large: 'Messaggio troppo lungo.',
  unauthorized: 'Sessione scaduta: esci e accedi di nuovo.',
  invalid_request: 'Richiesta non valida.',
  rate_limited: "Hai raggiunto il limite orario di richieste all'AI. Riprova più tardi.",
  daily_limit: "Hai raggiunto il limite giornaliero di richieste all'AI. Riprova domani.",
  service_busy: "L'AI è molto richiesta in questo momento. Riprova tra qualche minuto.",
  ai_not_configured: 'Errore di configurazione del server: chiave AI mancante.',
  server_misconfigured: 'Errore di configurazione del server (database non aggiornato).',
  ai_auth_failed: 'Errore di configurazione del server: la chiave AI non è valida.',
  ai_model_not_found: 'Errore di configurazione del server: modello AI non trovato.',
  ai_upstream_busy: 'Il provider AI è sovraccarico. Riprova tra qualche minuto.',
  ai_timeout: "L'AI ci sta mettendo troppo a rispondere. Riprova.",
  ai_unavailable: "L'AI non risponde in questo momento. Riprova tra poco.",
  ai_invalid_output: "L'AI ha risposto in modo non valido. Riprova.",
  internal: 'Errore del server. Riprova.',
}

const fail = (code: ClientCode, detail?: unknown): AiResult<never> => {
  // In console l'errore reale (mai il token), in UI un messaggio comprensibile
  console.error(`[GymForge] AI: ${code}`, detail ?? '')
  return { ok: false, code, message: MESSAGES[code] }
}

/** Interpreta una risposta di errore: della nostra funzione ({error}) o del gateway Supabase ({code, message}). */
export function errorFromResponse(status: number, body: unknown): ClientCode {
  const b = (body ?? {}) as { error?: unknown; code?: unknown }
  if (typeof b.error === 'string' && b.error in MESSAGES) return b.error as ErrorCode
  if (status === 404 || b.code === 'NOT_FOUND') return 'function_not_found'
  if (status === 401) return 'unauthorized'
  if (status >= 500) return 'internal'
  return 'unexpected'
}

/** Chiama la Edge Function "ai" con il token dell'utente. Nessuna chiave privata nel client. */
export async function callAi<T>(body: unknown, signal?: AbortSignal, timeoutMs = 60_000): Promise<AiResult<T>> {
  const sb = await getSupabase()
  if (!sb || !functionsEndpoint) return fail('not_signed_in', 'Supabase non configurato')
  // getSession rinnova da solo un token scaduto
  const { data, error } = await sb.auth.getSession()
  const token = data.session?.access_token
  if (!token) return fail('not_signed_in', error?.message)

  const url = `${functionsEndpoint.url}/ai`
  let res: Response
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, apikey: functionsEndpoint.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: signal ?? AbortSignal.timeout(timeoutMs),
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return fail('ai_timeout', err)
    if (err instanceof DOMException && err.name === 'TimeoutError') return fail('ai_timeout', err)
    // Un TypeError da fetch con la rete attiva è quasi sempre CORS o funzione inesistente
    return fail(navigator.onLine ? 'unreachable' : 'offline', { url, err })
  }

  let json: unknown = null
  try {
    json = await res.json()
  } catch {
    /* corpo non JSON */
  }
  if (!res.ok) return fail(errorFromResponse(res.status, json), { url, status: res.status, body: json })

  const remaining = Number(res.headers.get('x-ratelimit-remaining'))
  return { ok: true, data: json as T, remaining: Number.isFinite(remaining) ? remaining : null }
}

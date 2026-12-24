import type { ErrorCode } from '../../../supabase/functions/_shared/schemas.ts'
import { functionsEndpoint, getSupabase } from '../../lib/supabase'

export type AiResult<T> = { ok: true; data: T; remaining: number | null } | { ok: false; code: ErrorCode | 'not_signed_in' | 'network'; message: string }

const MESSAGES: Record<ErrorCode | 'not_signed_in' | 'network', string> = {
  not_signed_in: "Accedi al tuo account per usare l'AI.",
  network: 'Connessione assente o instabile. Riprova.',
  origin_not_allowed: "Questo sito non è autorizzato a usare l'AI.",
  method_not_allowed: 'Richiesta non valida.',
  payload_too_large: 'Messaggio troppo lungo.',
  unauthorized: 'Sessione scaduta: accedi di nuovo.',
  invalid_request: 'Richiesta non valida.',
  rate_limited: "Hai raggiunto il limite orario di richieste all'AI. Riprova più tardi.",
  daily_limit: "Hai raggiunto il limite giornaliero di richieste all'AI. Riprova domani.",
  service_busy: "L'AI è molto richiesta in questo momento. Riprova tra qualche minuto.",
  ai_not_configured: "L'AI non è ancora configurata sul server.",
  ai_unavailable: "L'AI non risponde in questo momento. Riprova tra poco.",
  ai_invalid_output: "L'AI ha risposto in modo non valido. Riprova.",
  internal: 'Errore del server. Riprova.',
}

const fail = (code: keyof typeof MESSAGES): AiResult<never> => ({ ok: false, code, message: MESSAGES[code] })

/** Chiama la Edge Function "ai" con il token dell'utente. Nessuna chiave privata nel client. */
export async function callAi<T>(body: unknown, signal?: AbortSignal): Promise<AiResult<T>> {
  const sb = await getSupabase()
  if (!sb || !functionsEndpoint) return fail('not_signed_in')
  const token = (await sb.auth.getSession()).data.session?.access_token
  if (!token) return fail('not_signed_in')

  let res: Response
  try {
    res = await fetch(`${functionsEndpoint.url}/ai`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, apikey: functionsEndpoint.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: signal ?? AbortSignal.timeout(60_000),
    })
  } catch {
    return fail('network')
  }

  let json: unknown = null
  try {
    json = await res.json()
  } catch {
    /* corpo non JSON */
  }
  if (!res.ok) {
    const code = (json as { error?: string } | null)?.error
    return fail(code && code in MESSAGES ? (code as ErrorCode) : res.status === 404 ? 'ai_not_configured' : 'internal')
  }
  const remaining = Number(res.headers.get('x-ratelimit-remaining'))
  return { ok: true, data: json as T, remaining: Number.isFinite(remaining) ? remaining : null }
}

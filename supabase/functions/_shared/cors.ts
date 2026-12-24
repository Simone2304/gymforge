/**
 * CORS restrittivo: solo le origini in allowlist (dominio GitHub Pages + localhost in dev).
 * Nota: CORS protegge solo dai browser; JWT e rate limit valgono per qualunque client.
 */

const ORIGIN_RE = /^(https:\/\/[a-z0-9.-]+(?::\d{1,5})?|http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?)$/i

export const DEFAULT_DEV_ORIGINS = ['http://localhost:5173', 'http://localhost:4173']
/** Origine del sito su GitHub Pages: l'origine è solo schema + host, mai il percorso /gymforge/ */
export const PRODUCTION_ORIGINS = ['https://simone2304.github.io']

/** Legge ALLOWED_ORIGINS (separate da virgola) e scarta tutto ciò che non è un'origine valida. */
export function parseAllowedOrigins(raw: string | undefined, includeDev = true): Set<string> {
  const list = (raw ?? '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter((s) => s && s !== '*' && ORIGIN_RE.test(s))
  return new Set([...PRODUCTION_ORIGINS, ...list, ...(includeDev ? DEFAULT_DEV_ORIGINS : [])])
}

export function corsHeaders(origin: string | null, allowed: ReadonlySet<string>): Record<string, string> | null {
  if (!origin || !allowed.has(origin)) return null
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Expose-Headers': 'x-ratelimit-remaining, retry-after',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

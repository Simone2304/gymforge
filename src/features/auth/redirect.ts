/**
 * Lettura del ritorno da un redirect di Supabase Auth (OAuth, conferma email, reset password).
 *
 * Con PKCE il codice arriva in `?code=` (prima dell'hash). Gli errori invece possono arrivare
 * sia in query sia nel fragment (`#error=...&error_description=...`): con HashRouter un fragment
 * così verrebbe scambiato per una rotta e mostrerebbe "pagina non trovata". Per questo il ritorno va
 * letto e ripulito in modo SINCRONO prima del primo render.
 */
export interface AuthRedirect {
  hasCode: boolean
  failed: boolean
  /** URL ripulito (senza code/error) da applicare con history.replaceState, o null se non serve */
  cleanUrl: string | null
}

const AUTH_PARAMS = ['code', 'error', 'error_code', 'error_description', 'state']

export function readAuthRedirect(loc: { pathname: string; search: string; hash: string }): AuthRedirect {
  const query = new URLSearchParams(loc.search)
  const isRoute = loc.hash === '' || loc.hash.startsWith('#/')
  const fragment = isRoute ? new URLSearchParams() : new URLSearchParams(loc.hash.slice(1))

  const hasCode = query.has('code')
  // Non mostriamo mai error_description: è testo controllabile da chi costruisce il link
  const failed = query.has('error') || query.has('error_description') || fragment.has('error') || fragment.has('error_description')
  const touchedQuery = AUTH_PARAMS.some((p) => query.has(p))
  if (!touchedQuery && isRoute) return { hasCode, failed, cleanUrl: null }

  for (const p of AUTH_PARAMS) query.delete(p)
  const search = query.size ? `?${query}` : ''
  // Un fragment che non è una rotta (es. #error=... o token) viene scartato: si torna all'account
  const hash = isRoute ? loc.hash : failed ? '#/account' : '#/'
  return { hasCode, failed, cleanUrl: `${loc.pathname}${search}${hash}` }
}

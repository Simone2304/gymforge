import type { SupabaseClient } from '@supabase/supabase-js'
import { parseSupabaseConfig } from './supabaseConfig'

const configResult = parseSupabaseConfig(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

if (!configResult.ok && configResult.reason !== 'missing') {
  console.error(`[GymForge] Configurazione Supabase non valida (${configResult.reason}): account disattivati.`)
}

export const isSupabaseConfigured = configResult.ok

/** Endpoint delle Edge Functions + chiave pubblica (header apikey richiesto dal gateway). */
export const functionsEndpoint = configResult.ok
  ? { url: `${configResult.config.url}/functions/v1`, key: configResult.config.key }
  : null

/** Endpoint pubblico con i provider di login attivi sul progetto */
export const authSettingsEndpoint = configResult.ok
  ? { url: `${configResult.config.url}/auth/v1/settings`, key: configResult.config.key }
  : null

/** URL di ritorno per OAuth / email: senza hash, altrimenti il ?code= di PKCE finirebbe dopo il #. */
export const authRedirectUrl = () => `${window.location.origin}${import.meta.env.BASE_URL}`

let clientPromise: Promise<SupabaseClient | null> | null = null

/**
 * Client caricato in modo lazy (chunk separato): la prima schermata non aspetta supabase-js.
 * Restituisce null in modalità solo ospite.
 */
export function getSupabase(): Promise<SupabaseClient | null> {
  if (!configResult.ok) return Promise.resolve(null)
  const { url, key } = configResult.config
  clientPromise ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url, key, {
      auth: {
        flowType: 'pkce', // compatibile con HashRouter: il codice arriva in ?code=, non nell'hash
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'gymforge-auth',
      },
    }),
  )
  return clientPromise
}

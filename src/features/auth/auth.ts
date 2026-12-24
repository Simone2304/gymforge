import type { AuthError, Session } from '@supabase/supabase-js'
import { createStore } from '../../lib/persistentStore'
import { authRedirectUrl, getSupabase, isSupabaseConfigured } from '../../lib/supabase'
import type { AuthRedirect } from './redirect'
import { syncEngine } from '../sync'
import { authErrorMessage, EmailSchema, PasswordSchema, SignInSchema, SignUpSchema } from './authSchemas'

export interface AuthState {
  status: 'disabled' | 'loading' | 'guest' | 'signed_in'
  user: { id: string; email: string } | null
  /** L'utente è arrivato dal link "reimposta password" */
  recovery: boolean
  /** Messaggio da mostrare dopo un redirect (es. link di conferma scaduto) */
  notice: string | null
}

export const authStore = createStore<AuthState>({
  status: isSupabaseConfigured ? 'loading' : 'disabled',
  user: null,
  recovery: false,
  notice: null,
})

export type ActionResult = { ok: true; message?: string; needsConfirmation?: boolean } | { ok: false; error: string; code?: string }

function fail(e: AuthError | null): ActionResult {
  // Errore di rete (supabase-js: AuthRetryableFetchError / status 0)
  const code = e && (e.name === 'AuthRetryableFetchError' || e.status === 0) ? 'network' : e?.code
  if (e) console.warn('[GymForge] auth:', e.name, code ?? e.status)
  return { ok: false, error: authErrorMessage(code), code }
}

function applySession(event: string, session: Session | null) {
  const user = session?.user
  if (user) {
    authStore.update((s) => ({
      ...s,
      status: 'signed_in',
      user: { id: user.id, email: user.email ?? '' },
      recovery: s.recovery || event === 'PASSWORD_RECOVERY',
    }))
    void syncEngine.start(user.id)
  } else {
    authStore.update((s) => ({ ...s, status: 'guest', user: null, recovery: false }))
    syncEngine.stop({ clearLocal: event === 'SIGNED_OUT' })
  }
  if (event === 'PASSWORD_RECOVERY') window.location.hash = '#/account'
}

/** Avvio: recupera la sessione (anche dal ?code= di un redirect PKCE) e ascolta i cambi. */
export async function initAuth(redirect: AuthRedirect) {
  const sb = await getSupabase()
  if (!sb) return

  sb.auth.onAuthStateChange((event, session) => {
    // Le chiamate a Supabase dentro questo callback vanno rimandate (raccomandazione di supabase-js)
    setTimeout(() => applySession(event, session), 0)
  })
  // Attende lo scambio del codice PKCE (supabase-js legge ?code= dall'URL, quindi lo ripuliamo solo dopo)
  const { error } = await sb.auth.getSession()

  if (redirect.hasCode && redirect.cleanUrl) window.history.replaceState(null, '', redirect.cleanUrl)
  if (redirect.failed || (redirect.hasCode && error)) {
    authStore.update((s) => ({ ...s, notice: 'Accesso non riuscito. Riprova.' }))
    if (!window.location.hash.startsWith('#/account')) window.location.hash = '#/account'
  }
}

export async function signIn(email: string, password: string): Promise<ActionResult> {
  const input = SignInSchema.safeParse({ email, password })
  if (!input.success) return { ok: false, error: input.error.issues[0].message }
  const sb = await getSupabase()
  if (!sb) return fail(null)
  const { error } = await sb.auth.signInWithPassword(input.data)
  return error ? fail(error) : { ok: true }
}

export async function signUp(email: string, password: string): Promise<ActionResult> {
  const input = SignUpSchema.safeParse({ email, password })
  if (!input.success) return { ok: false, error: input.error.issues[0].message }
  const sb = await getSupabase()
  if (!sb) return fail(null)
  const { data, error } = await sb.auth.signUp({ ...input.data, options: { emailRedirectTo: authRedirectUrl() } })
  if (error) return fail(error)
  return data.session
    ? { ok: true }
    : { ok: true, needsConfirmation: true, message: "Ti abbiamo inviato un'email di conferma: apri il link e poi accedi." }
}

/** Reinvia l'email di conferma (stessa risposta che l'account esista o no). */
export async function resendConfirmation(email: string): Promise<ActionResult> {
  const parsed = EmailSchema.safeParse(email)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const sb = await getSupabase()
  if (!sb) return fail(null)
  const { error } = await sb.auth.resend({ type: 'signup', email: parsed.data, options: { emailRedirectTo: authRedirectUrl() } })
  if (error && (error.code?.startsWith('over_') || error.code === 'email_address_not_authorized')) return fail(error)
  return { ok: true, message: "Se l'account è in attesa di conferma, ti abbiamo inviato di nuovo l'email." }
}

export async function sendPasswordReset(email: string): Promise<ActionResult> {
  const parsed = EmailSchema.safeParse(email)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const sb = await getSupabase()
  if (!sb) return fail(null)
  const { error } = await sb.auth.resetPasswordForEmail(parsed.data, { redirectTo: authRedirectUrl() })
  if (error && error.code?.startsWith('over_')) return fail(error)
  // Stessa risposta che l'email esista o no
  return { ok: true, message: "Se l'indirizzo è registrato, riceverai un'email con il link." }
}

export async function updatePassword(password: string): Promise<ActionResult> {
  const parsed = PasswordSchema.safeParse(password)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const sb = await getSupabase()
  if (!sb) return fail(null)
  const { error } = await sb.auth.updateUser({ password: parsed.data })
  if (error) return fail(error)
  authStore.update((s) => ({ ...s, recovery: false }))
  return { ok: true, message: 'Password aggiornata.' }
}

export async function signOut(): Promise<void> {
  const sb = await getSupabase()
  if (!sb) return
  await syncEngine.flush() // invia le ultime modifiche prima di uscire
  await sb.auth.signOut()
}

export const dismissNotice = () => authStore.update((s) => ({ ...s, notice: null }))

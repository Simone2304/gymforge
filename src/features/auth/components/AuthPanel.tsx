import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { cn } from '../../../lib/cn'
import { loadAuthProviders, sendPasswordReset, signIn, signInWithGoogle, signUp, type ActionResult } from '../auth'

type Mode = 'signin' | 'signup' | 'reset'

const inputCls =
  'h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60'

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ActionResult | null>(null)
  const [googleEnabled, setGoogleEnabled] = useState(false)

  useEffect(() => {
    let alive = true
    void loadAuthProviders().then((p) => alive && setGoogleEnabled(p.google))
    return () => {
      alive = false
    }
  }, [])

  const run = async (action: () => Promise<ActionResult>) => {
    setPending(true)
    setResult(null)
    try {
      setResult(await action())
    } finally {
      setPending(false)
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pending) return
    void run(() =>
      mode === 'signin' ? signIn(email, password) : mode === 'signup' ? signUp(email, password) : sendPasswordReset(email),
    )
  }

  const switchMode = (m: Mode) => {
    setMode(m)
    setResult(null)
    setPassword('')
  }

  return (
    <Card>
      {mode !== 'reset' && (
        <div role="tablist" className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-canvas p-1">
          {(['signin', 'signup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => switchMode(m)}
              className={cn('h-9 rounded-xl text-sm transition-colors', mode === m ? 'bg-raised text-fg' : 'text-subtle hover:text-muted')}
            >
              {m === 'signin' ? 'Accedi' : 'Registrati'}
            </button>
          ))}
        </div>
      )}

      {mode === 'reset' && (
        <div className="mb-4">
          <p className="font-medium text-fg">Reimposta la password</p>
          <p className="mt-1 text-sm text-muted">Ti inviamo un link per sceglierne una nuova.</p>
        </div>
      )}

      <form onSubmit={submit} className="space-y-3" noValidate>
        <div>
          <label htmlFor="auth-email" className="mb-1.5 block text-xs text-muted">
            Email
          </label>
          <input
            id="auth-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
          />
        </div>
        {mode !== 'reset' && (
          <div>
            <label htmlFor="auth-password" className="mb-1.5 block text-xs text-muted">
              Password {mode === 'signup' && <span className="text-subtle">· almeno 8 caratteri, lettere e numeri</span>}
            </label>
            <input
              id="auth-password"
              type="password"
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              maxLength={72}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputCls}
            />
          </div>
        )}

        {result && (
          <p role={result.ok ? 'status' : 'alert'} className={cn('text-sm', result.ok ? 'text-sage' : 'text-lilac')}>
            {result.ok ? result.message : result.error}
          </p>
        )}

        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? 'Attendi…' : mode === 'signin' ? 'Accedi' : mode === 'signup' ? 'Crea account' : 'Invia link'}
        </Button>
      </form>

      {mode === 'reset' ? (
        <button type="button" onClick={() => switchMode('signin')} className="mt-4 text-sm text-muted hover:text-fg">
          ← Torna all'accesso
        </button>
      ) : (
        <>
          {googleEnabled && (
            <>
              <div className="my-5 flex items-center gap-3 text-xs text-subtle">
                <span className="h-px flex-1 bg-line" />
                oppure
                <span className="h-px flex-1 bg-line" />
              </div>
              <Button variant="soft" className="w-full" disabled={pending} onClick={() => void run(signInWithGoogle)}>
                <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                  <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.4 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z" />
                </svg>
                Continua con Google
              </Button>
            </>
          )}
          {mode === 'signin' && (
            <button type="button" onClick={() => switchMode('reset')} className="mt-4 text-sm text-muted hover:text-fg">
              Password dimenticata?
            </button>
          )}
        </>
      )}
    </Card>
  )
}

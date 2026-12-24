import { Check, Eye, EyeOff } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { cn } from '../../../lib/cn'
import { resendConfirmation, sendPasswordReset, signIn, signUp, type ActionResult } from '../auth'

type Mode = 'signin' | 'signup' | 'reset'

const inputCls =
  'h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60'

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ActionResult | null>(null)
  const [showPassword, setShowPassword] = useState(false)

  const rules = [
    { ok: password.length >= 8, label: 'Almeno 8 caratteri' },
    { ok: /[A-Za-z]/.test(password) && /\d/.test(password), label: 'Lettere e numeri' },
  ]
  // Dopo la registrazione o un "email non confermata" offriamo di reinviare il link
  const canResend = (result?.ok && result.needsConfirmation) || (result && !result.ok && result.code === 'email_not_confirmed')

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
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                maxLength={72}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-describedby={mode === 'signup' ? 'password-rules' : undefined}
                className={cn(inputCls, 'pr-11')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Nascondi password' : 'Mostra password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 grid w-11 place-items-center text-subtle hover:text-fg"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {mode === 'signup' && (
              <ul id="password-rules" className="mt-2 flex gap-4 text-xs">
                {rules.map((r) => (
                  <li key={r.label} className={cn('flex items-center gap-1', r.ok ? 'text-sage' : 'text-subtle')}>
                    <Check className={cn('size-3.5', !r.ok && 'opacity-30')} aria-hidden />
                    {r.label}
                    <span className="sr-only">{r.ok ? ' (ok)' : ' (mancante)'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {result && (
          <p role={result.ok ? 'status' : 'alert'} className={cn('text-sm', result.ok ? 'text-sage' : 'text-lilac')}>
            {result.ok ? result.message : result.error}
          </p>
        )}
        {canResend && (
          <button
            type="button"
            disabled={pending}
            onClick={() => void run(() => resendConfirmation(email))}
            className="text-sm text-sage hover:underline disabled:opacity-50"
          >
            Non hai ricevuto l'email? Inviala di nuovo
          </button>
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
        mode === 'signin' && (
          <button type="button" onClick={() => switchMode('reset')} className="mt-4 text-sm text-muted hover:text-fg">
            Password dimenticata?
          </button>
        )
      )}
    </Card>
  )
}

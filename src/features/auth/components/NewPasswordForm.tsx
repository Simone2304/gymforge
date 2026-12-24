import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/ui/Button'
import { Card } from '../../../components/ui/Card'
import { cn } from '../../../lib/cn'
import { updatePassword, type ActionResult } from '../auth'

/** Mostrato dopo il link "reimposta password". */
export function NewPasswordForm() {
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<ActionResult | null>(null)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setPending(true)
    setResult(await updatePassword(password))
    setPending(false)
  }

  return (
    <Card className="border-sage/30">
      <p className="font-medium text-fg">Scegli una nuova password</p>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <label htmlFor="new-password" className="block text-xs text-muted">
          Nuova password <span className="text-subtle">· almeno 8 caratteri, lettere e numeri</span>
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          maxLength={72}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-sm text-fg outline-none focus:border-sage/60"
        />
        {result && (
          <p role={result.ok ? 'status' : 'alert'} className={cn('text-sm', result.ok ? 'text-sage' : 'text-lilac')}>
            {result.ok ? result.message : result.error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={pending}>
          Salva password
        </Button>
      </form>
    </Card>
  )
}

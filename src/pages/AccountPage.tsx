import { CloudOff, LogOut, RefreshCw, ShieldCheck, UserRound, X } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/PageHeader'
import { authStore, dismissNotice, signOut } from '../features/auth/auth'
import { AuthPanel } from '../features/auth/components/AuthPanel'
import { NewPasswordForm } from '../features/auth/components/NewPasswordForm'
import { syncEngine, syncStatusStore } from '../features/sync'
import { SyncBadge } from '../features/sync/components/SyncBadge'

const timeFmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })

export function AccountPage() {
  const auth = authStore.use()
  const sync = syncStatusStore.use()
  const [leaving, setLeaving] = useState(false)

  return (
    <>
      <PageHeader
        eyebrow="Account"
        title="Il tuo profilo"
        description="Con un account sincronizzi palestre e schede su tutti i dispositivi."
      />

      {auth.notice && (
        <div role="alert" className="mb-4 flex items-start gap-3 rounded-2xl border border-lilac/20 bg-lilac/[0.05] p-4 text-sm text-muted">
          <span className="flex-1">{auth.notice}</span>
          <button type="button" onClick={dismissNotice} aria-label="Chiudi avviso" className="text-subtle hover:text-fg">
            <X className="size-4" />
          </button>
        </div>
      )}

      <div className="space-y-4">
        {auth.status === 'disabled' && (
          <GuestCard note="Gli account non sono configurati in questa versione dell'app." />
        )}

        {auth.status === 'loading' && <Card className="h-40 animate-pulse" aria-label="Caricamento" />}

        {auth.status === 'guest' && (
          <>
            <GuestCard note="Accedi per salvare palestre e schede nel tuo account: i dati che hai già creato verranno uniti." />
            <AuthPanel />
          </>
        )}

        {auth.status === 'signed_in' && auth.user && (
          <>
            {auth.recovery && <NewPasswordForm />}
            <Card className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-sage/15 text-sage">
                <UserRound className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-fg">{auth.user.email}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <SyncBadge />
                  {sync.at && sync.state !== 'syncing' && (
                    <span className="text-xs text-subtle">ultimo sync alle {timeFmt.format(sync.at)}</span>
                  )}
                </div>
                {sync.state === 'error' && (
                  <div className="mt-3 flex items-center gap-3 text-sm text-muted">
                    Le modifiche sono salvate sul dispositivo e verranno inviate appena possibile.
                    <Button variant="soft" className="min-h-9 shrink-0 px-3" onClick={() => void syncEngine.retry()}>
                      <RefreshCw className="size-3.5" aria-hidden />
                      Riprova
                    </Button>
                  </div>
                )}
              </div>
            </Card>

            <Card className="flex gap-3 text-sm leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-sage" aria-hidden />
              <p>
                I tuoi dati sono accessibili solo a te: ogni tabella è protetta da Row Level Security. All'uscita vengono
                rimossi da questo dispositivo.
              </p>
            </Card>

            <div className="flex justify-center pt-2">
              <Button
                variant="ghost"
                disabled={leaving}
                onClick={async () => {
                  setLeaving(true)
                  try {
                    await signOut()
                  } finally {
                    setLeaving(false)
                  }
                }}
              >
                <LogOut className="size-4" aria-hidden />
                {leaving ? 'Esco…' : 'Esci'}
              </Button>
            </div>
          </>
        )}
      </div>
    </>
  )
}

function GuestCard({ note }: { note: string }) {
  return (
    <Card className="flex items-start gap-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-raised text-muted">
        <UserRound className="size-5" strokeWidth={1.75} aria-hidden />
      </span>
      <div>
        <p className="font-medium text-fg">Stai usando GymForge come ospite</p>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
          <CloudOff className="size-4 shrink-0" aria-hidden />I dati restano salvati su questo dispositivo.
        </p>
        <p className="mt-3 text-xs leading-relaxed text-subtle">{note}</p>
      </div>
    </Card>
  )
}

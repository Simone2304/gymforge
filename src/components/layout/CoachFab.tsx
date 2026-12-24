import { MessageCircle, X } from 'lucide-react'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { authStore } from '../../features/auth/auth'

const CoachChat = lazy(() => import('../../features/coach/CoachChat'))

/** Bottone flottante + chat con l'AI Coach (via Edge Function, solo utenti loggati). */
export function CoachFab() {
  const [open, setOpen] = useState(false)
  const auth = authStore.use()

  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="coach-panel"
        aria-label={open ? 'Chiudi AI Coach' : 'Apri AI Coach'}
        className="fixed right-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 grid size-14 place-items-center rounded-full bg-sage text-sage-ink shadow-lg shadow-black/40 transition-transform hover:scale-105 active:scale-95 md:right-8 md:bottom-8"
      >
        {open ? <X className="size-6" aria-hidden /> : <MessageCircle className="size-6" aria-hidden />}
      </button>

      {open && (
        <div
          id="coach-panel"
          role="dialog"
          aria-label="AI Coach"
          className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top))] bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-40 flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-raised shadow-2xl shadow-black/50 md:inset-x-auto md:top-auto md:right-8 md:bottom-26 md:h-[34rem] md:w-96"
        >
          {auth.status === 'signed_in' ? (
            <Suspense fallback={<div className="m-4 h-24 animate-pulse rounded-2xl bg-surface" />}>
              <CoachChat />
            </Suspense>
          ) : (
            <div className="p-5">
              <p className="text-xs font-medium tracking-wide text-lilac uppercase">AI Coach</p>
              <p className="mt-2 text-sm leading-relaxed text-fg">
                Chiedi sostituzioni, consigli su serie e ripetizioni o un'alternativa se la macchina è occupata.
              </p>
              <p className="mt-3 text-sm text-muted">
                {auth.status === 'disabled' ? (
                  'Non disponibile in questa versione.'
                ) : (
                  <>
                    <Link to="/account" onClick={() => setOpen(false)} className="text-sage hover:underline">
                      Accedi
                    </Link>{' '}
                    per usarlo: è gratuito.
                  </>
                )}
              </p>
            </div>
          )}
        </div>
      )}
    </>
  )
}

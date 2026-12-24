import { ChevronRight, TrendingUp } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { ProgressHistory } from '../features/progress/components/ProgressHistory'
import { TrendChart } from '../features/progress/components/TrendChart'
import { logsStore } from '../features/progress/logStore'
import { exerciseStatus, formatSet, loggedExercises, logMode, sessions, trend } from '../features/progress/logs'
import { authStore } from '../features/auth/auth'

const dateFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })

export function ProgressPage() {
  const logs = logsStore.use()
  const signedIn = authStore.use().status === 'signed_in'
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<{ exerciseId: string; name: string } | null>(null)
  const exercises = loggedExercises(logs)
  const q = query.trim().toLowerCase()
  const shown = q ? exercises.filter((e) => e.name.toLowerCase().includes(q)) : exercises

  return (
    <>
      <PageHeader
        eyebrow="Progressi"
        title="I tuoi miglioramenti"
        description={
          signedIn
            ? 'Carichi e ripetizioni registrati, sincronizzati sul tuo account.'
            : 'Carichi e ripetizioni registrati su questo dispositivo. Accedi per non perderli.'
        }
      />

      {exercises.length === 0 ? (
        <EmptyState
          icon={TrendingUp}
          title="Ancora nessuna serie registrata"
          description="Apri una scheda salvata e tocca “Registra” sotto un esercizio: carico e ripetizioni finiscono qui."
        >
          <Link to="/schede" className="text-sm font-medium text-sage hover:underline">
            Vai alle schede
          </Link>
        </EmptyState>
      ) : (
        <>
          {exercises.length > 6 && (
            <div className="mb-3">
              <label htmlFor="progress-search" className="sr-only">
                Cerca esercizio
              </label>
              <input
                id="progress-search"
                type="search"
                value={query}
                maxLength={60}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cerca esercizio…"
                className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm outline-none placeholder:text-subtle focus:border-sage/60"
              />
            </div>
          )}
          <ul className="space-y-2.5">
            {shown.map((e) => {
              const mode = logMode(e.exerciseId)
              const list = sessions(logs, e.exerciseId)
              const { today, previousBest } = exerciseStatus(logs, e.exerciseId)
              const t = trend(list, 12)
              const last = today ? today.sets.at(-1) : previousBest
              return (
                <li key={e.exerciseId}>
                  <button
                    type="button"
                    onClick={() => setOpen({ exerciseId: e.exerciseId, name: e.name })}
                    className="group flex w-full items-center gap-3 rounded-2xl border border-line/70 bg-surface p-4 text-left transition-colors hover:bg-raised"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-fg">{e.name}</span>
                      <span className="mt-0.5 block truncate text-xs text-subtle">
                        {last ? <span className="text-muted tabular-nums">{formatSet(last, mode)}</span> : null} · {dateFmt.format(e.lastAt)} ·{' '}
                        {list.length} {list.length === 1 ? 'sessione' : 'sessioni'}
                      </span>
                    </span>
                    <TrendChart metric={t.metric} points={t.points} compact />
                    <ChevronRight className="size-4 shrink-0 text-subtle group-hover:text-sage" aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {open && <ProgressHistory exerciseId={open.exerciseId} name={open.name} onClose={() => setOpen(null)} />}
    </>
  )
}

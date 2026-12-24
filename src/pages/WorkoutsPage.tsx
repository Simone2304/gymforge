import { ChevronRight, ClipboardList, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { LEVEL_LABELS } from '../features/workout/labels'
import { workoutsStore } from '../features/workout/workoutStore'

const dateFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })

export function WorkoutsPage() {
  const workouts = workoutsStore.use()

  return (
    <>
      <PageHeader eyebrow="Storico" title="Le tue schede" description="Le schede che hai generato, creato e salvato." />
      <Link
        to="/schede/nuova"
        className="mb-4 flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-line text-sm text-muted transition-colors hover:border-sage/50 hover:text-sage"
      >
        <Plus className="size-4" aria-hidden />
        Crea una scheda a mano
      </Link>
      {workouts.length === 0 ? (
        <EmptyState icon={ClipboardList} title="Ancora nessuna scheda" description="Quando ne salverai una, la ritroverai qui.">
          <Link to="/genera" className="text-sm font-medium text-sage hover:underline">
            Vai al generatore
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-2.5">
          {workouts.map((w) => (
            <li key={w.id}>
              <Link
                to={`/schede/${encodeURIComponent(w.id)}`}
                className="group flex items-center gap-4 rounded-2xl border border-line/70 bg-surface p-4 transition-colors hover:bg-raised"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-fg">{w.title}</p>
                  <p className="mt-0.5 truncate text-xs text-subtle">
                    {dateFmt.format(w.createdAt)} · {w.days.length} {w.days.length === 1 ? 'giorno' : 'giorni'} ·{' '}
                    {w.params ? LEVEL_LABELS[w.params.level] : 'Manuale'} · {w.gymName}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-subtle group-hover:text-sage" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

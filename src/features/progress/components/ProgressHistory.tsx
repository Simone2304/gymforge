import { Trash2 } from 'lucide-react'
import { Sheet } from '../../../components/ui/Sheet'
import { syncEngine } from '../../sync'
import { logsStore } from '../logStore'
import { bestSet, formatSet, logMode, sessions, trend } from '../logs'
import { TrendChart } from './TrendChart'

const dayFmt = new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit' })

/** Storico di un esercizio: grafico dell'andamento + elenco cronologico delle serie. */
export function ProgressHistory({ exerciseId, name, onClose }: { exerciseId: string; name: string; onClose: () => void }) {
  const logs = logsStore.use()
  const mode = logMode(exerciseId)
  const list = sessions(logs, exerciseId)
  const t = trend(list)
  const best = bestSet(list.flatMap((s) => s.sets))

  return (
    <Sheet
      eyebrow="Progressi"
      title={name}
      subtitle={list.length ? `${list.length} ${list.length === 1 ? 'sessione' : 'sessioni'} · record ${best ? formatSet(best, mode) : '—'}` : undefined}
      onClose={onClose}
    >
      {list.length === 0 ? (
        <p className="py-6 text-center text-sm text-subtle">Nessuna serie registrata per questo esercizio.</p>
      ) : (
        <div className="space-y-4">
          <TrendChart metric={t.metric} points={t.points} />
          <ol className="space-y-3">
            {list.map((s) => (
              <li key={s.day} className="rounded-2xl border border-line/70 p-3.5">
                <p className="mb-2 text-xs font-medium text-muted first-letter:uppercase">{dayFmt.format(s.at)}</p>
                <ul className="space-y-1.5">
                  {s.sets.map((l, i) => (
                    <li key={l.id} className="flex items-start gap-3 text-sm">
                      <span className="w-5 shrink-0 text-xs text-subtle tabular-nums">{i + 1}.</span>
                      <span className="min-w-0 flex-1">
                        <span className="font-medium text-fg tabular-nums">{formatSet(l, mode)}</span>
                        <span className="ml-2 text-xs text-subtle">{timeFmt.format(l.performedAt)}</span>
                        {l.note && <span className="block text-xs break-words text-muted">{l.note}</span>}
                      </span>
                      <button
                        type="button"
                        aria-label={`Elimina la serie ${formatSet(l, mode)}`}
                        onClick={() => window.confirm('Eliminare questa serie?') && syncEngine.deleteLog(l.id)}
                        className="-my-1 grid size-8 shrink-0 place-items-center rounded-full text-subtle hover:bg-surface hover:text-lilac"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      )}
    </Sheet>
  )
}

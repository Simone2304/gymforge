import { Check, Plus, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { MUSCLE_GROUPS, MUSCLE_LABELS, type MuscleGroup } from '../../../data/catalog'
import type { AvailableExercise } from '../../../data/exercises'
import { cn } from '../../../lib/cn'
import { pickerPool } from '../manual'

const MUSCLES = MUSCLE_GROUPS.filter((m) => m !== 'full_body')

/** Selettore di esercizi (finestra modale): resta aperto per aggiungerne più di uno. */
export function ExercisePicker({
  gymEquipmentIds,
  alreadyIn,
  onAdd,
  onClose,
}: {
  gymEquipmentIds: readonly string[]
  alreadyIn: ReadonlySet<string>
  onAdd: (ex: AvailableExercise) => void
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [scope, setScope] = useState<'gym' | 'catalog'>(gymEquipmentIds.length > 0 ? 'gym' : 'catalog')
  const [query, setQuery] = useState('')
  const [muscle, setMuscle] = useState<MuscleGroup | null>(null)

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => {
      if (d?.open) d.close()
    }
  }, [])

  const pool = useMemo(() => pickerPool(scope, gymEquipmentIds), [scope, gymEquipmentIds])
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    return pool.filter(
      (e) =>
        (!muscle || e.primary.includes(muscle)) &&
        (!q || e.name.toLowerCase().includes(q) || e.primary.some((m) => MUSCLE_LABELS[m].toLowerCase().includes(q))),
    )
  }, [pool, query, muscle])

  return (
    <dialog
      ref={ref}
      // Esc: chiusura gestita da noi (l'evento "close" arriva anche dalla pulizia dell'effetto)
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="picker-title"
      className="m-0 mt-auto h-[88dvh] w-full max-w-none rounded-t-[var(--radius-card)] border border-line bg-raised p-0 text-fg shadow-2xl backdrop:bg-black/60 md:m-auto md:h-[min(40rem,85dvh)] md:max-w-lg md:rounded-[var(--radius-card)]"
    >
      <div className="flex h-full flex-col">
        <div className="space-y-3 border-b border-line/70 p-4">
          <div className="flex items-center justify-between">
            <h2 id="picker-title" className="font-semibold">
              Aggiungi esercizi
            </h2>
            <button type="button" onClick={onClose} aria-label="Chiudi" className="grid size-9 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg">
              <X className="size-4" />
            </button>
          </div>

          <div role="radiogroup" aria-label="Da dove" className="grid grid-cols-2 gap-1 rounded-xl bg-canvas p-1">
            {(['gym', 'catalog'] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={scope === s}
                onClick={() => setScope(s)}
                className={cn('h-8 rounded-lg text-xs transition-colors', scope === s ? 'bg-raised text-fg' : 'text-subtle hover:text-muted')}
              >
                {s === 'gym' ? 'La mia palestra' : 'Catalogo completo'}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" aria-hidden />
            <label htmlFor="picker-search" className="sr-only">
              Cerca esercizio
            </label>
            <input
              id="picker-search"
              type="search"
              value={query}
              maxLength={60}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cerca per nome o muscolo…"
              className="h-10 w-full rounded-xl border border-line bg-canvas pr-3 pl-9 text-sm outline-none placeholder:text-subtle focus:border-sage/60"
            />
          </div>

          <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none]">
            <div className="flex w-max gap-1.5">
              {[null, ...MUSCLES].map((m) => (
                <button
                  key={m ?? 'all'}
                  type="button"
                  aria-pressed={muscle === m}
                  onClick={() => setMuscle(m)}
                  className={cn(
                    'h-8 rounded-full border px-3 text-xs whitespace-nowrap transition-colors',
                    muscle === m ? 'border-sage/60 bg-sage/15 text-sage' : 'border-line text-muted hover:text-fg',
                  )}
                >
                  {m ? MUSCLE_LABELS[m] : 'Tutti'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <ul className="flex-1 space-y-1.5 overflow-y-auto p-3" aria-live="polite">
          {results.length === 0 && (
            <li className="p-6 text-center text-sm text-subtle">
              {scope === 'gym' && pool.length === 0
                ? 'Nessun esercizio con gli attrezzi della palestra: prova il catalogo completo.'
                : 'Nessun esercizio trovato.'}
            </li>
          )}
          {results.map((ex) => {
            const added = alreadyIn.has(ex.id)
            return (
              <li key={ex.id}>
                <button
                  type="button"
                  onClick={() => onAdd(ex)}
                  disabled={added}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface disabled:opacity-60"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{ex.name}</span>
                    <span className="block truncate text-xs text-subtle">{ex.primary.map((m) => MUSCLE_LABELS[m]).join(', ')}</span>
                  </span>
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full',
                      added ? 'bg-sage/15 text-sage' : 'border border-line text-muted',
                    )}
                    aria-label={added ? 'Già aggiunto' : 'Aggiungi'}
                  >
                    {added ? <Check className="size-4" /> : <Plus className="size-4" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="border-t border-line/70 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
          <button type="button" onClick={onClose} className="h-11 w-full rounded-xl bg-sage text-sm font-medium text-sage-ink hover:bg-sage-strong">
            Fatto
          </button>
        </div>
      </div>
    </dialog>
  )
}

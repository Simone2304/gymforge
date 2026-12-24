import { Check, History, NotebookPen, Plus } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { cn } from '../../../lib/cn'
import { cleanTextInput } from '../../workout/textInput'
import type { WorkoutExercise } from '../../workout/schema'
import { addLog, logsStore } from '../logStore'
import { exerciseStatus, formatSet, logMode, MAX_REPS, MAX_SECONDS, NOTE_MAX, parseCount, parseWeight, type LogMode } from '../logs'
import { ProgressHistory } from './ProgressHistory'

const dateFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })
const kgStr = (n: number | undefined) => (n === undefined ? '' : String(n).replace('.', ','))

const FIELDS: Record<LogMode, { main: string; mainUnit: string; kg: string }> = {
  weight: { main: 'Ripetizioni', mainUnit: 'rep', kg: 'Carico (kg)' },
  bodyweight: { main: 'Ripetizioni', mainUnit: 'rep', kg: 'Zavorra (kg)' },
  timed: { main: 'Secondi', mainUnit: 's', kg: 'Zavorra (kg)' },
}

/**
 * Registrazione veloce delle serie, sotto ogni esercizio della scheda:
 * "Ultima volta" sempre visibile, form compatto precompilato con l'ultima serie.
 */
export function ExerciseLogger({ exercise, workoutId }: { exercise: WorkoutExercise; workoutId: string }) {
  const logs = logsStore.use()
  const mode = logMode(exercise.exerciseId)
  const { today, previous, previousBest } = exerciseStatus(logs, exercise.exerciseId)
  const [open, setOpen] = useState(false)
  const [history, setHistory] = useState(false)

  return (
    <div className="mt-3 border-t border-line/60 pt-3">
      <div className="flex items-center gap-2 text-xs">
        <p className="min-w-0 flex-1 truncate text-muted">
          {previousBest && previous ? (
            <>
              Ultima volta <span className="text-subtle">· {dateFmt.format(previous.at)}</span>:{' '}
              <span className="font-medium text-fg tabular-nums">{formatSet(previousBest, mode)}</span>
            </>
          ) : (
            <span className="text-subtle">Nessuna registrazione precedente</span>
          )}
        </p>
        {(previous || today) && (
          <button
            type="button"
            onClick={() => setHistory(true)}
            className="-my-1 flex shrink-0 items-center gap-1 rounded-full px-2 py-1 text-subtle hover:bg-raised hover:text-fg"
          >
            <History className="size-3.5" aria-hidden />
            Storico
          </button>
        )}
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="-my-1 flex shrink-0 items-center gap-1 rounded-full border border-sage/30 px-2.5 py-1 text-sage hover:bg-sage/10"
          >
            <Plus className="size-3.5" aria-hidden />
            Registra
          </button>
        )}
      </div>

      {today && (
        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="text-subtle">Oggi:</span>
          {today.sets.map((l) => (
            <span key={l.id} className="rounded-full bg-sage/10 px-2 py-0.5 text-sage tabular-nums">
              {formatSet(l, mode)}
            </span>
          ))}
        </p>
      )}

      {open && (
        <LogForm
          exercise={exercise}
          workoutId={workoutId}
          mode={mode}
          initial={today?.sets.at(-1) ?? previousBest}
          onDone={() => setOpen(false)}
        />
      )}

      {history && <ProgressHistory exerciseId={exercise.exerciseId} name={exercise.name} onClose={() => setHistory(false)} />}
    </div>
  )
}

function LogForm({
  exercise,
  workoutId,
  mode,
  initial,
  onDone,
}: {
  exercise: WorkoutExercise
  workoutId: string
  mode: LogMode
  initial?: { weightKg?: number; reps?: number; seconds?: number }
  onDone: () => void
}) {
  const id = useId()
  const f = FIELDS[mode]
  const [kg, setKg] = useState(kgStr(initial?.weightKg))
  const [main, setMain] = useState(String((mode === 'timed' ? initial?.seconds : initial?.reps) ?? ''))
  const [note, setNote] = useState('')
  const [showNote, setShowNote] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const save = () => {
    const weightKg = parseWeight(kg)
    const count = parseCount(main, mode === 'timed' ? MAX_SECONDS : MAX_REPS)
    if (weightKg === null) return setError('Carico non valido (es. 62,5).')
    if (count === null || count === undefined) return setError(mode === 'timed' ? 'Inserisci i secondi.' : 'Inserisci le ripetizioni.')
    const log = addLog({
      exerciseId: exercise.exerciseId,
      exerciseName: exercise.name,
      workoutId,
      ...(weightKg !== undefined ? { weightKg } : {}),
      ...(mode === 'timed' ? { seconds: count } : { reps: count }),
      ...(note.trim() ? { note: note.trim() } : {}),
    })
    if (!log) return setError('Dati non validi.')
    setError(null)
    setSaved(true)
    setNote('')
    setShowNote(false)
  }

  const inputCls =
    'h-11 w-full rounded-xl border border-line bg-canvas px-3 text-center text-base font-medium tabular-nums outline-none focus:border-sage/60'

  return (
    <form
      className="mt-3 rounded-2xl bg-raised/60 p-3"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div className={cn('grid gap-2', mode === 'weight' ? 'grid-cols-2' : 'grid-cols-[1fr_0.8fr]')}>
        {mode === 'weight' && (
          <Field id={`${id}-kg`} label={f.kg}>
            <input id={`${id}-kg`} inputMode="decimal" autoComplete="off" value={kg} maxLength={7} placeholder="0" onChange={(e) => setKg(e.target.value.replace(/[^\d.,]/g, ''))} className={inputCls} />
          </Field>
        )}
        <Field id={`${id}-main`} label={f.main}>
          <input
            id={`${id}-main`}
            inputMode="numeric"
            autoComplete="off"
            value={main}
            maxLength={4}
            placeholder={mode === 'timed' ? '30' : '10'}
            onChange={(e) => setMain(e.target.value.replace(/\D/g, ''))}
            className={inputCls}
          />
        </Field>
        {mode !== 'weight' && (
          <Field id={`${id}-kg`} label={`${f.kg} · opz.`}>
            <input id={`${id}-kg`} inputMode="decimal" autoComplete="off" value={kg} maxLength={7} placeholder="—" onChange={(e) => setKg(e.target.value.replace(/[^\d.,]/g, ''))} className={inputCls} />
          </Field>
        )}
      </div>

      {showNote ? (
        <div className="mt-2">
          <label htmlFor={`${id}-note`} className="sr-only">
            Nota
          </label>
          <input
            id={`${id}-note`}
            value={note}
            maxLength={NOTE_MAX}
            placeholder="Nota (es. ultima serie a cedimento)"
            onChange={(e) => setNote(cleanTextInput(e.target.value, NOTE_MAX))}
            className="h-10 w-full rounded-xl border border-line bg-canvas px-3 text-sm outline-none placeholder:text-subtle focus:border-sage/60"
          />
        </div>
      ) : (
        <button type="button" onClick={() => setShowNote(true)} className="mt-2 flex items-center gap-1.5 text-xs text-subtle hover:text-muted">
          <NotebookPen className="size-3.5" aria-hidden />
          Aggiungi una nota
        </button>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-lilac">
          {error}
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button type="submit" className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sage text-sm font-medium text-sage-ink hover:bg-sage-strong">
          {saved ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          {saved ? 'Salvata · altra serie' : 'Salva serie'}
        </button>
        <button type="button" onClick={onDone} className="h-11 rounded-xl px-4 text-sm text-muted hover:bg-surface hover:text-fg">
          Chiudi
        </button>
      </div>
      <p aria-live="polite" className="sr-only">
        {saved ? 'Serie salvata' : ''}
      </p>
    </form>
  )
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] text-subtle">
        {label}
      </label>
      {children}
    </div>
  )
}

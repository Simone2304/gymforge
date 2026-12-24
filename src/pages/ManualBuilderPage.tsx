import { ArrowDown, ArrowLeft, ArrowUp, Minus, Plus, Save, Trash2, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { PageHeader } from '../components/ui/PageHeader'
import { activeGym } from '../features/gym/gymState'
import { useGymState } from '../features/gym/gymStore'
import { ExercisePicker } from '../features/workout/components/ExercisePicker'
import {
  buildManualWorkout,
  DEFAULT_MANUAL_TITLE,
  draftFromWorkout,
  emptyDraft,
  exerciseFromAvailable,
  MAX_DAY_EXERCISES,
  MAX_DAYS,
  moveItem,
  newDay,
  removeAt,
  REST_OPTIONS,
  type Draft,
} from '../features/workout/manual'
import type { WorkoutExercise } from '../features/workout/schema'
import { cleanTextInput } from '../features/workout/textInput'
import { saveWorkout } from '../features/workout/workoutState'
import { workoutsStore } from '../features/workout/workoutStore'
import { cn } from '../lib/cn'

const inputCls =
  'w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60'

const formatRest = (s: number) => (s === 0 ? 'nessuno' : s < 60 ? `${s}s` : s % 60 ? `${Math.floor(s / 60)}′${s % 60}″` : `${s / 60}′`)

/** Creazione (e modifica) di una scheda a mano, senza AI. */
export function ManualBuilderPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const gym = activeGym(useGymState())
  const existing = workoutsStore.use().find((w) => w.id === id)
  const editing = Boolean(id && existing)

  const [draft, setDraft] = useState<Draft>(() => (existing ? draftFromWorkout(existing) : emptyDraft()))
  const [dayIdx, setDayIdx] = useState(0)
  const [picking, setPicking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const day = draft.days[Math.min(dayIdx, draft.days.length - 1)]
  const totalExercises = draft.days.reduce((n, d) => n + d.exercises.length, 0)

  const updateDay = (fn: (exs: WorkoutExercise[]) => WorkoutExercise[]) =>
    setDraft((d) => ({ ...d, days: d.days.map((x) => (x.key === day.key ? { ...x, exercises: fn(x.exercises) } : x)) }))
  const updateExercise = (i: number, patch: Partial<WorkoutExercise>) =>
    updateDay((exs) => exs.map((e, j) => (j === i ? { ...e, ...patch } : e)))

  const addDay = () => {
    if (draft.days.length >= MAX_DAYS) return
    setDraft((d) => ({ ...d, days: [...d.days, newDay(d.days.length)] }))
    setDayIdx(draft.days.length)
  }
  const removeDay = () => {
    if (draft.days.length <= 1) return
    if (day.exercises.length > 0 && !window.confirm(`Eliminare "${day.name}" e i suoi esercizi?`)) return
    setDraft((d) => ({ ...d, days: d.days.filter((x) => x.key !== day.key) }))
    setDayIdx((i) => Math.max(0, i - 1))
  }

  const save = () => {
    const r = buildManualWorkout(draft, gym, existing)
    if (!r.ok) {
      setError(r.error)
      return
    }
    workoutsStore.update((list) => saveWorkout(list, r.workout))
    navigate(`/schede/${encodeURIComponent(r.workout.id)}`, { replace: true })
  }

  if (id && !existing) {
    return (
      <p className="text-sm text-muted">
        Scheda non trovata.{' '}
        <Link to="/schede" className="text-sage hover:underline">
          Torna alle schede
        </Link>
      </p>
    )
  }

  return (
    <>
      <Link to={editing ? `/schede/${encodeURIComponent(id!)}` : '/'} className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden />
        {editing ? 'Scheda' : 'Home'}
      </Link>
      <PageHeader
        eyebrow={editing ? 'Modifica' : 'Creazione manuale'}
        title={editing ? 'Modifica la scheda' : 'Crea la tua scheda'}
        description="Scegli tu esercizi, serie, ripetizioni e recupero."
      />

      <div className="space-y-5">
        <div className="space-y-3">
          <div>
            <label htmlFor="manual-title" className="mb-1.5 block text-xs font-medium text-muted">
              Nome della scheda
            </label>
            <input
              id="manual-title"
              value={draft.title}
              maxLength={80}
              placeholder={DEFAULT_MANUAL_TITLE}
              onChange={(e) => setDraft((d) => ({ ...d, title: cleanTextInput(e.target.value, 80) }))}
              className={cn(inputCls, 'h-11')}
            />
          </div>
          <div>
            <label htmlFor="manual-notes" className="mb-1.5 block text-xs font-medium text-muted">
              Nota <span className="text-subtle">· facoltativa</span>
            </label>
            <textarea
              id="manual-notes"
              rows={2}
              value={draft.notes}
              maxLength={500}
              placeholder="Es. obiettivo, come progredire, a cosa fare attenzione…"
              onChange={(e) => setDraft((d) => ({ ...d, notes: cleanTextInput(e.target.value, 500, true) }))}
              className={cn(inputCls, 'resize-y py-2.5')}
            />
          </div>
        </div>

        {/* Giorni */}
        <div>
          <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
            <div role="tablist" aria-label="Giorni" className="flex w-max gap-2">
              {draft.days.map((d, i) => (
                <button
                  key={d.key}
                  type="button"
                  role="tab"
                  aria-selected={i === dayIdx}
                  onClick={() => setDayIdx(i)}
                  className={cn(
                    'h-9 rounded-full border px-4 text-sm whitespace-nowrap transition-colors',
                    i === dayIdx ? 'border-sage/60 bg-sage/15 text-sage' : 'border-line text-muted hover:text-fg',
                  )}
                >
                  {d.name || `Giorno ${i + 1}`}
                  <span className="ml-1.5 text-xs opacity-70">{d.exercises.length}</span>
                </button>
              ))}
              {draft.days.length < MAX_DAYS && (
                <button
                  type="button"
                  onClick={addDay}
                  className="flex h-9 items-center gap-1 rounded-full border border-dashed border-line px-3.5 text-sm text-muted hover:border-sage/50 hover:text-sage"
                >
                  <Plus className="size-3.5" aria-hidden />
                  Giorno
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="day-name" className="mb-1.5 block text-xs text-muted">
                Nome del giorno
              </label>
              <input
                id="day-name"
                value={day.name}
                maxLength={40}
                onChange={(e) => {
                  const name = cleanTextInput(e.target.value, 40)
                  setDraft((d) => ({ ...d, days: d.days.map((x) => (x.key === day.key ? { ...x, name } : x)) }))
                }}
                className={cn(inputCls, 'h-10')}
              />
            </div>
            {draft.days.length > 1 && (
              <button
                type="button"
                onClick={removeDay}
                aria-label={`Elimina ${day.name}`}
                className="grid size-10 place-items-center rounded-xl border border-line text-subtle hover:border-lilac/40 hover:text-lilac"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>
        </div>

        {/* Esercizi del giorno */}
        <ol className="space-y-2.5">
          {day.exercises.map((ex, i) => (
            <li key={`${ex.exerciseId}-${i}`} className="rounded-2xl border border-line/70 bg-surface p-3.5">
              <div className="flex items-start gap-3">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-raised text-xs font-medium text-muted">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="leading-snug font-medium text-fg">{ex.name}</p>
                  <p className="mt-0.5 truncate text-xs text-subtle">{ex.equipment}</p>
                </div>
                <div className="flex shrink-0 gap-0.5">
                  <IconButton label="Sposta su" disabled={i === 0} onClick={() => updateDay((exs) => moveItem(exs, i, i - 1))}>
                    <ArrowUp className="size-4" />
                  </IconButton>
                  <IconButton
                    label="Sposta giù"
                    disabled={i === day.exercises.length - 1}
                    onClick={() => updateDay((exs) => moveItem(exs, i, i + 1))}
                  >
                    <ArrowDown className="size-4" />
                  </IconButton>
                  <IconButton label={`Rimuovi ${ex.name}`} onClick={() => updateDay((exs) => removeAt(exs, i))}>
                    <X className="size-4" />
                  </IconButton>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div>
                  <span className="mb-1 block text-[11px] text-subtle" id={`sets-${i}`}>
                    Serie
                  </span>
                  <div className="flex h-10 items-center justify-between rounded-xl border border-line bg-canvas" role="group" aria-labelledby={`sets-${i}`}>
                    <button
                      type="button"
                      aria-label="Una serie in meno"
                      disabled={ex.sets <= 1}
                      onClick={() => updateExercise(i, { sets: ex.sets - 1 })}
                      className="grid h-full w-8 place-items-center text-muted disabled:opacity-30"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="text-sm font-medium tabular-nums">{ex.sets}</span>
                    <button
                      type="button"
                      aria-label="Una serie in più"
                      disabled={ex.sets >= 10}
                      onClick={() => updateExercise(i, { sets: ex.sets + 1 })}
                      className="grid h-full w-8 place-items-center text-muted disabled:opacity-30"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>
                <div>
                  <label htmlFor={`reps-${i}`} className="mb-1 block text-[11px] text-subtle">
                    Ripetizioni
                  </label>
                  <input
                    id={`reps-${i}`}
                    value={ex.reps}
                    maxLength={20}
                    placeholder="8-12"
                    onChange={(e) => updateExercise(i, { reps: cleanTextInput(e.target.value, 20) })}
                    className="h-10 w-full rounded-xl border border-line bg-canvas px-2.5 text-center text-sm tabular-nums outline-none focus:border-sage/60"
                  />
                </div>
                <div>
                  <label htmlFor={`rest-${i}`} className="mb-1 block text-[11px] text-subtle">
                    Recupero
                  </label>
                  <select
                    id={`rest-${i}`}
                    value={ex.restSec}
                    onChange={(e) => updateExercise(i, { restSec: Number(e.target.value) })}
                    className="h-10 w-full rounded-xl border border-line bg-canvas px-2 text-sm outline-none focus:border-sage/60"
                  >
                    {[...new Set([...REST_OPTIONS, ex.restSec])]
                      .sort((a, b) => a - b)
                      .map((s) => (
                        <option key={s} value={s}>
                          {formatRest(s)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </li>
          ))}
        </ol>

        {day.exercises.length < MAX_DAY_EXERCISES ? (
          <button
            type="button"
            onClick={() => setPicking(true)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-line text-sm text-muted transition-colors hover:border-sage/50 hover:text-sage"
          >
            <Plus className="size-4" aria-hidden />
            Aggiungi esercizio{day.exercises.length === 0 ? ` a ${day.name || 'questo giorno'}` : ''}
          </button>
        ) : (
          <p className="text-center text-xs text-subtle">Massimo {MAX_DAY_EXERCISES} esercizi per giorno.</p>
        )}

        {error && (
          <p role="alert" className="text-sm text-lilac">
            {error}
          </p>
        )}

        <Button className="w-full" onClick={save} disabled={totalExercises === 0}>
          <Save className="size-4" aria-hidden />
          {editing ? 'Salva modifiche' : 'Salva scheda'}
        </Button>
        {!editing && gym.equipmentIds.length > 0 && (
          <p className="text-center text-xs text-subtle">Verrà salvata per la palestra "{gym.name}".</p>
        )}
      </div>

      {picking && (
        <ExercisePicker
          gymEquipmentIds={gym.equipmentIds}
          alreadyIn={new Set(day.exercises.map((e) => e.exerciseId))}
          onAdd={(ex) => {
            setError(null)
            updateDay((exs) => (exs.length >= MAX_DAY_EXERCISES ? exs : [...exs, exerciseFromAvailable(ex)]))
          }}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  )
}

function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-full text-subtle transition-colors hover:bg-raised hover:text-fg disabled:opacity-25 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

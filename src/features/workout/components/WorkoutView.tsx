import { Clock, Lightbulb, Repeat, Timer } from 'lucide-react'
import { ExerciseLogger } from '../../progress/components/ExerciseLogger'
import { ExerciseGuideButton } from './ExerciseGuide'
import { useState } from 'react'
import { MUSCLE_LABELS } from '../../../data/catalog'
import { cn } from '../../../lib/cn'
import { GOAL_LABELS, LEVEL_LABELS, SPLIT_LABELS } from '../labels'
import type { Workout } from '../schema'

const formatRest = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}′${s % 60 ? `${s % 60}″` : ''}` : `${s}″`)

/** Visualizzazione di una scheda: solo testo renderizzato da React, nessun HTML grezzo. */
/**
 * onRest: se presente, il recupero di ogni esercizio diventa un tasto che avvia il timer.
 * tracking: mostra "Ultima volta" e la registrazione delle serie (solo schede salvate).
 */
export function WorkoutView({ workout, onRest, tracking = false }: { workout: Workout; onRest?: (sec: number) => void; tracking?: boolean }) {
  const [dayIdx, setDayIdx] = useState(0)
  const day = workout.days[Math.min(dayIdx, workout.days.length - 1)]
  const { params } = workout

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-xl font-semibold tracking-tight text-fg">{workout.title}</h2>
        <p className="mt-1 text-sm text-muted">
          {params
            ? `${SPLIT_LABELS[params.split]} · ${LEVEL_LABELS[params.level]} · ${GOAL_LABELS[params.goal]} · ${workout.gymName}`
            : `Scheda personalizzata · ${workout.gymName}`}
        </p>
        {workout.notes && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-muted">{workout.notes}</p>}
      </div>

      {workout.days.length > 1 && (
        <div role="tablist" aria-label="Giorni" className="-mx-5 mb-4 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
          <div className="flex w-max gap-2">
            {workout.days.map((d, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === dayIdx}
                onClick={() => setDayIdx(i)}
                className={cn(
                  'h-9 rounded-full border px-4 text-sm whitespace-nowrap transition-colors',
                  i === dayIdx ? 'border-sage/60 bg-sage/15 text-sage' : 'border-line text-muted hover:text-fg',
                )}
              >
                {d.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div role="tabpanel" aria-label={day.name}>
        <div className="mb-3 flex items-center justify-between gap-3 text-xs text-subtle">
          <span className="truncate">{day.focus.map((m) => MUSCLE_LABELS[m]).join(' · ')}</span>
          <span className="flex shrink-0 items-center gap-1">
            <Clock className="size-3.5" aria-hidden />~{day.estimatedMin} min
          </span>
        </div>

        <ol className="space-y-2.5">
          {day.exercises.map((ex, i) => (
            <li key={`${ex.exerciseId}-${i}`} className="flex gap-3.5 rounded-2xl border border-line/70 bg-surface p-4">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-raised text-xs font-medium text-muted">
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="leading-snug font-medium text-fg">{ex.name}</p>
                <p className="mt-0.5 truncate text-xs text-subtle">{ex.equipment}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                  <span className="flex items-center gap-1.5 text-sage">
                    <Repeat className="size-3.5" aria-hidden />
                    <span>
                      {ex.sets} × {ex.reps}
                    </span>
                  </span>
                  {onRest ? (
                    <button
                      type="button"
                      onClick={() => onRest(ex.restSec)}
                      aria-label={`Avvia recupero di ${formatRest(ex.restSec)}`}
                      className="-my-1 flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-muted transition-colors hover:border-sage/40 hover:text-sage"
                    >
                      <Timer className="size-3.5" aria-hidden />
                      {formatRest(ex.restSec)}
                    </button>
                  ) : (
                    <span className="flex items-center gap-1.5 text-muted">
                      <Timer className="size-3.5" aria-hidden />
                      <span className="sr-only">Recupero</span>
                      {formatRest(ex.restSec)}
                    </span>
                  )}
                  <ExerciseGuideButton exercise={ex} />
                  {ex.note && <span className="w-full text-xs text-subtle">{ex.note}</span>}
                </div>
                {tracking && <ExerciseLogger exercise={ex} workoutId={workout.id} />}
              </div>
            </li>
          ))}
        </ol>
      </div>

      {workout.tips.length > 0 && (
        <div className="mt-5 rounded-2xl border border-lilac/15 bg-lilac/[0.04] p-4">
          <p className="mb-2 flex items-center gap-2 text-xs font-medium tracking-wide text-lilac uppercase">
            <Lightbulb className="size-3.5" aria-hidden />
            Consigli
          </p>
          <ul className="space-y-1.5 text-sm leading-relaxed text-muted">
            {workout.tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

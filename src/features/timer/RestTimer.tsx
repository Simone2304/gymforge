import { ChevronDown, Minus, Pause, Play, Plus, RotateCcw, Timer, Volume2, VolumeX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../lib/cn'
import { clockStore, timerActions, timerPrefs, timerStore } from './timerStore'
import { formatClock, PRESETS, remainingMs } from './timerLogic'

const RING = 2 * Math.PI * 52

/** Fa ridisegnare il componente ~4 volte al secondo solo mentre il timer sta andando. */
function useClock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const id = setInterval(() => clockStore.set(Date.now()), 250)
    return () => clearInterval(id)
  }, [active])
  return clockStore.use()
}

const presetLabel = (s: number) => (s < 60 ? `${s}s` : s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`)

/** Timer di recupero flottante: una pillola discreta che si espande in un piccolo pannello. */
export function RestTimer() {
  const state = timerStore.use()
  const { sound } = timerPrefs.use()
  const [open, setOpen] = useState(false)
  const now = useClock(state.status === 'running')
  const left = remainingMs(state, now)
  const progress = state.duration > 0 ? left / (state.duration * 1000) : 0
  const running = state.status === 'running'
  const done = state.status === 'done'

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <p className="sr-only" aria-live="assertive">
        {done ? 'Recupero finito: inizia la prossima serie' : ''}
      </p>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="rest-timer-panel"
        aria-label={open ? 'Chiudi timer di recupero' : `Timer di recupero${state.status !== 'idle' ? `, ${formatClock(left)}` : ''}`}
        className={cn(
          'fixed left-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-30 flex h-14 items-center gap-2.5 rounded-full border pr-5 pl-2 shadow-lg shadow-black/40 transition-colors md:right-26 md:bottom-8 md:left-auto',
          done ? 'border-sage bg-sage text-sage-ink motion-safe:animate-pulse' : 'border-line bg-raised text-fg hover:border-sage/40',
        )}
      >
        <span className="relative grid size-10 place-items-center">
          <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx="60" cy="60" r="52" fill="none" strokeWidth="10" className={done ? 'stroke-sage-ink/20' : 'stroke-line'} />
            {state.status !== 'idle' && (
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - progress)}
                className={cn('transition-[stroke-dashoffset] duration-300 ease-linear', done ? 'stroke-sage-ink' : 'stroke-sage')}
              />
            )}
          </svg>
          <Timer className="size-4" aria-hidden />
        </span>
        <span className="text-sm font-medium tabular-nums">
          {done ? 'Vai!' : state.status === 'idle' ? 'Recupero' : formatClock(left)}
        </span>
        {state.status === 'paused' && <Pause className="-ml-1 size-3.5 text-muted" aria-hidden />}
      </button>

      {open && (
        <div
          id="rest-timer-panel"
          role="dialog"
          aria-label="Timer di recupero"
          className="fixed left-3 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-30 w-[min(20rem,calc(100vw-1.5rem))] rounded-[var(--radius-card)] border border-line bg-raised p-4 shadow-2xl shadow-black/50 md:right-26 md:bottom-26 md:left-auto"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium tracking-wide text-muted uppercase">Recupero</p>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={timerActions.toggleSound}
                aria-pressed={sound}
                aria-label={sound ? 'Disattiva suono' : 'Attiva suono'}
                className="grid size-9 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg"
              >
                {sound ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
              </button>
              <button type="button" onClick={() => setOpen(false)} aria-label="Riduci" className="grid size-9 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg">
                <ChevronDown className="size-4" />
              </button>
            </div>
          </div>

          <div className="relative mx-auto my-2 grid size-40 place-items-center">
            <svg viewBox="0 0 120 120" className="absolute inset-0 -rotate-90" aria-hidden>
              <circle cx="60" cy="60" r="52" fill="none" strokeWidth="5" className="stroke-line" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={RING}
                strokeDashoffset={RING * (1 - (state.status === 'idle' ? 1 : progress))}
                className={cn('stroke-sage transition-[stroke-dashoffset] duration-300 ease-linear', done && 'stroke-sage-strong')}
              />
            </svg>
            <div className="text-center">
              <p role="timer" className={cn('text-4xl font-semibold tabular-nums', done ? 'text-sage' : 'text-fg')}>
                {done ? 'Vai!' : formatClock(left)}
              </p>
              <p className="mt-0.5 text-xs text-subtle">{done ? 'prossima serie' : running ? 'respira…' : state.status === 'paused' ? 'in pausa' : 'pronto'}</p>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => timerActions.adjust(-15)}
              aria-label="Togli 15 secondi"
              className="grid h-11 w-14 place-items-center rounded-full border border-line text-muted hover:text-fg"
            >
              <span className="flex items-center text-xs font-medium tabular-nums" aria-hidden>
                <Minus className="size-3" />
                15s
              </span>
            </button>
            <button
              type="button"
              onClick={timerActions.toggle}
              aria-label={running ? 'Pausa' : 'Avvia'}
              className="grid size-14 place-items-center rounded-full bg-sage text-sage-ink transition-transform active:scale-95"
            >
              {running ? <Pause className="size-6" /> : <Play className="ml-0.5 size-6" />}
            </button>
            <button
              type="button"
              onClick={() => timerActions.adjust(15)}
              aria-label="Aggiungi 15 secondi"
              className="grid h-11 w-14 place-items-center rounded-full border border-line text-muted hover:text-fg"
            >
              <span className="flex items-center text-xs font-medium tabular-nums" aria-hidden>
                <Plus className="size-3" />
                15s
              </span>
            </button>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            {PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => timerActions.select(p)}
                aria-pressed={state.duration === p}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-xs tabular-nums transition-colors',
                  state.duration === p ? 'border-sage/50 bg-sage/15 text-sage' : 'border-line text-muted hover:text-fg',
                )}
              >
                {presetLabel(p)}
              </button>
            ))}
            <button
              type="button"
              onClick={timerActions.reset}
              aria-label="Azzera"
              className="grid size-[1.875rem] place-items-center rounded-full border border-line text-muted hover:text-fg"
            >
              <RotateCcw className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  )
}

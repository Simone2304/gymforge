/** Logica pura del timer di recupero: basata su timestamp, resta precisa anche con la tab in background. */
export const PRESETS = [30, 60, 90, 120, 180] as const
export const MIN_SEC = 5
export const MAX_SEC = 15 * 60

export type TimerStatus = 'idle' | 'running' | 'paused' | 'done'

export interface TimerState {
  /** Durata scelta, in secondi */
  duration: number
  status: TimerStatus
  /** Fine prevista (ms epoch), solo quando sta andando */
  endAt: number | null
  /** Tempo rimasto quando NON sta andando */
  remainingMs: number
}

const clampSec = (s: number) => Math.min(MAX_SEC, Math.max(MIN_SEC, Math.round(s)))

export const initialTimer = (duration = 90): TimerState => {
  const d = clampSec(duration)
  return { duration: d, status: 'idle', endAt: null, remainingMs: d * 1000 }
}

export const remainingMs = (s: TimerState, now: number) =>
  s.status === 'running' && s.endAt !== null ? Math.max(0, s.endAt - now) : s.remainingMs

/** Sceglie una durata: se il timer sta andando riparte con la nuova durata. */
export function select(s: TimerState, sec: number, now: number): TimerState {
  const next = initialTimer(sec)
  return s.status === 'running' ? start(next, now) : next
}

export function start(s: TimerState, now: number): TimerState {
  if (s.status === 'running') return s
  const left = s.status === 'done' || s.remainingMs <= 0 ? s.duration * 1000 : s.remainingMs
  return { ...s, status: 'running', endAt: now + left, remainingMs: left }
}

export function pause(s: TimerState, now: number): TimerState {
  if (s.status !== 'running') return s
  return { ...s, status: 'paused', endAt: null, remainingMs: remainingMs(s, now) }
}

export const toggle = (s: TimerState, now: number) => (s.status === 'running' ? pause(s, now) : start(s, now))

export const reset = (s: TimerState): TimerState => initialTimer(s.duration)

/** +/- secondi. Da fermo cambia la durata; in corsa cambia il tempo rimasto. */
export function adjust(s: TimerState, deltaSec: number, now: number): TimerState {
  if (s.status === 'idle' || s.status === 'done') return initialTimer(s.duration + deltaSec)
  const left = Math.min(MAX_SEC * 1000, Math.max(0, remainingMs(s, now) + deltaSec * 1000))
  if (s.status === 'paused') return { ...s, remainingMs: left }
  return left === 0 ? { ...s, status: 'done', endAt: null, remainingMs: 0 } : { ...s, endAt: now + left }
}

/** Da chiamare periodicamente: segna la fine quando il tempo è scaduto. */
export function tick(s: TimerState, now: number): TimerState {
  return s.status === 'running' && remainingMs(s, now) === 0 ? { ...s, status: 'done', endAt: null, remainingMs: 0 } : s
}

export function formatClock(ms: number): string {
  const total = Math.ceil(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

import { createPersistentStore, createStore } from '../../lib/persistentStore'
import { playChime, unlockAudio, unlockOnFirstGesture } from './chime'
import * as T from './timerLogic'

/** Stato del timer (in memoria: continua anche cambiando pagina). */
export const timerStore = createStore<T.TimerState>(T.initialTimer(90))
/** Istante di riferimento per il rendering, aggiornato insieme al timer e dal ticker della UI */
export const clockStore = createStore(Date.now())
/** Preferenze, salvate sul dispositivo */
export const timerPrefs = createPersistentStore('rest-timer', (raw) => {
  const r = (raw ?? {}) as { sound?: unknown; duration?: unknown }
  const duration = typeof r.duration === 'number' && Number.isFinite(r.duration) ? r.duration : 90
  return { sound: r.sound !== false, duration: Math.min(T.MAX_SEC, Math.max(T.MIN_SEC, Math.round(duration))) }
})
timerStore.set(T.initialTimer(timerPrefs.get().duration))

let endTimeout: ReturnType<typeof setTimeout> | undefined
let doneTimeout: ReturnType<typeof setTimeout> | undefined

function apply(fn: (s: T.TimerState, now: number) => T.TimerState) {
  const prev = timerStore.get()
  const now = Date.now()
  const next = fn(prev, now)
  clockStore.set(now)
  timerStore.set(next)
  schedule(prev, next)
}

function schedule(prev: T.TimerState, next: T.TimerState) {
  clearTimeout(endTimeout)
  if (next.status === 'running' && next.endAt !== null) {
    endTimeout = setTimeout(() => apply(T.tick), Math.max(0, next.endAt - Date.now()) + 20)
  }
  if (next.status === 'done' && prev.status !== 'done') {
    notifyDone()
    clearTimeout(doneTimeout)
    // Dopo qualche secondo torna pronto per la serie successiva
    doneTimeout = setTimeout(() => timerStore.get().status === 'done' && apply((s) => T.reset(s)), 8000)
  }
}

/** Fine recupero: vibrazione (se supportata) + tre note morbide, se l'audio è attivo. */
function notifyDone() {
  navigator.vibrate?.([200, 100, 200, 100, 300])
  if (timerPrefs.get().sound) playChime()
}

export const timerActions = {
  toggle() {
    unlockAudio()
    apply(T.toggle)
  },
  select(sec: number) {
    timerPrefs.update((p) => ({ ...p, duration: sec }))
    apply((s, now) => T.select(s, sec, now))
  },
  /** Avvia subito con una durata (es. il recupero indicato nella scheda) */
  startWith(sec: number) {
    unlockAudio()
    apply((s, now) => T.start(T.select(T.pause(s, now), sec, now), now))
  },
  adjust(delta: number) {
    apply((s, now) => T.adjust(s, delta, now))
  },
  reset() {
    apply((s) => T.reset(s))
  },
  toggleSound() {
    timerPrefs.update((p) => ({ ...p, sound: !p.sound }))
    unlockAudio()
    // Anteprima: chi attiva il suono sente subito com'è
    if (timerPrefs.get().sound) playChime()
  },
}

// Tornando sulla tab: il setTimeout potrebbe essere stato rallentato dal browser
if (typeof document !== 'undefined') {
  unlockOnFirstGesture()
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && apply(T.tick))
}

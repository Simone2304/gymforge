/**
 * Segnale di fine recupero generato con la Web Audio API: nessun file audio,
 * funziona offline. Tre note morbide (sinusoidi con attacco e rilascio dolci).
 */

export interface ChimeNote {
  freq: number
  /** Secondi dall'inizio */
  at: number
  dur: number
  gain: number
}

/** Do–Mi–Sol ascendente, l'ultima più lunga: chiaro ma non stridente. */
export const CHIME: readonly ChimeNote[] = [
  { freq: 659.25, at: 0, dur: 0.32, gain: 0.16 },
  { freq: 783.99, at: 0.2, dur: 0.32, gain: 0.16 },
  { freq: 1046.5, at: 0.4, dur: 0.7, gain: 0.14 },
]

type Ctor = typeof AudioContext
let ctx: AudioContext | null = null
let unlocked = false

function audioCtor(): Ctor | undefined {
  if (typeof window === 'undefined') return undefined
  return window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext
}

/**
 * Va chiamata durante un gesto dell'utente (tocco, clic, tasto): iOS Safari crea
 * l'AudioContext "sospeso" e lo attiva solo così. Riprodurre un buffer muto lo sblocca
 * definitivamente, anche con l'interruttore silenzioso disattivato.
 */
export function unlockAudio(): void {
  const Ctor = audioCtor()
  if (!Ctor) return
  try {
    ctx ??= new Ctor()
    // iOS può mettere il contesto in stato "interrupted" (chiamata, altra app): lo riprendiamo
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
    if (!unlocked) {
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(1, 1, 22050)
      src.connect(ctx.destination)
      src.start(0)
      unlocked = true
    }
  } catch {
    ctx = null
  }
}

/** Sblocca l'audio al primo gesto dell'utente sulla pagina (una volta sola). */
export function unlockOnFirstGesture(): void {
  if (typeof window === 'undefined') return
  const events = ['pointerdown', 'touchend', 'keydown'] as const
  const handler = () => {
    unlockAudio()
    if (ctx?.state === 'running' || unlocked) events.forEach((e) => window.removeEventListener(e, handler, true))
  }
  events.forEach((e) => window.addEventListener(e, handler, { capture: true, passive: true }))
}

export function playChime(): void {
  if (!ctx) return
  if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  const t0 = ctx.currentTime + 0.02
  for (const n of CHIME) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = n.freq
    const at = t0 + n.at
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(n.gain, at + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + n.dur)
    osc.connect(gain).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + n.dur + 0.05)
  }
}

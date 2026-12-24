import { ExternalLink, ImageOff, Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { safeImageUrl } from '../../../lib/imageUrl'
import { exerciseInfo } from '../exerciseInfo'
import type { WorkoutExercise } from '../schema'

/** Bottone discreto "Come si fa" + finestra con foto, spiegazione e link a YouTube. */
export function ExerciseGuideButton({ exercise }: { exercise: WorkoutExercise }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="-my-1 flex items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:border-lilac/40 hover:text-lilac"
      >
        <Play className="size-3" aria-hidden />
        Come si fa
      </button>
      {open && <ExerciseGuideDialog exercise={exercise} onClose={() => setOpen(false)} />}
    </>
  )
}

function ExerciseGuideDialog({ exercise, onClose }: { exercise: WorkoutExercise; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const info = exerciseInfo(exercise)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (d && !d.open) d.showModal() // focus trap gestito dal browser
    return () => {
      if (d?.open) d.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      // Esc: chiusura gestita da noi (l'evento "close" arriva anche dalla pulizia dell'effetto)
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()} // clic sullo sfondo
      aria-labelledby="guide-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-[var(--radius-card)] border border-line bg-raised p-0 text-fg shadow-2xl backdrop:bg-black/60 md:m-auto md:max-w-md md:rounded-[var(--radius-card)]"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium tracking-wide text-lilac uppercase">Come si fa</p>
            <h2 id="guide-title" className="mt-1 text-lg leading-snug font-semibold">
              {exercise.name}
            </h2>
            <p className="mt-0.5 text-xs text-subtle">{info.machineLabel ?? exercise.equipment}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Chiudi" className="grid size-9 shrink-0 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg">
            <X className="size-4" />
          </button>
        </div>

        {info.images ? <Frames images={info.images} alt={`${exercise.name}: posizione iniziale e finale`} /> : null}
        {info.images && <p className="mt-1.5 text-[11px] text-subtle">{info.credit} · foto indicativa del movimento</p>}

        <p className="mt-4 text-sm leading-relaxed text-muted">{info.guide}</p>

        <a
          href={info.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex h-11 items-center justify-center gap-2 rounded-xl bg-surface text-sm font-medium text-fg ring-1 ring-line transition-colors hover:ring-lilac/40"
        >
          Guarda i video su YouTube
          <ExternalLink className="size-4 text-subtle" aria-hidden />
        </a>
        <p className="mt-2 text-center text-[11px] text-subtle">Consigli generali: non sostituiscono un istruttore.</p>
      </div>
    </dialog>
  )
}

/** Le due foto (inizio/fine) si alternano come una GIF; si può mettere in pausa. */
function Frames({ images, alt }: { images: [string, string]; alt: string }) {
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(() => !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [failed, setFailed] = useState(false)
  const urls = images.map((u) => safeImageUrl(u)).filter((u): u is string => !!u)

  useEffect(() => {
    if (!playing || failed) return
    const id = setInterval(() => setFrame((f) => (f + 1) % 2), 1100)
    return () => clearInterval(id)
  }, [playing, failed])

  if (failed || urls.length < 2) {
    return (
      <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-surface text-subtle">
        <ImageOff className="size-7" strokeWidth={1.25} aria-hidden />
      </div>
    )
  }
  return (
    <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-white">
      {urls.map((u, i) => (
        <img
          key={u}
          src={u}
          alt={i === 0 ? alt : ''}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setFailed(true)}
          className={cn('absolute inset-0 size-full object-contain transition-opacity duration-300', frame === i ? 'opacity-100' : 'opacity-0')}
        />
      ))}
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? 'Ferma animazione' : 'Avvia animazione'}
        className="absolute right-2 bottom-2 grid size-9 place-items-center rounded-full bg-black/55 text-white backdrop-blur"
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </button>
    </div>
  )
}

import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

/**
 * Finestra modale nativa (<dialog>): dal basso su mobile, centrata su desktop.
 * Focus, Esc e inerzia dello sfondo sono gestiti dal browser.
 */
export function Sheet({
  title,
  eyebrow,
  subtitle,
  onClose,
  children,
}: {
  title: string
  eyebrow?: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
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
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby={titleId}
      className="m-0 mt-auto w-full max-w-none rounded-t-[var(--radius-card)] border border-line bg-raised p-0 text-fg shadow-2xl backdrop:bg-black/60 md:m-auto md:max-w-md md:rounded-[var(--radius-card)]"
    >
      <div className="max-h-[85dvh] overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            {eyebrow && <p className="text-xs font-medium tracking-wide text-sage uppercase">{eyebrow}</p>}
            <h2 id={titleId} className="mt-1 text-lg leading-snug font-semibold">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-subtle">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="grid size-9 shrink-0 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg"
          >
            <X className="size-4" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

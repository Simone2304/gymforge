import { useId } from 'react'
import { cn } from '../../lib/cn'

interface SegmentedProps<T extends string | number> {
  label: string
  options: readonly T[]
  value: T
  onChange: (value: T) => void
  format?: (value: T) => string
}

/** Selettore a segmenti, accessibile come radiogroup. */
export function Segmented<T extends string | number>({ label, options, value, onChange, format = String }: SegmentedProps<T>) {
  const id = useId()
  return (
    <div>
      <p id={id} className="mb-2 text-xs font-medium text-muted">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex gap-1 rounded-2xl border border-line/70 bg-surface p-1">
        {options.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={o === value}
            onClick={() => onChange(o)}
            className={cn(
              'h-9 min-w-0 flex-1 truncate rounded-xl px-2 text-sm transition-colors',
              o === value ? 'bg-raised text-fg shadow-sm shadow-black/30' : 'text-subtle hover:text-muted',
            )}
          >
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  )
}

import type { ReactNode } from 'react'
import { cn } from '../../../lib/cn'

interface ChipRowProps<T extends string> {
  label: string
  options: readonly T[]
  labels: Record<T, string>
  value: T | null
  onChange: (value: T | null) => void
}

/** Riga di chip a scorrimento orizzontale, selezione singola con "Tutti". */
export function ChipRow<T extends string>({ label, options, labels, value, onChange }: ChipRowProps<T>) {
  return (
    <div role="group" aria-label={label} className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:px-0">
      <div className="flex w-max gap-2 md:w-auto md:flex-wrap">
        <Chip active={value === null} onClick={() => onChange(null)}>
          {label}: tutti
        </Chip>
        {options.map((o) => (
          <Chip key={o} active={value === o} onClick={() => onChange(value === o ? null : o)}>
            {labels[o]}
          </Chip>
        ))}
      </div>
    </div>
  )
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        'h-8 shrink-0 rounded-full border px-3.5 text-xs whitespace-nowrap transition-colors',
        active ? 'border-sage/60 bg-sage/15 text-sage' : 'border-line bg-surface text-muted hover:text-fg',
      )}
    >
      {children}
    </button>
  )
}

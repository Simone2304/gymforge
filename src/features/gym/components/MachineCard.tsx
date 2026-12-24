import { Check } from 'lucide-react'
import { memo } from 'react'
import { MachineImage } from '../../../components/MachineImage'
import { BRAND_LABELS, MUSCLE_LABELS, type Machine } from '../../../data/catalog'
import { cn } from '../../../lib/cn'

interface MachineCardProps {
  machine: Machine
  selected: boolean
  onToggle: (id: string) => void
}

export const MachineCard = memo(function MachineCard({ machine, selected, onToggle }: MachineCardProps) {
  const subtitle = machine.brand === 'generic' ? machine.line : [BRAND_LABELS[machine.brand], machine.line].filter(Boolean).join(' · ')

  return (
    <button
      type="button"
      onClick={() => onToggle(machine.id)}
      aria-pressed={selected}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-2xl border bg-surface text-left transition-all active:scale-[0.98]',
        selected ? 'border-sage/70 ring-1 ring-sage/40' : 'border-line/70 hover:border-line',
      )}
    >
      <MachineImage src={machine.imageUrl} alt="" category={machine.category} />

      <span
        aria-hidden
        className={cn(
          'absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full border backdrop-blur transition-colors',
          selected ? 'border-sage bg-sage text-sage-ink' : 'border-white/15 bg-canvas/60 text-transparent',
        )}
      >
        <Check className="size-4" strokeWidth={2.5} />
      </span>

      <span className="flex flex-1 flex-col gap-1 p-3">
        <span className="line-clamp-2 text-sm leading-snug font-medium text-fg">{machine.name}</span>
        {subtitle && <span className="truncate text-xs text-subtle">{subtitle}</span>}
        <span className="mt-auto flex flex-wrap gap-1 pt-1.5">
          {machine.primary.slice(0, 2).map((g) => (
            <span key={g} className="rounded-full bg-raised px-2 py-0.5 text-[11px] text-muted">
              {MUSCLE_LABELS[g]}
            </span>
          ))}
        </span>
      </span>
    </button>
  )
})

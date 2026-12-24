import type { Metric } from '../logs'

const UNIT: Record<Metric, string> = { weight: 'kg', reps: 'rep', seconds: 's' }
const fmt = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 })
const dateFmt = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'short' })

/** Mini-grafico dell'andamento (SVG puro, nessuna libreria): valore migliore per sessione. */
export function TrendChart({ metric, points, compact = false }: { metric: Metric; points: { at: number; value: number }[]; compact?: boolean }) {
  if (points.length < 2) {
    return compact ? null : (
      <p className="rounded-2xl bg-surface p-4 text-center text-xs text-subtle">
        Il grafico compare dalla seconda sessione registrata.
      </p>
    )
  }
  const W = compact ? 96 : 320
  const H = compact ? 32 : 120
  const pad = compact ? 3 : 10
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const x = (i: number) => pad + (i * (W - pad * 2)) / (points.length - 1)
  const y = (v: number) => H - pad - ((v - min) * (H - pad * 2)) / span
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H - pad} L${pad},${H - pad} Z`
  const first = points[0]
  const last = points[points.length - 1]
  const delta = last.value - first.value
  const label = `Andamento: da ${fmt.format(first.value)} a ${fmt.format(last.value)} ${UNIT[metric]} in ${points.length} sessioni`

  const svg = (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={compact ? 'h-8 w-24' : 'h-auto w-full'}>
      <defs>
        <linearGradient id={compact ? 'trend-fill-s' : 'trend-fill'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-sage)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--color-sage)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${compact ? 'trend-fill-s' : 'trend-fill'})`} />
      <path d={line} fill="none" stroke="var(--color-sage)" strokeWidth={compact ? 1.5 : 2} strokeLinecap="round" strokeLinejoin="round" />
      {!compact && points.map((p, i) => <circle key={p.at} cx={x(i)} cy={y(p.value)} r={i === points.length - 1 ? 3.5 : 2} fill="var(--color-sage)" />)}
    </svg>
  )
  if (compact) return svg

  return (
    <div className="rounded-2xl bg-surface p-4">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <p className="text-xs text-muted">
          Migliore per sessione <span className="text-subtle">({UNIT[metric]})</span>
        </p>
        <p className={delta > 0 ? 'text-sm font-medium text-sage' : 'text-sm text-subtle'}>
          {delta > 0 ? '+' : ''}
          {fmt.format(delta)} {UNIT[metric]}
        </p>
      </div>
      {svg}
      <div className="mt-1 flex justify-between text-[11px] text-subtle tabular-nums">
        <span>{dateFmt.format(first.at)}</span>
        <span>{dateFmt.format(last.at)}</span>
      </div>
    </div>
  )
}

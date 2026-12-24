export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="9" className="fill-raised" />
        <g className="stroke-sage" strokeWidth="2.4" strokeLinecap="round" fill="none">
          <path d="M9 11v10M23 11v10M6 14v4M26 14v4M9 16h14" />
        </g>
      </svg>
      <span className="text-[15px] font-semibold tracking-tight text-fg">GymForge</span>
    </span>
  )
}

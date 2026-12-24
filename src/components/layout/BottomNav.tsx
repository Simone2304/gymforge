import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '../../app/nav'
import { cn } from '../../lib/cn'

/** Tab bar mobile in basso, raggiungibile col pollice. */
export function BottomNav() {
  return (
    <nav
      aria-label="Principale"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line/60 bg-canvas/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-6">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-[10.5px] transition-colors',
                  isActive ? 'text-sage' : 'text-subtle hover:text-muted',
                )
              }
            >
              <Icon className="size-[22px]" strokeWidth={1.75} aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

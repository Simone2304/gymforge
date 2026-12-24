import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '../../app/nav'
import { cn } from '../../lib/cn'
import { authStore } from '../../features/auth/auth'
import { Logo } from './Logo'

/** Navigazione laterale, visibile da tablet/desktop in su. */
export function SideNav() {
  const signedIn = authStore.use().status === 'signed_in'
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line/60 px-4 py-6 md:flex">
      <div className="mb-8 px-2">
        <Logo />
      </div>
      <nav aria-label="Principale" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                isActive ? 'bg-raised text-fg' : 'text-muted hover:bg-surface hover:text-fg',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn('size-[18px]', isActive && 'text-sage')} strokeWidth={1.75} aria-hidden />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <p className="mt-auto px-3 text-xs leading-relaxed text-subtle">
        {signedIn ? 'Dati sincronizzati con il tuo account.' : 'Modalità ospite: i dati restano su questo dispositivo.'}
      </p>
    </aside>
  )
}

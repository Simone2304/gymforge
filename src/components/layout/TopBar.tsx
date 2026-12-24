import { Link } from 'react-router-dom'
import { SyncBadge } from '../../features/sync/components/SyncBadge'
import { Logo } from './Logo'

/** Barra superiore solo mobile: su desktop c'è la sidebar. */
export function TopBar() {
  return (
    <header className="sticky top-0 z-20 border-b border-line/50 bg-canvas/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
      <div className="flex h-14 items-center justify-between px-5">
        <Link to="/" aria-label="GymForge, home">
          <Logo />
        </Link>
        <Link to="/account" aria-label="Account">
          <SyncBadge />
        </Link>
      </div>
    </header>
  )
}

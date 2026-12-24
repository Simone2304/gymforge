import { ClipboardList, Dumbbell, House, Sparkles, UserRound, type LucideIcon } from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', icon: House },
  { to: '/palestra', label: 'Palestra', icon: Dumbbell },
  { to: '/genera', label: 'Genera', icon: Sparkles },
  { to: '/schede', label: 'Schede', icon: ClipboardList },
  { to: '/account', label: 'Account', icon: UserRound },
]

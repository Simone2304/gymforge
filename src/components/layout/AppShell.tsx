import { useEffect } from 'react'
import { matchPath, Outlet, useLocation } from 'react-router-dom'
import { timerStore } from '../../features/timer/timerStore'
import { RestTimer } from '../../features/timer/RestTimer'
import { BottomNav } from './BottomNav'
import { CoachFab } from './CoachFab'
import { SideNav } from './SideNav'
import { TopBar } from './TopBar'

export function AppShell() {
  const { pathname } = useLocation()
  const timerActive = timerStore.use().status !== 'idle'
  // Il timer compare mentre si segue una scheda, e resta visibile ovunque finché sta andando
  const workoutMatch = matchPath('/schede/:id', pathname)
  const showTimer = timerActive || (workoutMatch !== null && workoutMatch.params.id !== 'nuova')

  // Ogni cambio pagina riparte dall'alto, come in un'app nativa
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="min-h-dvh md:flex">
      <SideNav />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-4 pb-[calc(10rem+env(safe-area-inset-bottom))] md:px-10 md:pt-12 md:pb-16">
          <Outlet />
        </main>
      </div>
      {showTimer && <RestTimer />}
      <CoachFab />
      <BottomNav />
    </div>
  )
}

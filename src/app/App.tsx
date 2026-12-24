import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { AccountPage } from '../pages/AccountPage'
import { GeneratorPage } from '../pages/GeneratorPage'
import { HomePage } from '../pages/HomePage'
import { ManualBuilderPage } from '../pages/ManualBuilderPage'
import { ProgressPage } from '../pages/ProgressPage'
import { MyGymPage } from '../pages/MyGymPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { WorkoutDetailPage } from '../pages/WorkoutDetailPage'
import { WorkoutsPage } from '../pages/WorkoutsPage'

/**
 * HashRouter: GitHub Pages non supporta il rewrite delle rotte SPA,
 * con l'hash ogni URL funziona anche al refresh senza hack sul 404.html.
 */
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="palestra" element={<MyGymPage />} />
          <Route path="genera" element={<GeneratorPage />} />
          <Route path="schede" element={<WorkoutsPage />} />
          <Route path="schede/nuova" element={<ManualBuilderPage />} />
          <Route path="schede/:id" element={<WorkoutDetailPage />} />
          <Route path="schede/:id/modifica" element={<ManualBuilderPage />} />
          <Route path="progressi" element={<ProgressPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}

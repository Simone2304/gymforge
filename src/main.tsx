import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { initAuth } from './features/auth/auth'
import { readAuthRedirect } from './features/auth/redirect'
import './index.css'

const root = document.getElementById('root')
if (!root) throw new Error('Elemento #root mancante')

// Prima del render: il router non deve mai vedere un fragment di errore di Supabase Auth come rotta
const authRedirect = readAuthRedirect(window.location)
if (authRedirect.cleanUrl && !authRedirect.hasCode) window.history.replaceState(null, '', authRedirect.cleanUrl)

void initAuth(authRedirect)

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

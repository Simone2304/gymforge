import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '../components/ui/EmptyState'

export function NotFoundPage() {
  return (
    <EmptyState icon={Compass} title="Pagina non trovata" description="Questa pagina non esiste, nessun problema.">
      <Link to="/" className="text-sm font-medium text-sage hover:underline">
        Torna alla home
      </Link>
    </EmptyState>
  )
}

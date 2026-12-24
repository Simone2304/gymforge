import { ArrowLeft, SearchX, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { timerActions } from '../features/timer/timerStore'
import { WorkoutView } from '../features/workout/components/WorkoutView'
import { syncEngine } from '../features/sync'
import { workoutsStore } from '../features/workout/workoutStore'

export function WorkoutDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const workout = workoutsStore.use().find((w) => w.id === id)

  if (!workout) {
    return (
      <EmptyState icon={SearchX} title="Scheda non trovata" description="Forse è stata eliminata.">
        <Link to="/schede" className="text-sm font-medium text-sage hover:underline">
          Torna alle schede
        </Link>
      </EmptyState>
    )
  }

  return (
    <>
      <Link to="/schede" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden />
        Schede
      </Link>
      <WorkoutView workout={workout} onRest={timerActions.startWith} />
      <div className="mt-8 flex justify-center">
        <Button
          variant="ghost"
          onClick={() => {
            if (!window.confirm('Eliminare questa scheda?')) return
            syncEngine.deleteWorkout(workout.id)
            navigate('/schede', { replace: true })
          }}
        >
          <Trash2 className="size-4" aria-hidden />
          Elimina scheda
        </Button>
      </div>
    </>
  )
}

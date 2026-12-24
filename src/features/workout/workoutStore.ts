import { createPersistentStore } from '../../lib/persistentStore'
import { parseParams, parseWorkouts } from './workoutState'

/** Schede salvate (modalità ospite). In Fase 4: sincronizzate con la tabella `workouts`. */
export const workoutsStore = createPersistentStore('workouts', parseWorkouts)

/** Ultimi parametri usati nel generatore, per ritrovarli alla prossima apertura. */
export const paramsStore = createPersistentStore('generator-params', parseParams)

import type { MuscleGroup } from '../catalog'

/** Schemi motori: il generatore ragiona per movimenti, non per singoli esercizi. */
export const PATTERNS = [
  'horizontal_push',
  'incline_push',
  'vertical_push',
  'fly',
  'lateral_raise',
  'rear_delt',
  'shrug',
  'vertical_pull',
  'horizontal_pull',
  'squat',
  'lunge',
  'hinge',
  'glute',
  'knee_ext',
  'knee_flex',
  'hip_abd',
  'hip_add',
  'calf',
  'elbow_flex',
  'elbow_ext',
  'core',
  'lower_back',
] as const
export type Pattern = (typeof PATTERNS)[number]

export const COMPOUND_PATTERNS: ReadonlySet<Pattern> = new Set([
  'horizontal_push',
  'incline_push',
  'vertical_push',
  'vertical_pull',
  'horizontal_pull',
  'squat',
  'lunge',
  'hinge',
])

/** Cosa permette di fare un attrezzo "multiuso" (pesi liberi, cavi, rack, corpo libero). */
export type Capability =
  | 'dumbbell'
  | 'barbell'
  | 'ez_bar'
  | 'kettlebell'
  | 'trap_bar'
  | 'flat_bench'
  | 'adjustable_bench'
  | 'preacher'
  | 'rack'
  | 'smith'
  | 'cable_station'
  | 'lat_pulldown'
  | 'low_pulley'
  | 'hyper'
  | 'landmine'
  | 'floor'
  | 'pullup_bar'
  | 'dip_bars'
  | 'suspension'
  | 'bands'
  | 'box'
  | 'captains_chair'
  | 'ab_bench'
  | 'ab_wheel'

export type ExerciseKind = 'machine' | 'free' | 'cable' | 'bodyweight'

export interface Exercise {
  /** `m:<machineId>` per le macchine, `x:<slug>` per la libreria */
  id: string
  name: string
  kind: ExerciseKind
  patterns: Pattern[]
  primary: MuscleGroup[]
  secondary: MuscleGroup[]
  /** Isometrico a tempo (es. plank) */
  timed?: boolean
  /** Si esegue un lato alla volta */
  unilateral?: boolean
}

/** Esercizio della libreria: richiede almeno UNA delle combinazioni (ognuna in AND). */
export interface LibraryExercise extends Exercise {
  requires: Capability[][]
}

/** Esercizio reso disponibile dalla palestra dell'utente, con gli attrezzi usati. */
export interface AvailableExercise extends Exercise {
  equipmentIds: string[]
}

import { z } from 'zod'
import { MUSCLE_GROUPS } from '../../data/catalog'

/**
 * Schema unico di una scheda. Lo usano:
 * - lo storage locale (dati non fidati da localStorage)
 * - in Fase 4 la sincronizzazione con Supabase
 * - in Fase 5 la validazione dell'output del modello AI
 */

export const SPLITS = ['full_body', 'upper_lower', 'ppl', 'custom'] as const
export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export const GOALS = ['strength', 'hypertrophy', 'endurance'] as const
export const DURATIONS = [30, 45, 60, 75, 90] as const
export const EXERCISE_COUNT_MIN = 3
export const EXERCISE_COUNT_MAX = 10

export type Split = (typeof SPLITS)[number]
export type Level = (typeof LEVELS)[number]
export type Goal = (typeof GOALS)[number]

/** Giorni a settimana possibili per ogni split. */
export const DAYS_BY_SPLIT: Record<Split, readonly number[]> = {
  full_body: [1, 2, 3],
  upper_lower: [2, 4],
  ppl: [3, 6],
  custom: [1],
}

const text = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    // niente caratteri di controllo / markup: è testo che finisce a schermo
    // oxlint-disable-next-line no-control-regex -- intenzionale: li rifiutiamo
    .refine((s) => !/[\u0000-\u001f\u007f<>]/.test(s), 'Caratteri non ammessi')

const multilineText = (max: number) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    // oxlint-disable-next-line no-control-regex -- intenzionale: li rifiutiamo (a capo esclusi)
    .refine((s) => !/[\u0000-\u0009\u000b-\u001f\u007f<>]/.test(s), 'Caratteri non ammessi')

export const MuscleSchema = z.enum(MUSCLE_GROUPS)

export const GeneratorParamsSchema = z
  .object({
    split: z.enum(SPLITS),
    days: z.number().int().min(1).max(6),
    level: z.enum(LEVELS),
    goal: z.enum(GOALS),
    durationMin: z.number().int().min(20).max(120),
    muscles: z.array(MuscleSchema).max(6),
    /** Esercizi per seduta scelti a mano (Avanzate); se assente decide la durata */
    exerciseCount: z.number().int().min(EXERCISE_COUNT_MIN).max(EXERCISE_COUNT_MAX).optional(),
  })
  .refine((p) => DAYS_BY_SPLIT[p.split].includes(p.days), { message: 'Giorni non validi per lo split', path: ['days'] })
  .refine((p) => p.split !== 'custom' || p.muscles.length > 0, {
    message: 'Scegli almeno un gruppo muscolare',
    path: ['muscles'],
  })

export const WorkoutExerciseSchema = z.object({
  exerciseId: z.string().max(140),
  name: text(80),
  equipment: text(160),
  equipmentIds: z.array(z.string().max(120)).min(1).max(4),
  primary: z.array(MuscleSchema).min(1).max(4),
  sets: z.number().int().min(1).max(10),
  reps: text(20),
  restSec: z.number().int().min(0).max(600),
  note: text(200).optional(),
})

export const WorkoutDaySchema = z.object({
  name: text(40),
  focus: z.array(MuscleSchema).max(MUSCLE_GROUPS.length),
  exercises: z.array(WorkoutExerciseSchema).min(1).max(12),
  estimatedMin: z.number().int().min(0).max(240),
})

/** Nome scelto dall'utente: stesse regole del titolo di una scheda */
export const WorkoutTitleSchema = text(80)

export const WorkoutSchema = z.object({
  id: z.string().min(1).max(64),
  createdAt: z.number().int().nonnegative(),
  title: text(80),
  gymId: z.string().max(64),
  gymName: text(40),
  /** Parametri del generatore: assenti solo nelle schede create a mano */
  params: GeneratorParamsSchema.optional(),
  days: z.array(WorkoutDaySchema).min(1).max(6),
  tips: z.array(text(200)).max(5),
  source: z.enum(['local', 'ai', 'manual']),
  /** Ultima modifica (schede modificate dopo la creazione): serve alla sincronizzazione */
  updatedAt: z.number().int().min(0).optional(),
  /** Nota libera (schede manuali): a capo ammessi */
  notes: multilineText(500).optional(),
}).refine((w) => w.source === 'manual' || w.params !== undefined, { message: 'Parametri mancanti', path: ['params'] })

export type GeneratorParams = z.infer<typeof GeneratorParamsSchema>
export type WorkoutExercise = z.infer<typeof WorkoutExerciseSchema>
export type WorkoutDay = z.infer<typeof WorkoutDaySchema>
export type Workout = z.infer<typeof WorkoutSchema>

export const DEFAULT_PARAMS: GeneratorParams = {
  split: 'full_body',
  days: 3,
  level: 'intermediate',
  goal: 'hypertrophy',
  durationMin: 60,
  muscles: [],
}

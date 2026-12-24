import { CATALOG_BY_ID, MUSCLE_LABELS, type MuscleGroup } from '../../data/catalog'
import { availableExercises, type AvailableExercise, type Pattern } from '../../data/exercises'
import { uuid } from '../../lib/id'
import { seededRandom } from '../../lib/random'
import { SPLIT_LABELS, GOAL_LABELS } from './labels'
import { WARMUP_MIN, estimateMinutes, isCompound, prescribe, sessionTips } from './prescription'
import {
  GeneratorParamsSchema,
  WorkoutSchema,
  type GeneratorParams,
  type Level,
  type Workout,
  type WorkoutDay,
  type WorkoutExercise,
} from './schema'
import { customTemplate, weekTemplates, type DayTemplate, type Slot } from './templates'

export const MIN_EXERCISES = 3
export const MAX_EXERCISES = 9

export interface GenerateInput {
  params: GeneratorParams
  equipmentIds: readonly string[]
  gym: { id: string; name: string }
  seed: number
  now?: number
  id?: string
  /** Nome scelto dall'utente; vuoto → nome predefinito dallo split */
  title?: string
}

export type GenerateResult =
  | { ok: true; workout: Workout; missing: Pattern[] }
  | { ok: false; reason: 'invalid_params' | 'no_equipment' | 'not_enough_exercises' }

const PATTERN_LABELS: Record<Pattern, string> = {
  horizontal_push: 'spinta per il petto',
  incline_push: 'spinta inclinata',
  vertical_push: 'spinta sopra la testa',
  fly: 'croci / aperture',
  lateral_raise: 'alzate laterali',
  rear_delt: 'deltoidi posteriori',
  shrug: 'trapezi',
  vertical_pull: 'tirate verticali (lat)',
  horizontal_pull: 'rematori',
  squat: 'squat / pressa',
  lunge: 'affondi',
  hinge: 'stacchi / hip hinge',
  glute: 'glutei',
  knee_ext: 'leg extension',
  knee_flex: 'leg curl',
  hip_abd: 'abduttori',
  hip_add: 'adduttori',
  calf: 'polpacci',
  elbow_flex: 'bicipiti',
  elbow_ext: 'tricipiti',
  core: 'addome',
  lower_back: 'lombari',
}
export const patternLabel = (p: Pattern) => PATTERN_LABELS[p]

/** Preferenze per livello: i principianti partono da macchine e cavi, gli avanzati dai pesi liberi. */
function levelScore(ex: AvailableExercise, level: Level): number {
  const compound = isCompound(ex)
  switch (level) {
    case 'beginner':
      return ex.kind === 'machine' ? 3 : ex.kind === 'cable' ? 2 : ex.kind === 'bodyweight' ? 1 : compound ? -1 : 0.5
    case 'intermediate':
      return ex.kind === 'free' ? 1.5 : ex.kind === 'machine' ? 1 : 0.5
    case 'advanced':
      return ex.kind === 'free' && compound ? 3 : ex.kind === 'free' ? 1.5 : ex.kind === 'machine' ? 1 : 0.5
  }
}

function pickForSlot(
  slot: Slot,
  pool: readonly AvailableExercise[],
  usedToday: ReadonlySet<string>,
  usedThisWeek: ReadonlyMap<string, number>,
  level: Level,
  rand: () => number,
): AvailableExercise | null {
  let best: AvailableExercise | null = null
  let bestScore = -Infinity
  for (const ex of pool) {
    if (usedToday.has(ex.id)) continue
    const pIdx = slot.patterns.findIndex((p) => ex.patterns.includes(p))
    if (pIdx === -1) continue
    let score = levelScore(ex, level)
    score += pIdx === 0 ? 1 : 0
    if (slot.muscle) score += ex.primary.includes(slot.muscle) ? 3 : -2
    score -= 2.5 * (usedThisWeek.get(ex.id) ?? 0) // varietà tra i giorni
    score += rand() * 2
    if (score > bestScore) {
      bestScore = score
      best = ex
    }
  }
  return best
}

function equipmentLabel(ids: readonly string[]): string {
  return ids.map((id) => CATALOG_BY_ID.get(id)?.name ?? id).join(' + ').slice(0, 160)
}

function buildDay(
  template: DayTemplate,
  pool: readonly AvailableExercise[],
  params: GeneratorParams,
  usedThisWeek: Map<string, number>,
  missing: Set<Pattern>,
  rand: () => number,
): WorkoutDay | null {
  const budget = params.durationMin - WARMUP_MIN
  const usedToday = new Set<string>()
  const exercises: WorkoutExercise[] = []
  let minutes = 0
  // Numero scelto dall'utente: conta quello, non il tempo
  const target = params.exerciseCount ?? MAX_EXERCISES
  const exact = params.exerciseCount !== undefined

  // Primo giro: slot del template in ordine. Se serve un numero esatto e gli slot finiscono,
  // altri giri sugli stessi schemi motori con esercizi diversi.
  const rounds = exact ? 3 : 1
  for (let round = 0; round < rounds && exercises.length < target; round++) {
    for (const slot of template.slots) {
      if (exercises.length >= target) break
      const ex = pickForSlot(slot, pool, usedToday, usedThisWeek, params.level, rand)
      if (!ex) {
        if (slot.key && round === 0) missing.add(slot.patterns[0])
        continue
      }
      const p = prescribe(ex, params.goal, params.level)
      const cost = estimateMinutes(p, ex.unilateral)
      if (!exact && minutes + cost > budget && exercises.length >= MIN_EXERCISES) break
      minutes += cost
      usedToday.add(ex.id)
      usedThisWeek.set(ex.id, (usedThisWeek.get(ex.id) ?? 0) + 1)
      exercises.push({
        exerciseId: ex.id,
        name: ex.name,
        equipment: equipmentLabel(ex.equipmentIds),
        equipmentIds: ex.equipmentIds,
        primary: ex.primary.slice(0, 4),
        ...p,
        ...(ex.unilateral ? { note: 'Ripetizioni per lato' } : {}),
      })
    }
  }

  if (exercises.length < MIN_EXERCISES) return null
  return {
    name: template.name,
    focus: template.focus,
    exercises,
    estimatedMin: Math.round(minutes + WARMUP_MIN),
  }
}

export function makeTitle(params: GeneratorParams): string {
  const base =
    params.split === 'custom'
      ? params.muscles.map((m: MuscleGroup) => MUSCLE_LABELS[m]).join(', ')
      : SPLIT_LABELS[params.split]
  return `${base} · ${GOAL_LABELS[params.goal]}`.slice(0, 80)
}

/**
 * Generatore locale (deterministico dato il seed).
 * Garanzia: usa SOLO esercizi derivati da `equipmentIds` (vedi availableExercises).
 */
export function generateWorkout(input: GenerateInput): GenerateResult {
  const parsed = GeneratorParamsSchema.safeParse(input.params)
  if (!parsed.success) return { ok: false, reason: 'invalid_params' }
  const params = parsed.data

  const pool = availableExercises(input.equipmentIds)
  if (pool.length === 0) return { ok: false, reason: 'no_equipment' }

  const rand = seededRandom(input.seed)
  const templates = params.split === 'custom' ? [customTemplate(params.muscles)] : weekTemplates(params.split, params.days)

  const usedThisWeek = new Map<string, number>()
  const missing = new Set<Pattern>()
  const days: WorkoutDay[] = []
  for (const t of templates) {
    const day = buildDay(t, pool, params, usedThisWeek, missing, rand)
    if (day) days.push(day)
  }
  if (days.length === 0) return { ok: false, reason: 'not_enough_exercises' }

  const workout: Workout = {
    id: input.id ?? uuid(),
    createdAt: input.now ?? Date.now(),
    title: (input.title?.trim() || makeTitle(params)).slice(0, 80),
    gymId: input.gym.id,
    gymName: input.gym.name,
    params,
    days,
    tips: sessionTips(params.goal, params.level),
    source: 'local',
  }
  // Rete di sicurezza: la scheda deve sempre rispettare lo schema condiviso
  return { ok: true, workout: WorkoutSchema.parse(workout), missing: [...missing] }
}

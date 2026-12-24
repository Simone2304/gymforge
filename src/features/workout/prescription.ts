import { COMPOUND_PATTERNS, type Exercise } from '../../data/exercises'
import type { Goal, Level } from './schema'

export interface Prescription {
  sets: number
  reps: string
  restSec: number
}

const REPS: Record<Goal, { compound: [string, number]; isolation: [string, number] }> = {
  strength: { compound: ['4-6', 150], isolation: ['8-10', 90] },
  hypertrophy: { compound: ['6-10', 120], isolation: ['10-15', 75] },
  endurance: { compound: ['12-15', 75], isolation: ['15-20', 45] },
}

const TIMED: Record<Goal, string> = { strength: '20-30 s', hypertrophy: '30-45 s', endurance: '45-60 s' }

const SETS: Record<Level, { compound: number; isolation: number }> = {
  beginner: { compound: 3, isolation: 2 },
  intermediate: { compound: 3, isolation: 3 },
  advanced: { compound: 4, isolation: 3 },
}

export const isCompound = (ex: Pick<Exercise, 'patterns'>) => ex.patterns.some((p) => COMPOUND_PATTERNS.has(p))

export function prescribe(ex: Exercise, goal: Goal, level: Level): Prescription {
  const compound = isCompound(ex)
  const [reps, restSec] = REPS[goal][compound ? 'compound' : 'isolation']
  return {
    sets: SETS[level][compound ? 'compound' : 'isolation'],
    reps: ex.timed ? TIMED[goal] : reps,
    restSec: ex.timed ? 60 : restSec,
  }
}

/** Stima in minuti: serie × (~40 s di lavoro + recupero) + 1 min di preparazione. */
export function estimateMinutes(p: Prescription, unilateral = false): number {
  const work = unilateral ? 70 : 40
  return (p.sets * (work + p.restSec) + 60) / 60
}

export const WARMUP_MIN = 5

export function sessionTips(goal: Goal, level: Level): string[] {
  const tips = ['Inizia con 5 minuti di riscaldamento e 1-2 serie leggere sul primo esercizio.']
  if (level === 'beginner') tips.push('Tecnica prima del carico: chiudi ogni serie con 2-3 ripetizioni di riserva.')
  if (level === 'intermediate') tips.push('Chiudi le serie con 1-2 ripetizioni di riserva e aumenta il carico quando arrivi al limite alto delle ripetizioni.')
  if (level === 'advanced') tips.push("Porta l'ultima serie dei multiarticolari vicino al cedimento tecnico, senza perdere la forma.")
  if (goal === 'strength') tips.push('Recuperi lunghi sui multiarticolari: servono per spingere carichi alti.')
  if (goal === 'endurance') tips.push('Mantieni un ritmo costante e recuperi brevi.')
  return tips
}

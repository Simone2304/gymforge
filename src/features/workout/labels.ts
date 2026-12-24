import type { Goal, Level, Split } from './schema'

export const SPLIT_LABELS: Record<Split, string> = {
  full_body: 'Full Body',
  upper_lower: 'Upper / Lower',
  ppl: 'Push / Pull / Legs',
  custom: 'Muscoli specifici',
}

export const SPLIT_DESCRIPTIONS: Record<Split, string> = {
  full_body: 'Tutto il corpo in ogni seduta. Ideale con 2-3 allenamenti a settimana.',
  upper_lower: 'Alterni parte alta e parte bassa del corpo.',
  ppl: 'Spinta, tirata e gambe in giorni separati.',
  custom: 'Una seduta sui gruppi muscolari che scegli tu.',
}

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Principiante',
  intermediate: 'Intermedio',
  advanced: 'Avanzato',
}

export const GOAL_LABELS: Record<Goal, string> = {
  strength: 'Forza',
  hypertrophy: 'Ipertrofia',
  endurance: 'Resistenza',
}

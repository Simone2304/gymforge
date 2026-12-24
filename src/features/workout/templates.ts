import type { MuscleGroup } from '../../data/catalog'
import type { Pattern } from '../../data/exercises'
import type { Split } from './schema'

/** Uno "slot" della seduta: schemi motori accettati (in ordine di preferenza). */
export interface Slot {
  patterns: Pattern[]
  /** Slot fondamentale: se non si riesce a riempire, l'utente viene avvisato */
  key?: boolean
  /** Per le sedute "muscoli specifici": muscolo da privilegiare */
  muscle?: MuscleGroup
}

export interface DayTemplate {
  name: string
  focus: MuscleGroup[]
  slots: Slot[]
}

const s = (patterns: Pattern[], key = false): Slot => ({ patterns, key })

// Gli slot sono più di quelli che servono: il generatore si ferma quando finisce il tempo.
const FULL_A: DayTemplate = {
  name: 'Full Body A',
  focus: ['quads', 'chest', 'back', 'hamstrings', 'shoulders'],
  slots: [
    s(['squat'], true),
    s(['horizontal_push'], true),
    s(['vertical_pull', 'horizontal_pull'], true),
    s(['hinge', 'knee_flex']),
    s(['vertical_push', 'incline_push']),
    s(['horizontal_pull', 'vertical_pull']),
    s(['lunge', 'knee_ext']),
    s(['lateral_raise']),
    s(['elbow_flex']),
    s(['elbow_ext']),
    s(['core']),
    s(['calf']),
  ],
}
const FULL_B: DayTemplate = {
  name: 'Full Body B',
  focus: ['hamstrings', 'glutes', 'shoulders', 'back', 'chest'],
  slots: [
    s(['hinge', 'squat'], true),
    s(['vertical_push', 'incline_push'], true),
    s(['horizontal_pull', 'vertical_pull'], true),
    s(['lunge', 'squat']),
    s(['incline_push', 'horizontal_push', 'fly']),
    s(['vertical_pull', 'horizontal_pull']),
    s(['knee_flex', 'glute']),
    s(['rear_delt', 'lateral_raise']),
    s(['elbow_ext']),
    s(['elbow_flex']),
    s(['core']),
    s(['calf']),
  ],
}
const FULL_C: DayTemplate = {
  name: 'Full Body C',
  focus: ['glutes', 'quads', 'chest', 'back', 'shoulders'],
  slots: [
    s(['lunge', 'squat'], true),
    s(['incline_push', 'horizontal_push'], true),
    s(['vertical_pull'], true),
    s(['glute', 'hinge']),
    s(['horizontal_pull']),
    s(['lateral_raise', 'vertical_push']),
    s(['knee_ext']),
    s(['knee_flex']),
    s(['elbow_flex']),
    s(['elbow_ext']),
    s(['core']),
  ],
}

const UPPER: DayTemplate = {
  name: 'Upper',
  focus: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
  slots: [
    s(['horizontal_push'], true),
    s(['horizontal_pull'], true),
    s(['vertical_push'], true),
    s(['vertical_pull'], true),
    s(['incline_push', 'fly']),
    s(['lateral_raise', 'rear_delt']),
    s(['elbow_flex']),
    s(['elbow_ext']),
    s(['rear_delt']),
    s(['core']),
  ],
}
const LOWER: DayTemplate = {
  name: 'Lower',
  focus: ['quads', 'hamstrings', 'glutes', 'calves'],
  slots: [
    s(['squat'], true),
    s(['hinge', 'knee_flex'], true),
    s(['lunge', 'squat']),
    s(['knee_ext']),
    s(['knee_flex']),
    s(['glute', 'hip_abd']),
    s(['calf']),
    s(['core', 'lower_back']),
    s(['hip_add']),
  ],
}

const PUSH: DayTemplate = {
  name: 'Push',
  focus: ['chest', 'shoulders', 'triceps'],
  slots: [
    s(['horizontal_push'], true),
    s(['vertical_push'], true),
    s(['incline_push', 'fly']),
    s(['lateral_raise']),
    s(['elbow_ext'], true),
    s(['fly', 'horizontal_push']),
    s(['elbow_ext']),
    s(['lateral_raise']),
  ],
}
const PULL: DayTemplate = {
  name: 'Pull',
  focus: ['back', 'biceps', 'shoulders'],
  slots: [
    s(['vertical_pull'], true),
    s(['horizontal_pull'], true),
    s(['rear_delt']),
    s(['elbow_flex'], true),
    s(['horizontal_pull', 'vertical_pull']),
    s(['shrug']),
    s(['elbow_flex']),
    s(['lower_back', 'core']),
  ],
}
const LEGS: DayTemplate = { ...LOWER, name: 'Legs' }

/** Sequenza dei giorni per split e numero di sedute settimanali. */
export function weekTemplates(split: Exclude<Split, 'custom'>, days: number): DayTemplate[] {
  const suffix = (t: DayTemplate, tag: string) => ({ ...t, name: `${t.name} ${tag}` })
  switch (split) {
    case 'full_body':
      return [FULL_A, FULL_B, FULL_C].slice(0, days)
    case 'upper_lower':
      return days === 4
        ? [suffix(UPPER, 'A'), suffix(LOWER, 'A'), suffix(UPPER, 'B'), suffix(LOWER, 'B')]
        : [UPPER, LOWER]
    case 'ppl':
      return days === 6
        ? [suffix(PUSH, 'A'), suffix(PULL, 'A'), suffix(LEGS, 'A'), suffix(PUSH, 'B'), suffix(PULL, 'B'), suffix(LEGS, 'B')]
        : [PUSH, PULL, LEGS]
  }
}

/** Schemi utili per ogni muscolo, dal multiarticolare all'isolamento. */
const MUSCLE_SLOTS: Record<MuscleGroup, Pattern[][]> = {
  chest: [['horizontal_push'], ['incline_push'], ['fly']],
  back: [['vertical_pull'], ['horizontal_pull'], ['horizontal_pull', 'vertical_pull']],
  shoulders: [['vertical_push'], ['lateral_raise'], ['rear_delt']],
  traps: [['shrug'], ['rear_delt']],
  biceps: [['elbow_flex'], ['elbow_flex']],
  triceps: [['elbow_ext'], ['elbow_ext']],
  forearms: [['elbow_flex']],
  abs: [['core'], ['core']],
  lower_back: [['lower_back'], ['hinge']],
  glutes: [['glute'], ['hinge'], ['lunge']],
  quads: [['squat'], ['knee_ext'], ['lunge']],
  hamstrings: [['hinge'], ['knee_flex']],
  adductors: [['hip_add']],
  abductors: [['hip_abd']],
  calves: [['calf'], ['calf']],
  full_body: [['squat'], ['horizontal_push'], ['vertical_pull'], ['hinge'], ['horizontal_pull'], ['vertical_push']],
}

/** Seduta "muscoli specifici": round-robin tra i muscoli scelti. */
export function customTemplate(muscles: MuscleGroup[]): DayTemplate {
  const queues = muscles.map((m) => MUSCLE_SLOTS[m].map((patterns, i) => ({ patterns, muscle: m, key: i === 0 })))
  const slots: Slot[] = []
  for (let round = 0; queues.some((q) => q.length > round); round++) {
    for (const q of queues) if (q[round]) slots.push(q[round])
  }
  return { name: 'Seduta', focus: muscles, slots }
}

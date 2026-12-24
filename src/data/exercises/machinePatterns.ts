import type { Machine } from '../catalog'
import type { Pattern } from './types'

/**
 * Ricava lo schema motorio di una macchina dal nome.
 * L'ordine conta: le regole più specifiche vengono prima ("leg curl" prima di "curl").
 * Un test garantisce che ogni macchina del catalogo ottenga almeno uno schema.
 */
const RULES: [RegExp, Pattern[]][] = [
  [/rear delt.*fly|fly.*rear delt|pec fly/, ['fly', 'rear_delt']],
  [/leg curl/, ['knee_flex']],
  [/leg extension/, ['knee_ext']],
  [/back extension|lower back/, ['lower_back']],
  [/abductor.*adductor/, ['hip_abd', 'hip_add']],
  [/abduct/, ['hip_abd']],
  [/adduct/, ['hip_add']],
  [/hip thrust|glute/, ['glute']],
  [/calf/, ['calf']],
  [/leg press|hack|pendulum|squat/, ['squat']],
  [/incline/, ['incline_push']],
  [/chest press|bench press|decline/, ['horizontal_push']],
  [/shoulder press|overhead press/, ['vertical_push']],
  [/pectoral|pec deck|\bfly\b/, ['fly']],
  [/pulldown|pull down|lat machine|vertical traction/, ['vertical_pull']],
  [/\brow\b/, ['horizontal_pull']],
  [/triceps|arm extension/, ['elbow_ext']],
  [/curl|biceps/, ['elbow_flex']],
  [/abdominal|crunch|rotary|torso/, ['core']],
]

export function machinePatterns(machine: Pick<Machine, 'name'>): Pattern[] {
  const name = machine.name.toLowerCase()
  for (const [re, patterns] of RULES) if (re.test(name)) return patterns
  return []
}

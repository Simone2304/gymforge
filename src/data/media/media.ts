/**
 * Foto degli esercizi da yuhonas/free-exercise-db (Unlicense, pubblico dominio).
 * Ogni esercizio del dataset ha due foto: posizione iniziale (0.jpg) e finale (1.jpg).
 *
 * - URL fissati a un commit (immutabili) e serviti dalla CDN di jsDelivr.
 * - Tutti gli id sono stati verificati contro il dataset; un test controlla che le
 *   regole coprano il catalogo, `npm run check:media` che gli URL rispondano davvero.
 * - Sono foto INDICATIVE del movimento, non del modello specifico di un produttore.
 */
import type { Machine } from '../catalog/types'

export const MEDIA_COMMIT = 'a304abf2afcf2d2e89db658431f2a1ae52b5ebf1'
export const MEDIA_BASE = `https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@${MEDIA_COMMIT}/exercises/`
export const MEDIA_CREDIT = 'Foto: free-exercise-db (pubblico dominio)'

/** Esercizi della libreria (slug senza "x:") → id nel dataset */
export const LIBRARY_MEDIA: Record<string, string> = {
  'panca-piana-bilanciere': 'Barbell_Bench_Press_-_Medium_Grip',
  'panca-piana-manubri': 'Dumbbell_Bench_Press',
  'panca-multipower': 'Smith_Machine_Bench_Press',
  'panca-inclinata-manubri': 'Incline_Dumbbell_Press',
  'panca-inclinata-bilanciere': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'push-up': 'Pushups',
  dip: 'Dips_-_Chest_Version',
  'croci-manubri': 'Dumbbell_Flyes',
  'croci-cavi': 'Cable_Crossover',
  'military-press': 'Barbell_Shoulder_Press',
  'lento-avanti-manubri': 'Dumbbell_Shoulder_Press',
  'lento-multipower': 'Smith_Machine_Overhead_Shoulder_Press',
  'landmine-press': 'Landmine_Linear_Jammer',
  'alzate-laterali-manubri': 'Side_Lateral_Raise',
  'alzate-laterali-cavo': 'Cable_Seated_Lateral_Raise',
  'alzate-laterali-elastico': 'Lateral_Raise_-_With_Bands',
  trazioni: 'Pullups',
  'lat-machine-avanti': 'Wide-Grip_Lat_Pulldown',
  'lat-monolaterale-cavo': 'One_Arm_Lat_Pulldown',
  'pulley-basso': 'Seated_Cable_Rows',
  'rematore-cavo': 'Seated_One-arm_Cable_Pulley_Rows',
  'rematore-bilanciere': 'Bent_Over_Barbell_Row',
  'rematore-manubrio': 'One-Arm_Dumbbell_Row',
  'rematore-landmine': 'T-Bar_Row_with_Handle',
  'inverted-row': 'Inverted_Row',
  'rematore-elastico': 'Seated_Cable_Rows',
  'face-pull': 'Face_Pull',
  'alzate-posteriori-manubri': 'Reverse_Flyes',
  'band-pull-apart': 'Band_Pull_Apart',
  'scrollate-manubri': 'Dumbbell_Shrug',
  'scrollate-bilanciere': 'Barbell_Shrug',
  'squat-bilanciere': 'Barbell_Squat',
  'squat-multipower': 'Smith_Machine_Squat',
  'goblet-squat': 'Goblet_Squat',
  'affondi-manubri': 'Dumbbell_Lunges',
  'bulgarian-split-squat': 'Split_Squat_with_Dumbbells',
  'step-up': 'Dumbbell_Step_Ups',
  'affondi-corpo-libero': 'Bodyweight_Walking_Lunge',
  'stacco-rumeno-bilanciere': 'Romanian_Deadlift',
  'stacco-rumeno-manubri': 'Stiff-Legged_Dumbbell_Deadlift',
  'stacco-trap-bar': 'Trap_Bar_Deadlift',
  'kettlebell-swing': 'One-Arm_Kettlebell_Swings',
  'hip-thrust-bilanciere': 'Barbell_Hip_Thrust',
  'glute-bridge': 'Barbell_Glute_Bridge',
  'kickback-cavo': 'One-Legged_Cable_Kickback',
  'abduzioni-cavo': 'Thigh_Abductor',
  'abduzioni-elastico': 'Thigh_Abductor',
  'adduzioni-cavo': 'Cable_Hip_Adduction',
  'calf-manubri': 'Standing_Dumbbell_Calf_Raise',
  'calf-multipower': 'Smith_Machine_Calf_Raise',
  hyperextension: 'Hyperextensions_Back_Extensions',
  'curl-bilanciere': 'Barbell_Curl',
  'curl-ez': 'EZ-Bar_Curl',
  'curl-manubri': 'Dumbbell_Alternate_Bicep_Curl',
  'curl-martello': 'Hammer_Curls',
  'curl-scott': 'Preacher_Curl',
  'curl-cavo': 'Standing_Biceps_Cable_Curl',
  'pushdown-cavo': 'Triceps_Pushdown',
  'french-press-ez': 'EZ-Bar_Skullcrusher',
  'estensioni-manubrio': 'Standing_Dumbbell_Triceps_Extension',
  'panca-stretta': 'Close-Grip_Barbell_Bench_Press',
  plank: 'Plank',
  crunch: 'Crunches',
  'leg-raise-sbarra': 'Hanging_Leg_Raise',
  'crunch-cavo': 'Cable_Crunch',
  'crunch-inverso': 'Reverse_Crunch',
  'side-plank': 'Side_Bridge',
  'leg-raise-terra': 'Flat_Bench_Lying_Leg_Raise',
  'bicycle-crunch': 'Air_Bike',
  'russian-twist': 'Russian_Twist',
  'hollow-body-hold': 'Dead_Bug', // nessuna foto dedicata: posizione supina più simile
  'mountain-climber': 'Mountain_Climbers',
  'v-up': 'Jackknife_Sit-Up',
  'hanging-knee-raise': 'Hanging_Leg_Raise',
  'knee-raise-captain': 'Knee_Hip_Raise_On_Parallel_Bars',
  'ab-wheel': 'Ab_Roller',
  'sit-up-panca-declinata': 'Decline_Crunch',
  'woodchopper-cavo': 'Standing_Cable_Wood_Chop',
  'side-bend-manubrio': 'Dumbbell_Side_Bend',
  'pallof-press': 'Pallof_Press',
  'dead-bug': 'Dead_Bug',
}

/**
 * Macchinari (nome in minuscolo) → id nel dataset. L'ordine conta: prima i più specifici.
 * Vale sia per la foto nel catalogo sia per gli esercizi "m:<id>" nelle schede.
 */
export const MACHINE_MEDIA_RULES: [RegExp, string][] = [
  // addome (prima di tutto: nomi composti come "panca addominali declinata")
  [/panca addominali/, 'Decline_Crunch'],
  [/captain|sedia romana/, 'Knee_Hip_Raise_On_Parallel_Bars'],
  [/ab wheel|ruota per addominali/, 'Ab_Roller'],
  [/rotary|torso/, 'Seated_Barbell_Twist'], // nessuna foto della macchina: rotazione del busto da seduti
  // panche (prima delle macchine: "Panca Flat/Incline/Decline" non è una chest press inclinata)
  [/panca scott/, 'Preacher_Curl'],
  [/panca regolabile|flat\/incline/, 'Incline_Dumbbell_Press'],
  [/panca piana/, 'Barbell_Bench_Press_-_Medium_Grip'],
  // macchine
  [/pec fly|fly \/ rear|rear delt \/|pectoral|pec deck|\bfly\b/, 'Butterfly'],
  [/seated leg curl/, 'Seated_Leg_Curl'],
  [/leg curl/, 'Lying_Leg_Curls'],
  [/leg extension/, 'Leg_Extensions'],
  [/back extension|lower back|hyperextension/, 'Hyperextensions_Back_Extensions'],
  [/abduct/, 'Thigh_Abductor'],
  [/adduct/, 'Thigh_Adductor'],
  [/hip thrust/, 'Barbell_Hip_Thrust'],
  [/glute/, 'Glute_Kickback'],
  [/seated calf/, 'Seated_Calf_Raise'],
  [/calf/, 'Standing_Calf_Raises'],
  [/hack|pendulum/, 'Hack_Squat'],
  [/leg press/, 'Leg_Press'],
  [/squat\/lunge|ground base/, 'Barbell_Squat'],
  [/incline/, 'Leverage_Incline_Chest_Press'],
  [/decline/, 'Decline_Smith_Press'],
  [/chest press|bench press/, 'Leverage_Chest_Press'],
  [/shoulder press|overhead press/, 'Machine_Shoulder_Military_Press'],
  [/pulldown|pull down|lat machine|vertical traction/, 'Wide-Grip_Lat_Pulldown'],
  [/low row|seated row|pulley basso/, 'Seated_Cable_Rows'],
  [/\brow\b/, 'Leverage_Iso_Row'],
  [/triceps|arm extension/, 'Machine_Triceps_Extension'],
  [/curl|biceps/, 'Machine_Preacher_Curls'],
  [/abdominal|crunch/, 'Ab_Crunch_Machine'],
  // pesi liberi, panche e rack
  [/manubri/, 'Dumbbell_Bench_Press'],
  [/bilanciere ez/, 'EZ-Bar_Curl'],
  [/bilanciere/, 'Barbell_Squat'],
  [/kettlebell/, 'One-Arm_Kettlebell_Swings'],
  [/trap bar/, 'Trap_Bar_Deadlift'],
  [/power rack|gabbia/, 'Barbell_Squat'],
  [/multipower|smith/, 'Smith_Machine_Squat'],
  [/landmine/, 'Landmine_Linear_Jammer'],
  // cavi e funzionale
  [/crossover|dual adjustable|functional trainer|kinesis/, 'Cable_Crossover'],
  // corpo libero
  [/tappetino|corpo libero/, 'Plank'],
  [/sbarra/, 'Pullups'],
  [/parallele|dip/, 'Dips_-_Chest_Version'],
  [/cinghie|sospensione/, 'Inverted_Row_with_Straps'],
  [/elastici/, 'Band_Pull_Apart'],
  [/plyo box/, 'Front_Box_Jump'],
]

export function machineMediaId(machine: Pick<Machine, 'name'>): string | null {
  const name = machine.name.toLowerCase()
  for (const [re, id] of MACHINE_MEDIA_RULES) if (re.test(name)) return id
  return null
}

export const mediaImages = (datasetId: string): [string, string] => [
  `${MEDIA_BASE}${datasetId}/0.jpg`,
  `${MEDIA_BASE}${datasetId}/1.jpg`,
]

/** Foto per un esercizio di una scheda ("x:<slug>" della libreria o "m:<machineId>"). */
export function exerciseMediaId(exerciseId: string, machineName?: string): string | null {
  if (exerciseId.startsWith('x:')) return LIBRARY_MEDIA[exerciseId.slice(2)] ?? null
  if (exerciseId.startsWith('m:') && machineName) return machineMediaId({ name: machineName })
  return null
}

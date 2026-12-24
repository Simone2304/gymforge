import type { Capability, LibraryExercise, Pattern } from './types'
import type { MuscleGroup } from '../catalog'

type Def = [
  slug: string,
  name: string,
  kind: LibraryExercise['kind'],
  patterns: Pattern[],
  primary: MuscleGroup[],
  secondary: MuscleGroup[],
  requires: Capability[][],
  extra?: { timed?: boolean; unilateral?: boolean },
]

const D: Def[] = [
  // --- Spinta ---
  ['panca-piana-bilanciere', 'Panca piana con bilanciere', 'free', ['horizontal_push'], ['chest'], ['triceps', 'shoulders'], [['barbell', 'flat_bench']]],
  ['panca-piana-manubri', 'Panca piana con manubri', 'free', ['horizontal_push'], ['chest'], ['triceps', 'shoulders'], [['dumbbell', 'flat_bench']]],
  ['panca-multipower', 'Panca al multipower', 'free', ['horizontal_push'], ['chest'], ['triceps', 'shoulders'], [['smith', 'flat_bench']]],
  ['panca-inclinata-manubri', 'Panca inclinata con manubri', 'free', ['incline_push'], ['chest', 'shoulders'], ['triceps'], [['dumbbell', 'adjustable_bench']]],
  ['panca-inclinata-bilanciere', 'Panca inclinata con bilanciere', 'free', ['incline_push'], ['chest', 'shoulders'], ['triceps'], [['barbell', 'adjustable_bench', 'rack']]],
  ['push-up', 'Piegamenti (push-up)', 'bodyweight', ['horizontal_push'], ['chest'], ['triceps', 'shoulders', 'abs'], [['floor']]],
  ['dip', 'Dip alle parallele', 'bodyweight', ['horizontal_push', 'elbow_ext'], ['chest', 'triceps'], ['shoulders'], [['dip_bars']]],
  ['croci-manubri', 'Croci con manubri', 'free', ['fly'], ['chest'], ['shoulders'], [['dumbbell', 'flat_bench']]],
  ['croci-cavi', 'Croci ai cavi', 'cable', ['fly'], ['chest'], ['shoulders'], [['cable_station']]],
  ['military-press', 'Military press con bilanciere', 'free', ['vertical_push'], ['shoulders'], ['triceps', 'abs'], [['barbell', 'rack']]],
  ['lento-avanti-manubri', 'Lento avanti con manubri', 'free', ['vertical_push'], ['shoulders'], ['triceps'], [['dumbbell']]],
  ['lento-multipower', 'Lento avanti al multipower', 'free', ['vertical_push'], ['shoulders'], ['triceps'], [['smith', 'adjustable_bench']]],
  ['landmine-press', 'Landmine press', 'free', ['vertical_push'], ['shoulders', 'chest'], ['triceps'], [['landmine', 'barbell']], { unilateral: true }],
  ['alzate-laterali-manubri', 'Alzate laterali con manubri', 'free', ['lateral_raise'], ['shoulders'], [], [['dumbbell']]],
  ['alzate-laterali-cavo', 'Alzate laterali al cavo', 'cable', ['lateral_raise'], ['shoulders'], [], [['cable_station'], ['low_pulley']], { unilateral: true }],
  ['alzate-laterali-elastico', 'Alzate laterali con elastico', 'free', ['lateral_raise'], ['shoulders'], [], [['bands']]],

  // --- Tirata ---
  ['trazioni', 'Trazioni alla sbarra', 'bodyweight', ['vertical_pull'], ['back'], ['biceps', 'forearms'], [['pullup_bar']]],
  ['lat-machine-avanti', 'Lat machine presa larga', 'cable', ['vertical_pull'], ['back'], ['biceps'], [['lat_pulldown']]],
  ['lat-monolaterale-cavo', 'Lat pulldown monolaterale al cavo', 'cable', ['vertical_pull'], ['back'], ['biceps'], [['cable_station']], { unilateral: true }],
  ['pulley-basso', 'Pulley basso presa stretta', 'cable', ['horizontal_pull'], ['back'], ['biceps'], [['low_pulley']]],
  ['rematore-cavo', 'Rematore al cavo', 'cable', ['horizontal_pull'], ['back'], ['biceps'], [['cable_station']], { unilateral: true }],
  ['rematore-bilanciere', 'Rematore con bilanciere', 'free', ['horizontal_pull'], ['back'], ['biceps', 'lower_back'], [['barbell']]],
  ['rematore-manubrio', 'Rematore con manubrio', 'free', ['horizontal_pull'], ['back'], ['biceps'], [['dumbbell', 'flat_bench']], { unilateral: true }],
  ['rematore-landmine', 'Rematore al landmine', 'free', ['horizontal_pull'], ['back'], ['biceps'], [['landmine', 'barbell']]],
  ['inverted-row', 'Rematore inverso in sospensione', 'bodyweight', ['horizontal_pull'], ['back'], ['biceps', 'abs'], [['suspension'], ['smith']]],
  ['rematore-elastico', 'Rematore con elastico', 'free', ['horizontal_pull'], ['back'], ['biceps'], [['bands']]],
  ['face-pull', 'Face pull al cavo', 'cable', ['rear_delt'], ['shoulders'], ['back', 'traps'], [['cable_station'], ['lat_pulldown']]],
  ['alzate-posteriori-manubri', 'Alzate posteriori con manubri', 'free', ['rear_delt'], ['shoulders'], ['back'], [['dumbbell']]],
  ['band-pull-apart', 'Band pull-apart', 'free', ['rear_delt'], ['shoulders'], ['back'], [['bands']]],
  ['scrollate-manubri', 'Scrollate con manubri', 'free', ['shrug'], ['traps'], ['forearms'], [['dumbbell'], ['trap_bar']]],
  ['scrollate-bilanciere', 'Scrollate con bilanciere', 'free', ['shrug'], ['traps'], ['forearms'], [['barbell'], ['smith']]],

  // --- Gambe ---
  ['squat-bilanciere', 'Squat con bilanciere', 'free', ['squat'], ['quads', 'glutes'], ['hamstrings', 'lower_back', 'abs'], [['barbell', 'rack']]],
  ['squat-multipower', 'Squat al multipower', 'free', ['squat'], ['quads', 'glutes'], ['hamstrings'], [['smith']]],
  ['goblet-squat', 'Goblet squat', 'free', ['squat'], ['quads', 'glutes'], ['abs'], [['dumbbell'], ['kettlebell']]],
  ['affondi-manubri', 'Affondi con manubri', 'free', ['lunge'], ['quads', 'glutes'], ['hamstrings'], [['dumbbell']], { unilateral: true }],
  ['bulgarian-split-squat', 'Bulgarian split squat', 'free', ['lunge'], ['quads', 'glutes'], ['hamstrings'], [['dumbbell', 'flat_bench']], { unilateral: true }],
  ['step-up', 'Step-up sul box', 'bodyweight', ['lunge'], ['quads', 'glutes'], ['calves'], [['box']], { unilateral: true }],
  ['affondi-corpo-libero', 'Affondi a corpo libero', 'bodyweight', ['lunge'], ['quads', 'glutes'], ['hamstrings'], [['floor']], { unilateral: true }],
  ['stacco-rumeno-bilanciere', 'Stacco rumeno con bilanciere', 'free', ['hinge'], ['hamstrings', 'glutes'], ['lower_back'], [['barbell']]],
  ['stacco-rumeno-manubri', 'Stacco rumeno con manubri', 'free', ['hinge'], ['hamstrings', 'glutes'], ['lower_back'], [['dumbbell']]],
  ['stacco-trap-bar', 'Stacco con trap bar', 'free', ['hinge', 'squat'], ['glutes', 'quads', 'hamstrings'], ['back', 'traps'], [['trap_bar']]],
  ['kettlebell-swing', 'Kettlebell swing', 'free', ['hinge'], ['glutes', 'hamstrings'], ['lower_back', 'abs'], [['kettlebell']]],
  ['hip-thrust-bilanciere', 'Hip thrust con bilanciere', 'free', ['glute'], ['glutes'], ['hamstrings'], [['barbell', 'flat_bench']]],
  ['glute-bridge', 'Glute bridge', 'bodyweight', ['glute'], ['glutes'], ['hamstrings'], [['floor']]],
  ['kickback-cavo', 'Kickback al cavo', 'cable', ['glute'], ['glutes'], ['hamstrings'], [['cable_station'], ['low_pulley']], { unilateral: true }],
  ['abduzioni-cavo', 'Abduzioni al cavo', 'cable', ['hip_abd'], ['abductors'], ['glutes'], [['cable_station'], ['low_pulley']], { unilateral: true }],
  ['abduzioni-elastico', 'Abduzioni con elastico', 'free', ['hip_abd'], ['abductors'], ['glutes'], [['bands']]],
  ['adduzioni-cavo', 'Adduzioni al cavo', 'cable', ['hip_add'], ['adductors'], [], [['cable_station'], ['low_pulley']], { unilateral: true }],
  ['calf-manubri', 'Calf raise in piedi con manubri', 'free', ['calf'], ['calves'], [], [['dumbbell']]],
  ['calf-multipower', 'Calf raise al multipower', 'free', ['calf'], ['calves'], [], [['smith']]],
  ['hyperextension', 'Hyperextension', 'bodyweight', ['lower_back'], ['lower_back', 'glutes'], ['hamstrings'], [['hyper']]],

  // --- Braccia ---
  ['curl-bilanciere', 'Curl con bilanciere', 'free', ['elbow_flex'], ['biceps'], ['forearms'], [['barbell']]],
  ['curl-ez', 'Curl con bilanciere EZ', 'free', ['elbow_flex'], ['biceps'], ['forearms'], [['ez_bar']]],
  ['curl-manubri', 'Curl alternato con manubri', 'free', ['elbow_flex'], ['biceps'], ['forearms'], [['dumbbell']]],
  ['curl-martello', 'Curl a martello', 'free', ['elbow_flex'], ['biceps', 'forearms'], [], [['dumbbell']]],
  ['curl-scott', 'Curl alla panca Scott', 'free', ['elbow_flex'], ['biceps'], [], [['preacher', 'ez_bar'], ['preacher', 'dumbbell']]],
  ['curl-cavo', 'Curl al cavo basso', 'cable', ['elbow_flex'], ['biceps'], ['forearms'], [['cable_station'], ['low_pulley']]],
  ['pushdown-cavo', 'Pushdown ai cavi', 'cable', ['elbow_ext'], ['triceps'], [], [['cable_station'], ['lat_pulldown']]],
  ['french-press-ez', 'French press con EZ', 'free', ['elbow_ext'], ['triceps'], [], [['ez_bar', 'flat_bench']]],
  ['estensioni-manubrio', 'Estensioni sopra la testa con manubrio', 'free', ['elbow_ext'], ['triceps'], [], [['dumbbell']]],
  ['panca-stretta', 'Panca presa stretta', 'free', ['elbow_ext'], ['triceps'], ['chest', 'shoulders'], [['barbell', 'flat_bench']]],

  // --- Core ---
  ['plank', 'Plank', 'bodyweight', ['core'], ['abs'], ['lower_back'], [['floor']], { timed: true }],
  ['crunch', 'Crunch a terra', 'bodyweight', ['core'], ['abs'], [], [['floor']]],
  ['leg-raise-sbarra', 'Leg raise alla sbarra', 'bodyweight', ['core'], ['abs'], ['forearms'], [['pullup_bar']]],
  ['crunch-cavo', 'Crunch al cavo', 'cable', ['core'], ['abs'], [], [['cable_station'], ['lat_pulldown']]],
  ['pallof-press', 'Pallof press', 'cable', ['core'], ['abs'], [], [['cable_station'], ['bands']], { unilateral: true }],
  ['dead-bug', 'Dead bug', 'bodyweight', ['core'], ['abs'], [], [['floor']]],
]

export const EXERCISE_LIBRARY: readonly LibraryExercise[] = D.map(
  ([slug, name, kind, patterns, primary, secondary, requires, extra]) => ({
    id: `x:${slug}`,
    name,
    kind,
    patterns,
    primary,
    secondary,
    requires,
    ...extra,
  }),
)

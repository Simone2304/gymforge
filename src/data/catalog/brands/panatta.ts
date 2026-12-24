import { defineLine } from '../define'

export const panatta = [
  ...defineLine('panatta', 'Fit Evo', 'selectorized', [
    ['chest-press', 'Chest Press', ['chest'], ['triceps', 'shoulders']],
    ['pectoral-machine', 'Pectoral Machine', ['chest'], ['shoulders']],
    ['shoulder-press', 'Shoulder Press', ['shoulders'], ['triceps']],
    ['lat-machine', 'Lat Machine', ['back'], ['biceps']],
    ['low-row', 'Low Row', ['back'], ['biceps']],
    ['biceps-machine', 'Biceps Machine', ['biceps'], ['forearms']],
    ['triceps-machine', 'Triceps Machine', ['triceps']],
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['leg-extension', 'Leg Extension', ['quads']],
    ['seated-leg-curl', 'Seated Leg Curl', ['hamstrings']],
    ['abductor', 'Abductor', ['abductors'], ['glutes']],
    ['adductor', 'Adductor', ['adductors']],
    ['abdominal-crunch', 'Abdominal Crunch', ['abs']],
    ['lower-back', 'Lower Back', ['lower_back']],
  ]),
  ...defineLine('panatta', 'Freeweight HP', 'plate_loaded', [
    ['horizontal-chest-press', 'Horizontal Chest Press', ['chest'], ['triceps', 'shoulders']],
    ['inclined-chest-press', 'Inclined Chest Press', ['chest'], ['shoulders', 'triceps']],
    ['lat-pulldown-circular', 'Lat Pulldown Circular', ['back'], ['biceps']],
    ['low-row-circular', 'Low Row Circular', ['back'], ['biceps']],
    ['leg-press-45', 'Leg Press 45°', ['quads', 'glutes'], ['hamstrings']],
    ['hack-squat', 'Hack Squat', ['quads', 'glutes'], ['hamstrings']],
    ['pendulum-squat', 'Pendulum Squat', ['quads', 'glutes']],
    ['hip-thrust', 'Hip Thrust', ['glutes'], ['hamstrings']],
    ['standing-calf', 'Standing Calf', ['calves']],
  ]),
]

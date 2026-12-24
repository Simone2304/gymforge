import { defineLine } from '../define'

export const matrix = [
  ...defineLine('matrix', 'Ultra', 'selectorized', [
    ['converging-chest-press', 'Converging Chest Press', ['chest'], ['triceps', 'shoulders']],
    ['converging-shoulder-press', 'Converging Shoulder Press', ['shoulders'], ['triceps']],
    ['diverging-lat-pulldown', 'Diverging Lat Pulldown', ['back'], ['biceps']],
    ['diverging-seated-row', 'Diverging Seated Row', ['back'], ['biceps']],
    ['rear-delt-pec-fly', 'Rear Delt / Pec Fly', ['chest', 'shoulders']],
    ['biceps-curl', 'Biceps Curl', ['biceps'], ['forearms']],
    ['triceps-press', 'Triceps Press', ['triceps'], ['chest']],
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['leg-extension', 'Leg Extension', ['quads']],
    ['seated-leg-curl', 'Seated Leg Curl', ['hamstrings']],
    ['prone-leg-curl', 'Prone Leg Curl', ['hamstrings']],
    ['hip-abductor', 'Hip Abductor', ['abductors'], ['glutes']],
    ['hip-adductor', 'Hip Adductor', ['adductors']],
    ['glute-trainer', 'Glute Trainer', ['glutes'], ['hamstrings']],
    ['abdominal-crunch', 'Abdominal Crunch', ['abs']],
    ['back-extension', 'Back Extension', ['lower_back']],
  ]),
  ...defineLine('matrix', 'Magnum', 'plate_loaded', [
    ['hack-squat', 'Hack Squat', ['quads', 'glutes'], ['hamstrings']],
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
  ]),
]

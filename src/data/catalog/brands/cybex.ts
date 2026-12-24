import { defineLine } from '../define'

export const cybex = [
  ...defineLine('cybex', 'Eagle NX', 'selectorized', [
    ['chest-press', 'Chest Press', ['chest'], ['triceps', 'shoulders']],
    ['fly-rear-delt', 'Fly / Rear Delt', ['chest', 'shoulders']],
    ['overhead-press', 'Overhead Press', ['shoulders'], ['triceps']],
    ['pulldown', 'Pulldown', ['back'], ['biceps']],
    ['row', 'Row', ['back'], ['biceps']],
    ['arm-curl', 'Arm Curl', ['biceps'], ['forearms']],
    ['arm-extension', 'Arm Extension', ['triceps']],
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['leg-extension', 'Leg Extension', ['quads']],
    ['seated-leg-curl', 'Seated Leg Curl', ['hamstrings']],
    ['prone-leg-curl', 'Prone Leg Curl', ['hamstrings']],
    ['hip-abduction', 'Hip Abduction', ['abductors'], ['glutes']],
    ['hip-adduction', 'Hip Adduction', ['adductors']],
    ['glute', 'Glute', ['glutes'], ['hamstrings']],
    ['ab-crunch', 'Ab Crunch', ['abs']],
    ['back-extension', 'Back Extension', ['lower_back']],
  ]),
  ...defineLine('cybex', 'Plate Loaded', 'plate_loaded', [
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['hack-squat', 'Hack Squat', ['quads', 'glutes'], ['hamstrings']],
  ]),
  ...defineLine('cybex', 'Bravo', 'functional', [['functional-trainer', 'Bravo Functional Trainer', ['full_body']]]),
]

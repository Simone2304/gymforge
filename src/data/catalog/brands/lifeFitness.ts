import { defineLine } from '../define'

export const lifeFitness = [
  ...defineLine('life_fitness', 'Insignia Series', 'selectorized', [
    ['chest-press', 'Chest Press', ['chest'], ['triceps', 'shoulders']],
    ['pectoral-fly-rear-delt', 'Pectoral Fly / Rear Delt', ['chest', 'shoulders']],
    ['shoulder-press', 'Shoulder Press', ['shoulders'], ['triceps']],
    ['pulldown', 'Pulldown', ['back'], ['biceps']],
    ['seated-row', 'Seated Row', ['back'], ['biceps']],
    ['biceps-curl', 'Biceps Curl', ['biceps'], ['forearms']],
    ['triceps-extension', 'Triceps Extension', ['triceps']],
    ['leg-press', 'Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['leg-extension', 'Leg Extension', ['quads']],
    ['seated-leg-curl', 'Seated Leg Curl', ['hamstrings']],
    ['hip-abductor', 'Hip Abductor', ['abductors'], ['glutes']],
    ['hip-adductor', 'Hip Adductor', ['adductors']],
    ['glute', 'Glute', ['glutes'], ['hamstrings']],
    ['abdominal', 'Abdominal', ['abs']],
    ['back-extension', 'Back Extension', ['lower_back']],
  ]),
  ...defineLine('life_fitness', 'Signature Series', 'cable', [
    ['dual-adjustable-pulley', 'Dual Adjustable Pulley', ['full_body']],
  ]),
  ...defineLine('life_fitness', 'Signature Series', 'rack_bench', [
    ['smith-machine', 'Smith Machine', ['chest', 'quads', 'shoulders'], ['glutes', 'triceps']],
  ]),
]

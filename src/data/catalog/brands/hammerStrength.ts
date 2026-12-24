import { defineLine } from '../define'

export const hammerStrength = [
  ...defineLine('hammer_strength', 'Plate-Loaded', 'plate_loaded', [
    ['iso-lateral-bench-press', 'Iso-Lateral Bench Press', ['chest'], ['triceps', 'shoulders']],
    ['iso-lateral-incline-press', 'Iso-Lateral Incline Press', ['chest'], ['shoulders', 'triceps']],
    ['iso-lateral-decline-press', 'Iso-Lateral Decline Press', ['chest'], ['triceps']],
    ['iso-lateral-shoulder-press', 'Iso-Lateral Shoulder Press', ['shoulders'], ['triceps']],
    ['iso-lateral-front-lat-pulldown', 'Iso-Lateral Front Lat Pulldown', ['back'], ['biceps']],
    ['iso-lateral-row', 'Iso-Lateral Row', ['back'], ['biceps', 'shoulders']],
    ['iso-lateral-low-row', 'Iso-Lateral Low Row', ['back'], ['biceps']],
    ['iso-lateral-dy-row', 'Iso-Lateral D.Y. Row', ['back'], ['biceps']],
    ['iso-lateral-leg-press', 'Iso-Lateral Leg Press', ['quads', 'glutes'], ['hamstrings']],
    ['linear-hack-press', 'Linear Hack Press', ['quads', 'glutes'], ['hamstrings']],
    ['iso-lateral-leg-extension', 'Iso-Lateral Leg Extension', ['quads']],
    ['iso-lateral-kneeling-leg-curl', 'Iso-Lateral Kneeling Leg Curl', ['hamstrings']],
    ['seated-calf', 'Seated Calf', ['calves']],
    ['ground-base-squat-lunge', 'Ground Base Squat/Lunge', ['quads', 'glutes'], ['hamstrings']],
  ]),
  ...defineLine('hammer_strength', 'HD Elite', 'rack_bench', [
    ['power-rack', 'Power Rack', ['full_body']],
  ]),
]

import { defineLine } from '../define'

export const bodySolid = [
  ...defineLine('body_solid', 'Pro ClubLine', 'rack_bench', [
    ['power-rack', 'Power Rack', ['full_body']],
    ['flat-incline-decline-bench', 'Panca Flat/Incline/Decline', ['chest'], ['shoulders', 'triceps']],
  ]),
  ...defineLine('body_solid', 'Pro ClubLine', 'plate_loaded', [
    ['leg-press-hack-squat', 'Leg Press & Hack Squat', ['quads', 'glutes'], ['hamstrings']],
  ]),
  ...defineLine('body_solid', 'Pro ClubLine', 'cable', [
    ['functional-trainer', 'Functional Trainer', ['full_body']],
  ]),
  ...defineLine('body_solid', 'Series 7', 'rack_bench', [
    ['smith-machine', 'Smith Machine', ['chest', 'quads', 'shoulders'], ['glutes', 'triceps']],
  ]),
]

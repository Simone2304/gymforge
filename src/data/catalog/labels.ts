import type { Brand, Category, MuscleGroup } from './types'

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Petto',
  back: 'Dorso',
  shoulders: 'Spalle',
  traps: 'Trapezi',
  biceps: 'Bicipiti',
  triceps: 'Tricipiti',
  forearms: 'Avambracci',
  abs: 'Addome / Core',
  lower_back: 'Lombari',
  glutes: 'Glutei',
  quads: 'Quadricipiti',
  hamstrings: 'Femorali',
  adductors: 'Adduttori',
  abductors: 'Abduttori',
  calves: 'Polpacci',
  full_body: 'Total body',
}

export const CATEGORY_LABELS: Record<Category, string> = {
  selectorized: 'Macchine a pacco pesi',
  plate_loaded: 'Macchine a dischi',
  cable: 'Cavi',
  free_weight: 'Pesi liberi',
  rack_bench: 'Rack e panche',
  bodyweight: 'Corpo libero',
  functional: 'Funzionale',
}

export const BRAND_LABELS: Record<Brand, string> = {
  technogym: 'Technogym',
  panatta: 'Panatta',
  life_fitness: 'Life Fitness',
  hammer_strength: 'Hammer Strength',
  cybex: 'Cybex',
  matrix: 'Matrix',
  body_solid: 'Body-Solid',
  generic: 'Generico',
}

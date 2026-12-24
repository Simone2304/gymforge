export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'traps',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'lower_back',
  'glutes',
  'quads',
  'hamstrings',
  'adductors',
  'abductors',
  'calves',
  'full_body',
] as const
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number]

export const CATEGORIES = [
  'selectorized',
  'plate_loaded',
  'cable',
  'free_weight',
  'rack_bench',
  'bodyweight',
  'functional',
] as const
export type Category = (typeof CATEGORIES)[number]

export const BRANDS = [
  'technogym',
  'panatta',
  'life_fitness',
  'hammer_strength',
  'cybex',
  'matrix',
  'body_solid',
  'generic',
] as const
export type Brand = (typeof BRANDS)[number]

export interface Machine {
  /** Stabile e univoco: `${brand}-${linea}-${slug}`. Usato in localStorage e DB. */
  id: string
  name: string
  brand: Brand
  /** Linea di prodotto, es. "Selection 900", "Pure Strength". */
  line?: string
  category: Category
  primary: MuscleGroup[]
  secondary: MuscleGroup[]
  /**
   * Foto: URL https verificato del produttore oppure path locale
   * `/images/machines/<id>.webp` (servito da public/). Se assente → placeholder.
   */
  imageUrl?: string
  /** Credito/licenza della foto, obbligatorio se imageUrl è esterno. */
  imageCredit?: string
}

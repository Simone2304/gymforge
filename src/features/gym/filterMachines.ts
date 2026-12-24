import { BRAND_LABELS, CATEGORY_LABELS, MUSCLE_LABELS } from '../../data/catalog'
import type { Brand, Category, Machine, MuscleGroup } from '../../data/catalog'

export interface MachineFilters {
  query: string
  brand: Brand | null
  muscle: MuscleGroup | null
  category: Category | null
  onlySelected: boolean
}

export const EMPTY_FILTERS: MachineFilters = {
  query: '',
  brand: null,
  muscle: null,
  category: null,
  onlySelected: false,
}

/** minuscolo, senza accenti e punteggiatura: "Leg Press 45°" ≈ "leg press 45" */
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const haystackCache = new WeakMap<Machine, string>()
function haystack(m: Machine): string {
  let h = haystackCache.get(m)
  if (!h) {
    h = normalize(
      [
        m.name,
        BRAND_LABELS[m.brand],
        m.line ?? '',
        CATEGORY_LABELS[m.category],
        ...m.primary.map((g) => MUSCLE_LABELS[g]),
      ].join(' '),
    )
    haystackCache.set(m, h)
  }
  return h
}

export function filterMachines(
  machines: readonly Machine[],
  f: MachineFilters,
  selected: ReadonlySet<string>,
): Machine[] {
  // Limite difensivo: una query enorme non deve bloccare il main thread
  const terms = normalize(f.query.slice(0, 80)).split(' ').filter(Boolean)
  return machines.filter(
    (m) =>
      (!f.brand || m.brand === f.brand) &&
      (!f.category || m.category === f.category) &&
      (!f.muscle || m.primary.includes(f.muscle)) &&
      (!f.onlySelected || selected.has(m.id)) &&
      terms.every((t) => haystack(m).includes(t)),
  )
}

export function groupByBrand(machines: readonly Machine[]): [Brand, Machine[]][] {
  const groups = new Map<Brand, Machine[]>()
  for (const m of machines) {
    const list = groups.get(m.brand)
    if (list) list.push(m)
    else groups.set(m.brand, [m])
  }
  return [...groups]
}

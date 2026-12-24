import type { Brand, Category, Machine, MuscleGroup } from './types'

/** [slug, nome, muscoli primari, muscoli secondari?] */
export type Row = [slug: string, name: string, primary: MuscleGroup[], secondary?: MuscleGroup[]]

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

/** Compatta la definizione di una linea di prodotto: stesso brand, linea e categoria. */
export function defineLine(brand: Brand, line: string | undefined, category: Category, rows: Row[]): Machine[] {
  const prefix = [brand.replace('_', '-'), line ? slugify(line) : null].filter(Boolean).join('-')
  return rows.map(([slug, name, primary, secondary = []]) => ({
    id: `${prefix}-${slug}`,
    name,
    brand,
    line,
    category,
    primary,
    secondary,
  }))
}

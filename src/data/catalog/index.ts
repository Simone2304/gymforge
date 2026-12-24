import { bodySolid } from './brands/bodySolid'
import { cybex } from './brands/cybex'
import { generic } from './brands/generic'
import { hammerStrength } from './brands/hammerStrength'
import { lifeFitness } from './brands/lifeFitness'
import { matrix } from './brands/matrix'
import { panatta } from './brands/panatta'
import { technogym } from './brands/technogym'
import type { Machine } from './types'

export * from './labels'
export * from './types'

/** Ordine di visualizzazione: generico prima (lo hanno tutti), poi i brand. */
export const CATALOG: readonly Machine[] = Object.freeze([
  ...generic,
  ...technogym,
  ...panatta,
  ...lifeFitness,
  ...hammerStrength,
  ...cybex,
  ...matrix,
  ...bodySolid,
])

export const CATALOG_BY_ID: ReadonlyMap<string, Machine> = new Map(CATALOG.map((m) => [m.id, m]))

/** Preset "base" per iniziare in un tap: quello che c'è in quasi ogni palestra. */
export const STARTER_IDS = [
  'generic-pesi-liberi-manubri',
  'generic-pesi-liberi-bilanciere-olimpico',
  'generic-panche-e-rack-panca-piana',
  'generic-panche-e-rack-panca-regolabile',
  'generic-panche-e-rack-power-rack',
  'generic-cavi-cavi-crossover',
  'generic-cavi-lat-machine',
  'generic-cavi-pulley-basso',
  'generic-corpo-libero-tappetino',
  'generic-corpo-libero-sbarra-trazioni',
] as const

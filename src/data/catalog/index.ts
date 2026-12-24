import { bodySolid } from './brands/bodySolid'
import { cybex } from './brands/cybex'
import { generic } from './brands/generic'
import { hammerStrength } from './brands/hammerStrength'
import { lifeFitness } from './brands/lifeFitness'
import { matrix } from './brands/matrix'
import { panatta } from './brands/panatta'
import { technogym } from './brands/technogym'
import { machineMediaId, mediaImages, MEDIA_CREDIT } from '../media/media'
import type { Machine } from './types'

export * from './labels'
export * from './types'

/**
 * Se una macchina non ha una foto propria, usa la foto indicativa del movimento
 * dal dataset open source (vedi data/media).
 */
function withMedia(m: Machine): Machine {
  if (m.imageUrl) return m
  const id = machineMediaId(m)
  return id ? { ...m, imageUrl: mediaImages(id)[0], imageCredit: MEDIA_CREDIT } : m
}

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
].map(withMedia))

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

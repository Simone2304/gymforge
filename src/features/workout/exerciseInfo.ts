import { BRAND_LABELS, CATALOG_BY_ID } from '../../data/catalog'
import { EXERCISE_LIBRARY, machinePatterns, type Pattern } from '../../data/exercises'
import { exerciseGuide, exerciseMediaId, mediaImages, MEDIA_CREDIT, youtubeSearchUrl } from '../../data/media'

const LIBRARY_BY_ID = new Map(EXERCISE_LIBRARY.map((e) => [e.id, e]))

export interface ExerciseInfo {
  images: [string, string] | null
  credit: string
  guide: string
  youtubeUrl: string
  /** Es. "Technogym · Selection 900" per le macchine */
  machineLabel: string | null
}

/** Tutto ciò che serve alla finestra "Come si fa", ricavato dai nostri dati (mai dall'AI). */
export function exerciseInfo(ex: { exerciseId: string; name: string; equipmentIds: readonly string[] }): ExerciseInfo {
  const machine = ex.exerciseId.startsWith('m:') ? CATALOG_BY_ID.get(ex.exerciseId.slice(2)) : undefined
  const lib = LIBRARY_BY_ID.get(ex.exerciseId)
  const patterns: readonly Pattern[] = machine ? machinePatterns(machine) : (lib?.patterns ?? [])
  const mediaId = exerciseMediaId(ex.exerciseId, machine?.name)

  const brand = machine && machine.brand !== 'generic' ? BRAND_LABELS[machine.brand] : null
  const machineLabel = brand ? [brand, machine?.line].filter(Boolean).join(' · ') : null
  const searchName = machine ? [brand, machine.line, machine.name].filter(Boolean).join(' ') : ex.name

  return {
    images: mediaId ? mediaImages(mediaId) : null,
    credit: MEDIA_CREDIT,
    guide: exerciseGuide(ex.exerciseId, patterns, machine?.name),
    youtubeUrl: youtubeSearchUrl(searchName),
    machineLabel,
  }
}

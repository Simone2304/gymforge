import { createPersistentStore } from '../../lib/persistentStore'
import { uuid } from '../../lib/id'
import { parseLogs, sortLogs, ExerciseLogSchema, type ExerciseLog } from './logs'

/** Serie registrate. Ospite: solo su questo dispositivo; loggato: sincronizzate (tabella exercise_logs). */
export const logsStore = createPersistentStore('exercise-logs', parseLogs)

export type NewLog = Omit<ExerciseLog, 'id' | 'performedAt'>

/** Aggiunge una serie (validata). Restituisce null se i dati non sono validi. */
export function addLog(input: NewLog, now = Date.now()): ExerciseLog | null {
  const r = ExerciseLogSchema.safeParse({ ...input, id: uuid(), performedAt: now })
  if (!r.success) return null
  logsStore.update((list) => sortLogs([r.data, ...list]))
  return r.data
}

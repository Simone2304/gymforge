import type { SupabaseClient } from '@supabase/supabase-js'
import { KNOWN_EQUIPMENT_IDS } from '../gym/gymStore'
import { MAX_SAVED_WORKOUTS } from '../workout/workoutState'
import type { RemoteAdapter } from './engine'
import { rowsToGyms, rowsToWorkouts, type EquipmentRow, type GymRow, type WorkoutRow } from './merge'

const PAGE = 1000 // limite di righe per richiesta di PostgREST

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

/**
 * Adapter Supabase. Nessun user_id viene inviato dal client: lo imposta il DB
 * (default auth.uid()) e le policy RLS lo verificano.
 */
export function supabaseRemote(getClient: () => Promise<SupabaseClient>): RemoteAdapter {
  return {
    async pull() {
      const sb = await getClient()
      const equipment: EquipmentRow[] = []
      for (let from = 0; ; from += PAGE) {
        const page = check<EquipmentRow[]>(
          await sb.from('gym_equipment').select('gym_id,equipment_id').order('gym_id').order('equipment_id').range(from, from + PAGE - 1),
        )
        equipment.push(...page)
        if (page.length < PAGE || equipment.length >= 4000) break
      }
      const [gyms, workouts] = await Promise.all([
        sb.from('gyms').select('id,name,updated_at').order('created_at').limit(10),
        sb.from('workouts').select('id,data').order('created_at', { ascending: false }).limit(MAX_SAVED_WORKOUTS),
      ])
      return {
        gyms: rowsToGyms(check<GymRow[]>(gyms), equipment, KNOWN_EQUIPMENT_IDS),
        workouts: rowsToWorkouts(check<WorkoutRow[]>(workouts)),
      }
    },

    async applyGymOps(ops) {
      const sb = await getClient()
      for (const op of ops) {
        switch (op.type) {
          case 'deleteGyms':
            check(await sb.from('gyms').delete().in('id', op.ids))
            break
          case 'upsertGyms':
            check(await sb.from('gyms').upsert(op.gyms, { onConflict: 'id' }))
            break
          case 'removeEquipment':
            check(await sb.from('gym_equipment').delete().eq('gym_id', op.gymId).in('equipment_id', op.ids))
            break
          case 'addEquipment':
            check(
              await sb
                .from('gym_equipment')
                .upsert(
                  op.ids.map((equipment_id) => ({ gym_id: op.gymId, equipment_id })),
                  { onConflict: 'gym_id,equipment_id', ignoreDuplicates: true },
                ),
            )
            break
        }
      }
    },

    async upsertWorkouts(workouts, gymIds) {
      const sb = await getClient()
      const rows = workouts.map((w) => ({
        id: w.id,
        gym_id: gymIds.has(w.gymId) ? w.gymId : null,
        title: w.title,
        source: w.source,
        data: w,
        created_at: new Date(w.createdAt).toISOString(),
      }))
      check(await sb.from('workouts').upsert(rows, { onConflict: 'id', ignoreDuplicates: true }))
    },

    async deleteWorkouts(ids) {
      const sb = await getClient()
      check(await sb.from('workouts').delete().in('id', ids))
    },
  }
}

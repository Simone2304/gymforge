import { beforeAll, describe, expect, it } from 'vitest'
import { asAnon, asUser, createTestDb, createUser, type TestDb } from './supabaseStub'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'
const GYM_A = '10000000-0000-4000-8000-00000000000a'
const GYM_B = '10000000-0000-4000-8000-00000000000b'
const WORKOUT_A = '20000000-0000-4000-8000-00000000000a'

const TABLES = ['profiles', 'gyms', 'gym_equipment', 'workouts', 'exercise_logs'] as const
const LOG_A = '30000000-0000-4000-8000-00000000000a'

let db: TestDb

const count = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).rows.length
const affected = async (sql: string, params: unknown[] = []) => (await db.query(sql, params)).affectedRows ?? 0

beforeAll(async () => {
  db = await createTestDb()
  await createUser(db, A)
  await createUser(db, B)

  await asUser(db, A, async () => {
    await db.query(`insert into public.gyms (id, name) values ($1, 'Palestra di A')`, [GYM_A])
    await db.query(`insert into public.gym_equipment (gym_id, equipment_id) values ($1, 'generic-pesi-liberi-manubri')`, [GYM_A])
    await db.query(`insert into public.workouts (id, gym_id, title, data) values ($1, $2, 'Scheda A', '{"days":[]}')`, [
      WORKOUT_A,
      GYM_A,
    ])
  })
  await asUser(db, B, async () => {
    await db.query(`insert into public.gyms (id, name) values ($1, 'Palestra di B')`, [GYM_B])
  })
}, 30_000)

describe('configurazione', () => {
  it('RLS abilitato e forzato su tutte le tabelle', async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `select relname, relrowsecurity, relforcerowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r' order by relname`,
    )
    // ogni tabella nuova deve essere aggiunta qui consapevolmente (e avere RLS)
    expect(rows.map((r) => r.relname).sort()).toEqual([...TABLES, 'ai_requests'].sort())
    for (const r of rows) {
      expect(r.relrowsecurity, r.relname).toBe(true)
      expect(r.relforcerowsecurity, r.relname).toBe(true)
    }
  })

  it('nessuna policy per anon o public', async () => {
    const { rows } = await db.query<{ roles: string }>(`select roles::text from pg_policies where schemaname = 'public'`)
    for (const r of rows) expect(r.roles).toBe('{authenticated}')
  })

  it('il profilo viene creato alla registrazione', async () => {
    expect(await count(`select 1 from public.profiles where user_id in ($1, $2)`, [A, B])).toBe(2)
  })
})

describe('utente anonimo (solo anon key)', () => {
  for (const t of TABLES) {
    it(`non può leggere ${t}`, async () => {
      await expect(asAnon(db, () => db.query(`select * from public.${t}`))).rejects.toThrow(/permission denied/)
    })
  }

  it('non può scrivere', async () => {
    await expect(
      asAnon(db, () => db.query(`insert into public.gyms (user_id, name) values ($1, 'x')`, [A])),
    ).rejects.toThrow(/permission denied/)
    await expect(asAnon(db, () => db.query(`delete from public.workouts`))).rejects.toThrow(/permission denied/)
  })

  it('non può invocare le funzioni interne', async () => {
    await expect(asAnon(db, () => db.query(`select public.handle_new_user()`))).rejects.toThrow()
  })
})

describe("isolamento tra utenti: B contro i dati di A", () => {
  it('vede solo i propri record', async () => {
    await asUser(db, B, async () => {
      for (const t of TABLES) {
        const { rows } = await db.query<{ user_id: string }>(`select user_id from public.${t}`)
        expect(rows.every((r) => r.user_id === B), t).toBe(true)
      }
      expect(await count(`select 1 from public.gyms where id = $1`, [GYM_A])).toBe(0)
      expect(await count(`select 1 from public.workouts where id = $1`, [WORKOUT_A])).toBe(0)
    })
  })

  it('non può modificare né eliminare i record di A (0 righe toccate)', async () => {
    await asUser(db, B, async () => {
      expect(await affected(`update public.gyms set name = 'hacked' where id = $1`, [GYM_A])).toBe(0)
      expect(await affected(`update public.workouts set title = 'hacked' where id = $1`, [WORKOUT_A])).toBe(0)
      expect(await affected(`update public.profiles set display_name = 'hacked' where user_id = $1`, [A])).toBe(0)
      expect(await affected(`delete from public.gyms where id = $1`, [GYM_A])).toBe(0)
      expect(await affected(`delete from public.gym_equipment where gym_id = $1`, [GYM_A])).toBe(0)
      expect(await affected(`delete from public.workouts where id = $1`, [WORKOUT_A])).toBe(0)
    })
    // verifica da superuser che i dati di A sono intatti
    expect((await db.query<{ name: string }>(`select name from public.gyms where id = $1`, [GYM_A])).rows[0].name).toBe(
      'Palestra di A',
    )
    expect(await count(`select 1 from public.gym_equipment where gym_id = $1`, [GYM_A])).toBe(1)
    expect(await count(`select 1 from public.workouts where id = $1`, [WORKOUT_A])).toBe(1)
  })

  it('non può inserire record a nome di A', async () => {
    await asUser(db, B, async () => {
      await expect(db.query(`insert into public.gyms (user_id, name) values ($1, 'finta')`, [A])).rejects.toThrow(
        /row-level security/,
      )
      await expect(
        db.query(`insert into public.workouts (user_id, title, data) values ($1, 'finta', '{}')`, [A]),
      ).rejects.toThrow(/row-level security/)
    })
  })

  it('non può agganciare attrezzi o schede alla palestra di A', async () => {
    await asUser(db, B, async () => {
      await expect(
        db.query(`insert into public.gym_equipment (gym_id, equipment_id) values ($1, 'generic-cavi-lat-machine')`, [GYM_A]),
      ).rejects.toThrow(/foreign key/)
      await expect(
        db.query(`insert into public.workouts (gym_id, title, data) values ($1, 'x', '{}')`, [GYM_A]),
      ).rejects.toThrow(/foreign key/)
    })
  })

  it('non può "regalare" un proprio record ad A cambiando user_id', async () => {
    await asUser(db, B, async () => {
      await expect(db.query(`update public.gyms set user_id = $1 where id = $2`, [A, GYM_B])).rejects.toThrow(
        /row-level security/,
      )
    })
  })

  it("non può sovrascrivere un record di A con un upsert sullo stesso id", async () => {
    await asUser(db, B, async () => {
      await expect(
        db.query(`insert into public.gyms (id, name) values ($1, 'mia') on conflict (id) do update set name = excluded.name`, [
          GYM_A,
        ]),
      ).rejects.toThrow()
    })
    expect((await db.query<{ name: string }>(`select name from public.gyms where id = $1`, [GYM_A])).rows[0].name).toBe(
      'Palestra di A',
    )
  })
})

describe('vincoli e limiti', () => {
  it('rifiuta dati malformati', async () => {
    await asUser(db, B, async () => {
      await expect(db.query(`insert into public.gyms (name) values ($1)`, ['x'.repeat(41)])).rejects.toThrow(/check/)
      await expect(db.query(`insert into public.gyms (name) values ('   ')`)).rejects.toThrow(/check/)
      await expect(
        db.query(`insert into public.gym_equipment (gym_id, equipment_id) values ($1, '<script>')`, [GYM_B]),
      ).rejects.toThrow(/check/)
      await expect(
        db.query(`insert into public.workouts (title, data) values ('x', '[1,2]')`),
      ).rejects.toThrow(/check/)
      await expect(
        db.query(`insert into public.workouts (title, data, source) values ('x', '{}', 'hacker')`),
      ).rejects.toThrow(/check/)
      // Le schede create a mano sono ammesse (migration manual_workouts)
      await db.query(`insert into public.workouts (title, data, source) values ('Manuale', '{}', 'manual')`)
      await expect(
        db.query(`insert into public.workouts (title, data) values ('x', $1)`, [JSON.stringify({ big: 'x'.repeat(70_000) })]),
      ).rejects.toThrow(/check/)
    })
  })

  it('massimo 10 palestre per utente', async () => {
    const C = '00000000-0000-4000-8000-00000000000c'
    await createUser(db, C)
    await asUser(db, C, async () => {
      for (let i = 0; i < 10; i++) await db.query(`insert into public.gyms (name) values ($1)`, [`g${i}`])
      await expect(db.query(`insert into public.gyms (name) values ('troppe')`)).rejects.toThrow(/Limite/)
    })
  })

  it('eliminando una palestra le schede restano, senza riferimento', async () => {
    const D = '00000000-0000-4000-8000-00000000000d'
    const gym = '10000000-0000-4000-8000-00000000000d'
    await createUser(db, D)
    await asUser(db, D, async () => {
      await db.query(`insert into public.gyms (id, name) values ($1, 'tmp')`, [gym])
      await db.query(`insert into public.workouts (gym_id, title, data) values ($1, 'resta', '{}')`, [gym])
      await db.query(`delete from public.gyms where id = $1`, [gym])
      const { rows } = await db.query<{ gym_id: string | null; user_id: string }>(`select gym_id, user_id from public.workouts`)
      expect(rows).toEqual([{ gym_id: null, user_id: D }])
    })
  })

  it("eliminando l'account si eliminano tutti i suoi dati", async () => {
    await db.query(`delete from auth.users where id = $1`, [A])
    for (const t of TABLES) expect(await count(`select 1 from public.${t} where user_id = $1`, [A]), t).toBe(0)
  })
})

describe('exercise_logs (progressi)', () => {
  // utente dedicato: un test precedente elimina A per verificare la cascata
  const E = '00000000-0000-4000-8000-00000000000e'
  beforeAll(async () => {
    await createUser(db, E)
    await asUser(db, E, () =>
      db.query(
        `insert into public.exercise_logs (id, exercise_id, exercise_name, performed_at, weight_kg, reps)
         values ($1, 'm:generic-macchine-chest-press', 'Chest press', now(), 60, 10)`,
        [LOG_A],
      ),
    )
  })

  it('il proprietario legge le proprie serie; B non le vede, non le elimina, non le modifica', async () => {
    await asUser(db, E, async () => expect(await count(`select 1 from public.exercise_logs where id = $1`, [LOG_A])).toBe(1))
    await asUser(db, B, async () => {
      expect(await count(`select 1 from public.exercise_logs where id = $1`, [LOG_A])).toBe(0)
      expect(await affected(`delete from public.exercise_logs where id = $1`, [LOG_A])).toBe(0)
      await expect(db.query(`update public.exercise_logs set reps = 1 where id = $1`, [LOG_A])).rejects.toThrow(/permission denied/)
      await expect(
        db.query(`insert into public.exercise_logs (user_id, exercise_id, exercise_name, performed_at, reps) values ($1, 'x:plank', 'Plank', now(), 1)`, [E]),
      ).rejects.toThrow(/row-level security/)
    })
    expect(await count(`select 1 from public.exercise_logs where id = $1`, [LOG_A])).toBe(1)
  })

  it('nemmeno il proprietario può modificare una serie (solo inserire ed eliminare)', async () => {
    await asUser(db, E, async () => {
      await expect(db.query(`update public.exercise_logs set reps = 99 where id = $1`, [LOG_A])).rejects.toThrow(/permission denied/)
    })
  })

  it('anon non può leggere né scrivere', async () => {
    await expect(
      asAnon(db, () => db.query(`insert into public.exercise_logs (exercise_id, exercise_name, performed_at, reps) values ('x:plank', 'P', now(), 1)`)),
    ).rejects.toThrow(/permission denied/)
  })

  it('i vincoli rifiutano dati non validi', async () => {
    await asUser(db, B, async () => {
      const bad = [
        `('DROP', 'x', now(), null, 10, null, null)`,
        `('x:plank', '<b>x</b>', now(), null, 10, null, null)`,
        `('x:plank', 'Plank', now(), 2000, 10, null, null)`,
        `('x:plank', 'Plank', now(), null, null, null, null)`,
        `('x:plank', 'Plank', now() + interval '3 days', null, 10, null, null)`,
        `('x:plank', 'Plank', now(), null, 10, null, '<script>')`,
        `('x:plank', 'Plank', now(), null, 0, null, null)`,
      ]
      for (const v of bad) {
        await expect(
          db.query(`insert into public.exercise_logs (exercise_id, exercise_name, performed_at, weight_kg, reps, duration_sec, note) values ${v}`),
          v,
        ).rejects.toThrow(/check/)
      }
      await db.query(
        `insert into public.exercise_logs (exercise_id, exercise_name, performed_at, duration_sec, note) values ('x:plank', 'Plank', now(), 45, 'ok')`,
      )
    })
  })
})


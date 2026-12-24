import { beforeAll, describe, expect, it } from 'vitest'
import { asAnon, asUser, createTestDb, createUser, type TestDb } from './supabaseStub'

const A = '00000000-0000-4000-8000-0000000000a1'
const B = '00000000-0000-4000-8000-0000000000b1'
let db: TestDb

const asService = async <T>(fn: () => Promise<T>) => {
  await db.exec('set role service_role')
  try {
    return await fn()
  } finally {
    await db.exec('reset role')
  }
}
const consume = (user: string, kind: string, hourly = 3, daily = 100, global = 1000) =>
  asService(async () => {
    const { rows } = await db.query<{ r: number }>(`select public.consume_ai_quota($1, $2, $3, $4, $5) as r`, [
      user,
      kind,
      hourly,
      daily,
      global,
    ])
    return rows[0].r
  })

beforeAll(async () => {
  db = await createTestDb()
  await createUser(db, A)
  await createUser(db, B)
}, 30_000)

describe('quota AI', () => {
  it('scala la quota oraria per tipo e poi blocca', async () => {
    expect(await consume(A, 'chat')).toBe(2)
    expect(await consume(A, 'chat')).toBe(1)
    expect(await consume(A, 'chat')).toBe(0)
    expect(await consume(A, 'chat')).toBe(-1)
    // il tipo "generate" ha la sua quota
    expect(await consume(A, 'generate')).toBe(2)
    // un altro utente non è toccato
    expect(await consume(B, 'chat')).toBe(2)
  })

  it('limite giornaliero e globale', async () => {
    const C = '00000000-0000-4000-8000-0000000000c1'
    await createUser(db, C)
    expect(await consume(C, 'generate', 100, 1)).toBe(99)
    expect(await consume(C, 'chat', 100, 1)).toBe(-2)
    const D = '00000000-0000-4000-8000-0000000000d1'
    await createUser(db, D)
    expect(await consume(D, 'chat', 100, 100, 1)).toBe(-3) // ci sono già altre richieste nell'ultima ora
  })

  it('rifiuta argomenti non validi', async () => {
    await expect(consume(A, 'altro')).rejects.toThrow(/invalid/)
  })

  it('utenti e anonimi non possono leggere il contatore né chiamare la funzione', async () => {
    await asUser(db, A, async () => {
      await expect(db.query(`select * from public.ai_requests`)).rejects.toThrow(/permission denied/)
      await expect(db.query(`insert into public.ai_requests (user_id, kind) values ($1, 'chat')`, [A])).rejects.toThrow(
        /permission denied/,
      )
      await expect(db.query(`select public.consume_ai_quota($1, 'chat', 999, 999, 999)`, [A])).rejects.toThrow(
        /permission denied/,
      )
      // e nemmeno "resettare" la propria quota
      await expect(db.query(`delete from public.ai_requests where user_id = $1`, [A])).rejects.toThrow(/permission denied/)
    })
    await asAnon(db, async () => {
      await expect(db.query(`select * from public.ai_requests`)).rejects.toThrow(/permission denied/)
      await expect(db.query(`select public.consume_ai_quota($1, 'chat', 1, 1, 1)`, [A])).rejects.toThrow(/permission denied/)
    })
  })
})

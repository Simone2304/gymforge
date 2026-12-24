import { PGlite } from '@electric-sql/pglite'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Postgres reale (PGlite/WASM) con uno stub minimale di ciò che Supabase fornisce:
 * ruoli anon/authenticated, schema auth, auth.uid() dai claims JWT,
 * e i GRANT permissivi di default di Supabase sullo schema public.
 * Così i test dimostrano che è l'RLS (non l'assenza di grant) a proteggere i dati.
 */
const BOOTSTRAP = `
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create schema auth;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.sub', true),
      current_setting('request.jwt.claims', true)::jsonb ->> 'sub'
    ), ''
  )::uuid
$$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;

-- Default di Supabase: tutto concesso ad anon/authenticated sullo schema public
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
`

const MIGRATIONS_DIR = process.env.GYMFORGE_MIGRATIONS_DIR ?? join(import.meta.dirname, '..', 'migrations')

export async function createTestDb() {
  const db = new PGlite()
  await db.exec(BOOTSTRAP)
  for (const file of readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort()) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'))
  }
  return db
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>

/** Esegue `fn` come utente autenticato con il dato uid (come farebbe PostgREST col JWT). */
export async function asUser<T>(db: TestDb, uid: string, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role authenticated`)
  await db.query(`select set_config('request.jwt.claims', $1, false)`, [JSON.stringify({ sub: uid, role: 'authenticated' })])
  try {
    return await fn()
  } finally {
    await db.exec(`reset role; select set_config('request.jwt.claims', '', false);`)
  }
}

export async function asAnon<T>(db: TestDb, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role anon; select set_config('request.jwt.claims', '', false);`)
  try {
    return await fn()
  } finally {
    await db.exec(`reset role`)
  }
}

/** Crea un utente in auth.users (come superuser, come fa GoTrue). */
export async function createUser(db: TestDb, id: string) {
  await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, `${id.slice(0, 8)}@test.local`])
}

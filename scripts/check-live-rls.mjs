#!/usr/bin/env node
/**
 * Verifica sul progetto Supabase REALE che un client anonimo (con la sola chiave pubblica,
 * esattamente ciò che chiunque può estrarre dal bundle) non possa leggere né scrivere nulla.
 *
 * Uso: node --env-file=.env.local scripts/check-live-rls.mjs
 * Non usa né richiede chiavi segrete.
 */
const url = process.env.VITE_SUPABASE_URL?.replace(/\/+$/, '')
const key = process.env.VITE_SUPABASE_ANON_KEY
if (!url || !key) {
  console.error('VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY mancanti (usa --env-file=.env.local)')
  process.exit(2)
}
if (key.startsWith('sb_secret_')) {
  console.error('Questa è una chiave SEGRETA: lo script deve girare con la chiave pubblica.')
  process.exit(2)
}

const TABLES = ['profiles', 'gyms', 'gym_equipment', 'workouts', 'ai_requests', 'exercise_logs']
const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' }
const DENIED = new Set(['42501']) // permission denied
let failures = 0
let missing = 0

async function probe(label, res) {
  const text = await res.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = text
  }
  const code = body?.code
  if (code === 'PGRST205' || code === '42P01') {
    missing++
    return console.log(`  ?  ${label}: tabella non trovata (migration non applicata?)`)
  }
  if (label.startsWith('RPC') && code === 'PGRST202') {
    return console.log(`  ✓  ${label}: non esposta via API`)
  }
  const denied = res.status === 401 || res.status === 403 || DENIED.has(code)
  const emptyRead = res.ok && Array.isArray(body) && body.length === 0
  if (denied) {
    console.log(`  ✓  ${label}: negato (${res.status} ${code ?? ''})`)
  } else if (emptyRead) {
    console.log(`  ~  ${label}: 200 ma nessun dato (atteso: permesso negato)`)
    failures++
  } else {
    console.log(`  ✗  ${label}: CONSENTITO (${res.status}) ${text.slice(0, 120)}`)
    failures++
  }
}

console.log(`Progetto: ${url}\n`)
for (const t of TABLES) {
  await probe(`SELECT ${t}`, await fetch(`${url}/rest/v1/${t}?select=*&limit=1`, { headers }))
  await probe(
    `INSERT ${t}`,
    await fetch(`${url}/rest/v1/${t}`, { method: 'POST', headers, body: '{}' }), // corpo vuoto: niente errori di schema, decide solo il controllo dei permessi
  )
  await probe(`DELETE ${t}`, await fetch(`${url}/rest/v1/${t}?user_id=not.is.null`, { method: 'DELETE', headers }))
}
for (const fn of ['handle_new_user', 'enforce_row_limit', 'set_updated_at', 'consume_ai_quota']) {
  await probe(`RPC ${fn}`, await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers, body: '{}' }))
}

// Edge Function "ai": deve rifiutare richieste senza utente e origini non ammesse
console.log('')
const fnUrl = `${url}/functions/v1/ai`
const noAuth = await fetch(fnUrl, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: '{}' })
if (noAuth.status === 404) {
  console.log('  ?  Edge Function "ai": non deployata')
} else {
  const ok401 = noAuth.status === 401
  console.log(`  ${ok401 ? '✓' : '✗'}  AI senza token utente: ${noAuth.status}`)
  if (!ok401) failures++
  const withKey = await fetch(fnUrl, { method: 'POST', headers: { apikey: key, Authorization: `Bearer ${key}` }, body: '{}' })
  console.log(`  ${withKey.status === 401 ? '✓' : '✗'}  AI con la sola chiave pubblica: ${withKey.status}`)
  if (withKey.status !== 401) failures++
  const evil = await fetch(fnUrl, { method: 'OPTIONS', headers: { Origin: 'https://evil.example', 'Access-Control-Request-Method': 'POST' } })
  const acao = evil.headers.get('access-control-allow-origin')
  console.log(`  ${!acao ? '✓' : '✗'}  CORS da origine non ammessa: ${evil.status}${acao ? ` (ACAO: ${acao})` : ''}`)
  if (acao) failures++
}

if (missing) {
  console.log(`\n${missing} verifiche saltate: applica supabase/migrations/*.sql al progetto.`)
  process.exit(1)
}
console.log(failures ? `\n✗ ${failures} verifiche fallite` : '\n✓ Nessun accesso anonimo possibile')
process.exit(failures ? 1 : 0)

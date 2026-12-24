#!/usr/bin/env node
/**
 * Cerca segreti nel bundle (dist/) e in tutti i file che git includerebbe
 * (tracciati + non tracciati non ignorati). Esce con codice 1 se trova qualcosa.
 *
 * La chiave pubblica di Supabase (sb_publishable_ / JWT con role "anon") è ammessa:
 * è pubblica per design. Qualsiasi altro token è un errore.
 */
import { execSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const PATTERNS = [
  ['Supabase secret key', /sb_secret_[A-Za-z0-9_-]{10,}/g],
  ['NVIDIA API key', /nvapi-[A-Za-z0-9_-]{20,}/g],
  ['OpenRouter key', /sk-or-v1-[a-f0-9]{20,}/g],
  ['OpenAI-style key', /\bsk-(?:proj-)?[A-Za-z0-9]{32,}/g],
  ['GitHub token', /\b(?:ghp|gho|ghs|github_pat)_[A-Za-z0-9_]{20,}/g],
  ['Private key', /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ['Assegnazione di segreto', /\b(?:SUPABASE_SERVICE_ROLE_KEY|NVIDIA_API_KEY|OPENROUTER_API_KEY)\s*=\s*['"]?[A-Za-z0-9_.-]{12,}/g],
  ['JWT non-anon', /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g],
]

// Valori finti usati nei test per verificare che le chiavi segrete vengano rifiutate
const ALLOW = [/sb_secret_(?:abcdef1234567890|fake1234567890)\b/]

const jwtRole = (token) => {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).role
  } catch {
    return 'illeggibile'
  }
}

function listFiles() {
  const files = new Set()
  const git = execSync('git ls-files -z --cached --others --exclude-standard', { encoding: 'utf8' })
  git.split('\0').filter(Boolean).forEach((f) => files.add(f))
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) walk(p)
      else files.add(p)
    }
  }
  if (existsSync('dist')) walk('dist')
  return [...files].filter((f) => existsSync(f) && statSync(f).isFile() && statSync(f).size < 5_000_000)
}

const findings = []
const files = listFiles()
for (const file of files) {
  if (file === 'package-lock.json' || /\.(png|jpe?g|webp|avif|ico|woff2?)$/i.test(file)) continue
  const text = readFileSync(file, 'utf8')
  for (const [label, re] of PATTERNS) {
    for (const m of text.matchAll(re)) {
      const value = m[0]
      if (ALLOW.some((a) => a.test(value))) continue
      if (label === 'JWT non-anon' && jwtRole(value) === 'anon') continue
      const line = text.slice(0, m.index).split('\n').length
      findings.push(`${file}:${line}  ${label}  ${value.slice(0, 12)}…`)
    }
  }
}

const distFiles = files.filter((f) => f.startsWith('dist')).length
console.log(`Scansionati ${files.length} file (${distFiles} in dist/).`)
if (findings.length) {
  console.error(`\n✗ Possibili segreti trovati:\n  ${findings.join('\n  ')}`)
  process.exit(1)
}
console.log('✓ Nessun segreto trovato.')

#!/usr/bin/env node
/**
 * Genera supabase/functions/_shared/catalog.generated.ts dal catalogo in src/.
 * La Edge Function (Deno) non può importare src/ al deploy: riceve una copia dei soli dati.
 * Un test (edgeData.test.ts) fallisce se il file generato non è aggiornato.
 *
 * Uso: npm run gen:edge
 */
import { writeFileSync } from 'node:fs'
import { createServer } from 'vite'

export async function buildEdgeData() {
  const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
  try {
    const catalog = await server.ssrLoadModule('/src/data/catalog/index.ts')
    const ex = await server.ssrLoadModule('/src/data/exercises/index.ts')

    const machines = catalog.CATALOG.map((m) => ({
      id: m.id,
      name: m.brand === 'generic' ? m.name : `${m.name} (${catalog.BRAND_LABELS[m.brand]}${m.line ? ` ${m.line}` : ''})`,
      category: m.category,
      primary: m.primary,
      patterns: m.category === 'selectorized' || m.category === 'plate_loaded' ? ex.machinePatterns(m) : [],
    }))
    const library = ex.EXERCISE_LIBRARY.map(({ id, name, kind, patterns, primary, requires, timed, unilateral }) => ({
      id,
      name,
      kind,
      patterns,
      primary,
      requires,
      ...(timed ? { timed } : {}),
      ...(unilateral ? { unilateral } : {}),
    }))

    return [
      '// FILE GENERATO da scripts/gen-edge-data.mjs: non modificare a mano (npm run gen:edge)',
      '/* eslint-disable */',
      `export const MACHINES = ${JSON.stringify(machines)} as const`,
      `export const CAPABILITIES: Record<string, readonly string[]> = ${JSON.stringify(ex.EQUIPMENT_CAPABILITIES)}`,
      `export const LIBRARY = ${JSON.stringify(library)} as const`,
      '',
    ].join('\n')
  } finally {
    await server.close()
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  writeFileSync('supabase/functions/_shared/catalog.generated.ts', await buildEdgeData())
  console.log('✓ supabase/functions/_shared/catalog.generated.ts aggiornato')
}

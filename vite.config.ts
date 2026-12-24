import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/**
 * Content-Security-Policy iniettata SOLO nel build di produzione.
 * In dev il React Fast Refresh usa script inline che una CSP stretta bloccherebbe.
 * GitHub Pages non permette header custom, quindi usiamo il meta tag.
 * Nota: frame-ancestors non è supportato via <meta>.
 */
function cspPlugin(): Plugin {
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    // https: per le foto ufficiali dei produttori, data: per placeholder SVG inline
    "img-src 'self' https: data:",
    "font-src 'self'",
    // Supabase (REST, Auth, Edge Functions) — Fase 4/5
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ')

  return {
    name: 'gymforge-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<!-- CSP -->',
        `<meta http-equiv="Content-Security-Policy" content="${csp}" />`,
      )
    },
  }
}

/**
 * Le variabili VITE_* finiscono nel bundle pubblico: se una sembra un segreto, la build si ferma.
 */
function assertNoSecretsInClientEnv(env: Record<string, string>) {
  const jwtRole = (v: string) => {
    try {
      return JSON.parse(Buffer.from(v.split('.')[1], 'base64url').toString()).role as unknown
    } catch {
      return undefined
    }
  }
  for (const [name, value] of Object.entries(env)) {
    const badName = /SERVICE_ROLE|SECRET|PRIVATE|NVIDIA|OPENROUTER|OPENAI|PASSWORD/i.test(name)
    const badValue =
      /^(sb_secret_|nvapi-|sk-|sk_live_|ghp_|github_pat_)/.test(value) ||
      (/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/.test(value) && jwtRole(value) !== 'anon')
    if (badName || badValue) {
      throw new Error(`[security] ${name} sembra un segreto: non può essere una variabile VITE_ (finirebbe nel bundle).`)
    }
  }
}

export default defineConfig(({ command, mode, isPreview }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  assertNoSecretsInClientEnv(env)
  return {
    base: command === 'build' || isPreview ? env.VITE_BASE_PATH || '/gymforge/' : '/',
    plugins: [react(), tailwindcss(), cspPlugin()],
    build: {
      sourcemap: false,
    },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'supabase/tests/**/*.test.ts', 'supabase/functions/**/*.test.ts'],
    },
  }
})

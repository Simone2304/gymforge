// Supabase Edge Function "ai": generatore di schede + chat AI Coach.
// Tutta la logica (e i controlli di sicurezza) è in ../_shared/handler.ts, coperta da test.
import { createClient } from '@supabase/supabase-js'
import { parseAllowedOrigins } from '../_shared/cors.ts'
import { createHandler, type Quotas } from '../_shared/handler.ts'
import { callModel, DEFAULT_BASE_URL, DEFAULT_MODEL } from '../_shared/nim.ts'

const env = (name: string) => Deno.env.get(name)?.trim() || undefined
const int = (name: string, fallback: number) => {
  const n = Number(env(name))
  return Number.isInteger(n) && n > 0 ? n : fallback
}

const SUPABASE_URL = env('SUPABASE_URL')!
const SUPABASE_ANON_KEY = env('SUPABASE_ANON_KEY')!
const SERVICE_KEY = env('SUPABASE_SERVICE_ROLE_KEY')!

// Chiave del modello: solo da segreto server-side (supabase secrets set NVIDIA_API_KEY=...)
const apiKey = env('NVIDIA_API_KEY') ?? env('OPENROUTER_API_KEY')
const baseUrl = env('AI_BASE_URL') ?? (env('NVIDIA_API_KEY') ? DEFAULT_BASE_URL : 'https://openrouter.ai/api/v1')

const quotas: Quotas = {
  chatPerHour: int('AI_CHAT_PER_HOUR', 20),
  generatePerHour: int('AI_GENERATE_PER_HOUR', 6),
  perDay: int('AI_PER_DAY', 60),
  globalPerHour: int('AI_GLOBAL_PER_HOUR', 300),
}

// Client "pubblico" per verificare i JWT; client service_role SOLO per la funzione di quota
const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
const adminClient = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } })

const handler = createHandler({
  allowedOrigins: parseAllowedOrigins(env('ALLOWED_ORIGINS'), env('ALLOW_LOCALHOST') !== 'false'),
  model: apiKey ? { apiKey, baseUrl, model: env('AI_MODEL') ?? DEFAULT_MODEL } : null,
  quotas,
  async verifyUser(token) {
    const { data, error } = await authClient.auth.getUser(token)
    const user = data.user
    if (error || !user || user.is_anonymous || user.role !== 'authenticated') return null
    return { id: user.id }
  },
  async consumeQuota(userId, kind, q) {
    const { data, error } = await adminClient.rpc('consume_ai_quota', {
      p_user: userId,
      p_kind: kind,
      p_hourly: kind === 'chat' ? q.chatPerHour : q.generatePerHour,
      p_daily: q.perDay,
      p_global_hour: q.globalPerHour,
    })
    if (error || typeof data !== 'number') throw new Error(error?.message ?? 'quota rpc failed')
    return data
  },
  callModel: (cfg, messages, opts) => callModel(cfg, messages, opts),
  log: (event, data) => console.log(JSON.stringify({ fn: 'ai', event, ...data })),
})

Deno.serve(handler)

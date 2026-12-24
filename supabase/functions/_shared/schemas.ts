import { z } from 'zod'

// ---------------------------------------------------------------------------
// Limiti (anti-abuso dei crediti AI e anti prompt-stuffing)
// ---------------------------------------------------------------------------
export const LIMITS = {
  bodyBytes: 16_384,
  messageChars: 1_000,
  messages: 12,
  totalChars: 6_000,
  equipment: 400,
  chatMaxTokens: 600,
  generateMaxTokens: 3_200,
  replyChars: 4_000,
} as const

export const EQUIPMENT_ID_RE = /^[a-z0-9-]{1,120}$/

const SPLITS = ['full_body', 'upper_lower', 'ppl', 'custom'] as const
const LEVELS = ['beginner', 'intermediate', 'advanced'] as const
const GOALS = ['strength', 'hypertrophy', 'endurance'] as const
const MUSCLES = [
  'chest', 'back', 'shoulders', 'traps', 'biceps', 'triceps', 'forearms', 'abs', 'lower_back',
  'glutes', 'quads', 'hamstrings', 'adductors', 'abductors', 'calves', 'full_body',
] as const
export const DAYS_BY_SPLIT: Record<(typeof SPLITS)[number], readonly number[]> = {
  full_body: [1, 2, 3],
  upper_lower: [2, 4],
  ppl: [3, 6],
  custom: [1],
}

const equipmentIds = z.array(z.string().regex(EQUIPMENT_ID_RE)).min(1).max(LIMITS.equipment)

// ---------------------------------------------------------------------------
// Richieste
// ---------------------------------------------------------------------------
export const ChatMessageSchema = z.strictObject({
  role: z.enum(['user', 'assistant']),
  content: z.string().min(1).max(LIMITS.messageChars),
})

export const ChatRequestSchema = z
  .strictObject({
    mode: z.literal('chat'),
    messages: z.array(ChatMessageSchema).min(1).max(LIMITS.messages),
    equipmentIds: equipmentIds.optional(),
  })
  .refine((r) => r.messages.at(-1)?.role === 'user', { message: "L'ultimo messaggio deve essere dell'utente" })
  .refine((r) => r.messages.reduce((n, m) => n + m.content.length, 0) <= LIMITS.totalChars, {
    message: 'Conversazione troppo lunga',
  })

export const GeneratorParamsSchema = z
  .strictObject({
    split: z.enum(SPLITS),
    days: z.number().int().min(1).max(6),
    level: z.enum(LEVELS),
    goal: z.enum(GOALS),
    durationMin: z.number().int().min(20).max(120),
    muscles: z.array(z.enum(MUSCLES)).max(6),
    exerciseCount: z.number().int().min(3).max(10).optional(),
  })
  .refine((p) => DAYS_BY_SPLIT[p.split].includes(p.days), { message: 'Giorni non validi' })
  .refine((p) => p.split !== 'custom' || p.muscles.length > 0, { message: 'Muscoli mancanti' })

export const GenerateRequestSchema = z.strictObject({
  mode: z.literal('generate'),
  params: GeneratorParamsSchema,
  equipmentIds,
})

export const AiRequestSchema = z.union([ChatRequestSchema, GenerateRequestSchema])

export type ChatRequest = z.infer<typeof ChatRequestSchema>
export type GenerateRequest = z.infer<typeof GenerateRequestSchema>
export type AiRequest = z.infer<typeof AiRequestSchema>
export type GeneratorParams = z.infer<typeof GeneratorParamsSchema>

// ---------------------------------------------------------------------------
// Risposte (contratto con il frontend)
// ---------------------------------------------------------------------------
export const ERROR_CODES = [
  'origin_not_allowed',
  'method_not_allowed',
  'payload_too_large',
  'unauthorized',
  'invalid_request',
  'rate_limited',
  'daily_limit',
  'service_busy',
  'ai_not_configured',
  'server_misconfigured',
  'ai_auth_failed',
  'ai_model_not_found',
  'ai_upstream_busy',
  'ai_timeout',
  'ai_unavailable',
  'ai_invalid_output',
  'internal',
] as const
export type ErrorCode = (typeof ERROR_CODES)[number]

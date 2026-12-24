import { Bot, Check, ChevronDown, Dumbbell, Loader2, RefreshCw, Save, SlidersHorizontal, Sparkles, TriangleAlert } from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { MUSCLE_GROUPS, MUSCLE_LABELS, type MuscleGroup } from '../data/catalog'
import { callAi } from '../features/ai/aiClient'
import { authStore } from '../features/auth/auth'
import { activeGym } from '../features/gym/gymState'
import { useGymState } from '../features/gym/gymStore'
import { workoutFromAiPlan } from '../features/workout/aiWorkout'
import { WorkoutView } from '../features/workout/components/WorkoutView'
import { generateWorkout, makeTitle, patternLabel, type GenerateResult } from '../features/workout/generator'
import { GOAL_LABELS, LEVEL_LABELS, SPLIT_DESCRIPTIONS, SPLIT_LABELS } from '../features/workout/labels'
import {
  DAYS_BY_SPLIT,
  DURATIONS,
  EXERCISE_COUNT_MAX,
  EXERCISE_COUNT_MIN,
  GOALS,
  LEVELS,
  SPLITS,
  type GeneratorParams,
  type Split,
} from '../features/workout/schema'
import { cleanTextInput } from '../features/workout/textInput'
import { saveWorkout } from '../features/workout/workoutState'
import { paramsStore, workoutsStore } from '../features/workout/workoutStore'
import { cn } from '../lib/cn'
import { newSeed } from '../lib/random'

const DEFAULT_DAYS: Record<Split, number> = { full_body: 3, upper_lower: 4, ppl: 3, custom: 1 }
const MAX_MUSCLES = 6
const SELECTABLE_MUSCLES = MUSCLE_GROUPS.filter((m) => m !== 'full_body')

type Result = GenerateResult | { ok: false; reason: 'ai'; message: string }

const ERRORS: Record<Exclude<GenerateResult, { ok: true }>['reason'], string> = {
  invalid_params: 'Controlla le opzioni scelte.',
  no_equipment: 'Seleziona prima qualche attrezzo nella tua palestra.',
  not_enough_exercises:
    'Con gli attrezzi selezionati non riesco a comporre una seduta completa. Aggiungi qualche attrezzo o prova un altro split.',
}

export function GeneratorPage() {
  const gym = activeGym(useGymState())
  const savedIds = new Set(workoutsStore.use().map((w) => w.id))
  const [params, setParams] = useState<GeneratorParams>(paramsStore.get)
  const [result, setResult] = useState<Result | null>(null)
  const signedIn = authStore.use().status === 'signed_in'
  const [useAi, setUseAi] = useState(false)
  const [aiPending, setAiPending] = useState(false)
  const [title, setTitle] = useState('')
  const [advancedOpen, setAdvancedOpen] = useState(params.exerciseCount !== undefined)
  const resultRef = useRef<HTMLDivElement>(null)

  if (gym.equipmentIds.length === 0) {
    return (
      <>
        <PageHeader eyebrow="Generatore" title="Crea la tua scheda" />
        <EmptyState
          icon={Dumbbell}
          title="Prima, la tua palestra"
          description="Il generatore usa solo gli attrezzi che hai. Selezionane qualcuno per iniziare."
        >
          <Link
            to="/palestra"
            className="inline-flex min-h-11 items-center rounded-full bg-sage px-5 text-sm font-medium text-sage-ink hover:bg-sage-strong"
          >
            Imposta la palestra
          </Link>
        </EmptyState>
      </>
    )
  }

  const update = (patch: Partial<GeneratorParams>) => setParams((p) => ({ ...p, ...patch }))
  const setSplit = (split: Split) =>
    update({ split, days: DAYS_BY_SPLIT[split].includes(params.days) ? params.days : DEFAULT_DAYS[split] })
  const toggleMuscle = (m: MuscleGroup) =>
    update({
      muscles: params.muscles.includes(m)
        ? params.muscles.filter((x) => x !== m)
        : params.muscles.length < MAX_MUSCLES
          ? [...params.muscles, m]
          : params.muscles,
    })

  const canGenerate = params.split !== 'custom' || params.muscles.length > 0

  const scrollToResult = () =>
    requestAnimationFrame(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))

  const generateLocal = () => {
    const r = generateWorkout({ params, equipmentIds: gym.equipmentIds, gym, seed: newSeed(), title })
    setResult(r)
    if (r.ok) paramsStore.update(() => params)
    scrollToResult()
  }

  const generateAi = async () => {
    setAiPending(true)
    setResult(null)
    const res = await callAi<{ plan: unknown }>({ mode: 'generate', params, equipmentIds: gym.equipmentIds }, undefined, 130_000)
    setAiPending(false)
    const workout = res.ok ? workoutFromAiPlan(res.data.plan, params, gym.equipmentIds, gym, title) : null
    if (workout) {
      setResult({ ok: true, workout, missing: [] })
      paramsStore.update(() => params)
    } else {
      setResult({ ok: false, reason: 'ai', message: res.ok ? "L'AI ha risposto in modo non valido. Riprova." : res.message })
    }
    scrollToResult()
  }

  const generate = () => (useAi && signedIn ? void generateAi() : generateLocal())

  return (
    <>
      <PageHeader
        eyebrow="Generatore"
        title="Crea la tua scheda"
        description={`Con i ${gym.equipmentIds.length} attrezzi di "${gym.name}". Nient'altro.`}
      />

      <div className="space-y-6">
        <div>
          <label htmlFor="workout-title" className="mb-2 block text-xs font-medium text-muted">
            Nome della scheda <span className="text-subtle">· facoltativo</span>
          </label>
          <input
            id="workout-title"
            value={title}
            maxLength={80}
            onChange={(e) => setTitle(cleanTextInput(e.target.value, 80))}
            placeholder={useAi && signedIn ? `${makeTitle(params)} · AI` : makeTitle(params)}
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60"
          />
        </div>

        <section aria-labelledby="split-label">
          <p id="split-label" className="mb-2 text-xs font-medium text-muted">
            Tipo di allenamento
          </p>
          <div role="radiogroup" aria-labelledby="split-label" className="grid grid-cols-2 gap-2.5">
            {SPLITS.map((s) => (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={params.split === s}
                onClick={() => setSplit(s)}
                className={cn(
                  'rounded-2xl border p-3.5 text-left transition-colors',
                  params.split === s ? 'border-sage/60 bg-sage/[0.07]' : 'border-line/70 bg-surface hover:border-line',
                )}
              >
                <span className={cn('block text-sm font-medium', params.split === s ? 'text-sage' : 'text-fg')}>
                  {SPLIT_LABELS[s]}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-subtle">{SPLIT_DESCRIPTIONS[s]}</span>
              </button>
            ))}
          </div>
        </section>

        {params.split === 'custom' && (
          <section aria-labelledby="muscles-label">
            <p id="muscles-label" className="mb-2 text-xs font-medium text-muted">
              Gruppi muscolari <span className="text-subtle">· fino a {MAX_MUSCLES}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {SELECTABLE_MUSCLES.map((m) => {
                const on = params.muscles.includes(m)
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleMuscle(m)}
                    disabled={!on && params.muscles.length >= MAX_MUSCLES}
                    className={cn(
                      'h-9 rounded-full border px-3.5 text-sm transition-colors disabled:opacity-40',
                      on ? 'border-sage/60 bg-sage/15 text-sage' : 'border-line bg-surface text-muted hover:text-fg',
                    )}
                  >
                    {MUSCLE_LABELS[m]}
                  </button>
                )
              })}
            </div>
          </section>
        )}

        {params.split !== 'custom' && (
          <Segmented
            label="Allenamenti a settimana"
            options={DAYS_BY_SPLIT[params.split]}
            value={params.days}
            onChange={(days) => update({ days })}
          />
        )}
        <Segmented label="Livello" options={LEVELS} value={params.level} onChange={(level) => update({ level })} format={(l) => LEVEL_LABELS[l]} />
        <Segmented label="Obiettivo" options={GOALS} value={params.goal} onChange={(goal) => update({ goal })} format={(g) => GOAL_LABELS[g]} />
        <Segmented
          label="Durata della seduta"
          options={DURATIONS}
          value={params.durationMin as (typeof DURATIONS)[number]}
          onChange={(durationMin) => update({ durationMin })}
          format={(d) => `${d}′`}
        />

        <section className="rounded-2xl border border-line/70 bg-surface">
          <button
            type="button"
            onClick={() => setAdvancedOpen((o) => !o)}
            aria-expanded={advancedOpen}
            aria-controls="advanced-options"
            className="flex w-full items-center gap-3 p-3.5 text-left"
          >
            <SlidersHorizontal className="size-4 text-muted" aria-hidden />
            <span className="flex-1 text-sm font-medium text-fg">Avanzate</span>
            {params.exerciseCount !== undefined && !advancedOpen && (
              <span className="text-xs text-sage">{params.exerciseCount} esercizi</span>
            )}
            <ChevronDown className={cn('size-4 text-subtle transition-transform', advancedOpen && 'rotate-180')} aria-hidden />
          </button>
          {advancedOpen && (
            <div id="advanced-options" className="space-y-3 border-t border-line/70 p-3.5">
              <label className="flex cursor-pointer items-center justify-between gap-3">
                <span>
                  <span className="block text-sm text-fg">Numero esatto di esercizi</span>
                  <span className="block text-xs text-subtle">
                    {params.exerciseCount === undefined ? 'Automatico, in base alla durata' : 'Per ogni seduta, al posto del limite di tempo'}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={params.exerciseCount !== undefined}
                  onChange={(e) => update({ exerciseCount: e.target.checked ? 6 : undefined })}
                  className="size-5 accent-[var(--color-sage)]"
                />
              </label>
              {params.exerciseCount !== undefined && (
                <div>
                  <div className="mb-1.5 flex items-baseline justify-between">
                    <label htmlFor="exercise-count" className="text-xs text-muted">
                      Esercizi per seduta
                    </label>
                    <span className="text-lg font-semibold text-sage tabular-nums">{params.exerciseCount}</span>
                  </div>
                  <input
                    id="exercise-count"
                    type="range"
                    min={EXERCISE_COUNT_MIN}
                    max={EXERCISE_COUNT_MAX}
                    step={1}
                    value={params.exerciseCount}
                    onChange={(e) => update({ exerciseCount: Number(e.target.value) })}
                    className="w-full accent-[var(--color-sage)]"
                  />
                  <div className="flex justify-between text-[11px] text-subtle tabular-nums">
                    <span>{EXERCISE_COUNT_MIN}</span>
                    <span>{EXERCISE_COUNT_MAX}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {signedIn && (
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line/70 bg-surface p-3.5">
            <Bot className="size-5 shrink-0 text-lilac" aria-hidden />
            <span className="flex-1">
              <span className="block text-sm font-medium text-fg">Genera con l'AI</span>
              <span className="block text-xs text-subtle">Modello open source, sempre e solo con i tuoi attrezzi.</span>
            </span>
            <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} className="size-5 accent-[var(--color-sage)]" />
          </label>
        )}

        <Button className="w-full" onClick={generate} disabled={!canGenerate || aiPending}>
          {aiPending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
          {aiPending ? "L'AI sta preparando la scheda…" : 'Genera scheda'}
        </Button>
        {!canGenerate && <p className="-mt-3 text-center text-xs text-subtle">Scegli almeno un gruppo muscolare.</p>}
      </div>

      <div ref={resultRef} className="scroll-mt-20 md:scroll-mt-6">
        {result && !result.ok && (
          <div role="alert" className="mt-8 flex gap-3 rounded-2xl border border-line bg-surface p-4 text-sm text-muted">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-lilac" aria-hidden />
            <div>
              {result.reason === 'ai' ? result.message : ERRORS[result.reason]}
              {result.reason === 'ai' && (
                <button type="button" onClick={generateLocal} className="mt-2 block text-sage hover:underline">
                  Usa il generatore locale
                </button>
              )}
            </div>
          </div>
        )}

        {result?.ok && (
          <section aria-label="Scheda generata" className="mt-10 border-t border-line/60 pt-8">
            {result.missing.length > 0 && (
              <div className="mb-6 flex gap-3 rounded-2xl border border-lilac/20 bg-lilac/[0.05] p-4 text-sm leading-relaxed text-muted">
                <TriangleAlert className="mt-0.5 size-4 shrink-0 text-lilac" aria-hidden />
                <p>
                  Non ho trovato attrezzi per: <span className="text-fg">{result.missing.map(patternLabel).join(', ')}</span>.{' '}
                  <Link to="/palestra" className="text-sage hover:underline">
                    Aggiungili alla palestra
                  </Link>{' '}
                  per una scheda più completa.
                </p>
              </div>
            )}

            <WorkoutView key={result.workout.id} workout={result.workout} />

            <div className="mt-6 flex gap-2.5">
              {savedIds.has(result.workout.id) ? (
                <Link
                  to={`/schede/${encodeURIComponent(result.workout.id)}`}
                  className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-raised px-5 text-sm font-medium text-sage"
                >
                  <Check className="size-4" aria-hidden />
                  Salvata · apri
                </Link>
              ) : (
                <Button
                  className="flex-1"
                  onClick={() => result.ok && workoutsStore.update((list) => saveWorkout(list, result.workout))}
                >
                  <Save className="size-4" aria-hidden />
                  Salva scheda
                </Button>
              )}
              <Button variant="soft" onClick={generate} disabled={aiPending}>
                <RefreshCw className="size-4" aria-hidden />
                Rigenera
              </Button>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

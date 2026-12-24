import { ArrowRight, ClipboardList, Dumbbell, PencilRuler, Sparkles, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'

interface Step {
  to: string
  icon: LucideIcon
  title: string
  text: string
}

const STEPS: Step[] = [
  {
    to: '/palestra',
    icon: Dumbbell,
    title: 'Imposta la tua palestra',
    text: 'Scegli le macchine e gli attrezzi che hai davvero a disposizione.',
  },
  {
    to: '/genera',
    icon: Sparkles,
    title: 'Genera una scheda',
    text: 'Full Body, Upper/Lower, PPL o i muscoli che vuoi, solo con la tua attrezzatura.',
  },
  {
    to: '/schede',
    icon: ClipboardList,
    title: 'Allenati con calma',
    text: 'Ritrova le schede salvate e seguile dal telefono, esercizio per esercizio.',
  },
]

export function HomePage() {
  return (
    <div className="space-y-8">
      <section className="pt-4 md:pt-0">
        <p className="text-sm text-muted">Ciao 👋</p>
        <h1 className="mt-1 text-3xl leading-tight font-semibold tracking-tight text-balance md:text-4xl">
          Allenamenti su misura per <span className="text-sage">la tua palestra</span>.
        </h1>
        <p className="mt-3 max-w-prose text-[15px] leading-relaxed text-muted">
          Niente esercizi su macchine che non hai. Dici cosa c'è in sala, GymForge pensa al resto.
        </p>
      </section>

      <section aria-labelledby="create-title">
        <h2 id="create-title" className="mb-3 text-xs font-medium tracking-wide text-subtle uppercase">
          Crea una scheda
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Link
            to="/genera"
            className="group rounded-[var(--radius-card)] border border-sage/25 bg-sage/[0.06] p-4 transition-colors hover:border-sage/50"
          >
            <Sparkles className="size-5 text-sage" strokeWidth={1.75} aria-hidden />
            <span className="mt-3 block font-medium text-fg">Generatore</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">Automatico o con l'AI, in pochi secondi.</span>
          </Link>
          <Link
            to="/schede/nuova"
            className="group rounded-[var(--radius-card)] border border-line/70 bg-surface p-4 transition-colors hover:border-line hover:bg-raised"
          >
            <PencilRuler className="size-5 text-lilac" strokeWidth={1.75} aria-hidden />
            <span className="mt-3 block font-medium text-fg">Creazione manuale</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">Scegli tu esercizi, serie e recuperi.</span>
          </Link>
        </div>
      </section>

      <section aria-label="Come funziona" className="space-y-3">
        {STEPS.map(({ to, icon: Icon, title, text }, i) => (
          <Link key={to} to={to} className="group block">
            <Card className="flex items-center gap-4 transition-colors group-hover:border-line group-hover:bg-raised">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-raised text-sage group-hover:bg-surface">
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-subtle">Passo {i + 1}</span>
                <span className="block font-medium text-fg">{title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-muted">{text}</span>
              </span>
              <ArrowRight
                className="size-4 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-sage"
                aria-hidden
              />
            </Card>
          </Link>
        ))}
      </section>
    </div>
  )
}

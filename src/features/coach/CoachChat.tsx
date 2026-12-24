import { RotateCcw, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { LIMITS } from '../../../supabase/functions/_shared/schemas.ts'
import { SafeMarkdown } from '../../components/SafeMarkdown'
import { cn } from '../../lib/cn'
import { coachStore, resetCoach, sendCoachMessage } from './coachStore'

const SUGGESTIONS = ['La leg press è occupata: cosa faccio?', 'Quante serie per crescere di spalle?', 'Alternativa alle trazioni?']

/** Chat con l'AI Coach: caricata solo quando si apre il pannello (chunk separato). */
export default function CoachChat() {
  const { messages, pending, error, remaining } = coachStore.use()
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages.length, pending])

  const send = (text: string) => {
    if (!text.trim() || pending) return
    setDraft('')
    void sendCoachMessage(text)
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    send(draft)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(draft)
    }
  }

  return (
    <>
      <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-fg">AI Coach</p>
          <p className="text-[11px] text-subtle">Conosce gli attrezzi della tua palestra</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={resetCoach} aria-label="Nuova conversazione" className="grid size-9 place-items-center rounded-full text-subtle hover:bg-surface hover:text-fg">
            <RotateCcw className="size-4" />
          </button>
        )}
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-sm text-muted">Ciao! Come posso aiutarti oggi?</p>
            {SUGGESTIONS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} className="block w-full rounded-xl border border-line bg-surface px-3 py-2 text-left text-sm text-muted hover:text-fg">
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === 'user' ? (
            <p key={i} className="ml-8 rounded-2xl rounded-br-md bg-sage/15 px-3.5 py-2 text-sm whitespace-pre-wrap text-fg">
              {m.content}
            </p>
          ) : (
            <div key={i} className="mr-6 rounded-2xl rounded-bl-md bg-surface px-3.5 py-2.5 text-muted">
              <SafeMarkdown>{m.content}</SafeMarkdown>
            </div>
          ),
        )}
        {pending && (
          <div className="mr-6 flex w-16 gap-1 rounded-2xl bg-surface px-3.5 py-3" aria-label="Il coach sta scrivendo">
            {['[animation-delay:0ms]', '[animation-delay:150ms]', '[animation-delay:300ms]'].map((d) => (
              <span key={d} className={cn('size-1.5 animate-pulse rounded-full bg-subtle', d)} />
            ))}
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-xl border border-lilac/20 bg-lilac/[0.05] px-3 py-2 text-sm text-muted">
            {error}
          </p>
        )}
      </div>

      <form onSubmit={onSubmit} className="border-t border-line/70 p-3">
        <div className="flex items-end gap-2">
          <label htmlFor="coach-input" className="sr-only">
            Messaggio per il coach
          </label>
          <textarea
            id="coach-input"
            rows={1}
            value={draft}
            maxLength={LIMITS.messageChars}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Scrivi una domanda…"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-xl border border-line bg-canvas px-3 py-2.5 text-sm text-fg outline-none placeholder:text-subtle focus:border-sage/60"
          />
          <button
            type="submit"
            disabled={pending || !draft.trim()}
            aria-label="Invia"
            className={cn('grid size-10 shrink-0 place-items-center rounded-full bg-sage text-sage-ink transition-opacity', (pending || !draft.trim()) && 'opacity-40')}
          >
            <SendHorizontal className="size-4" />
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-subtle">
          Consigli generali, non sostituiscono un professionista.
          {remaining !== null && remaining <= 5 && ` · ${remaining} richieste rimaste quest'ora`}
        </p>
      </form>
    </>
  )
}

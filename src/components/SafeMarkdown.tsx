import Markdown from 'react-markdown'

/**
 * Markdown per le risposte dell'AI: niente HTML grezzo (skipHtml, nessun rehype-raw),
 * niente link né immagini, solo un piccolo insieme di elementi di testo.
 */
const ALLOWED = ['p', 'strong', 'em', 'ul', 'ol', 'li', 'code', 'br', 'blockquote', 'h3', 'h4', 'hr']

export function SafeMarkdown({ children }: { children: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed [&_li]:ml-4 [&_ol]:list-decimal [&_strong]:font-semibold [&_strong]:text-fg [&_ul]:list-disc">
      <Markdown allowedElements={ALLOWED} unwrapDisallowed skipHtml urlTransform={() => ''}>
        {children}
      </Markdown>
    </div>
  )
}

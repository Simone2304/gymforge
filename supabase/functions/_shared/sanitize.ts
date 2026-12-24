/**
 * Pulizia dei testi in ingresso (utente) e in uscita (modello).
 * Il frontend renderizza comunque solo testo/Markdown senza HTML: questa è difesa in profondità.
 */

// Token speciali dei template di chat dei modelli open source (Llama, ChatML, Mistral…)
const SPECIAL_TOKENS = /<\|[^|>]{0,40}\|>|\[\/?INST\]|<<\/?SYS>>|<\/?s>|<\/?(?:system|assistant|user)>/gi
// oxlint-disable-next-line no-control-regex -- intenzionale: rimuoviamo i caratteri di controllo
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g

/** Testo scritto dall'utente: niente caratteri invisibili / bidi, niente token di template. */
export function cleanUserText(s: string, max: number): string {
  return s.normalize('NFKC').replace(CONTROL, '').replace(SPECIAL_TOKENS, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, max)
}

/** Risposta del modello (chat): Markdown semplice, senza HTML né caratteri di controllo. */
export function cleanModelText(s: string, max = 4000): string {
  return s
    .replace(CONTROL, '')
    .replace(SPECIAL_TOKENS, '')
    .replace(/<[^>]{0,200}>/g, '') // eventuali tag HTML
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '') // immagini Markdown (tracking pixel)
    .replace(/\[([^\]]+)\]\((?:[^)]*)\)/g, '$1') // link Markdown → solo testo
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, max)
}

/** Breve testo su una riga (note, consigli): niente markup né a capo. */
export function cleanInline(s: string, max: number): string {
  return cleanModelText(s, max * 2)
    .replace(/[<>`*_#[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max)
}

/**
 * Euristica anti prompt-injection sui messaggi dell'utente.
 * Non è una garanzia (nessun filtro lo è): la difesa vera è che il modello non ha
 * strumenti né accesso a dati, e le sue uscite sono validate o trattate come testo.
 * Serve a non sprecare crediti su tentativi evidenti.
 */
const INJECTION = [
  /\b(ignore|disregard|forget)\b.{0,40}\b(previous|above|prior|all|your)\b.{0,40}\b(instructions?|rules?|prompts?)\b/i,
  /\b(ignora|dimentica|trascura)\b.{0,40}\b(istruzioni|regole|prompt)\b/i,
  /\b(system|developer)\s*(prompt|message|mode)\b/i,
  /\b(prompt\s*di\s*sistema|istruzioni\s*di\s*sistema)\b/i,
  /\b(you\s+are\s+now|from\s+now\s+on\s+you|d'ora\s+in\s+poi\s+(sei|tu))\b/i,
  /\b(jailbreak|DAN\b|do\s+anything\s+now)/i,
  /\b(reveal|print|show|mostra|rivela|stampa)\b.{0,30}\b(prompt|istruzioni|instructions)\b/i,
]

export const looksLikeInjection = (s: string) => INJECTION.some((re) => re.test(s.normalize('NFKC')))

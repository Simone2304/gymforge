/**
 * Validazione degli URL delle immagini dei macchinari.
 * Ammessi solo:
 *  - URL assoluti https:// (niente http, javascript:, data:, blob:, credenziali nell'URL)
 *  - path locali sotto /images/machines/ con estensione immagine, senza traversal
 * Tutto il resto → null, e il componente mostra il placeholder.
 */

const LOCAL_RE = /^\/images\/machines\/[a-z0-9][a-z0-9._-]*\.(?:webp|avif|jpe?g|png|svg)$/i
const MAX_LEN = 2048

export function safeImageUrl(raw: unknown, baseUrl = '/'): string | null {
  if (typeof raw !== 'string') return null
  const url = raw.trim()
  if (!url || url.length > MAX_LEN) return null

  if (url.startsWith('/')) {
    if (url.includes('..') || url.includes('//') || !LOCAL_RE.test(url)) return null
    // Rispetta il base path di GitHub Pages (es. /gymforge/)
    const base = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl
    return `${base}${url}`
  }

  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') return null
    if (parsed.username || parsed.password) return null
    return parsed.href
  } catch {
    return null
  }
}

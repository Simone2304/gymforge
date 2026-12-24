import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SafeMarkdown } from './SafeMarkdown'

const render = (md: string) => renderToStaticMarkup(<SafeMarkdown>{md}</SafeMarkdown>)

describe('SafeMarkdown (risposte AI)', () => {
  it('rende il Markdown di base', () => {
    const html = render('**Goblet squat**\n\n- 3 serie\n- 10 ripetizioni')
    expect(html).toContain('<strong>Goblet squat</strong>')
    expect(html).toContain('<li>3 serie</li>')
  })

  it.each([
    '<script>alert(1)</script>',
    '<img src=x onerror="alert(1)">',
    '<iframe src="https://evil.com"></iframe>',
    '<a href="javascript:alert(1)">clic</a>',
  ])('non rende mai HTML grezzo: %s', (payload) => {
    const html = render(`Testo ${payload} fine`)
    expect(html).not.toMatch(/<(script|img|iframe|a)\b/i)
    expect(html).not.toMatch(/onerror|javascript:/i)
  })

  it('link e immagini Markdown diventano solo testo', () => {
    const html = render('[clicca qui](javascript:alert(1)) e ![pixel](https://evil.com/p.gif)')
    expect(html).not.toMatch(/<a\b|<img\b|href=|src=/i)
    expect(html).toContain('clicca qui')
  })
})

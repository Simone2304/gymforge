import { describe, expect, it } from 'vitest'
import { safeImageUrl } from './imageUrl'

describe('safeImageUrl', () => {
  it('accetta https', () => {
    expect(safeImageUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg')
  })

  it('accetta path locali e applica il base path', () => {
    expect(safeImageUrl('/images/machines/leg-press.webp')).toBe('/images/machines/leg-press.webp')
    expect(safeImageUrl('/images/machines/leg-press.webp', '/gymforge/')).toBe(
      '/gymforge/images/machines/leg-press.webp',
    )
  })

  it.each([
    'http://example.com/a.jpg',
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    'data:image/svg+xml;base64,PHN2Zz4=',
    'blob:https://example.com/123',
    'https://user:pass@example.com/a.jpg',
    '//evil.com/a.jpg',
    '/images/machines/../../secret.png',
    '/images/machines/a.js',
    '/images/other/a.png',
    '/images/machines//a.png',
    'images/machines/a.png',
    '',
    '   ',
    `https://x.com/${'a'.repeat(3000)}`,
  ])('rifiuta %s', (url) => {
    expect(safeImageUrl(url)).toBeNull()
  })

  it('rifiuta valori non stringa', () => {
    expect(safeImageUrl(undefined)).toBeNull()
    expect(safeImageUrl(42)).toBeNull()
    expect(safeImageUrl({ toString: () => 'https://x.com' })).toBeNull()
  })
})

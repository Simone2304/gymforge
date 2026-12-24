import { describe, expect, it } from 'vitest'
import { adjust, formatClock, initialTimer, MAX_SEC, MIN_SEC, pause, remainingMs, reset, select, start, tick, toggle } from './timerLogic'

describe('timer di recupero', () => {
  it('start / pausa / ripresa mantengono il tempo rimasto', () => {
    let s = start(initialTimer(60), 0)
    expect(remainingMs(s, 20_000)).toBe(40_000)
    s = pause(s, 20_000)
    expect(remainingMs(s, 999_999)).toBe(40_000) // in pausa non scorre
    s = start(s, 100_000)
    expect(remainingMs(s, 110_000)).toBe(30_000)
  })

  it('a fine tempo passa a done e il riavvio riparte dalla durata intera', () => {
    let s = tick(start(initialTimer(30), 0), 30_000)
    expect(s.status).toBe('done')
    s = start(s, 50_000)
    expect(remainingMs(s, 50_000)).toBe(30_000)
  })

  it('tick prima della fine non cambia nulla', () => {
    const s = start(initialTimer(30), 0)
    expect(tick(s, 10_000)).toBe(s)
  })

  it('+/- in corsa sposta la fine; scendere a zero termina il timer', () => {
    let s = adjust(start(initialTimer(60), 0), 15, 10_000)
    expect(remainingMs(s, 10_000)).toBe(65_000)
    s = adjust(s, -120, 10_000)
    expect(s.status).toBe('done')
  })

  it('+/- da fermo cambia la durata, nei limiti', () => {
    expect(adjust(initialTimer(90), 15, 0).duration).toBe(105)
    expect(adjust(initialTimer(10), -60, 0).duration).toBe(MIN_SEC)
    expect(adjust(initialTimer(MAX_SEC), 60, 0).duration).toBe(MAX_SEC)
  })

  it('cambiare preset in corsa riparte con la nuova durata', () => {
    const s = select(start(initialTimer(60), 0), 120, 5_000)
    expect(s.status).toBe('running')
    expect(remainingMs(s, 5_000)).toBe(120_000)
    expect(select(initialTimer(60), 30, 0)).toEqual(initialTimer(30))
  })

  it('toggle e reset', () => {
    const s = toggle(initialTimer(60), 0)
    expect(s.status).toBe('running')
    expect(toggle(s, 1000).status).toBe('paused')
    expect(reset(s)).toEqual(initialTimer(60))
  })

  it('formato mm:ss arrotondato per eccesso', () => {
    expect(formatClock(90_000)).toBe('1:30')
    expect(formatClock(59_001)).toBe('1:00')
    expect(formatClock(4_200)).toBe('0:05')
    expect(formatClock(0)).toBe('0:00')
  })
})

describe('segnale di fine recupero', () => {
  it('tre note ascendenti, brevi e a volume basso', async () => {
    const { CHIME } = await import('./chime')
    expect(CHIME).toHaveLength(3)
    expect(CHIME.map((n) => n.freq)).toEqual([...CHIME.map((n) => n.freq)].sort((a, b) => a - b))
    for (const n of CHIME) expect(n.gain).toBeLessThanOrEqual(0.2)
    expect(Math.max(...CHIME.map((n) => n.at + n.dur))).toBeLessThan(1.5)
  })
})

import { describe, expect, it } from 'vitest'
import { boundaryAt, parseSettings, probabilityText, settingsQuery } from './settings'

describe('shareable model scenarios', () => {
  it('round-trips both samples and all boundary rules, preserving zeros', () => {
    for (const te of [true, false]) for (const rule of ['inclusive', 'strict', 'mixed'] as const) {
      const s = { cut: 'both' as const, te, rule, n: 0, rho: 0.05, range: false, panel: 2 }
      const query = settingsQuery(s, 'v1', 'v2')
      expect(query).toContain('dataset=v1&model=v2')
      expect(parseSettings(query, 8)).toEqual(s)
    }
    expect(parseSettings('?rho=1&n=9&panel=7&rule=other', 8)).toEqual(parseSettings('', 8))
    expect(boundaryAt('mixed', 18)).toBe('inclusive')
    expect(boundaryAt('mixed', 30)).toBe('strict')
  })
  it('preserves extreme probabilities without false certainty', () => {
    expect(probabilityText(0, 'ru')).toBe('0,000')
    expect(probabilityText(0.00001, 'es')).toBe('<0,001')
    expect(probabilityText(0.997434, 'ru')).toBe('0,997')
    expect(probabilityText(0.99999, 'ar')).toBe('>0.999')
    expect(probabilityText(1, 'en')).toBe('1.000')
  })
})

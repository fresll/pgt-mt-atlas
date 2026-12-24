import { describe, expect, it } from 'vitest'
import { atlas } from '../data/atlas'
import { FULL_R, levelPath, RINGS, ringOf, segmentHeight, signOf } from './sign'

/** Площадь закрашенной части: контур разворачивается в ломаную (волна поверхности — две квадратичные кривые). */
function filled(d: string): number {
  const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number)
  const [x0, y0, cx, cy, dx] = n
  const large = n[11]
  const pts: [number, number][] = []
  for (let i = 0; i <= 200; i++) { const t = i / 200; pts.push([x0 + 2 * (1 - t) * t * cx + t * t * dx, y0 + 2 * (1 - t) * t * cy]) }
  for (let i = 0; i <= 200; i++) { const t = i / 200; pts.push([x0 + dx + 2 * (1 - t) * t * (dx - cx) + t * t * dx, y0 - 2 * (1 - t) * t * cy]) }
  const [ex, ey] = pts[pts.length - 1]
  const a0 = Math.atan2(ey, ex)
  const a1 = Math.atan2(y0, x0)
  let sweep = a1 - a0
  while (sweep <= 0) sweep += 2 * Math.PI
  expect(sweep > Math.PI ? 1 : 0).toBe(large)
  for (let i = 1; i < 720; i++) { const a = a0 + (sweep * i) / 720; pts.push([FULL_R * Math.cos(a), FULL_R * Math.sin(a)]) }
  return Math.abs(pts.reduce((s, [x, y], i) => { const [u, v] = pts[(i + 1) % pts.length]; return s + x * v - u * y }, 0)) / 2
}

describe('embryo sign', () => {
  it('fills an AREA equal to the published share for every observation', () => {
    for (const o of atlas.landscape) {
      if (o.q === 'not_detected' || !o.value) continue
      const d = levelPath(o.value / 100)
      if (d === 'full') { expect(o.value).toBeGreaterThan(99.9); continue }
      expect(filled(d!) / (Math.PI * FULL_R ** 2)).toBeCloseTo(o.value / 100, 2)
    }
  })
  it('draws nothing for zero, everything for 100% and half for 50%', () => {
    expect(levelPath(0)).toBeNull()
    expect(levelPath(1)).toBe('full')
    expect(segmentHeight(0.5)).toBeCloseTo(1, 6)
  })
  it('keeps ND, intervals and derived values distinguishable from exact ones', () => {
    const signs = atlas.landscape.map(signOf)
    expect(signs.filter((s) => s.q === 'not_detected')).toHaveLength(58)
    expect(signs.filter((s) => s.q === 'interval').map((s) => [s.low, s.high])).toEqual([[26, 45], [84, 88]])
    expect(signs.filter((s) => s.special)).toHaveLength(atlas.landscape.filter((o) => o.non_candidate).length)
  })
  it('gives each record a stable outline', () => {
    for (const o of atlas.landscape) {
      expect(ringOf(o.id)).toBe(ringOf(o.id))
      expect(ringOf(o.id)).toBeGreaterThanOrEqual(0)
      expect(ringOf(o.id)).toBeLessThan(RINGS)
    }
  })
})

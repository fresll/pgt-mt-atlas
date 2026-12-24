import { describe, expect, it } from 'vitest'
import { atlas } from '../data/atlas'
import { axisValue, byValue, layoutField, layoutGrid } from './fieldLayout'

const groups = atlas.landscape_blocks.map((b) => ({ key: b.variant, obs: atlas.landscape.filter((o) => o.variant === b.variant) }))

describe('embryo field layout', () => {
  for (const width of [320, 390, 768, 1024, 1500]) {
    const f = layoutField(groups, width)
    it(`places all 187 embryos once, inside the drawing and without overlap (${width}px)`, () => {
      expect(f.at.size).toBe(187)
      expect(new Set(f.at.keys())).toEqual(new Set(atlas.landscape.map((o) => o.id)))
      const points = [...f.at.values()]
      for (const [i, p] of points.entries()) {
        expect(p.x - f.r).toBeGreaterThanOrEqual(0)
        expect(p.x + f.r).toBeLessThanOrEqual(width)
        expect(p.y - f.r).toBeGreaterThan(f.top)
        expect(p.y + f.r).toBeLessThan(f.bottom)
        for (const q of points.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThanOrEqual(f.r * 2)
      }
    })
    it(`keeps every quantified value on the axis and every ND result off it (${width}px)`, () => {
      for (const o of atlas.landscape) {
        const p = f.at.get(o.id)!
        const v = axisValue(o)
        if (v === null) {
          expect(o.q).toBe('not_detected')
          expect(p.x + f.r).toBeLessThanOrEqual(f.nd.x + f.nd.w)
          expect(p.x + f.r).toBeLessThan(f.x(0))
        } else expect(p.x).toBeCloseTo(f.x(v), 6)
      }
    })
    it(`keeps each embryo in the row of its variant (${width}px)`, () => {
      expect(f.rows.map((r) => r.key)).toEqual(groups.map((g) => g.key))
      for (const [i, row] of f.rows.entries()) for (const o of groups[i].obs) {
        const y = f.at.get(o.id)!.y
        expect(y).toBeGreaterThan(row.y)
        expect(y).toBeLessThan(row.y + row.h)
      }
    })
  }
  it('uses the upper bound for intervals and never a midpoint', () => {
    const intervals = atlas.landscape.filter((o) => o.q === 'interval')
    expect(intervals.map((o) => [o.low, o.high, axisValue(o)])).toEqual([[26, 45, 45], [84, 88, 88]])
  })
  it('orders the grid from ND results to the highest value and loses nobody', () => {
    const grid = layoutGrid(atlas.landscape, 1200, 44)
    expect(grid.at.size).toBe(187)
    const order = [...grid.at.keys()]
    const values = order.map((id) => axisValue(atlas.landscape.find((o) => o.id === id)!) ?? -1)
    expect(values).toEqual([...values].sort((a, b) => a - b))
    expect(order).toEqual([...atlas.landscape].sort(byValue).map((o) => o.id))
  })
})

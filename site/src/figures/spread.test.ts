import { describe, expect, it } from 'vitest'
import { packDots, spreadLabels } from './spread'

describe('label and dot spreading', () => {
  it('leaves distant labels in place', () => expect(spreadLabels([10, 100, 200], 20)).toEqual([10, 100, 200]))
  it('keeps order, minimum gap and bounds', () => {
    const ys = [50, 52, 51, 49, 300, 301, 5]
    const out = spreadLabels(ys, 18, 0, 310)
    const order = ys.map((y, i) => ({ y, o: out[i] })).sort((a, b) => a.y - b.y)
    for (let i = 1; i < order.length; i++) expect(order[i].o - order[i - 1].o).toBeGreaterThanOrEqual(18 - 1e-9)
    expect(Math.min(...out)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...out)).toBeLessThanOrEqual(310)
  })
  it('separates identical dots without moving them along the axis', () => {
    const xs = [10, 10, 10, 11, 40]
    const off = packDots(xs, 12)
    for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length; j++)
      expect(Math.hypot(xs[i] - xs[j], off[i] - off[j])).toBeGreaterThanOrEqual(11.3)
  })
})

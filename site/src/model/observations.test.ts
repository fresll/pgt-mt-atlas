import { describe, expect, it } from 'vitest'
import { atlas, obsByVariant } from '../data/atlas'
import { summarizeInput, teSubset } from './observations'

describe('scenario input composition', () => {
  it('preserves every legacy numerator and denominator without changing observations', () => {
    const before = JSON.stringify(atlas.landscape)
    for (const [v, obs] of obsByVariant()) {
      for (const cut of [18, 30]) {
        const got = summarizeInput(obs, cut)
        expect({ k: got.k, n: got.n }).toEqual(atlas.stats.fig3.by_variant[v][cut === 18 ? 'le18' : 'le30'])
      }
    }
    expect(JSON.stringify(atlas.landscape)).toBe(before)
  })

  it('distinguishes strict <30 from inclusive <=30 for an exact boundary value', () => {
    const obs = obsByVariant().get('m.3243A>G')!
    expect(summarizeInput(obs, 30).k).toBe(53)
    expect(summarizeInput(obs, 30, 'strict').k).toBe(52)
  })

  it('reports missing stages/LOD and crossing intervals without inventing classifications', () => {
    expect(summarizeInput(atlas.landscape, 18)).toMatchObject({ n: 187, sources: 12, blastocysts: 79, unspecifiedStage: 57, ndWithoutLod: 43 })
    expect(summarizeInput(obsByVariant().get('m.10197G>A')!, 30)).toMatchObject({ k: 5, n: 9, crossingIntervals: 1 })
    expect(summarizeInput([], 18)).toMatchObject({ k: 0, n: 0, fraction: null, wilson: null })
    expect(() => summarizeInput([], NaN)).toThrow(RangeError)
  })
})

describe('measurement qualifiers and derived samples', () => {
  it('distinguishes an actual zero from ND and respects the reported detection limit', () => {
    const zero = summarizeInput(atlas.landscape, 0)
    expect(zero).toMatchObject({ k: 0, confirmed: 0, failed: 129, unknown: 58, nd: 58, ndWithoutLod: 43, fraction: null })
    expect(summarizeInput(atlas.landscape, 0, 'strict')).toMatchObject({ unknown: 0, k: 0, failed: 187 })
    const nd = atlas.landscape.find(o => o.q === 'not_detected' && o.lod === 3)!
    expect(summarizeInput([nd], 2).unknown).toBe(1)
    expect(summarizeInput([nd], 3, 'strict').confirmed).toBe(1)
    expect(summarizeInput([{ ...nd, q: 'exact', value: 0 }], 0).confirmed).toBe(1)
    expect(summarizeInput(obsByVariant().get('m.10197G>A')!, 30)).toMatchObject({ k: 5, confirmed: 5, possible: 6 })
  })
  it('uses the TE-only means exactly once and never modifies a published mean', () => {
    const all = obsByVariant().get('m.3243A>G')!
    const te = teSubset(all)
    expect(teSubset(atlas.landscape)).toHaveLength(71)
    expect(teSubset(obsByVariant().get('m.10191T>C')!)).toHaveLength(0)
    expect(summarizeInput(te, 18)).toMatchObject({ k: 15, n: 20 })
    expect(summarizeInput(te, 30, 'strict')).toMatchObject({ k: 18, n: 20 })
    expect(te.filter(o => o.cf_values_pct)).toHaveLength(6)
    expect(te.find(o => o.id === 'HL-heindryckx2014-011')!.value).toBe(7.8)
    expect(all.find(o => o.id === 'HL-heindryckx2014-011')!.value).toBe(11.3)
    expect(new Set(te.map(o => o.id)).size).toBe(te.length)
  })
})

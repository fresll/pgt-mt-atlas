import { expect, it } from 'vitest'
import { atlas, label, pubById } from '../data/atlas'
import { locatorText } from '../i18n/paired'
import { differenceText, pairCsv, pairDifference, pairPositions } from './pairs'

const rows = atlas.offspring.filter(p => p.in_figure)
const pair = (id: string) => atlas.offspring.find(p => p.id === id)!

it('distinguishes differences, bounds and two non-detections in every export', () => {
  const count = (kind: string) => rows.filter(p => pairDifference(p).qualifier === kind).length
  expect([count('exact'), count('lower_bound'), count('both_not_detected')]).toEqual([9, 5, 16])
  expect(differenceText(pair('C14b'), 'ru', '', true)).toBe('Δ ≥ −1,8')
  expect(differenceText(pair('C5b'), 'en', '')).toBe('≥ −12')
  expect(pairCsv(pair('C15'))).toMatchObject({
    embryo_pct: null, value_pct: null, delta_pp: null, delta_qualifier: 'both_not_detected',
    embryo_lod_pct: 3, lod_pct: 3,
  })
  expect(pairCsv(pair('C13')).embryo_raw).toMatch(/^<5%/)
  expect(pairCsv(pair('C13')).delta_qualifier).toBeNull()
})

it('preserves exact quantitative coordinates and groups overlaps on separate ND axes', () => {
  const groups = pairPositions(rows)
  expect(groups.flatMap(g => g.pairs)).toHaveLength(30)
  const group = (id: string) => groups.find(g => g.pairs.some(p => p.id === id))!
  for (const id of ['C5e', 'C5f', 'C5g', 'C5h']) expect(group(id)).toMatchObject({ x: 12, xaxis: 'x', yaxis: 'y' })
  expect(group('C14b')).toMatchObject({ x: 1.8, xaxis: 'x', yaxis: 'y2' })
  expect(group('C14b').pairs.map(p => p.id)).toEqual(['C14b', 'C14c', 'C14d'])
  expect(group('C15')).toMatchObject({ xaxis: 'x2', yaxis: 'y2' })
  expect(group('C15').pairs).toHaveLength(16)
})

it('retains the correct materials and source identifiers in all five languages', () => {
  expect(pubById.tofilo2026.pub_status).toBe('published')
  expect(atlas.concordance.filter(f => f.fraction === 'remaining_te')).toHaveLength(4)
  expect(atlas.concordance.filter(f => f.fraction === 'icm_plus')).toHaveLength(4)
  expect(atlas.cleavage.filter(c => c.range_qualifier === 'exact')).toHaveLength(19)
  for (const lang of ['ru', 'en', 'es', 'zh-Hans', 'ar'] as const) {
    for (const id of ['icm_plus', 'residual_cells', 'residual_embryo', 'fetal_placental_mean']) {
      const field = id === 'fetal_placental_mean' ? 'tissue' : 'fraction'
      expect(label(field, id, lang)).not.toBe(id)
      if (lang !== 'en') expect(label(field, id, lang)).not.toBe(label(field, id, 'en'))
    }
    const locator = locatorText(pair('C15').embryo_locator, lang)
    expect(locator).toContain('PGT')
    if (lang !== 'en') expect(locator).not.toMatch(/Child|blood|blastomere/)
  }
})

import type { Lang, OffspringPair } from '../data/atlas'
import { pubById } from '../data/atlas'
import { fmt } from './format'

/** One descriptor drives plotting, tooltips, detail cards, the table and downloads. */
export function pairDifference(p: OffspringPair) {
  if (!p.in_figure) return { qualifier: null, value: null }
  const tissueND = p.q === 'not_detected'
  const embryoND = p.emb_q === 'not_detected'
  if (tissueND && embryoND) return { qualifier: 'both_not_detected', value: null }
  const tissue = tissueND ? 0 : p.value
  const embryo = embryoND ? 0 : p.emb
  if (tissue === null || embryo === null) return { qualifier: null, value: null }
  return {
    qualifier: tissueND ? 'lower_bound' : embryoND ? 'upper_bound' : 'exact',
    value: Number((tissue - embryo).toFixed(10)),
  }
}

export function differenceText(p: OffspringPair, lang: Lang, bothND: string, equation = false) {
  const d = pairDifference(p)
  if (d.value === null) return d.qualifier === 'both_not_detected' ? bothND : '—'
  const sign = d.qualifier === 'lower_bound' ? '≥ ' : d.qualifier === 'upper_bound' ? '≤ ' : equation ? '= ' : ''
  return (equation ? 'Δ ' : '') + sign + fmt(d.value, lang, 2).replace('-', '−')
}

export function pairCsv(p: OffspringPair) {
  const d = pairDifference(p)
  return {
    id: p.id, child: p.child, variant: p.variant, publication: p.pub, pmid: pubById[p.pub]?.pmid,
    source_locator: p.source_locator, carrier_id: p.carrier_id, doi: pubById[p.pub]?.doi,
    embryo_pct: p.emb_q === 'not_detected' ? null : p.emb, embryo_qualifier: p.emb_q,
    embryo_raw: p.emb_raw, embryo_lod_pct: p.emb_lod, embryo_publication: p.embryo_publication,
    embryo_locator: p.embryo_locator, embryo_doi: pubById[p.embryo_publication]?.doi, phase: p.phase,
    tissue: p.tissue, tissue_raw: p.tissue_raw, value_pct: p.q === 'not_detected' ? null : p.value,
    value_raw: p.value_raw, qualifier: p.q, lod_pct: p.lod, components_pct: p.components_pct,
    delta_pp: d.value, delta_qualifier: d.qualifier, age: p.age, method: p.method, in_figure: p.in_figure,
    outcome_locator: p.outcome_locator, source_type: p.source_type, linkage: p.linkage,
    review_dois: p.reviews.map(r => r.doi).join(';'),
  }
}

/** Non-detections use separate, non-numeric axes. Never jitter quantitative data. */
export function pairPositions(points: OffspringPair[]) {
  const groups = new Map<string, { x: number; y: number; xaxis: string; yaxis: string; pairs: OffspringPair[] }>()
  for (const p of points) {
    const x = p.emb_q === 'not_detected' ? 0.5 : p.emb
    const y = p.q === 'not_detected' ? 0.5 : p.value
    if (x === null || y === null) continue
    const xaxis = p.emb_q === 'not_detected' ? 'x2' : 'x'
    const yaxis = p.q === 'not_detected' ? 'y2' : 'y'
    const key = [xaxis, x, yaxis, y, p.q].join('/')
    const g = groups.get(key) ?? { x, y, xaxis, yaxis, pairs: [] }
    g.pairs.push(p)
    groups.set(key, g)
  }
  return [...groups.values()]
}

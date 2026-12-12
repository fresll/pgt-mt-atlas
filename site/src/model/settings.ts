import type { Boundary } from './observations'
import { fmtFixed } from '../lib/format'
import type { Lang } from '../data/atlas'

export const correlations = [0, 0.05, 0.1, 0.2, 0.4]
export type ModelSettings = {
  cut: 'both' | '18' | '30'
  rule: Boundary | 'mixed'
  rho: number
  n: number
  te: boolean
  range: boolean
  panel: number
}

export function boundaryAt(rule: ModelSettings['rule'], limit: number): Boundary {
  return rule === 'mixed' ? limit === 18 ? 'inclusive' : 'strict' : rule
}

export function parseSettings(search: string, nMax: number): ModelSettings {
  const params = new URLSearchParams(search)
  const cut = params.get('cut'), rule = params.get('rule')
  const n = Number(params.get('n') || NaN), rho = Number(params.get('rho')), panel = Number(params.get('panel'))
  return {
    cut: cut === '18' || cut === '30' ? cut : 'both',
    rule: rule === 'strict' || rule === 'mixed' ? rule : 'inclusive',
    n: Number.isInteger(n) && n >= 0 && n <= nMax ? n : 3,
    rho: correlations.includes(rho) ? rho : 0,
    te: params.get('sample') !== 'all',
    range: params.get('range') !== '0',
    panel: panel === 1 || panel === 2 ? panel : 0,
  }
}

export function settingsQuery(s: ModelSettings, dataset: string, model: string) {
  return new URLSearchParams({
    cut: s.cut, rule: s.rule, sample: s.te ? 'te' : 'all', n: String(s.n), rho: String(s.rho),
    range: s.range ? '1' : '0', panel: String(s.panel), dataset, model,
  }).toString()
}

export function probabilityText(p: number, lang: Lang) {
  if (p > 0 && p < 0.001) return '<' + fmtFixed(0.001, lang, 3)
  if (p < 1 && p > 0.999) return '>' + fmtFixed(0.999, lang, 3)
  return fmtFixed(p, lang, 3)
}

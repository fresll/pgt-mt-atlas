import type { EmbryoObservation } from '../data/atlas'
import { wilson95 } from './scenario'

export type Boundary = 'inclusive' | 'strict'
export type Classification = 'pass' | 'fail' | 'unknown'

/** One observation per embryo. Keep published values untouched in the mixed dataset. */
export function teSubset(rows: EmbryoObservation[]): EmbryoObservation[] {
  return rows.flatMap(o => {
    if (o.stage !== 'blastocyst') return []
    if (o.sample === 'te_biopsy') return [o]
    if (o.sample !== 'te_with_cf' || o.te_only_pct === undefined) return []
    return [{ ...o, sample: 'te_biopsy', value: o.te_only_pct, derivation: 'mean_of_biopsies' }]
  })
}

/** Measurement-based classification, before any scenario assumptions. ND is not zero. */
export function classify(o: EmbryoObservation, threshold: number, boundary: Boundary = 'inclusive'): Classification {
  const passes = (x: number) => boundary === 'inclusive' ? x <= threshold : x < threshold
  if (o.q === 'exact' && o.value !== null) return passes(o.value) ? 'pass' : 'fail'
  if (o.q === 'interval' && o.low !== null && o.high !== null) {
    if (passes(o.high)) return 'pass'
    return passes(o.low) ? 'unknown' : 'fail'
  }
  if (!passes(0)) return 'fail'
  if (passes(100)) return 'pass'
  // A published upper limit denotes h < limit, so equality suffices even for a strict rule.
  const limit = o.q === 'not_detected' ? o.lod : o.q === 'less_than' ? o.value : null
  return limit !== null && limit > 0 && limit <= threshold ? 'pass' : 'unknown'
}

/** Preserve the published ND convention only for the two reference cuts. */
export function counted(o: EmbryoObservation, threshold: number, boundary: Boundary = 'inclusive') {
  const result = classify(o, threshold, boundary)
  return result === 'pass' || (result === 'unknown' && o.q === 'not_detected' && (threshold === 18 || threshold === 30))
}

export function summarizeInput(obs: EmbryoObservation[], threshold: number, boundary: Boundary = 'inclusive') {
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 100) throw new RangeError('Threshold must be within [0, 100]')
  if (boundary !== 'inclusive' && boundary !== 'strict') throw new RangeError('Invalid boundary rule')
  let confirmed = 0, failed = 0, crossingIntervals = 0, nd = 0, ndWithoutLod = 0, k = 0
  for (const o of obs) {
    const result = classify(o, threshold, boundary)
    if (result === 'pass') confirmed++
    if (result === 'fail') failed++
    if (result === 'unknown' && o.q === 'interval') crossingIntervals++
    if (o.q === 'not_detected') {
      nd++
      if (o.lod === null) ndWithoutLod++
    }
    if (counted(o, threshold, boundary)) k++
  }
  const unknown = obs.length - confirmed - failed
  const defined = obs.length > 0 && (!unknown || threshold === 18 || threshold === 30)
  return {
    k, n: obs.length, confirmed, failed, unknown, possible: obs.length - failed,
    fraction: defined ? k / obs.length : null,
    wilson: defined ? wilson95(k, obs.length) : null,
    sources: new Set(obs.map((o) => o.pub)).size,
    blastocysts: obs.filter((o) => o.stage === 'blastocyst').length,
    unspecifiedStage: obs.filter((o) => o.stage === 'unspecified').length,
    nd, ndWithoutLod, crossingIntervals,
  }
}

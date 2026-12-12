import { Link } from 'react-router-dom'
import { ScientificText } from '../../components/ScientificText'
import { PubRef } from '../../components/ui'
import { atlas, type EmbryoObservation } from '../../data/atlas'
import { useLang } from '../../i18n'
import { fmt, pct } from '../../lib/format'
import { modelCopy } from '../../model/copy'

export function ThresholdReferences() {
  const c = modelCopy(useLang())
  return <p className="small">
    {c.thresholds} <bdi dir="ltr">18%</bdi> — <PubRef id="hellebrekers2012" />.{' '}
    {c.newcastle} <bdi dir="ltr">&lt;30%</bdi> — <PubRef id="hyslop2025" />. {c.guide}
  </p>
}

export function LiuReference() {
  return <a dir="ltr" href="https://www.frontiersin.org/journals/endocrinology/articles/10.3389/fendo.2026.1805736/full#T1" target="_blank" rel="noreferrer">Liu et al., 2026</a>
}

export function SpathContext() {
  const c = modelCopy(useLang())
  return <><ScientificText text={c.spath} /> <PubRef id="spath2021" /></>
}

export function MixedSample({ o }: { o: EmbryoObservation }) {
  const lang = useLang()
  const c = modelCopy(lang)
  if (o.te_only_pct === undefined || !o.te_values_pct || !o.cf_values_pct) return null
  return <div data-mixed={o.id}>
    <bdi dir="ltr">TE + CF = {pct(o.value, lang, 2)}</bdi> · <strong>{c.derived}</strong>{' '}
    <bdi dir="ltr">({o.te_values_pct.map(v => fmt(v, lang, 2)).join(' + ')}) / {o.te_values_pct.length} ≈ {pct(o.te_only_pct, lang, 2)}</bdi>
    {' '}<bdi dir="ltr">[CF: {o.cf_values_pct.map(v => pct(v, lang, 2)).join(', ')}]</bdi>
  </div>
}

export function MixedSampleDetails() {
  const lang = useLang()
  const c = modelCopy(lang)
  return <details>
    <summary>{c.derived} · Heindryckx et al., 2014</summary>
    <p>{c.mixed} <PubRef id="heindryckx2014" /></p>
    <ul className="small">{atlas.landscape.filter(o => o.te_only_pct !== undefined).map(o =>
      <li key={o.id}><Link dir="ltr" to={`/${lang}/science/data/?id=${o.id}`}>{o.id}</Link> <MixedSample o={o} /></li>)}</ul>
  </details>
}

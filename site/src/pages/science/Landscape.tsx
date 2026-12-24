import { TableFrame } from '../../components/TableFrame'
import { publicationText } from '../../i18n/arabic-text'
import { sourceText } from '../../i18n/source-text-en'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { DataTable } from '../../components/DataTable'
import { EmbryoField, SignLegend, type FieldView } from '../../components/EmbryoField'
import { SignIcon } from '../../components/EmbryoSign'
import { Detail, ObservedBadge, PubRef, Seg } from '../../components/ui'
import { atlas, label, obsByVariant, pubById, type EmbryoObservation } from '../../data/atlas'
import { signOf } from '../../figures/sign'
import { useLang, useT } from '../../i18n'
import { figureCopy } from '../../i18n/figures'
import { pct } from '../../lib/format'
import { obsValueText } from '../../lib/obs'
import { summarizeInput } from '../../model/observations'
import { modelCopy } from '../../model/copy'
import { MixedSample, MixedSampleDetails, SpathContext, ThresholdReferences } from './ModelContext'
import { PageTitle } from '../../components/Layout'

const STAGES = ['cleavage', 'morula', 'blastocyst', 'arrested', 'unspecified']
const VARIANTS = atlas.landscape_blocks.map((b) => b.variant)
const REFERENCES = [18, 30]

export function ObservationDetail({ o, onClose }: { o: EmbryoObservation; onClose?: () => void }) {
  const t = useT()
  const lang = useLang()
  const c = modelCopy(lang)
  const copy = figureCopy(lang)
  const p = pubById[o.pub]
  return (
    <Detail
      title={`${t('common.selected')}: ${o.id}`}
      onClose={onClose}
      lead={
        <div className="passport">
          <SignIcon s={signOf(o)} size={132} />
          <div>
            <p className="passport-kind">{copy.passport}</p>
            <p className="passport-value">{obsValueText(o, lang, t)}</p>
            <p><bdi dir="ltr">{o.variant}</bdi> · {publicationText(p?.short ?? o.pub, lang)}</p>
            <p className="small no-print"><Link to={`/${lang}/science/data/?id=${encodeURIComponent(o.id)}`}>{copy.openRecord}</Link></p>
          </div>
        </div>
      }
      rows={[
        [t('common.value'), obsValueText(o, lang, t)],
        [t('common.variant'), o.variant],
        [c.derived, o.te_only_pct !== undefined ? <MixedSample o={o} /> : null],
        [c.maternal, o.maternal_status ? <>{o.participant_id && <bdi dir="ltr">{o.participant_id} · </bdi>}{o.maternal_status === 'detected' ? c.detected : o.maternal_status === 'not_detected' ? t('common.notDetected') : c.unknown}</> : null],
        [t('common.source'), <><PubRef id={o.pub} showStatus />{o.source_locator && <div className="small">{sourceText(o.source_locator, lang)}</div>}</>],
        [t('common.pmid'), p?.pmid ? <a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`} target="_blank" rel="noreferrer">{p.pmid}</a> : null],
        [t('common.stage'), `${label('stage', o.stage, lang)} — «${sourceText(o.stage_raw, lang)}»`],
        [t('common.sample'), o.te_only_pct !== undefined ? label('sample_type', o.sample, lang) : `${label('sample_type', o.sample, lang)} — «${sourceText(o.material_raw, lang)}»`],
        [t('common.derivation'), <>{label('derivation', o.derivation, lang)}{o.derivation_evidence && <span className="muted"> · {sourceText(o.derivation_evidence, lang)}</span>}</>],
        [t('common.note'), sourceText(o.note ?? '', lang)],
        [t('common.variantClass'), <VariantClassText variant={o.variant} />],
        [t('common.provenance'), t('common.sheetRow', { sheet: sourceText(o.src.sheet, lang), row: o.src.row })],
        [t('common.legacyId'), o.legacy_id],
      ]}
    >
      {o.te_only_pct !== undefined && <p className="small">{c.mixed}</p>}
      {o.pub === 'spath2021' && <p className="small"><SpathContext /></p>}
    </Detail>
  )
}

/** Класс варианта и его основание (etl/atlas_etl/curation/variant_classification.yaml). */
export function VariantClassText({ variant }: { variant: string }) {
  const t = useT()
  const lang = useLang()
  const c = atlas.variant_classes[variant]
  if (!c) return null
  return (
    <>
      {label('variant_class', c.class, lang)}
      <span className="muted small">
        {' '}· {t(`common.classBasis.${c.status}`, { source: publicationText(pubById[c.publication]?.short ?? c.publication, lang), locator: sourceText(c.locator ?? '', lang), date: c.checked })}
      </span>
    </>
  )
}

export default function Landscape() {
  const t = useT()
  const lang = useLang()
  const copy = modelCopy(lang)
  const figure = figureCopy(lang)
  const [mode, setMode] = useState<'article' | 'explore'>('article')
  const [view, setView] = useState<FieldView>('variant')
  const [threshold, setThreshold] = useState(18)
  const [stages, setStages] = useState<string[]>(STAGES)
  const [selected, setSelected] = useState<string | null>(null)

  const explore = mode === 'explore'
  const obs = useMemo(() => (explore ? atlas.landscape.filter((o) => stages.includes(o.stage)) : atlas.landscape), [explore, stages])
  const thresholds = explore ? [threshold] : REFERENCES
  const current = summarizeInput(obs, explore ? threshold : 18)
  const groups = obsByVariant(obs)
  // выбор согласован с фильтрами: скрытое фильтром наблюдение не показывается
  const sel = selected ? obs.find((o) => o.id === selected) ?? null : null
  return (
    <article>
      <p>
        <ObservedBadge /> {explore && <span className="badge warn">{t('badge.outsideArticle')}</span>}
      </p>
      <PageTitle title={t('landscape.title')} />
      <h1>{t('landscape.title')}</h1>
      <p className="subtitle">{t('landscape.subtitle')}</p>
      <p className="lead">{t('landscape.lead')}</p>
      <p className="key-finding" data-testid="key-finding">
        {explore ? <><strong>{copy.current}</strong> · <bdi dir="ltr">h ≤{pct(threshold, lang)} · n = {current.n}</bdi>{' '}
          {current.n === 0 ? copy.none : <>{copy.nd} {current.nd} · {t('model.ndCount', { n: current.ndWithoutLod })} · {copy.pass} {current.confirmed} · {copy.fail} {current.failed} · {copy.unknown} {current.unknown}</>}</> : <>
        <strong>{t('common.main')} · {copy.whole}.</strong>{' '}
        {t('landscape.main', {
          list: Object.entries(atlas.stats.fig3.by_variant)
            .filter(([, v]) => v.n >= 20)
            .sort((a, b) => b[1].le18.k / b[1].le18.n - a[1].le18.k / a[1].le18.n)
            .map(([variant, v]) => `${variant} — ${v.le18.k} ${lang === 'ar' ? 'من' : lang === 'zh-Hans' ? '/' : lang === 'ru' ? 'из' : lang === 'es' ? 'de' : 'of'} ${v.le18.n}`)
            .join('; '),
        })}</>}
      </p>

      <SignLegend />
      <div className="controls">
        <span>
          {figure.layout}:{' '}
          <Seg label={figure.layout} value={view} onChange={setView} options={[{ v: 'variant', label: figure.byVariant }, { v: 'pub', label: figure.byPublication }, { v: 'all', label: figure.together }]} />
        </span>
        <span>
          {t('common.mode')}:{' '}
          <Seg label={t('common.mode')} value={mode} onChange={setMode} options={[{ v: 'article', label: t('common.figureInArticle') }, { v: 'explore', label: t('common.explore') }]} />
        </span>
        {explore && (
          <>
            <label>
              {t('landscape.customThreshold')}
              <input type="number" min={0} max={100} step={1} value={threshold} onChange={(e) => setThreshold(Math.min(100, Math.max(0, Number(e.target.value))))} />
            </label>
            <fieldset style={{ border: 0, margin: 0, padding: 0, display: 'inline-flex', gap: 10, flexWrap: 'wrap' }}>
              <legend className="muted" style={{ float: 'left', marginRight: 6 }}>
                {t('landscape.stageFilter')}:
              </legend>
              {STAGES.map((s) => (
                <label key={s}>
                  <input type="checkbox" checked={stages.includes(s)} onChange={(e) => setStages(e.target.checked ? [...stages, s] : stages.filter((x) => x !== s))} />
                  {label('stage', s, lang)}
                </label>
              ))}
            </fieldset>
          </>
        )}
      </div>

      {obs.length > 0 && <EmbryoField
        obs={obs}
        view={view}
        thresholds={thresholds}
        custom={explore}
        order={VARIANTS}
        selected={sel?.id ?? null}
        onSelect={setSelected}
        ariaLabel={t('landscape.title')}
        fileName="pgt-mt-atlas_heteroplasmy-landscape"
      />}
      {obs.length > 0 && <p className="small muted">{t('common.clickHint')} {figure.keys}</p>}
      {sel && <ObservationDetail o={sel} onClose={() => setSelected(null)} />}
      <p className="small">{copy.ndRule}</p>
      {obs.length > 0 && <details open={explore ? true : undefined}>
        <summary>{copy.sensitivity} · {copy.current} (n = {obs.length})</summary>
        <p className="small">{copy.counts}</p>
        <TableFrame>
          <table className="data" data-testid="landscape-classification">
            <thead><tr><th>{t('common.variant')}</th><th>{t('common.threshold')}</th><th>n</th><th>{copy.pass}</th><th>{copy.fail}</th><th>{copy.unknown}</th><th>{copy.nd}</th><th>{copy.sensitivity}</th></tr></thead>
            <tbody>{[...groups].flatMap(([variant, items]) => thresholds.map(limit => {
              const f = summarizeInput(items, limit)
              return <tr key={variant + limit} data-variant={variant} data-threshold={limit}>
                <td dir="ltr">{variant}</td><td dir="ltr">≤{pct(limit, lang)}</td>
                <td>{f.n}</td><td>{f.confirmed}</td><td>{f.failed}</td><td>{f.unknown}</td><td>{f.nd}</td>
                <td dir="ltr">{f.confirmed}/{f.n}{f.unknown > 0 && <>–{f.possible}/{f.n}</>}</td>
              </tr>
            }))}</tbody>
          </table>
        </TableFrame>
      </details>}
      {!explore && <p className="small">{t('landscape.bands')}</p>}
      <ThresholdReferences />
      <MixedSampleDetails />
      <p className="small">{t('landscape.intervalNote')}</p>

      <details className="table-details">
        <summary>
          {t('common.showTable')} (n = {obs.length})
        </summary>
        <DataTable
          rows={obs}
          rowKey={(o) => o.id}
          selected={selected}
          onSelect={(o) => setSelected(o.id)}
          csvName="pgt-mt-atlas_heteroplasmy-landscape.csv"
          csvRow={(o) => ({ id: o.id, variant: o.variant, value_pct: o.q === 'not_detected' ? null : o.value, qualifier: o.q,
            lod_pct: o.lod, te_only_pct: o.te_only_pct, te_values_pct: o.te_values_pct?.join('; '), cf_values_pct: o.cf_values_pct?.join('; '),
            participant_id: o.participant_id, maternal_status: o.maternal_status, low: o.low, high: o.high, publication: o.pub, doi: pubById[o.pub]?.doi, pmid: pubById[o.pub]?.pmid, source_locator: o.source_locator, stage: o.stage, stage_raw: o.stage_raw, sample_type: o.sample, material_raw: o.material_raw, derivation: o.derivation, sheet: sourceText(o.src.sheet, lang), row: o.src.row })}
          columns={[
            { key: 'id', header: lang === 'ar' ? 'المعرّف' : 'ID', render: (o) => o.id, sort: (o) => o.id },
            { key: 'variant', header: t('common.variant'), render: (o) => o.variant, sort: (o) => o.variant },
            { key: 'value', header: t('common.value'), render: (o) => obsValueText(o, lang, t), sort: (o) => (o.q === 'interval' ? o.high : o.value), num: true },
            { key: 'pub', header: t('common.source'), render: (o) => publicationText(pubById[o.pub].short, lang), sort: (o) => pubById[o.pub].short },
            { key: 'stage', header: t('common.stage'), render: (o) => label('stage', o.stage, lang), sort: (o) => o.stage },
            { key: 'mat', header: t('common.material'), render: (o) => label('sample_type', o.sample, lang), sort: (o) => o.sample },
            { key: 'der', header: t('common.derivation'), render: (o) => label('derivation', o.derivation, lang), sort: (o) => o.derivation },
          ]}
        />
      </details>
    </article>
  )
}

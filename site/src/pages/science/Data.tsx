import { publicationText } from '../../i18n/arabic-text'
import { scientificText } from '../../i18n/scientificText'
import { sourceText } from '../../i18n/source-text-en'
import { useEffect, useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { SignIcon } from '../../components/EmbryoSign'
import { ScientificText } from '../../components/ScientificText'
import { ObservedBadge } from '../../components/ui'
import { atlas, doiUrl, findObservation, label, pubById } from '../../data/atlas'
import { useLang, useT } from '../../i18n'
import { signOf } from '../../figures/sign'
import { obsValueText } from '../../lib/obs'
import { asset } from '../../lib/base'
import { ObservationDetail } from './Landscape'
import { useLocation, useNavigate } from 'react-router-dom'
import { pairedCopy } from '../../i18n/paired'
import { PageTitle, useHydrated } from '../../components/Layout'

const CSV = ['publication', 'variant', 'embryo', 'sample', 'measurement', 'offspring_measurement', 'analysis_membership', 'verification']

function RecordLink({ id }: { id: string }) {
  const t = useT()
  const lang = useLang()
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  // Only share the public stable identifier, never arbitrary search text.
  const link = new URL(window.location.pathname, window.location.origin)
  link.searchParams.set('id', id)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link.href)
      setState('copied')
    } catch {
      setState('failed')
    }
  }
  return <p className="small">
    <button className="ghost" type="button" onClick={copy}>{pairedCopy(lang).copyLink}</button>{' '}
    <span role="status">{state === 'copied' ? t('contact.copied') : state === 'failed' ? t('contact.copyFailed') : ''}</span>
    {state === 'failed' && <input readOnly dir="ltr" aria-label={pairedCopy(lang).copyLink} value={link.href} onFocus={e => e.currentTarget.select()} />}
  </p>
}

export default function Data() {
  const t = useT()
  const lang = useLang()
  const [variant, setVariant] = useState('')
  const [pub, setPub] = useState('')
  const { search, hash } = useLocation()
  const navigate = useNavigate()
  const hydrated = useHydrated()
  const params = new URLSearchParams(hydrated ? search : '')
  const selected = findObservation(params.get('id') ?? '')?.id ?? null
  const select = (id: string | null) => {
    if ((params.get('id') ?? null) === id) return
    const next = new URLSearchParams(search)
    if (id) next.set('id', id)
    else next.delete('id')
    navigate({ search: next.toString(), hash }, { preventScrollReset: true })
  }
  const [query, setQuery] = useState('')
  const variants = [...new Set(atlas.landscape.map((o) => o.variant))]
  const pubs = [...new Set(atlas.landscape.map((o) => o.pub))]
  const q = query.trim().toLowerCase()
  const rows = useMemo(
    () =>
      atlas.landscape.filter(
        (o) =>
          (!variant || o.variant === variant) &&
          (!pub || o.pub === pub) &&
          (!q || o.id.toLowerCase().includes(q) || o.legacy_id.toLowerCase() === q || o.variant.toLowerCase().includes(q) || pubById[o.pub].short.toLowerCase().includes(q)),
      ),
    [variant, pub, q],
  )
  const sel = selected ? rows.find((o) => o.id === selected) : null
  // A URL restored by Back/Forward may point outside the current local filters.
  useEffect(() => {
    if (selected && !sel) {
      setQuery('')
      setVariant('')
      setPub('')
    }
  }, [selected])
  const c = atlas.meta.current_counts
  return (
    <article>
      <p><ObservedBadge /></p>
      <PageTitle title={t('data.title')} />
      <h1>{t('data.title')}</h1>
      <p className="lead">{t('data.lead')}</p>
      <p className="small" data-release="current">{t('data.release', {
        n: c.landscape_values,
        base: atlas.meta.baseline.version,
        nBase: atlas.meta.baseline.counts.landscape_values,
        changes: atlas.meta.changes.map((change) => scientificText(change, lang)).join(' '),
      })}</p>

      <h2>{t('data.embryos')}</h2>
      <div className="controls">
        <label>
          {t('data.filterVariant')}
          <select value={variant} onChange={(e) => { select(null); setVariant(e.target.value) }}>
            <option value="">{t('common.all')}</option>
            {variants.map((v) => <option key={v}>{v}</option>)}
          </select>
        </label>
        <label>
          {t('data.filterSource')}
          <select value={pub} onChange={(e) => { select(null); setPub(e.target.value) }}>
            <option value="">{t('common.all')}</option>
            {pubs.map((p) => <option key={p} value={p}>{publicationText(pubById[p].short, lang)}</option>)}
          </select>
        </label>
        <label>
          {t('data.search')}
          <input type="search" value={query} placeholder="HL-…, f3-…" onChange={(e) => { select(null); setQuery(e.target.value) }} />
        </label>
      </div>
      {sel && <>
        <ObservationDetail o={sel} onClose={() => select(null)} />
        <RecordLink key={`${lang}-${sel.id}`} id={sel.id} />
      </>}
      <DataTable
        rows={rows}
        rowKey={(o) => o.id}
        selected={selected}
        onSelect={(o) => select(o.id)}
        maxHeight="min(72vh, 760px)"
        csvName="pgt-mt-atlas_embryos.csv"
        csvRow={(o) => ({ id: o.id, legacy_id: o.legacy_id, variant: o.variant, value_pct: o.q === 'not_detected' ? null : o.value, qualifier: o.q,
          te_only_pct: o.te_only_pct, te_values_pct: o.te_values_pct, cf_values_pct: o.cf_values_pct,
          participant_id: o.participant_id, maternal_status: o.maternal_status, low: o.low, high: o.high, lod_pct: o.lod, publication: o.pub, pmid: pubById[o.pub]?.pmid, source_locator: o.source_locator, doi: pubById[o.pub]?.doi, pub_status: pubById[o.pub]?.pub_status, stage: o.stage, stage_raw: o.stage_raw, sample_type: o.sample, material_raw: o.material_raw, derivation: o.derivation, note: o.note, sheet: o.src.sheet, row: o.src.row })}
        columns={[
          { key: 'id', header: lang === 'ar' ? 'المعرّف' : 'ID', render: (o) => o.id, sort: (o) => o.id },
          { key: 'v', header: t('common.variant'), render: (o) => o.variant, sort: (o) => o.variant },
          { key: 'val', header: t('common.value'), render: (o) => <span className="with-sign"><SignIcon s={signOf(o)} size={22} />{lang === 'ar' ? <ScientificText text={obsValueText(o, lang, t)} /> : obsValueText(o, lang, t)}</span>, sort: (o) => (o.q === 'interval' ? o.high : o.q === 'not_detected' ? null : o.value) },
          { key: 'p', header: t('common.source'), render: (o) => publicationText(pubById[o.pub].short, lang), sort: (o) => o.pub },
          { key: 'st', header: t('common.stage'), render: (o) => label('stage', o.stage, lang), sort: (o) => o.stage },
          { key: 'sm', header: t('common.sample'), render: (o) => label('sample_type', o.sample, lang), sort: (o) => o.sample },
          { key: 'd', header: t('common.derivation'), render: (o) => label('derivation', o.derivation, lang), sort: (o) => o.derivation },
          { key: 'doi', header: 'DOI', render: (o) => { const doi = pubById[o.pub].doi; return doi ? <a href={doiUrl(doi)} dir="ltr" target="_blank" rel="noreferrer">{doi}</a> : '—' }, sort: (o) => pubById[o.pub].doi },
          { key: 'pmid', header: 'PMID', render: (o) => { const pmid = pubById[o.pub].pmid; return pmid ? <a href={`https://pubmed.ncbi.nlm.nih.gov/${pmid}/`} dir="ltr" target="_blank" rel="noreferrer">{pmid}</a> : '—' }, sort: (o) => pubById[o.pub].pmid },
          { key: 'atlasrow', header: t('data.atlasRow', { row: '' }), render: (o) => o.src.row },
          { key: 'locator', header: t('data.locator'), render: (o) => sourceText(o.source_locator ?? '—', lang), wide: true },
        ]}
      />

      <h2>{t('data.csvTitle')}</h2>
      <ul>
        {CSV.map((n) => (
          <li key={n}>
            <a href={asset(`data/csv/${lang !== 'ru' ? 'en/' : ''}${n}.csv`)} download>{n}.csv</a>
          </li>
        ))}
      </ul>
    </article>
  )
}

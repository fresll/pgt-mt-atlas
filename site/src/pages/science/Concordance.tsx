import { pairedCopy } from '../../i18n/paired'
import { EvidenceLink } from '../../components/EvidenceLink'
import { CorrectionList } from '../../components/ui'
import { publicationText } from '../../i18n/arabic-text'
import { observationText } from '../../i18n/scientificText'
import { sourceText } from '../../i18n/source-text-en'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { PartIcon, PartsChart, RangeChart, type PartsScale } from '../../components/PartsCharts'
import { Detail, ObservedBadge, PubRef, Seg } from '../../components/ui'
import { atlas, fig4Embryos, hasVerificationIssue, label, pubById, rangeOf } from '../../data/atlas'
import { useCountWord, useLang, useT } from '../../i18n'
import { figureCopy } from '../../i18n/figures'
import { fmt, pct, sentence } from '../../lib/format'
import { PageTitle } from '../../components/Layout'

// combined_te_icm — объединённая часть ВКМ+ТЭ, когда ВКМ и оставшуюся ТЭ не удалось разделить (Tofilo 2026, эмбрионы 3 и 4)
const FR = ['te_biopsy', 'icm', 'icm_plus', 'remaining_te', 'residual_embryo', 'residual_cells', 'combined_te_icm'] as const
const fractionsFor = (id: string) => atlas.concordance.filter(f => f.embryo === id)
const quantified = atlas.cleavage.filter(c => c.range_qualifier === 'exact')

export default function Concordance() {
  const t = useT()
  const word = useCountWord()
  const lang = useLang()
  const figure = figureCopy(lang)
  const [scale, setScale] = useState<PartsScale>('level')
  const [showHv2, setShowHv2] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const embryos = useMemo(() => fig4Embryos().filter((e) => showHv2 || e.cls !== 'neutral_polymorphism'), [showHv2])
  const copy = pairedCopy(lang)
  const n3 = embryos.filter(e => Object.keys(e.fr).length === 3).length
  const frLabel = (f: string) => label('fraction', f, lang)
  const ranges = useMemo(() => [
    { key: 'cleavage', name: t('concordance.cleavage'), open: false, items: quantified.map((c) => ({ id: c.embryo, value: c.range, tip: <><strong>{fmt(c.range, lang)} {t('common.pp')}</strong> · {c.embryo}<br />{publicationText(pubById[c.pub].short, lang)}<br />{t('interfaceCopy.Concordance.blastomeres')}: <bdi dir="ltr">{fmt(c.b1, lang)}% / {fmt(c.b2, lang)}%</bdi></> })) },
    ...[false, true].filter((hv2) => showHv2 || !hv2).map((hv2) => ({
      key: hv2 ? 'hv2' : 'pathogenic', name: t(hv2 ? 'concordance.blastHv2' : 'concordance.blastPat'), open: hv2,
      items: embryos.filter((e) => (e.cls === 'neutral_polymorphism') === hv2).map((e) => ({ id: e.embryo, value: Number(rangeOf(e.fr).toFixed(10)), tip: <><strong>{fmt(rangeOf(e.fr), lang, 2)} {t('common.pp')}</strong> · {e.embryo}<br />{observationText(e.variant, lang)}<br />{publicationText(pubById[e.pub].short, lang)}</> })),
    })),
  ], [embryos, showHv2, lang, t])
  const present = FR.filter((f) => embryos.some((e) => e.fr[f] !== undefined))

  const selEmb = selected ? embryos.find((e) => e.embryo === selected) : null
  const selCleav = selected ? atlas.cleavage.find((c) => c.embryo === selected) : null
  const s = atlas.stats.fig4
  const hu = atlas.hu2026_within_embryo
  const selRows = selEmb ? fractionsFor(selEmb.embryo) : []
  const cleavageValue = (x: number) => x ? pct(x, lang) : t('common.notDetected')
  const cleavageLabel = t('concordance.cleavage')
  const onScreenMedian = showHv2 ? s.median_range_all : s.median_range_pathogenic

  const embryoCard = selEmb && (
    <Detail
      title={`${t('common.embryo')}: ${selEmb.embryo}`}
      onClose={() => setSelected(null)}
      rows={[
        [t('common.variant'), `${observationText(selEmb.variant, lang)} (${label('variant_class', selEmb.cls, lang)})`],
        [t('common.source'), <PubRef id={selEmb.pub} showStatus />],
        [t('data.locator'), <EvidenceLink pub={selEmb.pub} locator={selRows[0].source_locator} />],
        ...selRows.map((r): [string, string] => [
          frLabel(r.fraction), r.replicates_pct
            ? `${pct(r.value, lang, 2)} · ${copy.mean} (n = ${r.replicates_pct.length}): ${r.replicates_pct.map(x => pct(x, lang)).join(', ')}`
            : pct(r.value, lang, 2),
        ]),
        [t('interfaceCopy.Concordance.range'), `${fmt(rangeOf(selEmb.fr), lang, 2)} ${t('common.pp')}`],
        [t('common.provenance'), selRows.map((f) => t('common.sheetRow', { sheet: sourceText(f.src.sheet, lang), row: f.src.row })).join('; ')],
      ]}
    >
      <CorrectionList embryo={selEmb.embryo} />
    </Detail>
  )
  const cleavageCard = selCleav && (
    <Detail
      title={`${t('common.embryo')}: ${selCleav.embryo}`}
      onClose={() => setSelected(null)}
      rows={[
        [t('common.variant'), selCleav.variant],
        [t('common.source'), <PubRef id={selCleav.pub} showStatus />],
        [t('data.locator'), <EvidenceLink pub={selCleav.pub} locator={selCleav.source_locator} />],
        [t('interfaceCopy.Concordance.range'), selCleav.range_qualifier === 'exact' ? `${fmt(selCleav.range, lang)} ${t('common.pp')}` : copy.twoND],
        [t('interfaceCopy.Concordance.blastomeres'), `${cleavageValue(selCleav.b1)} / ${cleavageValue(selCleav.b2)} (${t('common.lod', { lod: fmt(selCleav.lod, lang) })})`],
        [t('common.provenance'), t('common.sheetRow', { sheet: sourceText(selCleav.src.sheet, lang), row: selCleav.src.row })],
      ]}
    />
  )

  return (
    <article>
      <p><ObservedBadge /></p>
      <PageTitle title={t('concordance.title')} />
      <h1>{t('concordance.title')}</h1>
      <p className="subtitle">{t('concordance.subtitle')}</p>
      <p className="lead">{t('concordance.lead', { n: embryos.length, c: s.n_cleavage_quantitative })}</p>
      <p className="key-finding" data-testid="key-finding">
        <strong>{t('common.main')}{lang === 'zh-Hans' ? '。' : '.'}</strong>{' '}
        {t('concordance.main', { all: fmt(onScreenMedian, lang), pat: fmt(s.median_range_pathogenic, lang), max: fmt(s.max_range_pathogenic, lang), share: Math.round(s.share_le5_pathogenic * 100) })}
      </p>
      <div className="controls">
        <label>
          <input type="checkbox" checked={showHv2} onChange={(e) => { setShowHv2(e.target.checked); setSelected(null) }} /> {t('concordance.showHv2')}
        </label>
        <strong data-testid="visible-blastocysts">{copy.plotted} · n = {embryos.length}</strong>
        <span>
          {figure.scale}:{' '}
          <Seg label={figure.scale} value={scale} onChange={setScale} options={[{ v: 'level', label: figure.scaleLevel }, { v: 'difference', label: figure.scaleDifference }]} />
        </span>
      </div>
      <h2>{t('concordance.a')}</h2>
      <ul className="sign-legend">
        {present.map((f) => <li key={f}><PartIcon f={f} /><span>{frLabel(f)}</span></li>)}
      </ul>
      <PartsChart embryos={embryos} scale={scale} fractions={FR} selected={selected} onSelect={setSelected} ariaLabel={t('concordance.a')} fileName="pgt-mt-atlas_embryo-concordance" />
      <p className="small muted">{t('common.clickHint')} {figure.keys} {scale === 'difference' && <>{t('concordance.b')} {t('concordance.band5')}. </>}{figure.wide}</p>
      {selEmb && embryoCard}
      <h2>{t('concordance.c')}</h2>
      <RangeChart rows={ranges} selected={selected} onSelect={setSelected} ariaLabel={t('concordance.c')} fileName="pgt-mt-atlas_within-embryo-range" />
      <p className="small muted">{sentence(t('concordance.median'))} — {t('interfaceCopy.Concordance.medianBar')}. {t('concordance.band5')}.</p>
      {selCleav && cleavageCard}
      <p className="small">
        {showHv2 ? t('interfaceCopy.Concordance.rangeSummary', { v0: fmt(s.median_range_pathogenic, lang), v1: s.n_pathogenic, v2: fmt(s.median_range_hv2, lang), v3: fmt(s.median_range_all, lang), v4: s.n_embryos, v5: fmt(s.median_range_quantitative, lang), v6: s.n_cleavage_quantitative, pathogenic: word(s.n_pathogenic, 'pathogenic') })
          : <>{copy.medianTitle} · {t('concordance.blastPat')} {fmt(s.median_range_pathogenic, lang)} {t('common.pp')} (n = {embryos.length}) · {cleavageLabel} {fmt(s.median_range_quantitative, lang)} {t('common.pp')} (n = {quantified.length})</>}
      </p>
      <p className="small">{copy.countWarning} 2 {copy.parts} (n = {embryos.length - n3}) · 3 {copy.parts} (n = {n3}). {copy.teNote}</p>
      <p className="small">{cleavageLabel} · n = {atlas.cleavage.length}. {copy.quantitative} · {quantified.length}. {t('offspring.bothND', { n: atlas.cleavage.length - quantified.length })} ({t('common.lod', { lod: fmt(atlas.cleavage[0].lod, lang) })}). {copy.twoND}</p>
      <ul className="small">
        {(['residual_embryo', 'residual_cells', 'icm_plus'] as const).map(f => {
          const samples = embryos.filter(e => e.fr[f] !== undefined)
          return samples.length > 0 && <li key={f}>{frLabel(f)} · n = {samples.length} · <EvidenceLink pub={samples[0].pub} /></li>
        })}
      </ul>
      <p className="small muted">{t('concordance.verifyNote')}</p>

      <details className="table-details">
        <summary>{t('common.showTable')} (n = {embryos.length})</summary>
        <DataTable
          rows={embryos}
          rowKey={(e) => e.embryo}
          selected={selected}
          onSelect={(e) => setSelected(e.embryo)}
          csvName="pgt-mt-atlas_embryo-concordance.csv"
          csvRow={(e) => {
            const rows = fractionsFor(e.embryo)
            return {
              embryo: e.embryo, variant: e.variant, publication: e.pub, doi: pubById[e.pub].doi,
              source_locator: rows[0].source_locator,
              ...Object.fromEntries(FR.map(f => [f, e.fr[f]])),
              range_pp: Number(rangeOf(e.fr).toFixed(10)),
              ...Object.fromEntries(rows.filter(r => r.replicates_pct).map(r => [`${r.fraction}_replicates_pct`, r.replicates_pct])),
            }
          }}
          columns={[
            { key: 'e', header: t('common.embryo'), render: (e) => <>{e.embryo}{hasVerificationIssue(e.embryo) && ' ⚠'}</>, sort: (e) => e.embryo },
            { key: 'v', header: t('common.variant'), render: (e) => observationText(e.variant, lang), sort: (e) => e.variant },
            { key: 'p', header: t('common.source'), render: (e) => <EvidenceLink pub={e.pub} locator={fractionsFor(e.embryo)[0].source_locator} />, sort: (e) => e.pub },
            ...FR.map((f) => ({ key: f, header: frLabel(f), render: (e: (typeof embryos)[number]) => pct(e.fr[f] ?? null, lang, 2), sort: (e: (typeof embryos)[number]) => e.fr[f] ?? null, num: true })),
            { key: 'r', header: t('interfaceCopy.Concordance.rangePp'), render: (e) => fmt(rangeOf(e.fr), lang, 2), sort: (e) => rangeOf(e.fr), num: true },
          ]}
        />
      </details>

      <details className="table-details">
        <summary>{cleavageLabel} (n = {atlas.cleavage.length})</summary>
        <DataTable
          rows={atlas.cleavage}
          rowKey={c => c.embryo}
          selected={selected}
          onSelect={c => setSelected(c.embryo)}
          csvName="pgt-mt-atlas_blastomeres.csv"
          csvRow={c => ({
            id: c.id, embryo: c.embryo, variant: c.variant, publication: c.pub, doi: pubById[c.pub].doi,
            source_locator: c.source_locator, lod_pct: c.lod, b1_pct: c.b1 || null, b2_pct: c.b2 || null,
            b1_qualifier: c.b1 ? 'exact' : 'not_detected', b2_qualifier: c.b2 ? 'exact' : 'not_detected',
            range_pp: c.range_qualifier === 'exact' ? c.range : null, range_qualifier: c.range_qualifier,
          })}
          columns={[
            { key: 'id', header: t('common.embryo'), render: c => c.embryo, sort: c => c.embryo },
            { key: 'b1', header: '1 (%)', render: c => cleavageValue(c.b1), sort: c => c.b1 || null },
            { key: 'b2', header: '2 (%)', render: c => cleavageValue(c.b2), sort: c => c.b2 || null },
            { key: 'range', header: t('interfaceCopy.Concordance.rangePp'), render: c => c.range_qualifier === 'exact' ? fmt(c.range, lang) : t('offspring.bothNDPair'), sort: c => c.range_qualifier === 'exact' ? c.range : null },
            { key: 'source', header: t('common.source'), render: c => <EvidenceLink pub={c.pub} locator={c.source_locator} /> },
          ]}
        />
      </details>

      <details className="table-details">
        <summary>{t('concordance.hu')} <span className="badge warn">{t('badge.outsideArticle')}</span></summary>
        <p className="small">{t('concordance.huText')} <EvidenceLink pub={hu.pub} locator="Table 2, E1" /></p>
        <DataTable
          rows={hu.samples}
          csvName="pgt-mt-atlas_Hu_E1.csv"
          csvRow={r => ({ embryo: 'E1', variant: hu.variant, sample: r.sample, cells: r.n_cells_raw, depth: r.depth, value_pct: r.value, biopsy_pct: hu.biopsy_value, delta_pp: Number((r.value - hu.biopsy_value).toFixed(10)), doi: pubById[hu.pub].doi, source_locator: 'Table 2, E1' })}
          rowKey={(r) => String(r.sample)}
          columns={[
            { key: 's', header: '#', render: (r) => r.sample, sort: (r) => r.sample, num: true },
            { key: 'c', header: t('interfaceCopy.Concordance.cells'), render: (r) => `${sourceText(r.cells_raw, lang)} (${r.n_cells_raw})` },
            { key: 'd', header: t('interfaceCopy.Concordance.coverage'), render: (r) => fmt(r.depth, lang, 0), sort: (r) => r.depth, num: true },
            { key: 'v', header: `${hu.variant}, %`, render: (r) => fmt(r.value, lang, 1), sort: (r) => r.value, num: true },
            { key: 'dv', header: `Δ ${lang === 'ar' ? 'مقابل' : 'vs'} ${fmt(hu.biopsy_value, lang)}%`, render: (r) => fmt(r.value - hu.biopsy_value, lang, 1), sort: (r) => r.value - hu.biopsy_value, num: true },
          ]}
        />
      </details>
    </article>
  )
}

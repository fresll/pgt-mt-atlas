import { pairedCopy } from '../../i18n/paired'
import { EvidenceLink, PairSources, ReviewLinks } from '../../components/EvidenceLink'
import { differenceText, pairCsv, pairDifference } from '../../lib/pairs'
import { ScientificText } from '../../components/ScientificText'
import { publicationText } from '../../i18n/arabic-text'
import { scientificText } from '../../i18n/scientificText'
import { sourceText } from '../../i18n/source-text-en'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { BOTH_ND, MaterialIcon, PairsChart } from '../../components/PairsChart'
import { Detail, ObservedBadge, PubRef } from '../../components/ui'
import { atlas, label, pubById, type OffspringPair } from '../../data/atlas'
import { useCountWord, useLang, useT } from '../../i18n'
import { figureCopy } from '../../i18n/figures'
import { fmt, plural } from '../../lib/format'
import { pairValueText } from '../../lib/obs'
import { PageTitle } from '../../components/Layout'

// Случаи вне количественного набора (правила включения — лист «Рисунок 5»!A29:A35 исходной таблицы)
const NOT_INCLUDED = [
  { pub: 'sallevelt2017', ru: 'm.14487T>C — перенесены два эмбриона с разными значениями; ребёнка нельзя однозначно связать ни с одним из них.', en: 'm.14487T>C — two embryos with different heteroplasmy levels were transferred; it is not possible to establish which embryo resulted in the child.' },
  { pub: 'steffann2014', ru: 'm.8344A>G — ткань, в которой измерена гетероплазмия при рождении, не указана.', en: 'm.8344A>G — the tissue measured at birth is not specified.' },
  { pub: 'monnot2011', ru: 'Перенесены два эмбриона; ребёнка нельзя однозначно связать ни с одним из них.', en: 'Two embryos were transferred; it is not possible to establish which embryo resulted in the child.' },
  { pub: 'hyslop2025', ru: 'Table 1 содержит значения в тестовом бластомере и крови для 10 детей. Восемь пар одиночных переносов включены; двойной перенос не сопоставляется с отдельным ребёнком.', en: 'Table 1 reports test-blastomere and blood values for 10 children. Eight single-transfer pairs are included; double transfers cannot be linked to individual children.' },
]

// Дети, у которых результат в ткани расходится с эмбрионом (правило набора): выделяются на графике
const DISCORDANT = new Set(atlas.offspring.filter((p) => atlas.stats.fig5.discordant_ids.includes(p.id)).map((p) => p.child))

/** Ребёнок с наибольшим числом сопоставлений на графике (сопоставления одного ребёнка не независимы). */
function largestChildGroup(): { top: string; k: number } {
  const n = new Map<string, number>()
  for (const p of atlas.offspring) if (p.in_figure) n.set(p.child, (n.get(p.child) ?? 0) + 1)
  const [top, k] = [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? ['—', 0]
  return { top, k }
}

export default function Offspring() {
  const topChild = largestChildGroup()
  const t = useT()
  const word = useCountWord()
  const lang = useLang()
  const figure = figureCopy(lang)
  const copy = pairedCopy(lang)
  const exclusion = (p: OffspringPair) => p.id === 'C13' ? copy.c13Reason : p.id === 'C5d' ? copy.c5dReason : sourceText(p.on_plot_raw, lang)
  const [group, setGroup] = useState<string[]>([])
  const [showExcluded, setShowExcluded] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const excluded = atlas.offspring.filter((p) => !p.in_figure)
  const drawn = useMemo(() => atlas.offspring.filter((p) => p.in_figure || (showExcluded && p.id === 'C5d')), [showExcluded])
  const pick = (id: string | null) => {
    const ids = id === BOTH_ND ? drawn.filter((p) => p.emb_q === 'not_detected' && p.q === 'not_detected').map((p) => p.id) : []
    setGroup(ids.length > 1 ? ids : [])
    setSelected(ids[0] ?? id)
  }

  const sel = selected ? atlas.offspring.find((p) => p.id === selected) : null
  const s = atlas.stats.fig5

  const pairPicker = group.length > 1 && <div className="controls" data-testid="shared-pairs">
      <span>{copy.group}</span>
      {group.map(id => <button key={id} type="button" className="ghost" aria-pressed={id === selected} onClick={() => setSelected(id)}>{id}</button>)}
  </div>
  const pairCard = sel && (
    <Detail
      title={`${sel.id} · ${t('common.child')} ${sel.child}`}
      onClose={() => { setSelected(null); setGroup([]) }}
      rows={[
        [t('common.variant'), sel.variant],
        [t('common.source'), <PubRef id={sel.pub} showStatus />],
        [t('common.embryo'), pairValueText(sel.emb, sel.emb_q, sel.emb_raw, lang, t, sel.emb_lod)],
        [t('data.locator'), sel.reviews.length ? <ReviewLinks reviews={sel.reviews} /> : <EvidenceLink pub={sel.embryo_publication} locator={sel.embryo_locator} />],
        [t('common.phase'), label('phase', sel.phase, lang)],
        [t('common.tissue'), sel.components_pct ? label('tissue', sel.tissue, lang) : sourceText(sel.tissue_raw, lang)],
        [t('common.value'), pairValueText(sel.value, sel.q, sel.value_raw, lang, t, sel.lod)],
        [t('data.locator'), sel.reviews.length ? <ReviewLinks reviews={sel.reviews} /> : <EvidenceLink pub={sel.pub} locator={sel.outcome_locator} />],
        [copy.mean, sel.components_pct?.map(v => fmt(v, lang)).join(' · ')],
        [t('common.delta'), sel.in_figure ? <bdi dir="ltr">{differenceText(sel, lang, t('offspring.bothNDPair'))}</bdi> : null],
        [t('common.age'), sourceText(sel.age ?? '', lang)],
        [t('common.method'), sourceText(sel.method ?? '', lang)],
        [t('common.note'), copy.notes[sel.id] ?? copy.notes[sel.child]],
        [t('common.provenance'), sel.linkage === 'double_transfer_concordant_category' ? copy.noIdentity : null],
        [t('data.embryoSample'), sel.emb_sample === 'single_blastomere' ? t('data.day3Blastomere') : '—'],
        [t('interfaceCopy.Offspring.referenceView'), sel.in_figure ? (t('interfaceCopy.Offspring.yes')) : `${t('interfaceCopy.Offspring.no')} · ${exclusion(sel)}`],
        [t('common.provenance'), t('common.sheetRow', { sheet: sourceText(sel.src.sheet, lang), row: sel.src.row })],
      ]}
    />
  )

  return (
    <article>
      <p><ObservedBadge /></p>
      <PageTitle title={t('offspring.title')} />
      <h1>{t('offspring.title')}</h1>
      <p className="subtitle">{t('offspring.subtitle')}</p>
      <p className="lead">{t('offspring.lead')}</p>
      <p className="key-finding" data-testid="key-finding">
        <strong>{t('common.main')}{lang === 'zh-Hans' ? '。' : '.'}</strong>{' '}
        {t('offspring.main', {
          pairs: `${s.n_pairs}${lang === 'zh-Hans' ? '' : ' '}${plural(s.n_pairs, lang, t('offspring.pairForms', { returnObjects: true }) as unknown as [string, string, string])}`,
          children: s.n_children,
          disc: t(new Set(s.discordant_ids.map((id) => id.replace(/[a-z]+$/, ''))).size === 1 ? 'offspring.discOne' : 'offspring.discMany', { ids: s.discordant_ids.join(', ') }),
        })}
      </p>
      <p className="small">{copy.quantitative} · {s.n_quantitative}/{s.n_pairs}. {copy.singleND} · {s.n_single_nd}/{s.n_pairs}. {t('offspring.bothNDChildren', { children: atlas.stats.fig5.n_both_nd_children, pairs: atlas.stats.fig5.n_both_nd_pairs })}</p>
      <div className="controls">
        <label>
          <input type="checkbox" checked={showExcluded} onChange={(e) => { setShowExcluded(e.target.checked); if (selected === 'C5d') setSelected(null) }} /> {copy.showC5d} <bdi dir="ltr">&lt;10%</bdi>
        </label>
        {showExcluded && <span className="badge warn">{t('badge.outsideArticle')}</span>}
      </div>
      <ul className="sign-legend">
        <li><MaterialIcon cat={0} /><span>{t('offspring.prenatal')}</span></li>
        <li><MaterialIcon cat={1} /><span>{t('offspring.blood')}</span></li>
        <li><MaterialIcon cat={2} /><span>{t('offspring.otherPost')}</span></li>
      </ul>
      <PairsChart pairs={drawn} highlight={DISCORDANT} selected={selected} onSelect={pick} ariaLabel={t('offspring.subtitle')} fileName="pgt-mt-atlas_embryo-to-offspring" />
      <p className="small muted">{t('common.clickHint')} {figure.keys} {figure.children} {t('offspring.lowSpread')} {t('offspring.deltaBound')}</p>
      {pairPicker}
      {pairCard}
      <p className="small"><strong>{t('offspring.dependency', { pairs: s.n_pairs, children: s.n_children, ...topChild })}</strong>{' '}
        {t('interfaceCopy.Offspring.comparisonSummary', { v0: s.n_low_embryo, v1: s.n_concordant_low, v2: s.discordant_ids.join(', '), comparisons: word(s.n_low_embryo, 'comparison') })}{' '}{t('offspring.childSummary', { low: s.n_low_children, all: s.n_children, concordant: s.n_concordant_children })}
      </p>
      <p className="small"><ScientificText text={copy.low} /></p>
      <h2>{copy.excluded}</h2>
      <ul className="small prose">
        {excluded.map((p) => (
          <li key={p.id}>
            <button className="ghost" type="button" onClick={() => { setGroup([]); setSelected(p.id) }}>{p.id}</button> {p.variant}, {publicationText(pubById[p.pub].short, lang)}: {exclusion(p)}
          </li>
        ))}
        {NOT_INCLUDED.map((c) => (
          <li key={c.pub}>
            <PubRef id={c.pub} />: {scientificText(c, lang)}
          </li>
        ))}
      </ul>

      <details className="table-details">
        <summary>{t('common.showTable')} ({t('offspring.recordSummary', { records: atlas.offspring.length, pairs: s.n_pairs, children: s.n_children })})</summary>
        <DataTable
          rows={atlas.offspring}
          rowKey={(p) => p.id}
          selected={selected}
          onSelect={(p) => { setGroup([]); setSelected(p.id) }}
          csvName="pgt-mt-atlas_embryo-to-offspring.csv"
          csvRow={pairCsv}
          columns={[
            { key: 'id', header: lang === 'ar' ? 'المعرّف' : 'ID', render: (p) => p.id, sort: (p) => p.id },
            { key: 'v', header: t('common.variant'), render: (p) => p.variant, sort: (p) => p.variant },
            { key: 'e', header: t('common.embryo'), render: (p) => pairValueText(p.emb, p.emb_q, p.emb_raw, lang, t, p.emb_lod), sort: (p) => p.emb_q === 'exact' ? p.emb : null, num: true },
            { key: 'ti', header: t('common.tissue'), render: (p) => label('tissue', p.tissue, lang), sort: (p) => p.tissue },
            { key: 'val', header: t('common.value'), render: (p) => pairValueText(p.value, p.q, p.value_raw, lang, t, p.lod), sort: (p) => p.q === 'exact' ? p.value : null, num: true },
            { key: 'd', header: t('common.delta'), render: (p) => <bdi dir="ltr">{differenceText(p, lang, t('offspring.bothNDPair'))}</bdi>, sort: (p) => pairDifference(p).value, num: true },
            { key: 'cluster', header: t('data.maternalCluster'), render: (p) => p.carrier_id ?? '—' },
            { key: 'locator', header: t('data.locator'), render: (p) => <PairSources pair={p} /> },
            { key: 'p', header: t('common.source'), render: (p) => <EvidenceLink pub={p.pub} />, sort: (p) => p.pub },
          ]}
        />
      </details>
    </article>
  )
}

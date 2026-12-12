import { pairedCopy } from '../../i18n/paired'
import { EvidenceLink } from '../../components/EvidenceLink'
import { CorrectionList } from '../../components/ui'
import { publicationText } from '../../i18n/arabic-text'
import { observationText } from '../../i18n/scientificText'
import { sourceText } from '../../i18n/source-text-en'
import { useMemo, useState } from 'react'
import { DataTable } from '../../components/DataTable'
import { PlotlyChart } from '../../components/PlotlyChart'
import { Detail, ObservedBadge, PubRef } from '../../components/ui'
import { atlas, fig4Embryos, hasVerificationIssue, label, median, pubById, rangeOf } from '../../data/atlas'
import { useCountWord, useLang, useT } from '../../i18n'
import { fmt, pct } from '../../lib/format'
import { axis, baseLayout, useChartTheme, type ChartTheme } from '../../lib/theme'
import { PageTitle } from '../../components/Layout'

// combined_te_icm — объединённая часть ВКМ+ТЭ, когда ВКМ и оставшуюся ТЭ не удалось разделить (Tofilo 2026, эмбрионы 3 и 4)
const FR = ['te_biopsy', 'icm', 'icm_plus', 'remaining_te', 'residual_embryo', 'residual_cells', 'combined_te_icm'] as const
const fractionsFor = (id: string) => atlas.concordance.filter(f => f.embryo === id)
const quantified = atlas.cleavage.filter(c => c.range_qualifier === 'exact')

/** Простое детерминированное разнесение совпадающих значений по горизонтали. */
function spread(values: { y: number; key: string }[], x0: number, dx: number, dyMin: number) {
  const placed: { x: number; y: number; key: string }[] = []
  for (const v of [...values].sort((a, b) => a.y - b.y || a.key.localeCompare(b.key))) {
    let off = 0
    for (let j = 0; j < 40; j++) {
      off = j === 0 ? 0 : (j % 2 ? 1 : -1) * Math.ceil(j / 2) * dx
      if (!placed.some((p) => Math.abs(p.x - (x0 + off)) < dx * 0.95 && Math.abs(p.y - v.y) < dyMin)) break
    }
    placed.push({ x: x0 + off, y: v.y, key: v.key })
  }
  return placed
}

function markerFor(cls: string, flagged: boolean, selected: boolean, th: ChartTheme) {
  const hv2 = cls === 'neutral_polymorphism'
  return {
    size: selected ? 11 : 8,
    color: hv2 ? th.surface : th.ink,
    line: { width: flagged ? 2.5 : 1.2, color: flagged ? th.warn : hv2 ? th.muted : th.surface },
  }
}

export default function Concordance() {
  const t = useT()
  const word = useCountWord()
  const lang = useLang()
  const th = useChartTheme()
  const [showHv2, setShowHv2] = useState(true)
  const [selected, setSelected] = useState<string | null>(null)
  const embryos = useMemo(() => fig4Embryos().filter((e) => showHv2 || e.cls !== 'neutral_polymorphism'), [showHv2])
  const copy = pairedCopy(lang)
  const n3 = embryos.filter(e => Object.keys(e.fr).length === 3).length
  const frLabel = (f: string) => label('fraction', f, lang)
  const pick = (e: { points?: { customdata?: unknown }[] }) => {
    const id = e.points?.[0]?.customdata
    if (typeof id === 'string') setSelected(id)
  }

  const panelA = useMemo(() => {
    const data = embryos
      .slice()
      .sort((a, b) => (a.cls === 'neutral_polymorphism' ? -1 : 0) - (b.cls === 'neutral_polymorphism' ? -1 : 0))
      .map((e) => {
        const xs = FR.map((f, i) => (e.fr[f] !== undefined ? i : null)).filter((x): x is number => x !== null)
        const sel = e.embryo === selected
        const hv2 = e.cls === 'neutral_polymorphism'
        return {
          type: 'scatter', mode: 'lines+markers', x: xs, y: xs.map((i) => e.fr[FR[i]]),
          customdata: xs.map(() => e.embryo),
          text: xs.map((i) => `<b>${e.embryo}</b><br>${frLabel(FR[i])}: ${pct(e.fr[FR[i]] ?? null, lang, 2)}<br>${observationText(e.variant, lang)} · ${publicationText(pubById[e.pub].short, lang)}`),
          hovertemplate: '%{text}<extra></extra>',
          line: { color: sel ? th.accent : hv2 ? th.muted : th.ink2, width: sel ? 3 : 1 },
          marker: markerFor(e.cls, hasVerificationIssue(e.embryo), sel, th),
        }
      })
    return {
      data,
      layout: {
        ...baseLayout(th),
        shapes: [{ type: 'rect', x0: -0.55, x1: FR.length - 0.45, y0: 18, y1: 30, fillcolor: th.bandBlue, line: { width: 0 }, layer: 'below' }],
        xaxis: axis(th, { range: [-0.55, FR.length - 0.45], tickvals: FR.map((_, i) => i), ticktext: FR.map(f => copy.ticks[f]), tickangle: 0, showgrid: false, fixedrange: true, tickfont: { size: 12, color: th.ink2 } }),
        yaxis: axis(th, { range: [-3, 103], title: { text: t('concordance.yA') } }),
      },
    }
  }, [embryos, selected, th, lang])

  const panelB = useMemo(() => {
    const groups = FR.filter(f => f !== 'te_biopsy').flatMap(frac =>
      [false, true].filter(hv2 => embryos.some(e => (e.cls === 'neutral_polymorphism') === hv2 && e.fr[frac] !== undefined))
        .map(hv2 => ({ frac, hv2 })))
    const xMax = groups.length - 0.5
    const data: Record<string, unknown>[] = []
    const ann: Record<string, unknown>[] = []
    groups.forEach((g, gx) => {
      const rows = embryos.filter((e) => (e.cls === 'neutral_polymorphism') === g.hv2 && e.fr[g.frac] !== undefined && e.fr.te_biopsy !== undefined)
      const pts = spread(rows.map((e) => ({ y: (e.fr[g.frac] as number) - (e.fr.te_biopsy as number), key: e.embryo })), gx, 0.07, 0.45)
      for (const p of pts) {
        const e = rows.find((r) => r.embryo === p.key)!
        data.push({
          type: 'scatter', mode: 'markers', x: [p.x], y: [p.y], customdata: [e.embryo],
          text: [`<b>${e.embryo}</b><br>${frLabel(g.frac)} − ${frLabel('te_biopsy')}: ${fmt(p.y, lang, 2)} ${t('common.pp')}<br>${observationText(e.variant, lang)} · ${publicationText(pubById[e.pub].short, lang)}`],
          hovertemplate: '%{text}<extra></extra>', marker: markerFor(e.cls, hasVerificationIssue(e.embryo), e.embryo === selected, th),
        })
      }
      ann.push({ x: gx, y: -11, text: `n = ${rows.length}`, showarrow: false, font: { size: 12, color: th.muted } })
    })
    return {
      data,
      layout: {
        ...baseLayout(th),
        shapes: [
          { type: 'rect', x0: -0.5, x1: xMax, y0: -5, y1: 5, fillcolor: th.grid, opacity: 0.45, line: { width: 0 }, layer: 'below' },
          { type: 'line', x0: -0.5, x1: xMax, y0: 0, y1: 0, line: { color: th.muted, dash: 'dash', width: 1 }, layer: 'below' },
        ],
        annotations: ann,
        xaxis: axis(th, {
          range: [-0.5, xMax], tickvals: groups.map((_, i) => i),
          ticktext: groups.map(g => `${copy.ticks[g.frac]}<br>${g.hv2 ? 'HV2' : t('interfaceCopy.Concordance.pathogenicShort')}`),
          tickangle: 0, showgrid: false, fixedrange: true, tickfont: { size: 12, color: th.ink2 },
        }),
        yaxis: axis(th, { range: [-12.5, 12.5], title: { text: t('concordance.yB') }, zeroline: false }),
        margin: { l: 64, r: 12, t: 24, b: 78 },
      },
    }
  }, [embryos, selected, th, lang])

  const panelC = useMemo(() => {
    const cols = [
      { name: t('concordance.cleavage'), items: quantified.map((c) => ({ key: c.embryo, y: c.range, cls: 'pathogenic', text: `<b>${c.embryo}</b><br>${fmt(c.b1, lang)}% / ${fmt(c.b2, lang)}% → ${fmt(c.range, lang)} ${t('common.pp')}<br>${c.variant} · ${publicationText(pubById[c.pub].short, lang)}` })) },
      ...[false, true]
        .filter((hv2) => showHv2 || !hv2)
        .map((hv2) => ({
          name: hv2 ? t('concordance.blastHv2') : t('concordance.blastPat'),
          items: embryos.filter((e) => (e.cls === 'neutral_polymorphism') === hv2).map((e) => ({ key: e.embryo, y: rangeOf(e.fr), cls: e.cls, text: `<b>${e.embryo}</b><br>${fmt(rangeOf(e.fr), lang, 2)} ${t('common.pp')}<br>${observationText(e.variant, lang)} · ${publicationText(pubById[e.pub].short, lang)}` })),
        })),
    ]
    const data: Record<string, unknown>[] = []
    const shapes: Record<string, unknown>[] = [{ type: 'rect', x0: -0.5, x1: cols.length - 0.5, y0: 0, y1: 5, fillcolor: th.grid, opacity: 0.45, line: { width: 0 }, layer: 'below' }]
    const ann: Record<string, unknown>[] = []
    cols.forEach((c, gx) => {
      for (const p of spread(c.items, gx, 0.06, 0.3)) {
        const it = c.items.find((i) => i.key === p.key)!
        data.push({ type: 'scatter', mode: 'markers', x: [p.x], y: [p.y], customdata: [it.key], text: [it.text], hovertemplate: '%{text}<extra></extra>', marker: markerFor(it.cls, hasVerificationIssue(it.key), it.key === selected, th) })
      }
      const m = median(c.items.map((i) => i.y))
      shapes.push({ type: 'line', x0: gx - 0.25, x1: gx + 0.25, y0: m, y1: m, line: { color: th.critical, width: 3 } })
      ann.push({ x: gx + 0.27, y: m, xanchor: 'left', text: fmt(m, lang, 1), showarrow: false, font: { color: th.critical, size: 12 } })
      ann.push({ x: gx, y: 10.3, text: `n = ${c.items.length}`, showarrow: false, font: { size: 12, color: th.muted } })
    })
    return {
      data,
      layout: {
        ...baseLayout(th), shapes, annotations: ann,
        xaxis: axis(th, { range: [-0.5, cols.length - 0.5], tickvals: cols.map((_, i) => i), ticktext: cols.map((c) => c.name.replace(', ', ',<br>')), tickangle: 0, showgrid: false, fixedrange: true, tickfont: { size: 12, color: th.ink2 } }),
        yaxis: axis(th, { range: [-0.5, 11], title: { text: t('concordance.yC') }, zeroline: false }),
        margin: { l: 56, r: 12, t: 24, b: 70 },
      },
    }
  }, [embryos, selected, showHv2, th, lang])

  const selEmb = selected ? embryos.find((e) => e.embryo === selected) : null
  const selCleav = selected ? atlas.cleavage.find((c) => c.embryo === selected) : null
  const s = atlas.stats.fig4
  const hu = atlas.hu2026_within_embryo
  const selRows = selEmb ? fractionsFor(selEmb.embryo) : []
  const cleavageValue = (x: number) => x ? pct(x, lang) : t('common.notDetected')
  const cleavageLabel = t('concordance.cleavage')
  const onScreenMedian = showHv2 ? s.median_range_all : s.median_range_pathogenic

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
        <span className="legend-row" style={{ margin: 0 }}>
          <span><span className="sw" style={{ background: 'var(--ink)' }} />{t('concordance.pathogenic')}</span>
          {showHv2 && <span><span className="sw" style={{ background: 'var(--surface)', border: '1.5px solid var(--muted)' }} />{t('concordance.hv2')}</span>}
          {atlas.concordance.some((f) => hasVerificationIssue(f.embryo)) && <span><span className="sw" style={{ background: 'var(--ink)', border: '2.5px solid var(--flag)' }} />ESM ⚠</span>}
        </span>
      </div>
      <div className="grid-3">
        <div><h3>{t('concordance.a')}</h3><PlotlyChart arMinWidth={1100} minWidth={850} ariaLabel={t('concordance.a')} height={400} data={panelA.data as never} layout={panelA.layout as never} onClick={pick} /></div>
        <div><h3>{t('concordance.b')}</h3><PlotlyChart arMinWidth={1200} minWidth={940} ariaLabel={t('concordance.b')} height={400} data={panelB.data as never} layout={panelB.layout as never} onClick={pick} /></div>
        <div><h3>{t('concordance.c')}</h3><PlotlyChart arMinWidth={1000} minWidth={640} ariaLabel={t('concordance.c')} height={400} data={panelC.data as never} layout={panelC.layout as never} onClick={pick} /></div>
      </div>
      <p className="small muted">{t('common.clickHint')} {t('concordance.band5')}. {t('concordance.median')} — {t('interfaceCopy.Concordance.medianBar')}.</p>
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

      {selEmb && (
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
      )}
      {selCleav && (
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
      )}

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

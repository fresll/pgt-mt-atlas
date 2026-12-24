import { TableFrame } from '../../components/TableFrame'
import { useMemo, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { sourceText } from '../../i18n/source-text-en'
import { BackToTop, PageContents } from '../../components/PageContents'
import { EvidenceLink } from '../../components/EvidenceLink'
import { PlotlyChart } from '../../components/PlotlyChart'
import { ModelBadge, PubRef, Seg } from '../../components/ui'
import { PageTitle, useHydrated } from '../../components/Layout'
import { atlas, obsByVariant } from '../../data/atlas'
import { useLang, useT } from '../../i18n'
import { fmt, fmtFixed } from '../../lib/format'
import { publicationParticipants } from '../../model/carriers'
import { jointEvidence, spathA } from '../../model/evidence'
import { summarizeInput, teSubset } from '../../model/observations'
import { modelCopy } from '../../model/copy'
import { boundaryAt, correlations, parseSettings, probabilityText, settingsQuery, type ModelSettings } from '../../model/settings'
import { jointBounds, scenarioProbability } from '../../model/scenario'
import { axis, baseLayout, useChartTheme } from '../../lib/theme'
import { LiuReference, MixedSampleDetails, SpathContext, ThresholdReferences } from './ModelContext'
import modelVersion from '../../../public/model-version.json'

type Summary = ReturnType<typeof summarizeInput>
const m = atlas.model
const variants = obsByVariant()
const example = summarizeInput(variants.get('m.3243A>G')!, 18)
const without3PN = summarizeInput(variants.get('m.14487T>C')!.filter(o => o.non_candidate !== '3PN'), 18)
const full = summarizeInput(atlas.landscape, 18)
const markers = [
  { symbol: 'circle', glyph: '●' }, { symbol: 'square', glyph: '■' },
  { symbol: 'diamond', glyph: '◆' }, { symbol: 'triangle-up', glyph: '▲' },
]

// Plotly's trace opacity does not make a hex fill transparent.
function bandColor(color: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1]
  if (!hex) return 'rgba(31,63,180,0.14)'
  return `rgba(${[0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',')},0.14)`
}

export default function Model() {
  const t = useT()
  const lang = useLang()
  const c = modelCopy(lang)
  const th = useChartTheme()
  const hydrated = useHydrated()
  const { search, hash } = useLocation()
  const navigate = useNavigate()
  const [settings, setSettings] = useState(() => parseSettings('', m.n_max))
  useEffect(() => { setSettings(parseSettings(search, m.n_max)) }, [search])
  const { cut, rule, rho, range: showRange, te: teOnly, n: nTable, panel: panelIdx } = settings
  const dataset = atlas.meta.dataset_version
  const version = modelVersion.model_version
  const params = new URLSearchParams(hydrated ? search : '')
  const stale = (params.has('dataset') && params.get('dataset') !== dataset) || (params.has('model') && params.get('model') !== version)
  function change(patch: Partial<ModelSettings>) {
    const next = { ...settings, ...patch }
    setSettings(next)
    navigate({ search: settingsQuery(next, dataset, version), hash }, { replace: true, preventScrollReset: true })
  }
  useEffect(() => { window.dispatchEvent(new Event('resize')) }, [panelIdx])
  const cuts = useMemo(() => cut === 'both' ? [18, 30] : [Number(cut)], [cut])
  const label = (threshold: number) => `${boundaryAt(rule, threshold) === 'inclusive' ? '≤' : '<'}${threshold}%`
  const criteria = cuts.map(x => `h ${label(x)}`).join(' / ')
  const rows = useMemo(() => [...variants].map(([v, raw]) => {
    const obs = teOnly ? teSubset(raw) : raw
    const f18 = summarizeInput(obs, 18, boundaryAt(rule, 18))
    const f30 = summarizeInput(obs, 30, boundaryAt(rule, 30))
    return { v, f18, f30, at: (threshold: number) => threshold === 18 ? f18 : f30 }
  }), [teOnly, rule])
  const sample = useMemo(() => teOnly ? teSubset(atlas.landscape) : atlas.landscape, [teOnly])
  const selected = summarizeInput(sample, 18)
  const spathD = sample.filter(o => o.participant_id === 'spath2021-D')
  const patientA = teOnly ? spathA.te : spathA.all
  const publications = new Set(sample.map(o => o.pub))
  const lines = useMemo(() => m.fig6_variants.map((v, i) => ({
    ...rows.find(row => row.v === v)!, ...markers[i], color: [th.s1, th.s2, th.s3, th.s4][i],
  })), [rows, th])
  const panels = useMemo(() => m.p_eupl.map(({ id, value: pe }) => {
    const data: Record<string, unknown>[] = []
    const ns = Array.from({ length: m.n_max }, (_, i) => i + 1)
    for (const x of lines) {
      const shared = cut === 'both' && x.f18.k === x.f30.k
      for (const threshold of cuts) {
        const f = x.at(threshold)
        if (f.fraction === null || (shared && threshold === 30)) continue
        const probabilities = ns.map(n => scenarioProbability(f.fraction!, pe, n, rho))
        if (showRange && f.wilson) {
          data.push({ type: 'scatter', mode: 'lines', x: ns, y: ns.map(n => scenarioProbability(f.wilson!.low, pe, n, rho)), line: { width: 0 }, showlegend: false, hoverinfo: 'skip' })
          data.push({ type: 'scatter', mode: 'lines', x: ns, y: ns.map(n => scenarioProbability(f.wilson!.high, pe, n, rho)), line: { width: 0 }, fill: 'tonexty', fillcolor: bandColor(x.color), showlegend: false, hoverinfo: 'skip' })
        }
        const name = `${x.v}, ${shared ? criteria : label(threshold)}`
        const detail = `H = ${f.k}/${f.n}, E = ${fmt(pe, lang)}, ρ = ${fmtFixed(rho, lang)}`
        data.push({
          type: 'scatter', mode: 'lines+markers', x: ns, y: probabilities, name,
          line: { color: x.color, width: 2, dash: threshold === 30 ? 'longdash' : 'solid' },
          marker: { symbol: x.symbol, color: x.color, size: 6 },
          text: probabilities.map((p, i) => `${name}<br>${detail}<br>N = ${ns[i]} · P(≥1) ${p > 0.999 && p < 1 || p > 0 && p < 0.001 ? '' : '= '}${probabilityText(p, lang)}`),
          hovertemplate: '%{text}<extra></extra>',
        })
      }
    }
    return { id, pe, data, layout: {
      ...baseLayout(th), margin: { l: 56, r: 16, t: 16, b: 52 },
      xaxis: axis(th, { range: [0.7, m.n_max + 0.3], dtick: 1, title: { text: t('model.xAxis') }, fixedrange: true }),
      yaxis: axis(th, { range: [0, 1.03], title: { text: t('model.yAxis') }, fixedrange: true, tickformat: '.1f' }),
    } }
  }), [cut, cuts, rho, showRange, rule, t, th, lines, lang])

  const inputCell = (f: Summary) => <>
    {f.fraction === null ? '—' : <bdi dir="ltr">{fmtFixed(f.fraction, lang)} ({f.k}/{f.n})</bdi>}
    {f.wilson && <div className="small muted">{t('model.iid95')} <bdi dir="ltr">{fmtFixed(f.wilson.low, lang)}–{fmtFixed(f.wilson.high, lang)}</bdi></div>}
    {f.crossingIntervals > 0 && <div className="small">{t('model.crossing', { n: f.crossingIntervals })} <PubRef id="mizuguchi2025" /></div>}
    {f.unknown > 0 && <div className="small">{c.sensitivity} <bdi dir="ltr">{f.confirmed}/{f.n}–{f.possible}/{f.n}</bdi></div>}
  </>
  const result = (f: Summary, e: number, n: number) => f.fraction === null ? '—' : probabilityText(scenarioProbability(f.fraction, e, n, rho), lang)
  const panelLabel = (pe: number) => t('model.panel', { p: fmt(pe, lang) })
  return <article className="model-page">
    <p><ModelBadge /></p>
    <PageTitle title={t('model.title')} />
    <h1>{t('model.title')}</h1>
    <p className="subtitle">{t('model.subtitle')}</p>
    <p className="small muted" data-testid="model-version" data-model-version={version} data-dataset-version={dataset}>{t('model.versionLabel', { v: version })} · {c.data} <bdi dir="ltr">{dataset}</bdi></p>
    {stale && <p className="callout" role="status">{c.mismatch}</p>}
    <div className="callout model" role="note"><strong>◆ </strong>{t('model.banner')}</div>
    <PageContents items={[{ id: 'model-1', text: t('model.meaningTitle') }, { id: 'model-2', text: t('model.tableTitle') }, { id: 'model-3', text: t('model.formula') }, { id: 'model-4', text: t('model.boundsTitle') }, { id: 'model-5', text: t('model.evidenceTitle') }]} />
    <h2 id="model-1">{t('model.meaningTitle')}</h2>
    <p data-testid="model-meaning">{t('model.meaning')} <bdi dir="ltr">{criteria}</bdi></p>
    <div className="controls">
      <label><input type="checkbox" checked={teOnly} onChange={e => change({ te: e.target.checked })} data-testid="model-te-only" /> {t('model.teOnly')}</label>
      <span>{t('common.threshold')} <Seg label={t('common.threshold')} value={cut} onChange={(v: ModelSettings['cut']) => change({ cut: v })} options={[
        { v: 'both', label: <bdi dir="ltr">18% + 30%</bdi> }, { v: '18', label: <bdi dir="ltr">{label(18)}</bdi> }, { v: '30', label: <bdi dir="ltr">{label(30)}</bdi> },
      ]} /></span>
      <span>{t('model.boundary')} <Seg label={t('model.boundary')} value={rule} onChange={(v: ModelSettings['rule']) => change({ rule: v })} options={[
        { v: 'inclusive', label: <>{lang === 'ar' && 'أقل من أو يساوي '}<bdi dir="ltr">≤</bdi></> },
        { v: 'strict', label: <>{lang === 'ar' && 'أقل من '}<bdi dir="ltr">&lt;</bdi></> },
        { v: 'mixed', label: <bdi dir="ltr">≤18% · &lt;30%</bdi> },
      ]} /></span>
      <label>{t('model.rhoLabel')} <select value={rho} onChange={e => change({ rho: Number(e.target.value) })} aria-describedby="rho-help" data-testid="model-rho">
        {correlations.map(value => <option key={value} value={value}>{fmtFixed(value, lang)}{value === 0 ? ` — ${c.independent}` : ''}</option>)}
      </select></label>
      <label><input type="checkbox" checked={showRange} onChange={e => change({ range: e.target.checked })} /> {t('model.showRange')}</label>
    </div>
    <p data-testid="model-selected"><strong>{c.current}</strong> · {teOnly ? t('model.teOnly') : c.whole} · <bdi dir="ltr">n = {selected.n}</bdi> · {t('model.sourceCount', { n: selected.sources })} · {t('model.ndCount', { n: selected.ndWithoutLod })}</p>
    {showRange && <div className="callout small" data-testid="interval-note">{t('model.intervalNote')}</div>}
    <div className="legend-row">
      {lines.map(x => <span key={x.v} data-symbol={x.symbol} data-color={x.color}>
        <strong style={{ color: x.color }} aria-hidden="true">{x.glyph}</strong>{' '}
        <bdi dir="ltr">{x.v} · {cuts.map(threshold => {
          const f = x.at(threshold)
          return `${label(threshold)}: ${f.k}/${f.n}`
        }).join(' / ')}</bdi>
      </span>)}
    </div>
    <p className="small">{cuts.includes(18) && <>{c.solid} <bdi dir="ltr">{label(18)}</bdi>. </>}{cuts.includes(30) && <>{c.dashed} <bdi dir="ltr">{label(30)}</bdi>. </>}{cut === 'both' && c.equal}</p>
    <div className="panel-tabs" role="group" aria-label={t('model.panelTabs')}>
      {panels.map((p, i) => <button key={p.id} type="button" aria-pressed={i === panelIdx} onClick={() => change({ panel: i })}>{panelLabel(p.pe)}</button>)}
    </div>
    <div className="grid-3 model-panels">
      {panels.map((p, i) => <div key={p.id} className={i === panelIdx ? 'is-active' : 'is-inactive'}>
        <h3>{panelLabel(p.pe)}</h3>
        <PlotlyChart arMinWidth={850} ariaLabel={panelLabel(p.pe)} height={360} data={p.data as never} layout={p.layout as never} />
      </div>)}
    </div>
    <details>
      <summary>{c.last} · <bdi dir="ltr">N = {m.n_max}</bdi></summary>
      <TableFrame><table className="data">
        <thead><tr><th>{t('common.variant')}</th><th>{t('common.threshold')}</th>{m.p_eupl.map(a => <th key={a.id}>{panelLabel(a.value)}</th>)}</tr></thead>
        <tbody>{lines.flatMap(x => cuts.map(threshold => <tr key={x.v + threshold}><td dir="ltr">{x.v}</td><td dir="ltr">{label(threshold)}</td>{m.p_eupl.map(a => <td dir="ltr" key={a.id}>{result(x.at(threshold), a.value, m.n_max)}</td>)}</tr>))}</tbody>
      </table></TableFrame>
    </details>
    <ul className="small">
      <li>{t('model.pHet')} <bdi dir="ltr">{criteria}</bdi></li>
      <li data-testid="p-eupl">{t('model.pEupl')} {t('model.scenarioNote')} (<LiuReference />). {c.age} — <PubRef id={m.p_eupl_publication} /></li>
    </ul>
    <p className="small">{c.ndRule}</p>
    <p className="small"><SpathContext /></p>
    <p className="small" id="rho-help" data-testid="rho-note">{t('model.rhoNote')}</p>
    <ThresholdReferences />
    <p>{t('model.symbols')}</p>
    <p data-testid="model-input-summary">{t('model.inputSummary', { n: full.n, sources: full.sources, blastocysts: full.blastocysts, unspecified: full.unspecifiedStage, nd: full.ndWithoutLod })}</p>
    <details>
      <summary>{c.participants}</summary>
      <ul>{publicationParticipants.map(p => {
        const represented = !publications.has(p.publication) ? 0
          : p.publication === 'spath2021' ? teOnly ? 3 : 4
          : p.n === 1 ? 1 : p.publication === 'monnot2011' && !teOnly ? 2 : c.unknown
        return <li key={p.publication}><PubRef id={p.publication} /> · n = {p.n} · {sourceText(p.locator, lang)}<br />
          {c.represented} · {represented}{p.publication === 'spath2021' && <bdi dir="ltr"> ({teOnly ? 'A, B, D' : 'A, B, C, D'})</bdi>}
        </li>
      })}</ul>
      <p className="small">{c.confirmedGroup} <PubRef id="spath2021" /></p>
      <ul>{cuts.map(limit => {
        const d = summarizeInput(spathD, limit, boundaryAt(rule, limit))
        return <li key={limit} dir="ltr">h {label(limit)} · A (m.8993T&gt;G) H = {patientA.k}/{patientA.n} · D (m.3243A&gt;G) H = {d.k}/{d.n}</li>
      })}</ul>
    </details>
    <MixedSampleDetails />
    <details>
      <summary>{c.example}</summary>
      <p data-testid="model-correlation-example" dir="ltr">
        m.3243A&gt;G · h ≤18% · H = {example.k}/{example.n} · E = {fmt(0.5, lang)} · N = 6.<br />
        {[0, 0.2].map(r => <span key={r}>ρ = {fmtFixed(r, lang)} → P(≥1) = {probabilityText(scenarioProbability(example.fraction!, 0.5, 6, r), lang)}. </span>)}
      </p>
      <p data-testid="model-without-3pn">{c.threePN} · <bdi dir="ltr">m.14487T&gt;C · h ≤18% · H = {without3PN.k}/{without3PN.n}</bdi>. <PubRef id="sallevelt2017" /></p>
    </details>

    <h2 id="model-2">{t('model.tableTitle')}</h2>
    <div className="controls"><label>{t('model.tableN')} <input type="number" min={0} max={m.n_max} value={nTable} data-testid="model-n" onChange={e => {
      const value = Number(e.target.value)
      if (Number.isFinite(value)) change({ n: Math.min(m.n_max, Math.max(0, Math.round(value))) })
    }} /></label></div>
    <p className="small" data-testid="input-interval-note">{c.selection} <PubRef id="hyslop2025" /> · <EvidenceLink pub="thorburn2009" />. {c.sensitivity}. {c.bracket}</p>
    <TableFrame><table className="data" data-testid="model-table">
      <thead><tr><th>{t('common.variant')}</th>{[18, 30].map(x => <th key={x} dir="ltr">H (h {label(x)})</th>)}<th>{t('model.sampleComposition')}</th>{m.p_eupl.map(a => <th key={a.id}>{panelLabel(a.value)}</th>)}</tr></thead>
      <tbody>{rows.map(({ v, f18, f30, at }) =>
        <tr key={v} data-variant={v}>
          <td><bdi dir="ltr">{v}</bdi>{atlas.variant_classes[v]?.class === 'uncertain_significance' && <div className="badge warn">{t('model.vus')}</div>}{f18.n < 10 && <div className="muted small">{f18.n ? t('model.smallN') : c.none}</div>}</td>
          <td className="num">{inputCell(f18)}</td><td className="num">{inputCell(f30)}</td>
          <td className="small">{t('model.sourceCount', { n: f18.sources })}<br />{t('model.stageCount', { b: f18.blastocysts, u: f18.unspecifiedStage })}{f18.ndWithoutLod > 0 && <><br />{t('model.ndCount', { n: f18.ndWithoutLod })}</>}
            {v === 'm.8993T>G' && <div dir="ltr">TE · A (1) + B (14) · {c.nd} 15/15</div>}
            {v === 'm.10191T>C' && !teOnly && <div dir="ltr">C · {c.nd} 8/8</div>}
          </td>
          {m.p_eupl.map(a => <td key={a.id} className="num">{cuts.map(threshold => {
            const f = at(threshold)
            return <div dir="ltr" key={threshold} data-cut={threshold}>
              {label(threshold)}: <span data-probability>{result(f, a.value, nTable)}</span>
              {f.unknown > 0 && <div className="small muted" title={c.sensitivity}>[{[f.confirmed, f.possible].map(k => probabilityText(scenarioProbability(k / f.n, a.value, nTable, rho), lang)).join('–')}]</div>}
            </div>
          })}</td>)}
        </tr>
      )}</tbody>
    </table></TableFrame>

    <h2 id="model-3">{t('model.formula')}</h2>
    <p dir="ltr"><span className="formula">q = H × E</span> · <span className="formula">ρ = 0 → P(≥1) = 1 − (1 − q)^N</span></p>
    <p>{t('model.dependentFormula')} {c.maximum}</p>
    <p className="formula" dir="ltr">Q ~ Beta(α, β) · α = q(1/ρ − 1), β = (1 − q)(1/ρ − 1)<br />P(≥1) = 1 − B(α, β + N) / B(α, β)</p>
    <h3>{t('model.assumptions')}</h3>
    <ul className="prose">{['a1', 'a2', 'a3', 'a4', 'a5'].map(key => <li key={key}>{t(`model.${key}`)} {key === 'a5' && <>(<LiuReference />).</>}</li>)}</ul>
    <p className="small muted">{t('model.improvement')}</p>

    <h2 id="model-4">{t('model.boundsTitle')}</h2>
    <p>{t('model.boundsNote')}</p>
    <p className="formula" dir="ltr">max(0, H + E − 1) ≤ q ≤ min(H, E)</p>
    <TableFrame><table className="data" data-testid="joint-bounds">
      <thead><tr><th>{t('common.variant')}</th><th>{t('common.threshold')}</th>{m.p_eupl.map(a => <th key={a.id} dir="ltr">E = {fmt(a.value, lang)}</th>)}</tr></thead>
      <tbody>{rows.flatMap(row => cuts.map(threshold => {
        const h = row.at(threshold).fraction
        return <tr key={row.v + threshold}><td dir="ltr">{row.v}</td><td dir="ltr">{label(threshold)}</td>{m.p_eupl.map(a => {
          const b = h === null ? null : jointBounds(h, a.value)
          return <td className="num" dir="ltr" key={a.id}>{b ? `${fmtFixed(b.low, lang, 3)}–${fmtFixed(b.high, lang, 3)}` : '—'}</td>
        })}</tr>
      }))}</tbody>
    </table></TableFrame>

    <h2 id="model-5">{t('model.evidenceTitle')}</h2>
    <p>{c.series} <bdi dir="ltr">h ≤18%</bdi></p>
    <TableFrame><table className="data" data-testid="joint-evidence">
      <thead><tr><th>{t('common.source')}</th><th>{t('common.variant')}</th><th dir="ltr">h ≤18% (k/n)</th><th>{t('model.confirmedEuploid')}</th><th>{t('model.jointPass')}</th></tr></thead>
      <tbody>{jointEvidence.map(r => <tr key={r.key}><td><PubRef id={r.publication} /><div className="small">{sourceText(r.locator, lang)}</div>
        <div className="small">{r.key === 'ji' ? <>{c.ji} <bdi dir="ltr">{r.confirmedEuploid}/{r.informative}</bdi>. {c.informative} · <bdi dir="ltr">1.11 (h = {fmt(99.4, lang)}%)</bdi></> : t(`model.evidence.${r.key}`)}</div></td>
        <td dir="ltr">{r.variant}</td><td className="num" dir="ltr">{r.h}/{r.n}</td><td className="num" dir="ltr">{r.confirmedEuploid}/{r.n}</td><td className="num" dir="ltr">{r.joint}/{r.n}</td></tr>)}</tbody>
    </table></TableFrame>
    <p className="small"><SpathContext /></p>
    <p className="small" data-testid="sallevelt-note">{t('model.salleveltNote')} <PubRef id="sallevelt2017" /> — {sourceText('pp. 700–701; Supplementary Table SI.', lang)}</p>
    <BackToTop />
  </article>
}

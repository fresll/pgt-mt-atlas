import { useMemo, type ReactNode } from 'react'
import { label, pubById, type OffspringPair } from '../data/atlas'
import { COMPACT_BELOW } from '../figures/fieldLayout'
import { spreadLabels } from '../figures/spread'
import { useLang, useT } from '../i18n'
import { publicationText } from '../i18n/arabic-text'
import { figureCopy, fill } from '../i18n/figures'
import { sourceText } from '../i18n/source-text-en'
import { fmt, pct } from '../lib/format'
import { pairValueText } from '../lib/obs'
import { differenceText } from '../lib/pairs'
import { SketchPlot, type Drawing } from './SketchPlot'

/** Форма знака — категория материала: ● пренатальный, ■ кровь, ▲ другие постнатальные ткани. */
export function materialCat(p: OffspringPair): 0 | 1 | 2 {
  if (p.phase === 'prenatal') return 0
  if (p.tissue === 'blood' || p.tissue === 'cord_blood') return 1
  return 2
}
const SHAPE = [
  <circle key="c" r="5" />,
  <rect key="r" x="-4.6" y="-4.6" width="9.2" height="9.2" />,
  <path key="t" d="M0-5.8L5.6 4.4H-5.6Z" />,
] as const
export function MaterialIcon({ cat }: { cat: 0 | 1 | 2 }) {
  return <svg className="part-icon pairs" width="20" height="20" viewBox="-8 -8 16 16" aria-hidden="true" focusable="false"><g className="end">{SHAPE[cat]}</g></svg>
}

/** Общий ID пучка «не выявлено ни в эмбрионе, ни в ткани» */
export const BOTH_ND = 'both-nd'
const embryoND = (p: OffspringPair) => p.emb_q === 'not_detected'
const tissueND = (p: OffspringPair) => p.q === 'not_detected'

/** Линия — одно сопоставление: слева перенесённый эмбрион, справа ткань плода или ребёнка. */
export function PairsChart({ pairs, highlight, selected, onSelect, ariaLabel, fileName }: {
  pairs: OffspringPair[]
  /** Дети, у которых результаты расходятся (по критерию набора) */
  highlight: Set<string>
  selected: string | null
  onSelect: (id: string | null) => void
  ariaLabel: string
  fileName?: string
}) {
  const t = useT()
  const lang = useLang()
  const copy = figureCopy(lang)
  const { both, lines, order } = useMemo(() => {
    const both = pairs.filter((p) => embryoND(p) && tissueND(p))
    const lines = pairs.filter((p) => !(embryoND(p) && tissueND(p)))
      .sort((a, b) => Number(tissueND(a)) - Number(tissueND(b)) || (tissueND(a) ? a.id.localeCompare(b.id) : (b.value ?? 0) - (a.value ?? 0)) || a.id.localeCompare(b.id))
    return { both, lines, order: [...lines.map((p) => p.id), ...(both.length ? [BOTH_ND] : [])] }
  }, [pairs])
  const chosen = selected && both.some((p) => p.id === selected) ? BOTH_ND : selected
  const max = Math.ceil(Math.max(...lines.flatMap((p) => [p.emb ?? 0, p.value ?? 0])) / 20) * 20

  const comma = lang === 'ar' ? '، ' : lang === 'zh-Hans' ? '，' : ', '
  const draw = (width: number): Drawing => {
    const compact = width < COMPACT_BELOW
    const xl = compact ? 88 : 232
    // названия тканей — отдельная колонка; где она не помещается, ткань видна по знаку, в подсказке и в карточке
    const names = width >= 900
    const xr = width - (compact ? 140 : names ? 460 : 230)
    const top = compact ? 40 : 56
    const plotH = compact ? 330 : 400
    const zero = top + plotH
    const gap = compact ? 17 : 19
    const y = (v: number) => zero - (plotH * v) / max
    // полка «не выявлено» под шкалой: сначала одиночные н/в, ниже — пучок двойных
    const shelf = zero + 26
    const single = lines.filter(tissueND)
    const shelfY = new Map(single.map((p, i) => [p.id, shelf + 14 + i * gap]))
    const bundleTop = shelf + 14 + single.length * gap + (single.length ? 8 : 0)
    const bundleStep = 3
    const bundleMid = bundleTop + ((both.length - 1) * bundleStep) / 2
    const shelfEnd = bundleTop + (both.length ? both.length * bundleStep + 10 : 0)
    const start = (p: OffspringPair) => (embryoND(p) ? shelf + 6 : y(p.emb ?? 0))
    const end = (p: OffspringPair) => shelfY.get(p.id) ?? y(p.value ?? 0)
    const numeric = lines.filter((p) => !tissueND(p))
    const spread = spreadLabels(numeric.map(end), gap, top, zero + 8)
    const labelY = new Map([...numeric.map((p, i): [string, number] => [p.id, spread[i]]), ...single.map((p): [string, number] => [p.id, shelfY.get(p.id)!]), [BOTH_ND, bundleMid]])
    const embryos = [...new Map(lines.filter((p) => !embryoND(p)).map((p) => [p.child, p])).values()]
    const leftY = spreadLabels(embryos.map((p) => y(p.emb ?? 0)), compact ? 33 : gap, top, zero + (compact ? 30 : 8))
    const mid = (xl + xr) / 2
    // возраст нужен в подписи, только если он различает две пробы одной ткани у одного ребёнка
    const age = (p: OffspringPair) => {
      const text = p.age ? sourceText(p.age, lang) : ''
      return text && text.length <= 12 && lines.some((q) => q.id !== p.id && q.child === p.child && q.tissue === p.tissue) ? `${comma}${text}` : ''
    }
    const curveY = (p: OffspringPair, px: number) => {
      const u = Math.min(1, Math.max(0, (px - xl) / (xr - xl)))
      let a = 0, b = 1
      for (let i = 0; i < 24; i++) { const k = (a + b) / 2; if (1.5 * k * (1 - k) + k ** 3 < u) a = k; else b = k }
      const k = (a + b) / 2
      return start(p) + (end(p) - start(p)) * (3 * k * k - 2 * k ** 3)
    }
    return {
      height: shelfEnd + 14,
      hit: (px, py) => {
        let best: string | null = null
        let near = 13
        const consider = (id: string, d: number) => { if (d < near) { near = d; best = id } }
        for (const p of lines) consider(p.id, Math.abs((px > xr + 8 ? labelY.get(p.id)! : curveY(p, px)) - py))
        if (both.length && py > bundleTop - 6 && py < shelfEnd) consider(BOTH_ND, 1)
        return best
      },
      anchor: (id) => (labelY.has(id) ? { x: xr, y: id === BOTH_ND ? bundleTop : end(lines.find((p) => p.id === id)!) } : null),
      node: (
        <>
          <g className="axis">
            <text className="column" x={compact ? 0 : xl} y={20} textAnchor={compact ? 'start' : 'end'}>{compact ? t('common.embryo') : `${copy.embryoSide}${comma}%`}</text>
            <text className="column" x={xr} y={20}>{names ? `${copy.tissueSide}${comma}%` : t('common.tissue')}</text>
            <text x={width} y={20} textAnchor="end">Δ{compact ? '' : `${comma}${t('common.pp')}`}</text>
            {Array.from({ length: max / 20 + 1 }, (_, i) => i * 20).map((v) => (
              <g key={v}>
                <line x1={xl} x2={xr} y1={y(v)} y2={y(v)} />
                {!compact && <text x={xl - 12} y={y(v) + 5} textAnchor="end">{v}</text>}
              </g>
            ))}
            <rect className="nd-zone" x={xl} y={shelf} width={xr - xl} height={shelfEnd - shelf} />
            <text className={compact ? 'hand small' : 'hand'} x={compact ? 0 : xl - 12} y={shelf + (compact ? 44 : 24)} textAnchor={compact ? 'start' : 'end'}>{copy.notDetected}</text>
          </g>
          <g className="pairs">
            {both.length > 0 && (
              <g className={`pair both${chosen === BOTH_ND ? ' is-selected' : ''}`} data-ids={both.map((p) => p.id).join(' ')}>
                {both.map((p, i) => <path key={p.id} data-child={p.child} strokeDashoffset={(i * 5) % 13} d={`M${xl} ${bundleTop + i * bundleStep}H${xr}`} />)}
                <text x={xr + (compact ? 12 : 22)} y={bundleMid + 5}>{!names ? `${both.length}/${pairs.filter((p) => p.in_figure).length}` : fill(copy.bothND, { n: both.length, all: pairs.filter((p) => p.in_figure).length })}</text>
              </g>
            )}
            {lines.map((p): ReactNode => {
              const ly = labelY.get(p.id)!
              const ey = end(p)
              const limit = p.q === 'less_than'
              const value = tissueND(p) ? '—' : limit ? `<${pct(p.value, lang)}` : pct(p.value, lang)
              return (
                <g key={p.id} className={`pair${highlight.has(p.child) ? ' marked' : ''}${p.id === chosen ? ' is-selected' : ''}${tissueND(p) || embryoND(p) || limit ? ' bound' : ''}`} data-id={p.id}>
                  <path className="line" d={`M${xl} ${start(p).toFixed(1)}C${mid} ${start(p).toFixed(1)} ${mid} ${ey.toFixed(1)} ${xr} ${ey.toFixed(1)}`} />
                  <path className="leader" d={`M${xr + 8} ${ey.toFixed(1)}L${xr + (compact ? 12 : 19)} ${ly.toFixed(1)}`} />
                  <g className={`end${tissueND(p) || limit ? ' open' : ''}`} transform={`translate(${xr} ${ey.toFixed(1)})`}>{SHAPE[materialCat(p)]}</g>
                  <text className="code" x={xr + (compact ? 14 : 22)} y={ly + 5}>{p.id}</text>
                  {(!compact || !tissueND(p)) && <text className="value" x={xr + (compact ? 56 : 72)} y={ly + 5}>{value}</text>}
                  {names && <text x={xr + 136} y={ly + 5}>{p.components_pct ? copy.fetalMean : label('tissue', p.tissue, lang)}{age(p)}</text>}
                  <text className="delta" x={width} y={ly + 5} textAnchor="end">{differenceText(p, lang, '')}</text>
                </g>
              )
            })}
            {embryos.map((p, i) => (
              <g key={p.child} className={`embryo-end${highlight.has(p.child) ? ' marked' : ''}`} data-child={p.child}>
                <circle cx={xl} cy={y(p.emb ?? 0)} r={6} />
                {compact
                  ? <><text x={0} y={leftY[i] - 1}><tspan className="code">{p.child}</tspan> <tspan className="value">{pct(p.emb, lang)}</tspan></text><text className="fine" x={0} y={leftY[i] + 14}>{p.variant}</text></>
                  : <text x={0} y={leftY[i] + 5}><tspan className="code">{p.child}</tspan> {p.variant}{' '}<tspan x={xl - 44} textAnchor="end" className="value">{fmt(p.emb, lang)}</tspan></text>}
              </g>
            ))}
            {!compact && numeric.some((p) => highlight.has(p.child)) && <text className="hand red" textAnchor="end">{copy.oneChild.replace('، ', '،').split(lang === 'ar' ? '،' : /(?<=[,，])\s*/).map((line, i) => <tspan key={line} x={xr - 14} y={y(25) + i * 21}>{line}</tspan>)}</text>}
          </g>
        </>
      ),
    }
  }
  const byId = new Map(lines.map((p) => [p.id, p]))
  return (
    <SketchPlot
      ariaLabel={ariaLabel}
      draw={draw}
      order={order}
      selected={chosen}
      onSelect={onSelect}
      fileName={fileName}
      className="pairs-frame"
      tip={(id) => {
        if (id === BOTH_ND) return <>{fill(copy.bothND, { n: both.length, all: pairs.filter((p) => p.in_figure).length })}</>
        const p = byId.get(id)
        return p && (
          <>
            <strong>{p.id}</strong> · <bdi dir="ltr">{p.variant}</bdi>
            <br />{publicationText(pubById[p.pub].short, lang)}
            <br />{t('common.embryo')}: {pairValueText(p.emb, p.emb_q, p.emb_raw, lang, t, p.emb_lod)}
            <br />{label('tissue', p.tissue, lang)}: {pairValueText(p.value, p.q, p.value_raw, lang, t, p.lod)}
            {p.age && <><br />{t('common.age')}: {sourceText(p.age, lang)}</>}
          </>
        )
      }}
    />
  )
}

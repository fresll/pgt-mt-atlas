import { useMemo, type ReactNode } from 'react'
import { atlas, hasVerificationIssue, label, median, pubById, rangeOf, type fig4Embryos, type FractionObservation } from '../data/atlas'
import { COMPACT_BELOW } from '../figures/fieldLayout'
import { sentence } from '../lib/format'
import { packDots } from '../figures/spread'
import { useLang, useT } from '../i18n'
import { publicationText } from '../i18n/arabic-text'
import { figureCopy, fill } from '../i18n/figures'
import { observationText } from '../i18n/scientificText'
import { fmt, pct } from '../lib/format'
import { nearest, SketchPlot, type Drawing } from './SketchPlot'

type Fraction = FractionObservation['fraction']
export type PartsEmbryo = ReturnType<typeof fig4Embryos>[number]
export type PartsScale = 'level' | 'difference'
/** Размах, с которого строка выделяется: та же полоса ±5 п. п., что и на шкале разностей (выбрана для наглядности). */
export const WIDE_PP = 5
const isHv2 = (e: PartsEmbryo) => e.cls === 'neutral_polymorphism'
const tenth = (x: number) => Number(x.toFixed(10))

const DOTS = <><circle cx="-2.6" cy="1.9" r="2.5" /><circle cx="2.6" cy="1.9" r="2.5" /><circle cy="-2.6" r="2.5" /></>
/** Форма — часть эмбриона. Биоптат ТЭ — кольцо: совпавшая с ним часть видна внутри. */
const MARKS: Record<Fraction, ReactNode> = {
  te_biopsy: <circle className="ring" r="6.6" />,
  icm: <g className="solid">{DOTS}</g>,
  icm_plus: <path className="solid" d="M-1.5-4.8h3v3.3h3.3v3H1.5v3.3h-3V1.5h-3.3v-3h3.3Z" />,
  // круг с вынутым сектором: ТЭ без биоптата
  remaining_te: <path className="solid" d="M0 0L4.4-1.9A4.8 4.8 0 1 0 4.4 1.9Z" />,
  residual_embryo: <rect className="solid" x="-3.7" y="-3.7" width="7.4" height="7.4" />,
  residual_cells: <path className="open" d="M0-5L5 0 0 5-5 0Z" />,
  combined_te_icm: <path className="open" d="M0-5L5 4H-5Z" />,
}

export function PartIcon({ f }: { f: Fraction }) {
  return <svg className="part-icon parts" width="22" height="22" viewBox="-9 -9 18 18" aria-hidden="true" focusable="false">{MARKS[f]}</svg>
}

/** Строка — бластоциста: положение знаков — уровень в каждой части или отличие от биоптата ТЭ. */
export function PartsChart({ embryos, scale, fractions, selected, onSelect, ariaLabel, fileName }: {
  embryos: PartsEmbryo[]
  scale: PartsScale
  fractions: readonly Fraction[]
  selected: string | null
  onSelect: (id: string | null) => void
  ariaLabel: string
  fileName?: string
}) {
  const t = useT()
  const lang = useLang()
  const copy = figureCopy(lang)
  const groups = useMemo(() => [false, true]
    .map((hv2) => ({ hv2, rows: embryos.filter((e) => isHv2(e) === hv2).sort((a, b) => (b.fr.te_biopsy ?? 0) - (a.fr.te_biopsy ?? 0) || a.embryo.localeCompare(b.embryo)) }))
    .filter((g) => g.rows.length), [embryos])
  const order = useMemo(() => groups.flatMap((g) => g.rows.map((e) => e.embryo)), [groups])
  // предел шкалы разностей считается по всему набору, поэтому не меняется вместе с фильтром HV2
  const reach = useMemo(() => {
    const te = new Map(atlas.concordance.filter((f) => f.fraction === 'te_biopsy').map((f) => [f.embryo, f.value]))
    return Math.max(10, Math.ceil(Math.max(...atlas.concordance.map((f) => Math.abs(f.value - (te.get(f.embryo) ?? f.value)))) / 5) * 5)
  }, [])

  const draw = (width: number): Drawing => {
    const compact = width < COMPACT_BELOW
    const left = compact ? 10 : 264
    const right = width - (compact ? 76 : 112)
    const difference = scale === 'difference'
    const [min, max] = difference ? [-reach, reach] : [0, 100]
    const x = (v: number) => left + ((right - left) * (v - min)) / (max - min)
    const rowH = compact ? 26 : 25
    const at = new Map<string, { x: number; y: number }>()
    const body: ReactNode[] = []
    let y = 6
    for (const g of groups) {
      body.push(
        <g key={`h${g.hv2}`} className="heading">
          <text x={0} y={y + 22}>{sentence(t(g.hv2 ? 'concordance.hv2' : 'concordance.pathogenic'))}{compact ? '' : ` · n = ${g.rows.length}`}</text>
          {compact && <text x={width} y={y + 22} textAnchor="end">n = {g.rows.length}</text>}
        </g>,
      )
      y += 34
      for (const e of g.rows) {
        const cy = y + rowH / 2
        const base = e.fr.te_biopsy ?? 0
        const parts = fractions.filter((f) => e.fr[f] !== undefined).map((f) => ({ f, v: tenth(difference ? e.fr[f]! - base : e.fr[f]!) }))
        const vs = parts.map((p) => p.v)
        const range = tenth(rangeOf(e.fr))
        const wide = range > WIDE_PP
        at.set(e.embryo, { x: x((Math.min(...vs) + Math.max(...vs)) / 2), y: cy })
        body.push(
          <g key={e.embryo} className={`parts-row${wide ? ' wide' : ''}${e.embryo === selected ? ' is-selected' : ''}`} data-id={e.embryo} data-range={range}>
            <rect className="row-hit" x={0} y={y} width={width} height={rowH} />
            {!compact && <text className="name" x={0} y={cy + 5}>{g.hv2 ? 'HV2' : e.variant}</text>}
            {!compact && <text x={g.hv2 ? 44 : 110} y={cy + 5}>{publicationText(pubById[e.pub].short, lang)}{hasVerificationIssue(e.embryo) && ' ⚠'}</text>}
            <line className="rail" x1={left} x2={right} y1={cy} y2={cy} />
            <line className="span" x1={x(Math.min(...vs))} x2={x(Math.max(...vs))} y1={cy} y2={cy} />
            {parts.slice().reverse().map((p) => <g key={p.f} data-part={p.f} data-value={p.v} transform={`translate(${x(p.v).toFixed(1)} ${cy})`}>{MARKS[p.f]}</g>)}
            <text className="range" x={width} y={cy + 5} textAnchor="end">{fmt(range, lang)} {t('common.pp')}</text>
          </g>,
        )
        y += rowH
      }
      y += 10
    }
    const bottom = y
    const ticks = difference ? [-reach, -5, 0, 5, reach] : [0, 25, 50, 75, 100]
    return {
      height: bottom + 52,
      hit: (px, py) => {
        for (const [id, p] of at) if (Math.abs(p.y - py) <= rowH / 2) return px >= 0 && px <= width ? id : null
        return null
      },
      anchor: (id) => at.get(id) ?? null,
      node: (
        <>
          {difference && <rect className="nd-zone" x={x(-5)} y={6} width={x(5) - x(-5)} height={bottom - 6} />}
          {difference && <line className="zero" x1={x(0)} x2={x(0)} y1={30} y2={bottom} />}
          <g className="parts">{body}</g>
          <g className="axis">
            {ticks.map((v) => (
              <g key={v}>
                <line x1={x(v)} x2={x(v)} y1={bottom} y2={bottom + 6} />
                <text x={Math.max(x(v), 0)} y={bottom + 22} textAnchor={x(v) < 14 ? 'start' : 'middle'}>{v < 0 ? '−' : difference && v > 0 ? '+' : ''}{fmt(Math.abs(v), lang)}{!difference && v === 100 ? '%' : ''}</text>
              </g>
            ))}
            <text x={left} y={bottom + 44}>{difference ? copy.scaleDifference : t('concordance.yA')}</text>
          </g>
        </>
      ),
    }
  }
  const byId = new Map(embryos.map((e) => [e.embryo, e]))
  return (
    <SketchPlot
      ariaLabel={ariaLabel}
      draw={draw}
      order={order}
      selected={selected}
      onSelect={onSelect}
      fileName={fileName}
      tip={(id) => {
        const e = byId.get(id)
        return e && (
          <>
            <strong>{e.embryo}</strong> · {observationText(e.variant, lang)}
            <br />{publicationText(pubById[e.pub].short, lang)}
            {fractions.filter((f) => e.fr[f] !== undefined).map((f) => <span key={f}><br />{label('fraction', f, lang)}: <bdi dir="ltr">{pct(e.fr[f]!, lang, 2)}</bdi></span>)}
          </>
        )
      }}
    />
  )
}

export interface RangeItem { id: string; value: number; tip: ReactNode }
/** Размах внутри эмбриона: точка — эмбрион, красная черта — медиана ряда. */
export function RangeChart({ rows, selected, onSelect, ariaLabel, fileName }: {
  rows: { key: string; name: string; open: boolean; items: RangeItem[] }[]
  selected: string | null
  onSelect: (id: string | null) => void
  ariaLabel: string
  fileName?: string
}) {
  const t = useT()
  const lang = useLang()
  const copy = figureCopy(lang)
  const tips = new Map(rows.flatMap((r) => r.items.map((i): [string, ReactNode] => [i.id, i.tip])))
  const order = rows.flatMap((r) => [...r.items].sort((a, b) => a.value - b.value || a.id.localeCompare(b.id)).map((i) => i.id))
  const max = 10
  const draw = (width: number): Drawing => {
    const compact = width < COMPACT_BELOW
    const left = compact ? 10 : 264
    const right = width - (compact ? 14 : 24)
    const x = (v: number) => left + ((right - left) * v) / max
    const r = compact ? 4.4 : 5.4
    const step = r * 2 + 1.6
    const at = new Map<string, { x: number; y: number }>()
    const body: ReactNode[] = []
    let y = 10
    for (const row of rows) {
      const items = [...row.items].sort((a, b) => a.value - b.value || a.id.localeCompare(b.id))
      const offs = packDots(items.map((i) => x(i.value)), step)
      const reach = Math.max(...offs.map(Math.abs))
      // длинное название и число наблюдений на узком экране стоят в две строки
      const twoLines = compact && row.name.length * 7.4 + 64 > width
      const head = compact ? (twoLines ? 44 : 24) : 22
      const h = reach * 2 + step + head + 14
      const cy = y + head + reach + step / 2
      const m = median(items.map((i) => i.value))
      items.forEach((i, k) => at.set(i.id, { x: x(i.value), y: cy + offs[k] }))
      body.push(
        <g key={row.key} data-row={row.key} data-median={tenth(m)}>
          <line className="rail" x1={0} x2={width} y1={y} y2={y} />
          <text className="name" x={0} y={compact ? y + 18 : cy - 3}>{row.name}</text>
          <text x={compact && !twoLines ? width : 0} y={compact ? y + (twoLines ? 37 : 18) : cy + 16} textAnchor={compact && !twoLines ? 'end' : 'start'}>n = {items.length}</text>
          {items.map((i, k) => <circle key={i.id} data-id={i.id} className={`dot${row.open ? ' open' : ''}${i.id === selected ? ' is-selected' : ''}`} cx={x(i.value)} cy={cy + offs[k]} r={r} />)}
          <line className="median" x1={x(m)} x2={x(m)} y1={cy - reach - step / 2 - 3} y2={cy + reach + step / 2 + 3} />
          {!compact && <text className="median-label" x={x(m) + 6} y={cy - reach - step / 2 - 1}>{fill(copy.medianIs, { v: fmt(m, lang) })}</text>}
          {compact && <text className="median-label" x={x(m) + 5} y={cy + reach + step / 2 + 8}>{fmt(m, lang)}</text>}
        </g>,
      )
      y += h
    }
    return {
      height: y + 52,
      hit: (px, py) => nearest(at, px, py, 18),
      anchor: (id) => at.get(id) ?? null,
      node: (
        <>
          <rect className="nd-zone" x={x(0)} y={10} width={x(5) - x(0)} height={y - 10} />
          <g className="ranges">{body}</g>
          <g className="axis">
            <line x1={0} x2={width} y1={y} y2={y} />
            {[0, 2.5, 5, 7.5, 10].map((v) => (
              <g key={v}>
                <line x1={x(v)} x2={x(v)} y1={y} y2={y + 6} />
                <text x={x(v)} y={y + 22} textAnchor={v === max ? 'end' : 'middle'}>{fmt(v, lang)}</text>
              </g>
            ))}
            <text x={left} y={y + 44}>{t('concordance.yC')}</text>
          </g>
        </>
      ),
    }
  }
  return <SketchPlot ariaLabel={ariaLabel} draw={draw} order={order} selected={selected} onSelect={onSelect} fileName={fileName} tip={(id) => tips.get(id)} />
}

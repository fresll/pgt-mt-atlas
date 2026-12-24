import { useMemo, type ReactNode } from 'react'
import { label, pubById, type EmbryoObservation } from '../data/atlas'
import { COMPACT_BELOW, axisValue, byValue, layoutField, layoutGrid } from '../figures/fieldLayout'
import { isDerived, signOf } from '../figures/sign'
import { useLang, useT } from '../i18n'
import { publicationText } from '../i18n/arabic-text'
import { figureCopy } from '../i18n/figures'
import { fmt, frac, pct } from '../lib/format'
import { obsValueText } from '../lib/obs'
import { summarizeInput } from '../model/observations'
import { EmbryoSign, SignIcon } from './EmbryoSign'
import { nearest, SketchPlot, type Drawing } from './SketchPlot'

export type FieldView = 'variant' | 'pub' | 'all'

/** Знаки легенды — условные примеры, а не записи набора. */
const LEGEND = [
  ['fill', { id: 'legend-1', q: 'exact', value: 35 }],
  ['nd', { id: 'legend-2', q: 'not_detected', value: null }],
  ['interval', { id: 'legend-3', q: 'interval', value: null, low: 26, high: 60 }],
  ['derived', { id: 'legend-4', q: 'exact', value: 60, derived: true }],
  ['special', { id: 'legend-5', q: 'exact', value: 44, special: true }],
] as const

export function SignLegend() {
  const copy = figureCopy(useLang())
  return (
    <ul className="sign-legend" aria-label={copy.howToRead}>
      {LEGEND.map(([key, s]) => <li key={key}><SignIcon s={s} size={s.id === 'legend-5' ? 34 : 24} /><span>{copy[key]}</span></li>)}
    </ul>
  )
}

/** Доля записей не выше границы; при неопределённой классификации — крайние значения. */
export function shareText(items: EmbryoObservation[], limit: number, lang: Parameters<typeof frac>[2]): string {
  const f = summarizeInput(items, limit)
  if (!f.n) return '—'
  return f.fraction === null ? `[${f.confirmed}–${f.possible}]/${f.n}` : frac(f.k, f.n, lang)
}

export function EmbryoField({ obs, view, thresholds, custom = false, order, selected, onSelect, ariaLabel, fileName, cell }: {
  obs: EmbryoObservation[]
  view: FieldView
  /** Линии-ориентиры, % */
  thresholds: number[]
  /** Линия задана посетителем: подпись — само число, без ссылки на источник ориентира */
  custom?: boolean
  /** Порядок вариантов в наборе */
  order: string[]
  selected: string | null
  onSelect: (id: string | null) => void
  ariaLabel: string
  fileName?: string
  /** Шаг сетки для вида «Все вместе» */
  cell?: number
}) {
  const t = useT()
  const lang = useLang()
  const copy = figureCopy(lang)
  const byId = useMemo(() => new Map(obs.map((o) => [o.id, o])), [obs])
  const sorted = useMemo(() => [...obs].sort(byValue), [obs])
  const signs = useMemo(() => new Map(obs.map((o) => [o.id, <EmbryoSign key="s" s={signOf(o)} />])), [obs])
  const groups = useMemo(() => {
    const key = view === 'pub' ? 'pub' : 'variant'
    const names = view === 'pub'
      ? [...new Set(obs.map((o) => o.pub))].sort((a, b) => obs.filter((o) => o.pub === b).length - obs.filter((o) => o.pub === a).length || a.localeCompare(b))
      : order
    return names.map((name) => ({ key: name, obs: obs.filter((o) => o[key] === name) })).filter((g) => g.obs.length)
  }, [obs, view, order])

  const draw = (width: number): Drawing => {
    const sign = (id: string, x: number, y: number, r: number): ReactNode => (
      <g key={id} className={`embryo${id === selected ? ' is-selected' : ''}`} data-id={id} style={{ transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) scale(${(r / 10).toFixed(3)})` }}>
        {signs.get(id)}
      </g>
    )
    if (view === 'all') {
      const g = layoutGrid(obs, width, cell ?? (width < 640 ? 30 : 44))
      return {
        height: g.height,
        node: <g className="embryos">{sorted.map((o) => sign(o.id, g.at.get(o.id)!.x, g.at.get(o.id)!.y, g.r))}</g>,
        hit: (x, y) => nearest(g.at, x, y, 26),
        anchor: (id) => g.at.get(id) ?? null,
      }
    }
    // на телефоне арабская подпись зоны длиннее самой зоны: она стоит строкой выше ориентиров
    const lift = width < COMPACT_BELOW && lang === 'ar' ? 18 : 0
    const f = layoutField(groups, width, lift)
    const head = f.top - (f.compact ? 8 : 10)
    return {
      height: f.height,
      hit: (x, y) => nearest(f.at, x, y, 20),
      anchor: (id) => f.at.get(id) ?? null,
      node: (
        <>
          <g className="axis">
            {groups.some((g) => g.obs.some((o) => axisValue(o) === null)) && <rect className="nd-zone" x={f.nd.x} y={f.top - 4} width={f.nd.w} height={f.bottom - f.top + 4} />}
            <text className="hand" x={f.nd.x + (f.compact ? 0 : 6)} y={head - lift}>{copy.notDetected}</text>
            {[0, 25, 50, 75, 100].map((v) => (
              <g key={v}>
                <line x1={f.x(v)} x2={f.x(v)} y1={f.bottom} y2={f.bottom + 6} />
                <text x={f.x(v)} y={f.bottom + 22} textAnchor={v === 100 ? 'end' : 'middle'}>{fmt(v, lang)}{v === 100 ? '%' : ''}</text>
              </g>
            ))}
            <text x={f.compact ? width : f.x(0)} y={f.bottom + 44} textAnchor={f.compact ? 'end' : 'start'}>{t('landscape.yAxis')}</text>
            {thresholds.map((v, i) => {
              // длинные подписи ориентиров стоят в две строки и не сталкиваются при любых границах
              const text = custom || width < 900 ? pct(v, lang) : t(v === 18 ? 'landscape.guide18' : 'landscape.guide30')
              const y = f.compact ? head : 14 + i * 20
              const left = f.compact && i === 0 && thresholds.length > 1
              return (
                <g key={v} className={custom ? 'guide custom' : 'guide'}>
                  <line x1={f.x(v)} x2={f.x(v)} y1={f.compact ? f.top - 4 : y - 10} y2={f.bottom} />
                  <text x={f.x(v) + (left ? -3 : custom && v > 80 ? -6 : 6)} y={y} textAnchor={left || (custom && v > 80) ? 'end' : 'start'}>{text}</text>
                </g>
              )
            })}
            {f.rows.map((row, i) => {
              const items = groups[i].obs
              const name = view === 'pub' ? publicationText(pubById[row.key].short, lang) : row.key
              const shares = view === 'pub' ? [] : thresholds.map((v) => `≤${pct(v, lang)}: ${shareText(items, v, lang)}`)
              return (
                <g key={row.key} data-row={row.key}>
                  <line x1={0} x2={width} y1={row.y} y2={row.y} />
                  {f.compact ? (
                    <>
                      <text className="name" x={0} y={row.y + 17}>{name}</text>
                      <text x={width} y={row.y + 17} textAnchor="end">n = {row.n}</text>
                      {shares.map((s, k) => <text key={s} x={k ? width : 0} y={row.y + 33} textAnchor={k ? 'end' : 'start'}>{s}</text>)}
                    </>
                  ) : (
                    <>
                      <text className="name" x={0} y={row.cy - shares.length * 9 + 1}>{name}</text>
                      <text x={0} y={row.cy - shares.length * 9 + 19}>n = {row.n}</text>
                      {shares.map((s, k) => <text key={s} x={0} y={row.cy - shares.length * 9 + 37 + k * 18}>{s}</text>)}
                    </>
                  )}
                </g>
              )
            })}
            <line x1={0} x2={width} y1={f.bottom} y2={f.bottom} />
          </g>
          <g className="intervals">
            {obs.filter((o) => o.q === 'interval').map((o) => {
              const p = f.at.get(o.id)!
              return <path key={o.id} d={`M${f.x(o.low!)} ${p.y - 5}v10M${f.x(o.low!)} ${p.y}H${p.x}`} />
            })}
          </g>
          <g className="embryos">{sorted.map((o) => sign(o.id, f.at.get(o.id)!.x, f.at.get(o.id)!.y, f.r))}</g>
        </>
      ),
    }
  }
  return (
    <SketchPlot
      ariaLabel={ariaLabel}
      draw={draw}
      order={useMemo(() => sorted.map((o) => o.id), [sorted])}
      selected={selected}
      onSelect={onSelect}
      fileName={fileName}
      animateKey={view}
      className="field-frame"
      tip={(id) => {
        const o = byId.get(id)
        if (!o) return null
        return (
          <>
            <strong>{obsValueText(o, lang, t)}</strong> · <bdi dir="ltr">{o.variant}</bdi>
            <br />{publicationText(pubById[o.pub].short, lang)}
            <br />{label('stage', o.stage, lang)}
            {isDerived(o) && <><br /><em>{label('derivation', o.derivation, lang)}</em></>}
          </>
        )
      }}
    />
  )
}

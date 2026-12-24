// Раскладка поля эмбрионов: строка — вариант мтДНК или публикация, положение по горизонтали — гетероплазмия.
// Результаты «не выявлено» стоят в отдельной зоне без числовой оси. Ни одна координата не зависит от языка.
import type { EmbryoObservation } from '../data/atlas'

export interface FieldGroup { key: string; obs: EmbryoObservation[] }
export interface FieldRow { key: string; n: number; y: number; h: number; cy: number }
export interface FieldLayout {
  compact: boolean
  width: number
  height: number
  /** Радиус знака, px */
  r: number
  /** Центр каждого знака */
  at: Map<string, { x: number; y: number }>
  rows: FieldRow[]
  /** Зона «не выявлено» */
  nd: { x: number; w: number }
  /** Верх и низ области строк */
  top: number
  bottom: number
  x: (pct: number) => number
}

/**
 * Число, по которому запись стоит на оси. Для интервала это верхняя граница — по ней же запись
 * относят к «≤ границы»; середина интервала нигде не подставляется.
 */
export function axisValue(o: EmbryoObservation): number | null {
  if (o.q === 'not_detected') return null
  return o.q === 'interval' ? o.high : o.value
}

/** Порядок обхода стрелками: сначала «не выявлено», затем по возрастанию. */
export function byValue(a: EmbryoObservation, b: EmbryoObservation): number {
  return (axisValue(a) ?? -1) - (axisValue(b) ?? -1) || a.id.localeCompare(b.id)
}

export const COMPACT_BELOW = 640

/** headRoom — запас сверху, когда подписи зоны н/в и ориентиров не помещаются в одну строку. */
export function layoutField(groups: FieldGroup[], width: number, headRoom = 0): FieldLayout {
  const compact = width < COMPACT_BELOW
  const r = compact ? 4.7 : 6.6
  const step = r * 2 + 1.6
  const label = compact ? 0 : 184
  const ndWidth = compact ? 74 : 148
  const x0 = label + ndWidth + (compact ? 14 : 26)
  const x1 = width - (compact ? 12 : 18)
  const x = (v: number) => x0 + ((x1 - x0) * v) / 100
  const top = (compact ? 30 : 48) + headRoom
  const at: FieldLayout['at'] = new Map()
  const rows: FieldRow[] = []
  let y = top
  for (const g of groups) {
    const sorted = [...g.obs].sort(byValue)
    const placed: [number, number, number][] = []
    const local = new Map<string, [number, number]>()
    let reach = 0
    for (const o of sorted) {
      const v = axisValue(o)
      if (v === null) continue
      const px = x(v)
      // ромб 1PN/3PN шире круга
      const own = o.non_candidate ? step * 1.3 : step
      let off = 0
      for (let k = 0; k < 400; k++) {
        off = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (step / 2)
        if (!placed.some(([qx, qy, qs]) => Math.hypot(qx - px, qy - off) < (own + qs) / 2 - 0.6)) break
      }
      placed.push([px, off, own])
      local.set(o.id, [px, off])
      reach = Math.max(reach, Math.abs(off))
    }
    const nd = sorted.filter((o) => axisValue(o) === null)
    const perLine = Math.max(1, Math.floor((ndWidth - 8) / step))
    const lines = Math.ceil(nd.length / perLine)
    nd.forEach((o, i) => local.set(o.id, [label + 6 + r + (i % perLine) * step, (Math.floor(i / perLine) - (lines - 1) / 2) * step]))
    if (lines) reach = Math.max(reach, ((lines - 1) / 2) * step)
    // на телефоне подпись строки стоит над знаками, на широком экране — слева
    const head = compact ? 40 : 0
    const h = Math.max(compact ? 0 : 94, reach * 2 + step + (compact ? 14 : 20) + head)
    const cy = y + head + (h - head) / 2
    for (const [id, [px, off]] of local) at.set(id, { x: px, y: cy + off })
    rows.push({ key: g.key, n: g.obs.length, y, h, cy })
    y += h
  }
  return { compact, width, height: y + 52, r, at, rows, nd: { x: label, w: ndWidth }, top, bottom: y, x }
}

/** Все знаки сеткой по возрастанию: вид «Все вместе» и поле на главной. */
export function layoutGrid(obs: EmbryoObservation[], width: number, cell: number): { at: Map<string, { x: number; y: number }>; r: number; height: number } {
  const cols = Math.max(1, Math.floor(width / cell))
  const pad = (width - cols * cell) / 2
  const at = new Map([...obs].sort(byValue).map((o, i): [string, { x: number; y: number }] => [
    o.id, { x: pad + ((i % cols) + 0.5) * cell, y: (Math.floor(i / cols) + 0.5) * cell + 6 },
  ]))
  return { at, r: cell * 0.36, height: Math.ceil(obs.length / cols) * cell + 12 }
}

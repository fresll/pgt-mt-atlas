// Знак эмбриона: круг, заливка которого по ПЛОЩАДИ равна доле мтДНК с вариантом.
// Пунктир — вариант не выявлен (это не ноль), бледный слой — опубликован только интервал.
// Геометрия детерминирована: сервер и браузер рисуют одно и то же.
import type { EmbryoObservation } from '../data/atlas'

/** Радиус контура и радиус заливки в единицах знака. */
export const SIGN_R = 10
const FILL_R = 9.1
/** Сколько разных «рукописных» контуров хранится в общем наборе. */
export const RINGS = 12

const r2 = (x: number) => Math.round(x * 100) / 100

/** Высота сегмента единичного круга (0…2), площадь которого составляет долю f от площади круга. */
export function segmentHeight(f: number): number {
  if (f <= 0) return 0
  if (f >= 1) return 2
  let a = 0
  let b = 2
  for (let i = 0; i < 40; i++) {
    const h = (a + b) / 2
    const t = Math.acos(1 - h)
    if ((t - Math.sin(t) * Math.cos(t)) / Math.PI < f) a = h
    else b = h
  }
  return (a + b) / 2
}

/** Контур заливки для доли f; null — рисовать нечего, 'full' — круг целиком. */
export function levelPath(f: number): string | 'full' | null {
  if (f <= 0) return null
  if (f >= 0.9995) return 'full'
  const h = segmentHeight(f) * FILL_R
  const y = FILL_R - h
  const c = Math.sqrt(Math.max(0, FILL_R * FILL_R - y * y))
  // лёгкая волна поверхности: площадь над и под средней линией одинакова
  const w = Math.min(0.9, c * 0.12, (FILL_R - Math.abs(y)) * 0.35)
  return `M${r2(-c)} ${r2(y)}q${r2(c / 2)} ${r2(-w)} ${r2(c)} 0t${r2(c)} 0A${FILL_R} ${FILL_R} 0 ${h > FILL_R ? 1 : 0} 1 ${r2(-c)} ${r2(y)}Z`
}
export const FULL_R = FILL_R

/** Замкнутый контур «пером»: восемь опорных точек с небольшим отклонением радиуса. */
export function ringPath(seed: number, r = SIGN_R, jitter = 0.05): string {
  let s = seed * 9301 + 7
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280 - 0.5
  const p = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4
    const q = r * (1 + rnd() * jitter)
    return [q * Math.cos(a), q * Math.sin(a)]
  })
  let d = `M${r2(p[0][0])} ${r2(p[0][1])}`
  for (let i = 0; i < 8; i++) {
    const p0 = p[(i + 7) % 8], p1 = p[i], p2 = p[(i + 1) % 8], p3 = p[(i + 2) % 8]
    d += `C${r2(p1[0] + (p2[0] - p0[0]) / 6)} ${r2(p1[1] + (p2[1] - p0[1]) / 6)} ${r2(p2[0] - (p3[0] - p1[0]) / 6)} ${r2(p2[1] - (p3[1] - p1[1]) / 6)} ${r2(p2[0])} ${r2(p2[1])}`
  }
  return d + 'Z'
}

/** Устойчивый номер контура по ID записи: знак не «перерисовывается» при смене расположения. */
export function ringOf(id: string): number {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973
  return h % RINGS
}

export interface SignData { id: string; q: EmbryoObservation['q']; value: number | null; low?: number | null; high?: number | null; derived?: boolean; special?: boolean }

export const isDerived = (o: EmbryoObservation) => o.derivation !== 'as_reported_in_dataset'

export const signOf = (o: EmbryoObservation): SignData => ({
  id: o.id, q: o.q, value: o.value, low: o.low, high: o.high, derived: isDerived(o), special: Boolean(o.non_candidate),
})

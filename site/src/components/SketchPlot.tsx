import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { useLang } from '../i18n'
import { figureCopy } from '../i18n/figures'
import { savePicture } from '../lib/picture'

export interface Drawing {
  height: number
  node: ReactNode
  /** Запись под указателем; радиус поиска шире самого знака, чтобы попадать пальцем */
  hit: (x: number, y: number) => string | null
  /** Куда поставить подсказку */
  anchor: (id: string) => { x: number; y: number } | null
}

/** Ширина до измерения: по ней рисунок строится при статической генерации и виден без JavaScript. */
const FIRST_WIDTH = 900
const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

export function useWidth(first = FIRST_WIDTH) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(first)
  useIsomorphicLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const w = Math.round(el.clientWidth)
      if (w > 0) setWidth(w)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Ближайшая точка в пределах radius. */
export function nearest(points: Iterable<readonly [string, { x: number; y: number }]>, x: number, y: number, radius = 22): string | null {
  let best: string | null = null
  let d2 = radius * radius
  for (const [id, p] of points) {
    const d = (p.x - x) ** 2 + (p.y - y) ** 2
    if (d <= d2) { d2 = d; best = id }
  }
  return best
}

/**
 * Рисованный график: занимает всю ширину колонки, без прокрутки вбок. Мышь и палец выбирают ближайшую запись,
 * стрелки переключают записи, Home/End — первая и последняя, Escape снимает выбор.
 */
export function SketchPlot({ ariaLabel, draw, order, selected, onSelect, tip, fileName, className, animateKey }: {
  ariaLabel: string
  draw: (width: number) => Drawing
  order: string[]
  selected: string | null
  onSelect: (id: string | null) => void
  tip: (id: string) => ReactNode
  /** Имя файла без расширения: включает кнопку «Скачать рисунок» */
  fileName?: string
  className?: string
  /** При смене значения знаки плавно переезжают на новые места */
  animateKey?: string
}) {
  const lang = useLang()
  const copy = figureCopy(lang)
  const [ref, width] = useWidth()
  const svg = useRef<SVGSVGElement>(null)
  const [hover, setHover] = useState<string | null>(null)
  const [focused, setFocused] = useState(false)
  const [moving, setMoving] = useState(false)
  const [failed, setFailed] = useState(false)
  // класс с переходом ставится в том же обновлении, что и новые координаты
  const [lastKey, setLastKey] = useState(animateKey)
  if (lastKey !== animateKey) {
    setLastKey(animateKey)
    setMoving(true)
  }
  useEffect(() => {
    if (!moving) return
    const timer = setTimeout(() => setMoving(false), 1000)
    return () => clearTimeout(timer)
  }, [moving, animateKey])

  const drawing = draw(width)
  const known = (id: string | null) => (id !== null && order.includes(id) ? id : null)
  const shown = known(hover) ?? (focused ? known(selected) : null)
  const place = shown ? drawing.anchor(shown) : null

  const locate = (e: { clientX: number; clientY: number }) => {
    const box = svg.current!.getBoundingClientRect()
    return drawing.hit(e.clientX - box.left, e.clientY - box.top)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (!order.length || e.altKey || e.ctrlKey || e.metaKey) return
    const i = selected ? order.indexOf(selected) : -1
    const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % order.length
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i <= 0 ? order.length : i) - 1
      : e.key === 'Home' ? 0 : e.key === 'End' ? order.length - 1 : null
    if (next !== null) {
      e.preventDefault()
      setHover(null)
      onSelect(order[next])
    } else if (e.key === 'Escape' && selected) {
      e.preventDefault()
      setHover(null)
      onSelect(null)
    }
  }
  return (
    <div className={`chart-frame sketch-frame ${className ?? ''}`} role="figure" aria-label={ariaLabel} dir="ltr">
      <div ref={ref} className="sketch-plot">
        <svg
          ref={svg}
          className={`sk-plot${moving ? ' is-moving' : ''}`}
          viewBox={`0 0 ${width} ${drawing.height}`}
          role="application"
          aria-label={`${ariaLabel}. ${copy.keys}`}
          tabIndex={0}
          data-width={width}
          onPointerMove={(e: PointerEvent) => { if (e.pointerType !== 'touch') setHover(locate(e)) }}
          onPointerLeave={() => setHover(null)}
          onClick={(e) => {
            const id = locate(e)
            setHover(id)
            if (id) onSelect(id)
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => { setFocused(false); setHover(null) }}
          onKeyDown={onKeyDown}
          style={{ cursor: hover ? 'pointer' : undefined }}
        >
          {drawing.node}
        </svg>
        {shown && place && (
          <div className="sketch-tip" role="status" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{
            left: `${Math.min(100, Math.max(0, (place.x / width) * 100))}%`,
            top: place.y,
            transform: `translate(${place.x < width * 0.25 ? '-12%' : place.x > width * 0.75 ? '-88%' : '-50%'}, ${place.y < 110 ? '18px' : 'calc(-100% - 14px)'})`,
          }}>{tip(shown)}</div>
        )}
      </div>
      {fileName && (
        <p className="sketch-actions no-print" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
          <button type="button" className="ghost" onClick={() => {
            setFailed(false)
            if (svg.current) savePicture(svg.current, fileName, ariaLabel).catch((error: unknown) => {
              console.error('PGT-mt Atlas: saving the picture failed', error)
              setFailed(true)
            })
          }}>{copy.savePicture}</button>
          {failed && <span role="alert"> {copy.pictureError}</span>}
        </p>
      )}
    </div>
  )
}

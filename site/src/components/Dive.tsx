import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n'
import { figureCopy } from '../i18n/figures'
import { useHydrated } from './Layout'
import { Illustration } from './Sketch'

interface Box { x: number; y: number; width: number; height: number }
const pad = (b: Box, k: number): Box => ({ x: b.x - b.width * k, y: b.y - b.height * k, width: b.width * (1 + 2 * k), height: b.height * (1 + 2 * k) })

/** Четыре кадра одного рисунка: бластоциста → клетка → митохондрия → кольцо мтДНК с вариантом. */
function shots(svg: SVGSVGElement): Box[] {
  const part = (q: string) => svg.querySelector<SVGGraphicsElement>(q)!
  const mito = part('[data-magnification="mitochondrion"]')
  const rings = [...mito.querySelectorAll<SVGGraphicsElement>('.sk-r')].map((e) => e.getBBox()).filter((b) => b.width > 6 && b.width < 40).sort((a, b) => a.x - b.x)
  const ring = rings[0] ?? mito.getBBox()
  const side = 124
  return [
    pad(part('.blastocyst').getBBox(), 0.06),
    pad(part('[data-magnification="cell"]').getBBox(), 0.03),
    pad(mito.getBBox(), 0.03),
    { x: ring.x + ring.width / 2 - side / 2, y: ring.y + ring.height / 2 - side / 2, width: side, height: side },
  ]
}

/** Погружение на главной: кадр рисунка следует за прочитанным шагом. Без JavaScript остаётся текст шагов. */
export function Dive() {
  const copy = figureCopy(useLang())
  const live = useHydrated()
  const [step, setStep] = useState(0)
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const camera = useRef<{ shots: Box[]; now: Box; frame: number } | null>(null)

  useEffect(() => {
    if (!live || !root.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setStep(Number((e.target as HTMLElement).dataset.step))
    }, { rootMargin: matchMedia('(max-width: 860px)').matches ? '-62% 0px -30% 0px' : '-48% 0px -48% 0px' })
    root.current.querySelectorAll('[data-step]').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [live])

  useEffect(() => {
    const svg = stage.current?.querySelector('svg')
    if (!live || !svg) return
    const show = (b: Box) => svg.setAttribute('viewBox', `${b.x} ${b.y} ${b.width} ${b.height}`)
    if (!camera.current) {
      // выноски к подписям и линии увеличения в крупном плане не нужны
      svg.querySelectorAll(':scope > path, :scope > circle').forEach((e) => e.remove())
      const all = shots(svg)
      camera.current = { shots: all, now: all[step], frame: 0 }
      show(all[step])
      return
    }
    const c = camera.current
    const to = c.shots[step]
    const from = c.now
    cancelAnimationFrame(c.frame)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      c.now = to
      show(to)
      return
    }
    const wide = { x: (from.x + to.x) / 2 - 60, y: (from.y + to.y) / 2 - 60, width: Math.max(from.width, to.width) * 1.35, height: Math.max(from.height, to.height) * 1.35 }
    const started = performance.now()
    const tick = (time: number) => {
      const k = Math.min(1, Math.max(0, (time - started) / 1300))
      const e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2
      const arc = Math.sin(Math.PI * e) * 0.5
      const mix = (key: keyof Box) => (from[key] + (to[key] - from[key]) * e) * (1 - arc) + wide[key] * arc
      c.now = { x: mix('x'), y: mix('y'), width: mix('width'), height: mix('height') }
      show(c.now)
      if (k < 1) c.frame = requestAnimationFrame(tick)
    }
    c.frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(c.frame)
  }, [live, step])

  return (
    <section ref={root} className={`sk-section sk-dive${live ? ' is-live' : ''}`}>
      <ol className="sk-dive-steps">
        {copy.dive.map(([title, text], i) => (
          <li key={title} data-step={i} className={i === step ? 'is-on' : undefined}>
            <h2>{title}</h2>
            <p className="sk-lead">{text}</p>
          </li>
        ))}
      </ol>
      <div ref={stage} className="sk-dive-stage no-print" data-shot={step} role="img" aria-label={copy.diveLabel}>{live && <Illustration name="hero" />}</div>
    </section>
  )
}

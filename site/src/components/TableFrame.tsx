import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLang } from '../i18n'
import { figureCopy } from '../i18n/figures'

/** Рамка широкой таблицы: когда часть столбцов скрыта, об этом говорят подсказка и тень у края, а таблицу прокручивают и стрелки. */
export function TableFrame({ children, maxHeight }: { children: ReactNode; maxHeight?: number | string }) {
  const lang = useLang()
  const frame = useRef<HTMLDivElement>(null)
  const [edge, setEdge] = useState({ more: false, end: false })
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const update = () => {
      const next = { more: el.scrollWidth > el.clientWidth + 2, end: Math.abs(el.scrollLeft) + el.clientWidth >= el.scrollWidth - 2 }
      setEdge((was) => (was.more === next.more && was.end === next.end ? was : next))
    }
    update()
    el.addEventListener('scroll', update, { passive: true })
    if (typeof ResizeObserver === 'undefined') return () => el.removeEventListener('scroll', update)
    const ro = new ResizeObserver(update)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => { el.removeEventListener('scroll', update); ro.disconnect() }
  }, [])
  return (
    <>
      {edge.more && <p className="scroll-hint">{figureCopy(lang).tableHint}</p>}
      <div className={`table-shell${edge.more && !edge.end ? ' has-more' : ''}`}>
        <div className="table-wrap" ref={frame} style={maxHeight === undefined ? undefined : { maxHeight }} tabIndex={edge.more ? 0 : undefined}>{children}</div>
      </div>
    </>
  )
}

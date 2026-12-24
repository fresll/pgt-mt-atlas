import { TableFrame } from '../../components/TableFrame'
import { ScientificText } from '../../components/ScientificText'
import { Fragment, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Lang } from '../../data/atlas'
import { refById } from './references'
import { sourceText } from '../../i18n/source-text-en'
import type { Block, Chapter } from './types'

const TOKEN = /(\[@[^\]]+\]|\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*)/g

/** id источников в строке разметки: [@a; @b] → ['a', 'b'] */
export function citeIds(s: string): string[] {
  return [...s.matchAll(/\[@([^\]]+)\]/g)].flatMap((m) => m[1].split(';').map((x) => x.trim().replace(/^@/, '')))
}

/** внутренние ссылки в строке разметки: [[текст|путь]] → ['путь'] */
export function linkPaths(s: string): string[] {
  return [...s.matchAll(/\[\[[^|\]]+\|([^\]]+)\]\]/g)].map((m) => m[1])
}

export function blockStrings(b: Block): string[] {
  switch (b.t) {
    case 'ul':
      return b.items
    case 'steps':
    case 'def':
      return b.items.flat()
    case 'flow':
      return [b.caption, ...b.phases.map(([title]) => title)]
    case 'table':
      return [b.label, ...b.head, ...b.rows.flat()]
    default:
      return [b.x]
  }
}

export function chapterStrings(c: Chapter): string[] {
  return [c.lead, ...c.essentials.flatMap(blockStrings), ...c.advanced.flatMap(blockStrings), ...c.data.map((d) => d.text)]
}

/** источники главы в порядке первого упоминания */
export function chapterRefs(c: Chapter): string[] {
  return [...new Set(chapterStrings(c).flatMap(citeIds))]
}

// Pure per-render numbering. Keep occurrences separate even when one paper is cited
// several times in a paragraph. No module-level counters shared by SSG renders.
export function Inline({ s, lang, occurrences, citeScope, bibliography }: {
  s: string; lang: Lang; occurrences?: number[]; citeScope?: string; bibliography?: string
}) {
  const navigate = useNavigate()
  const { search } = useLocation()
  let pos = 0
  const parts = s.split(TOKEN)
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null
        if (p.startsWith('[@')) {
          const ids = citeIds(p)
          return (
            <span className="fd-cite" key={i}>
              (
              {ids.map((id, k) => {
                const index = pos++
                const anchor = occurrences ? `cite-${id}-${occurrences[index]}` : citeScope ? `cite-${id}-${citeScope}-${index}` : undefined
                const label = sourceText(refById[id]?.cite ?? id, lang)
                return (
                  <Fragment key={id}>
                    {k > 0 && '; '}
                    {bibliography ? (
                      <Link id={anchor} to={`${bibliography}#ref-${id}`} onClick={event => {
                        if (anchor && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                          window.history.replaceState(window.history.state, '', '#' + anchor)
                        }
                      }}>{label}</Link>
                    ) : (
                      <a id={anchor} href={`#ref-${id}`} onClick={event => {
                        if (!anchor || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                        event.preventDefault()
                        // Back must land on the specific citation, including its reading level.
                        window.history.replaceState(window.history.state, '', '#' + anchor)
                        navigate({ search, hash: '#ref-' + id })
                      }}>{label}</a>
                    )}
                  </Fragment>
                )
              })}
              )
            </span>
          )
        }
        if (p.startsWith('[[')) {
          const [label, path] = p.slice(2, -2).split('|')
          return (
            <Link key={i} to={`/${lang}/${path}`}>
              {label}
            </Link>
          )
        }
        if (p.startsWith('**')) return <strong key={i}>{lang === 'ar' ? <ScientificText text={p.slice(2, -2)} /> : p.slice(2, -2)}</strong>
        if (p.startsWith('*') && p.length > 2) return <em key={i}>{lang === 'ar' ? <ScientificText text={p.slice(1, -1)} /> : p.slice(1, -1)}</em>
        return <Fragment key={i}>{lang === 'ar' ? <ScientificText text={p} /> : p}</Fragment>
      })}
    </>
  )
}

export function Blocks({ blocks, lang, preceding = [] }: { blocks: Block[]; lang: Lang; preceding?: Block[] }): ReactNode {
  const counts = new Map<string, number>()
  const next = (id: string) => {
    const n = (counts.get(id) ?? 0) + 1
    counts.set(id, n)
    return n
  }
  preceding.flatMap(blockStrings).flatMap(citeIds).forEach(next)
  const inline = (s: string) => <Inline s={s} lang={lang} occurrences={citeIds(s).map(next)} />
  return blocks.map((b, i) => {
    switch (b.t) {
      case 'h':
        return <h3 key={i}>{b.x}</h3>
      case 'p':
        return (
          <p key={i}>
            {inline(b.x)}
          </p>
        )
      case 'ul':
        return (
          <ul key={i} className="fd-list">
            {b.items.map((x, k) => (
              <li key={k}>
                {inline(x)}
              </li>
            ))}
          </ul>
        )
      case 'steps':
        return (
          <ol key={i} className="fd-steps">
            {b.items.map(([title, text], k) => (
              <li key={k}>
                <span className="fd-step-no" aria-hidden="true">{String(k + 1).padStart(2, '0')}</span>
                <div>
                  <strong>
                    {inline(title)}
                  </strong>
                  <p>
                    {inline(text)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )
      case 'def':
        return (
          <dl key={i} className="fd-def">
            {b.items.map(([term, def], k) => (
              <div key={k}>
                <dt>
                  {inline(term)}
                </dt>
                <dd>
                  {inline(def)}
                </dd>
              </div>
            ))}
          </dl>
        )
      case 'key':
        return (
          <p key={i} className="fd-key">
            {inline(b.x)}
          </p>
        )
      case 'flow': {
        const steps = blocks.find((x): x is Extract<Block, { t: 'steps' }> => x.t === 'steps')
        return (
          <figure key={i} className="fd-flow">
            <ol>
              {b.phases.map(([title, nums], k) => (
                <li key={k}>
                  <strong>{title}</strong>
                  <ul>
                    {nums.map((n) => (
                      <li key={n}>
                        <span className="fd-flow-no">{String(n).padStart(2, '0')}</span> {steps?.items[n - 1]?.[0]}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
            <figcaption>{b.caption}</figcaption>
          </figure>
        )
      }
      case 'table':
        return (
          <figure key={i} className="fd-table">
            <p className="fd-table-label">{b.label}</p>
            <TableFrame>
              <table className="data">
                <thead>
                  <tr>{b.head.map((h, k) => <th key={k} scope="col">{h}</th>)}</tr>
                </thead>
                <tbody>
                  {b.rows.map((r, k) => (
                    <tr key={k}>{r.map((c, j) => <td key={j}>{inline(c)}</td>)}</tr>
                  ))}
                </tbody>
              </table>
            </TableFrame>
          </figure>
        )
      case 'caution':
        return (
          <p key={i} className="fd-caution">
            {inline(b.x)}
          </p>
        )
    }
  })
}

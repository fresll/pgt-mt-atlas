import { ScientificText } from './ScientificText'
import { useMemo, useState, type ReactNode } from 'react'
import { downloadCsv } from '../lib/csv'
import { useLang, useT } from '../i18n'
import { englishRows } from '../i18n/english-text'
import { TableFrame } from './TableFrame'

export interface Column<R> {
  key: string
  header: ReactNode
  render: (r: R) => ReactNode
  sort?: (r: R) => number | string | null
  num?: boolean
  /** Длинный текст: переносится по словам; остальные столбцы — в одну строку */
  wide?: boolean
}

export function DataTable<R>({ rows, columns, rowKey, selected, onSelect, csvName, csvRow, maxHeight = 420 }: {
  rows: R[]
  columns: Column<R>[]
  rowKey: (r: R) => string
  selected?: string | null
  onSelect?: (r: R) => void
  csvName?: string
  csvRow?: (r: R) => Record<string, unknown>
  maxHeight?: number | string
}) {
  const t = useT()
  const lang = useLang()
  const [sortKey, setSortKey] = useState<string | null>(null)
  const [asc, setAsc] = useState(true)
  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === sortKey)
    if (!col?.sort) return rows
    const s = col.sort
    return [...rows].sort((a, b) => {
      const x = s(a), y = s(b)
      if (x === y) return 0
      if (x === null) return 1
      if (y === null) return -1
      return (x < y ? -1 : 1) * (asc ? 1 : -1)
    })
  }, [rows, columns, sortKey, asc])
  return (
    <div>
      {csvName && csvRow && (
        <p style={{ margin: '0 0 8px' }}>
          <button className="ghost" type="button" onClick={() => downloadCsv(csvName, lang !== 'ru' ? englishRows(sorted.map(csvRow)) : sorted.map(csvRow))}>
            {t('common.downloadVisibleCsv')}
          </button>{' '}
          <span className="muted small">n = {rows.length}</span>
        </p>
      )}
      <TableFrame maxHeight={maxHeight}>
        <table className="data records">
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={sortKey === c.key ? (asc ? 'ascending' : 'descending') : 'none'}
                  onClick={() => {
                    if (!c.sort) return
                    if (sortKey === c.key) setAsc(!asc)
                    else {
                      setSortKey(c.key)
                      setAsc(true)
                    }
                  }}
                >
                  {c.header}
                  {sortKey === c.key ? (asc ? ' ▲' : ' ▼') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r) => {
              const k = rowKey(r)
              return (
                <tr
                  key={k}
                  className={selected === k ? 'sel' : undefined}
                  onClick={(e) => { if (!(e.target as HTMLElement).closest('a,button')) onSelect?.(r) }}
                  tabIndex={onSelect ? 0 : undefined}
                  onKeyDown={(e) => {
                    if (e.target === e.currentTarget && onSelect && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault()
                      onSelect(r)
                    }
                  }}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={c.num ? 'num' : c.wide ? 'wide' : undefined}>
                      {lang === 'ar' && typeof c.render(r) === 'string' ? <ScientificText text={c.render(r) as string} /> : <bdi>{c.render(r)}</bdi>}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </TableFrame>
    </div>
  )
}

import { TableFrame } from '../../components/TableFrame'
import { Link } from 'react-router-dom'
import { ReviewLinks } from '../../components/EvidenceLink'
import { locatorText, pairedCopy } from '../../i18n/paired'
import { publicationText } from '../../i18n/arabic-text'
import { sourceText } from '../../i18n/source-text-en'
import { useState } from 'react'
import { PubStatus, Seg } from '../../components/ui'
import { atlas, doiUrl, pubById, type Publication } from '../../data/atlas'
import { fmt } from '../../lib/format'
import { useLang, useT } from '../../i18n'
import { PageTitle } from '../../components/Layout'

export default function Sources() {
  const t = useT()
  const lang = useLang()
  const count = (id: string) =>
    atlas.landscape.filter((o) => o.pub === id).length + atlas.concordance.filter((o) => o.pub === id).length +
    atlas.cleavage.filter((o) => o.pub === id).length * 2 + atlas.offspring.filter((o) => o.pub === id).length
  const year = (s: string) => Number(s.match(/\d{4}/)?.[0] ?? 0)
  const pubs = atlas.publications.map((p) => pubById[p.id]).sort((a, b) => year(a.short) - year(b.short) || a.short.localeCompare(b.short))
  // роль публикации на сайте: вычисляется ETL по фактическому использованию (одна запись на публикацию)
  const roleText = (r: Publication['roles'][number]) => {
    if (r.role === 'observations') return t('sources.roles.observations', { section: t(`sources.sections.${r.section}`) })
    if (r.role === 'threshold') {
      const th = atlas.thresholds.find((x) => x.id === r.section)
      return t('sources.roles.threshold', { section: th ? (th.value !== undefined ? `${fmt(th.value, lang)}%` : `${th.range?.[0]}–${th.range?.[1]}%`) : r.section })
    }
    return t(`sources.roles.${r.role}`, { section: r.section })
  }
  const [filter, setFilter] = useState<'all' | 'data' | 'other'>('all')
  const withData = pubs.filter(p => count(p.id) > 0).length
  const shown = pubs.filter((p) => filter === 'all' || (filter === 'data' ? count(p.id) > 0 : count(p.id) === 0))
  const roleShort = (r: Publication['roles'][number]) =>
    r.role === 'observations' ? t(`sources.sections.${r.section}`) : t(`sources.roleShort.${r.role}`)
  return (
    <article>
      <PageTitle title={t('sources.title')} />
      <h1>{t('sources.title')}</h1>
      <p className="lead">{t('sources.lead')}</p>
      <div className="controls">
        <Seg
          label={t('sources.filter')}
          value={filter}
          onChange={setFilter}
          options={[
            { v: 'all', label: `${t('common.all')} (${pubs.length})` },
            { v: 'data', label: `${t('sources.filterData')} (${withData})` },
            { v: 'other', label: `${t('sources.filterOther')} (${pubs.length - withData})` },
          ]}
        />
      </div>
      <p className="small muted">{t('sources.verificationSummary')}</p>
      <TableFrame>
        <table className="data sources-table">
          <thead>
            <tr>
              <th scope="col">{t('sources.colPublication')}</th>
              <th scope="col">{t('sources.colType')}</th>
              <th scope="col" className="num">{t('sources.colRecords')}</th>
              <th scope="col">{t('sources.colRoles')}</th>
              <th scope="col">DOI / PMID</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id} id={p.id}>
                <td>
                  <details>
                    <summary><strong>{publicationText(p.short, lang)}</strong></summary>
                    <p className="small">{p.citation.replace(/\s*doi:.*$/i, '')}</p>
                    {p.published_date && <p className="small muted">{new Date(p.published_date).toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : lang === 'zh-Hans' ? 'zh-CN' : lang === 'ru' ? 'ru-RU' : lang === 'es' ? 'es-ES' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p>}
                    {p.roles.length > 0 && (
                      <p className="small" data-roles={p.roles.map((r) => r.role).join(' ')}>
                        <strong>{t('sources.rolesTitle')}:</strong> {p.roles.map(roleText).join('; ')}
                      </p>
                    )}
                    {p.data_access_note && <p className="small muted">{p.data_access_note[lang]}</p>}
                    {p.doi_exception && <p className="small muted" lang={lang}>{t('sources.doiException')}: {sourceText(p.doi_exception, lang)}</p>}
                    {p.id === 'tajima2007' && <p className="small"><Link to={`/${lang}/fundamentals/embryo-development-and-biopsy/#ref-tajima2007`}>{pairedCopy(lang).tajima} · 3PN</Link></p>}
                    {atlas.offspring.filter(row => row.pub === p.id && row.reviews.length).map(row =>
                      <p className="small" key={row.id}><bdi>{row.id}</bdi> · <ReviewLinks reviews={row.reviews} /></p>)}
                    {p.supplementary && <p className="small">{t('sources.supplementary')}: {p.supplementary.map((x) => lang === 'ar' ? sourceText(x.label, lang) : x.label).join(', ')}</p>}
                  </details>
                </td>
                <td data-label={t('sources.colType')}><PubStatus p={p} /></td>
                <td className="num" data-label={t('sources.colRecords')}>{count(p.id) > 0 ? count(p.id) : '—'}</td>
                <td data-label={t('sources.colRoles')}>{[...new Set(p.roles.map(roleShort))].join(', ') || '—'}</td>
                <td className="sources-ids" data-label="DOI / PMID">
                  {p.doi ? <a href={doiUrl(p.doi)} target="_blank" rel="noreferrer">doi:{p.doi}</a> : <span className="muted">{t('common.noDoi')}</span>}
                  {p.id === 'tofilo2026' && <><br /><a href="https://link.springer.com/article/10.1007/s10815-026-04012-y" target="_blank" rel="noreferrer"><bdi>{locatorText('ESM 1 · Fig. S2 / ESM 2 · Table S2', lang)}</bdi></a></>}
                  {p.pmid && <><br />PMID <a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`} target="_blank" rel="noreferrer">{p.pmid}</a></>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableFrame>
    </article>
  )
}

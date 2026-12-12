import { Fragment } from 'react'
import { Link } from 'react-router-dom'
import { doiUrl, pubById, type OffspringPair } from '../data/atlas'
import { useLang } from '../i18n'
import { publicationText } from '../i18n/arabic-text'
import { pairedCopy, locatorText } from '../i18n/paired'

/** Article labels (Full, Rest, Table S1, etc.) refer to the published files. */
export function EvidenceLink({ pub, locator }: { pub: string; locator?: string }) {
  const lang = useLang()
  const p = pubById[pub]
  const text = <><bdi>{publicationText(p.short, lang)}</bdi>{locator && <> · <bdi>{locatorText(locator, lang)}</bdi></>}</>
  return p.doi ? <a href={doiUrl(p.doi)} target="_blank" rel="noreferrer">{text}</a>
    : <Link to={`/${lang}/science/sources/#${pub}`}>{text}</Link>
}

export function ReviewLinks({ reviews }: Pick<OffspringPair, 'reviews'>) {
  const lang = useLang()
  if (!reviews.length) return null
  return <>{pairedCopy(lang).reviews} · {reviews.map((r, i) => <Fragment key={r.doi}>
    {i > 0 && ' · '}<a href={doiUrl(r.doi)} target="_blank" rel="noreferrer"><bdi>{r.author} {r.year}, {locatorText(r.locator, lang)}</bdi></a>
  </Fragment>)}</>
}

export function PairSources({ pair }: { pair: OffspringPair }) {
  if (pair.reviews.length) return <ReviewLinks reviews={pair.reviews} />
  return <>
    <EvidenceLink pub={pair.embryo_publication} locator={pair.embryo_locator} />
    {(pair.pub !== pair.embryo_publication || pair.outcome_locator !== pair.embryo_locator) &&
      <> → <EvidenceLink pub={pair.pub} locator={pair.outcome_locator} /></>}
  </>
}

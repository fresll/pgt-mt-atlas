import { locatorText } from '../i18n/paired'
import { publicationText } from '../i18n/arabic-text'
import { ScientificText } from './ScientificText'
import { arabicText } from '../i18n/arabic-text'
import { chineseText } from '../i18n/chinese-text'
import { spanishText } from '../i18n/spanish-text'
import { sourceText } from '../i18n/source-text-en'
import type { ReactNode } from 'react'
import { correctionsFor, doiUrl, label, pubById, type Publication, type Verification } from '../data/atlas'
import { useLang, useT } from '../i18n'

export function Badge({ kind, children }: { kind: 'observed' | 'model' | 'warn' | 'neutral'; children: ReactNode }) {
  return <span className={`badge ${kind}`}>{children}</span>
}

export function ObservedBadge() {
  const t = useT()
  return (
    <Badge kind="observed">
      <span aria-hidden>●</span> {t('badge.observed')}
    </Badge>
  )
}

export function ModelBadge() {
  const t = useT()
  return (
    <Badge kind="model">
      <span aria-hidden>◆</span> {t('badge.model')}
    </Badge>
  )
}

export function PubStatus({ p }: { p: Publication }) {
  const t = useT()
  return <Badge kind={p.pub_status === 'published' ? 'neutral' : 'warn'}>{t(`pubStatus.${p.pub_status}`)}</Badge>
}

/** Ссылка на публикацию: краткое имя + DOI (если подтверждён) + статус. */
export function PubRef({ id, showStatus = false }: { id: string; showStatus?: boolean }) {
  const lang = useLang()
  const t = useT()
  const p = pubById[id]
  if (!p) return <span>{id}</span>
  return (
    <span>
      <bdi dir={lang === 'ar' ? 'auto' : 'ltr'}>{publicationText(p.short, lang)}</bdi>{' '}
      {p.doi ? (
        <a dir="ltr" href={doiUrl(p.doi)} target="_blank" rel="noreferrer">
          doi:{p.doi}
        </a>
      ) : (
        <span className="muted">({t('common.noDoi')})</span>
      )}
      {showStatus && (
        <>
          {' '}
          <PubStatus p={p} />
        </>
      )}
    </span>
  )
}

export function Detail({ title, rows, onClose, lead, children }: { title: ReactNode; rows: [ReactNode, ReactNode][]; onClose?: () => void; lead?: ReactNode; children?: ReactNode }) {
  const t = useT()
  const lang = useLang()
  return (
    <section className="detail" aria-live="polite">
      <div className="head">
        <strong>{title}</strong>
        {onClose && (
          <button className="ghost" type="button" onClick={onClose}>
            {t('common.close')}
          </button>
        )}
      </div>
      {lead}
      <dl>
        {rows
          .filter(([, v]) => v !== null && v !== undefined && v !== '')
          .map(([k, v], i) => (
            <div key={i} style={{ display: 'contents' }}>
              <dt>{k}</dt>
              <dd>{lang === 'ar' && typeof v === 'string' ? <ScientificText text={v} /> : <bdi>{v}</bdi>}</dd>
            </div>
          ))}
      </dl>
      {children}
    </section>
  )
}

/** Корректировки записей эмбриона по опубликованному источнику: было → стало, источник и локатор. */
export function CorrectionList({ embryo }: { embryo: string }) {
  const t = useT()
  const lang = useLang()
  const items = correctionsFor(embryo)
  if (!items.length) return null
  const show = (field: string, v: number | string) => (field === 'fraction' ? label('fraction', String(v), lang) : `${String(v).replace('.', lang === 'ru' || lang === 'es' ? ',' : '.')}%`)
  return (
    <div className="callout small" style={{ marginBottom: 8 }} data-corrections={items.length}>
      <strong>{t('verification.correctedTitle')}</strong>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
        {items.map((c) => (
          <li key={c.id}>
            {label('fraction', c.target.fraction, lang)}: {show(c.field, c.from)} ({t('verification.sourceValue')}, «{sourceText(c.target.sheet, lang)}», {lang === 'ar' ? 'الصف' : lang === 'zh-Hans' ? '行' : lang === 'ru' ? 'строка' : lang === 'es' ? 'fila' : 'row'} {c.target.row}) → <strong>{show(c.field, c.to)}</strong>
            <br />
            <span className="muted">
              {lang === 'ru' ? <>{c.source.document} · {c.source.locator}</> :
                <a href={doiUrl(pubById[c.source.publication].doi!)} target="_blank" rel="noreferrer">
                  <bdi dir="ltr">ESM 2 · {locatorText('Table S2', lang)} · I{c.source.locator.match(/строка (\d+)/)?.[1]} · ESM 1 · {locatorText('Fig. S2', lang)}</bdi>
                </a>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function VerificationList({ items }: { items: Verification[] }) {
  const t = useT()
  const lang = useLang()
  if (!items.length) return null
  return (
    <div className="callout warn small" style={{ marginBottom: 0 }}>
      <strong>{t('verification.title')}</strong> ({items[0].source})
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
        {items.map((v, i) => (
          <li key={i}>
            {v.esm_label}: ESM {String(v.esm_value)}% · {t(`verification.${v.status}`)}
            {v.resolution === 'corrected' && <> · <strong>{t('verification.corrected')}</strong></>}
            {v.dataset_value !== null && ` · ${lang === 'ar' ? 'مجموعة البيانات' : lang === 'zh-Hans' ? '数据集' : lang === 'ru' ? 'набор' : lang === 'es' ? 'conjunto de datos' : 'dataset'} ${String(v.dataset_value)}%`}
            {(lang === 'ar' ? arabicText(v.comment_en ?? '') : lang === 'zh-Hans' ? chineseText(v.comment_en ?? '') : lang === 'ru' ? v.comment_ru : lang === 'es' ? spanishText(v.comment_en ?? '') : v.comment_en) && <> — {lang === 'ar' ? arabicText(v.comment_en ?? '') : lang === 'zh-Hans' ? chineseText(v.comment_en ?? '') : lang === 'ru' ? v.comment_ru : lang === 'es' ? spanishText(v.comment_en ?? '') : v.comment_en}</>}
          </li>
        ))}
      </ul>
      {items.some((v) => (v.status === 'value_mismatch' || v.status === 'fraction_label_mismatch') && v.resolution !== 'corrected') && (
        <p style={{ margin: '6px 0 0' }}>{t('verification.datasetKept')}</p>
      )}
      {items.some((v) => v.resolution === 'corrected') && <p style={{ margin: '6px 0 0' }}>{t('verification.correctedNote')}</p>}
    </div>
  )
}

export function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: { v: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <span className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" aria-pressed={o.v === value} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </span>
  )
}

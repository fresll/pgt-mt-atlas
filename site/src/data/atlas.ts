// Типизированный доступ к atlas.json (генерируется etl/atlas_etl/build.py — не редактировать вручную).
// Правила выборок совпадают с ETL (etl/atlas_etl/curation/rules.yaml).
import { counted } from '../model/observations'
import { arabicText } from '../i18n/arabic-text'
import { chineseText } from '../i18n/chinese-text'
import raw from './atlas.json'
import { withSpanish, spanishText } from '../i18n/spanish-text'
import { dataLabelsEn } from '../i18n/data-labels-en'

export type Lang = 'en' | 'ru' | 'es' | 'zh-Hans' | 'ar'
export type Bilingual = { ru: string; en: string; es: string; 'zh-Hans': string; ar: string }
export type Qualifier = 'exact' | 'not_detected' | 'less_than' | 'interval' | 'qualitative'
export type SrcRef = { sheet: string; row: number }

export interface Publication {
  id: string
  review_ref_no: number
  short: string
  citation: string
  doi: string | null
  pmid: string | null
  pub_status: 'published' | 'in_press' | 'conference_abstract' | 'preprint'
  published_date: string | null
  data_access_note: Bilingual | null
  verified: { date: string; by: string; note?: string } | null
  supplementary: { file: string; label: string; content: string }[] | null
  doi_exception: string | null
  /** Роли публикации на сайте — вычисляются ETL по фактическому использованию */
  roles: { role: PublicationRole; section?: string }[]
}

export type PublicationRole = 'observations' | 'case_summary' | 'threshold' | 'model_parameter' | 'excluded_data' | 'classification_basis'

export interface VariantClass {
  class: 'pathogenic' | 'neutral_polymorphism' | 'uncertain_significance'
  status: 'stated_in_source' | 'implied_in_source' | 'not_verified'
  publication: string
  locator: string | null
  checked: string
}

export interface Correction {
  id: string
  target: { sheet: string; row: number; embryo: string; fraction: string }
  field: 'value' | 'fraction'
  from: number | string
  to: number | string
  unit: string
  source: { publication: string; document: string; file: string; locator: string }
  evidence: string
  verified: { date: string; by: string }
}

export interface EmbryoObservation {
  source_locator?: string
  participant_id?: string
  maternal_status?: 'detected' | 'not_detected' | 'unresolved'
  te_only_pct?: number
  te_values_pct?: number[]
  cf_values_pct?: number[]
  non_candidate?: string
  carrier_id?: string | null
  /** стабильный идентификатор (не зависит от строки xlsx) */
  id: string
  /** прежний идентификатор по строке xlsx — алиас для старых ссылок */
  legacy_id: string
  variant: string
  pub: string
  value: number | null
  q: Qualifier
  low: number | null
  high: number | null
  lod: number | null
  stage: string
  stage_raw: string
  sample: string
  material_raw: string
  derivation: string
  derivation_evidence: string | null
  note: string | null
  doi_in_sheet: string | null
  src: SrcRef
}

export interface FractionObservation {
  embryo: string
  pub: string
  variant: string
  cls: 'pathogenic' | 'neutral_polymorphism' | 'uncertain_significance'
  fraction: 'te_biopsy' | 'icm' | 'icm_plus' | 'remaining_te' | 'residual_embryo' | 'residual_cells' | 'combined_te_icm'
  source_locator: string
  replicates_pct?: number[]
  fraction_raw: string
  value: number
  src: SrcRef
  id: string
  legacy_id: string
  /** исходные значения xlsx, если запись исправлена слоем корректировок (etl/atlas_etl/curation/corrections.yaml) */
  value_source?: number
  fraction_source?: string
  corrections?: string[]
}

export interface CleavagePair {
  source_locator: string
  range_qualifier: 'exact' | 'both_not_detected'
  id: string
  legacy_id: string
  embryo: string
  variant: string
  pub: string
  b1: number
  b2: number
  range: number
  lod: number
  src: SrcRef
}

export interface OffspringPair {
  source_locator: string
  embryo_publication: string
  embryo_locator: string
  outcome_locator: string
  source_type: 'primary' | 'secondary'
  reviews: {author: string; year: number; doi: string; locator: string}[]
  linkage?: 'double_transfer_concordant_category' | 'double_transfer_upper_bound'
  components_pct?: number[]
  carrier_id?: string
  lod?: number
  emb_lod?: number
  emb_stage?: string
  emb_sample?: string
  emb_day?: number
  id: string
  child: string
  pub: string
  variant: string
  emb: number | null
  emb_q: Qualifier
  emb_raw: string | null
  phase: 'prenatal' | 'postnatal'
  tissue: string
  tissue_raw: string
  value: number | null
  q: Qualifier
  value_raw: string | null
  age: string | null
  method: string | null
  in_figure: boolean
  on_plot_raw: string
  src: SrcRef
}

export interface Table1Row {
  row: number
  variant: string
  phenotype: string
  pool_range: string
  transferred: string
  offspring: string
  reference_raw: string
  pubs: string[]
  data_type: string
  value_origin: string
  src: SrcRef
}

export interface Verification {
  publication: string
  embryo: string | null
  esm_fraction: string
  esm_label: string
  esm_value: number | number[]
  dataset_value: number | number[] | null
  dataset_fraction: string | null
  status: 'match' | 'value_mismatch' | 'fraction_label_mismatch' | 'not_in_dataset' | 'missing_in_dataset' | 'mismatch'
  source: string
  comment_ru?: string
  comment_en?: string
  /** corrected — расхождение исправлено слоем корректировок по ESM 2 */
  resolution?: 'corrected' | null
  correction_ids?: string[]
  atlas_value?: number
  atlas_fraction?: string
}

export interface Threshold {
  id: string
  value?: number
  range?: [number, number]
  publication: string | null
  role: 'study_estimate' | 'programme_criterion' | 'literature_range' | 'chart_convention'
  locator: string | null
  checked: string
  ru: string
  en: string
}

export type Counts = Record<string, number>

export interface Atlas {
  meta: {
    dataset_version: string
    source_file: string
    source_sha256: string
    generator: string
    baseline: { version: string; label: Bilingual; source_file: string; source_sha256: string; counts: Counts }
    changes: { date: string; kind: string; ids?: string[]; ru: string; en: string }[]
    current_counts: Counts
  }
  labels: Record<string, Record<string, Bilingual>>
  publications: Publication[]
  variant_classes: Record<string, VariantClass>
  corrections: Correction[]
  landscape: EmbryoObservation[]
  landscape_blocks: { variant: string; sources: string[] }[]
  concordance: FractionObservation[]
  cleavage: CleavagePair[]
  offspring: OffspringPair[]
  fig5_notes: { row: number; text: string }[]
  table1: Table1Row[]
  hu2026_within_embryo: {
    pub: string
    variant: string
    biopsy_value: number
    description: string
    samples: { sample: number; cells_raw: string; n_cells_raw: string; depth: number; value: number; src: SrcRef }[]
  }
  tajima2007_excluded: { pub: string; excluded_reason: string; items: unknown[] }
  thresholds: Threshold[]
  model: {
    p_eupl: { id: string; value: number }[]
    p_eupl_publication: string
    p_eupl_locator: string | null
    p_eupl_status: 'scenario'
    p_eupl_note: Bilingual
    n_max: number
    fig6_variants: string[]
    formula: { p_both: string; p_at_least_one: string }
  }
  verification: Verification[]
  stats: {
    fig3: { n: number; by_variant: Record<string, { n: number; le18: { k: number; n: number }; le30: { k: number; n: number } }>; pooled_le18: { k: number; n: number } }
    fig4: Record<string, number>
    /** те же статистики по исходной таблице, до слоя корректировок */
    fig4_source_xlsx: Record<string, number>
    fig5: { n_pairs: number; n_children: number; n_records: number
    n_quantitative: number
    n_single_nd: number
    n_low_children: number
    n_concordant_children: number
    n_both_nd_pairs: number
    n_both_nd_children: number
    n_low_embryo: number; n_concordant_low: number; discordant_ids: string[] }
  }
}

// Adapt the legacy ETL wire schema at this boundary; public code uses semantic section names.
const { fig3: landscape, fig3_blocks: landscape_blocks, fig4: concordance, fig5: offspring, ...dataset } = raw
export const atlas = withSpanish({ ...dataset, landscape, landscape_blocks, concordance, offspring }) as unknown as Atlas

export const pubById: Record<string, Publication> = Object.fromEntries(atlas.publications.map(p => [p.id, p]))

export function label(group: string, code: string, lang: Lang): string {
  return (lang !== 'ru' && dataLabelsEn[group]?.[code] ? (lang === 'ar' ? arabicText(dataLabelsEn[group][code]) : lang === 'es' ? spanishText(dataLabelsEn[group][code]) : lang === 'zh-Hans' ? chineseText(dataLabelsEn[group][code]) : dataLabelsEn[group][code]) : undefined) ?? atlas.labels[group]?.[code]?.[lang] ?? code
}

export function doiUrl(doi: string): string {
  return `https://doi.org/${doi}`
}

/** Reference numerators include ND by convention at 18% and 30% only. */
export const atOrBelow = counted

export function fractionAtOrBelow(obs: EmbryoObservation[], threshold: number): { k: number; n: number } {
  return { k: obs.filter((o) => atOrBelow(o, threshold)).length, n: obs.length }
}

export function obsByVariant(obs: EmbryoObservation[] = atlas.landscape): Map<string, EmbryoObservation[]> {
  const m = new Map<string, EmbryoObservation[]>()
  for (const o of obs) {
    if (!m.has(o.variant)) m.set(o.variant, [])
    m.get(o.variant)!.push(o)
  }
  return m
}

/** Записи сверки, относящиеся к эмбриону рис. 4 (сейчас — только Tofilo 2026 vs ESM 2). */
export function verificationFor(embryo: string): Verification[] {
  return atlas.verification.filter((v) => v.embryo === embryo)
}

/** Неисправленное расхождение с ESM (исправленные по ESM 2 не считаются открытыми). */
export function hasVerificationIssue(embryo: string): boolean {
  return verificationFor(embryo).some((v) => (v.status === 'value_mismatch' || v.status === 'fraction_label_mismatch') && v.resolution !== 'corrected')
}

/** Записи эмбриона, исправленные слоем корректировок. */
export function correctionsFor(embryo: string): Correction[] {
  const ids = new Set(atlas.concordance.filter((f) => f.embryo === embryo).flatMap((f) => f.corrections ?? []))
  return atlas.corrections.filter((c) => ids.has(c.id))
}

/** Поиск наблюдения по стабильному или прежнему (строковому) идентификатору. */
export function findObservation(id: string): EmbryoObservation | undefined {
  return atlas.landscape.find((o) => o.id === id || o.legacy_id === id)
}

export function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Встраиваемые эмбрионы рис. 4: часть → значение. */
export function fig4Embryos(): { embryo: string; pub: string; variant: string; cls: string; fr: Partial<Record<FractionObservation['fraction'], number>> }[] {
  const m = new Map<string, { embryo: string; pub: string; variant: string; cls: string; fr: Partial<Record<FractionObservation['fraction'], number>> }>()
  for (const f of atlas.concordance) {
    if (!m.has(f.embryo)) m.set(f.embryo, { embryo: f.embryo, pub: f.pub, variant: f.variant, cls: f.cls, fr: {} })
    m.get(f.embryo)!.fr[f.fraction] = f.value
  }
  return [...m.values()]
}

export function rangeOf(fr: Partial<Record<string, number>>): number {
  const v = Object.values(fr) as number[]
  return Math.max(...v) - Math.min(...v)
}

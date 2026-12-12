import { HandRule } from '../components/Sketch'
import { arabicText } from '../i18n/arabic-text'
import { chineseText } from '../i18n/chinese-text'
import { spanishText } from '../i18n/spanish-text'
import { Link } from 'react-router-dom'
import { Photo } from '../components/Photo'
import { useLang, useT } from '../i18n'
import { ATLAS_UPDATED_ON, PageTitle, formatDate } from '../components/Layout'
import { atlas } from '../data/atlas'
import { REFS } from '../content/fundamentals/references'
import { model_version } from '../../public/model-version.json'
import { SITE_BASE } from '../lib/base'

const info = {
  ru: ['Для каждой записи указан источник. DOI и PMID приведены при наличии.', 'Версия данных', 'Версия формул', 'Редакция сайта'],
  en: ['Each record identifies its source. DOI and PMID are included where available.', 'Dataset version', 'Formula version', 'Site revision'],
  es: ['Cada registro indica su fuente. Se incluyen el DOI y el PMID cuando están disponibles.', 'Versión de los datos', 'Versión de las fórmulas', 'Actualización del sitio'],
  'zh-Hans': ['每条记录均注明来源。如有 DOI 和 PMID，也会一并列出。', '数据版本', '公式版本', '网站更新日期'],
  ar: ['يُذكر مصدر كلّ سجلّ، ويُدرج معرّفا DOI وPMID عند توفّرهما.', 'نسخة البيانات', 'نسخة المعادلات', 'تاريخ تحديث الموقع'],
}

export default function About() {
  const t = useT()
  const lang = useLang()
  const ru = lang === 'ru'
  const text = (value: string) => lang === 'ar' ? arabicText(value) : lang === 'zh-Hans' ? chineseText(value) : lang === 'es' ? spanishText(value) : value
  return (
    <article className="pt-page">
      <PageTitle title={t('about.title')} />
      <header className="fd-head">
      <h1>{t('about.title')}</h1>
      <HandRule className="sk-title-rule" />
      <p className="fd-lead">
        {ru
          ? 'Атлас ПГТ-мт — постоянно обновляемая научная база данных о гетероплазмии митохондриальной ДНК при преимплантационном генетическом тестировании (ПГТ-мт).'
          : text('PGT-mt Atlas is an international scientific database of mitochondrial DNA (mtDNA) heteroplasmy in preimplantation genetic testing for mtDNA variants (PGT-mt). It is updated as new evidence becomes available.')}
      </p>
      </header>
      <div className="fd-text">
      <p>
        {ru
          ? 'Атлас собирает опубликованные индивидуальные значения гетероплазмии для каждого описанного эмбриона и сопоставления «эмбрион — потомство», хранит происхождение каждого значения и открыто показывает ограничения данных. Атлас не является приложением к какой-либо отдельной публикации и развивается по мере выхода новых исследований.'
          : text('The Atlas compiles published individual embryo heteroplasmy values and embryo–offspring comparisons. Every value retains its provenance, and the limitations of the evidence are stated explicitly. This is an independent resource, rather than a supplement to a single publication.')}
      </p>

      <h2>{ru ? 'Создатель и куратор' : text('Creator and curator')}</h2>
      <div className="curator-card card">
        <Photo path="img/ilya-mazunin.jpg" alt="" width={72} height={96} />
        <div>
          <p style={{ margin: 0 }}>
            <strong>{ru ? 'Илья Мазунин' : text('Ilya Mazunin')}</strong>
          </p>
          <p className="small muted" style={{ margin: text('2px 0 6px') }}>
            {ru
              ? 'Доктор биологических наук; Сколковский институт науки и технологий; заведующий кафедрой биологии и генетики, Медицинский университет Петровского'
              : text('DSc; Skolkovo Institute of Science and Technology; Head of the Department of Biology and Genetics, Petrovsky Medical University')}
          </p>
          <Link to={`/${lang}/ilya-mazunin/`}>{ru ? 'Научная биография →' : text('Scientific biography →')}</Link>
        </div>
      </div>
      <p>{t('site.curated')}. {ru ? 'Других создателей или кураторов у платформы нет.' : text('The platform has no other creators or curators.')}</p>

      <h2>{ru ? 'Принципы' : text('Principles')}</h2>
      <ul>
        <li>{info[lang][0]}{' '}
          <Link to={`/${lang}/science/sources/`}>{t('nav.sources')} ({atlas.publications.length})</Link>
          {' · '}<Link to={`/${lang}/fundamentals/references/`}>{t('fundamentals.bibliography')} ({REFS.length})</Link>
        </li>
        <li>{ru ? 'Значения проверяются по опубликованным научным источникам перед включением в Атлас.' : text('Values are checked against published scientific sources before inclusion in the Atlas. Discrepancies are documented rather than corrected silently.')}</li>
        <li>{ru ? 'Наблюдаемые данные и модельные расчёты разделены в данных и в интерфейсе.' : text('Observed data and model calculations are distinguished both in the dataset and in the interface.')}</li>
        <li>{ru ? 'Только опубликованные источники: медицинские сведения и неопубликованные материалы автоматически не публикуются.' : text('The current public dataset contains published observations. Unpublished submissions require separate review before inclusion; medical information and unpublished material are never published automatically.')}</li>
      </ul>

      <p className="small">
        <Link to={`/${lang}/science/data/`}>{info[lang][1]}</Link> <bdi>{atlas.meta.dataset_version}</bdi>
        {' · '}<a href={SITE_BASE + 'model-version.json'}>{info[lang][2]}</a> <bdi>{model_version}</bdi>
        {' · '}{info[lang][3]} <time dateTime={ATLAS_UPDATED_ON}>{formatDate(ATLAS_UPDATED_ON, lang)}</time>
      </p>
      {ru && (
        <>
          <h2>Конфиденциальность и защита данных</h2>
          <p>Куратор Атласа ПГТ-мт уделяет особое внимание защите персональных и генетических данных. Перед включением сведений в публичный набор проводится проверка отсутствия прямых идентификаторов пациентов и оценка возможности их косвенной идентификации по совокупности опубликованных характеристик.</p>
          <p>Неопубликованные исследовательские материалы рассматриваются к включению только после проверки правомерности их использования и публичного представления. Первичная медицинская документация и сведения, позволяющие идентифицировать пациентов, не предназначены для открытого размещения в Атласе.</p>
          <p>При подготовке и публикации данных учитываются применимые требования законодательства Российской Федерации, включая Федеральный закон от 27.07.2006 № 152-ФЗ «О персональных данных», Федеральный закон от 21.11.2011 № 323-ФЗ «Об основах охраны здоровья граждан в Российской Федерации» и Федеральный закон от 05.07.1996 № 86-ФЗ «О государственном регулировании в области генно-инженерной деятельности».</p>
        </>
      )}

      <h2>{ru ? 'Важно' : text('Important')}</h2>
      <p>{t('home.caveat')}</p>
      </div>
    </article>
  )
}

import type { Lang } from '../data/atlas'

/** Text specific to paired specimens. A missing locale is a type error. */
export function pairedCopy(lang: Lang) {
  const local = (ru: string, en: string, es: string, zh: string, ar: string) =>
    ({ ru, en, es, 'zh-Hans': zh, ar })[lang]
  return {
    copyLink: local('Скопировать ссылку', 'Copy link', 'Copiar enlace', '复制链接', 'نسخ الرابط'),
    c13Reason: local('Точное значение для имплантировавшегося эмбриона неизвестно. Для амниотической жидкости приведён качественный результат.', 'The exact level in the embryo that implanted is unknown. The amniotic fluid result was qualitative.', 'Se desconoce el nivel exacto del embrión que implantó. El resultado en líquido amniótico fue cualitativo.', '无法确定成功着床胚胎的确切异质性水平，羊水检测结果为定性结果。', 'لا تُعرف النسبة الدقيقة في الجنين الذي انغرس. وكانت نتيجة فحص السائل السلوي نوعية.'),
    c5dReason: local('Для образца указан только верхний предел (<10%).', 'Only an upper bound (<10%) was reported for this sample.', 'Solo se indica un límite superior (<10 %) para esta muestra.', '该样本仅报告上限（<10%）。', 'لم يُذكر لهذه العيّنة سوى حدّ أعلى (<10%).'),
    ticks: {
      te_biopsy: local('Биоптат<br>ТЭ', 'TE<br>biopsy', 'Biopsia<br>del TE', '滋养外胚层<br>活检', 'خزعة<br>TE'),
      icm: local('ВКМ', 'ICM', 'MCI', '内细胞团', 'ICM'),
      icm_plus: 'ICM+',
      remaining_te: local('Остаток<br>ТЭ', 'Remaining<br>TE', 'TE<br>restante', '剩余滋养<br>外胚层', 'المتبقي<br>من TE'),
      residual_embryo: local('Остаток<br>эмбриона', 'Residual<br>embryo', 'Resto del<br>embrión', '剩余胚胎', 'بقية الجنين'),
      residual_cells: local('Остаток<br>после проб', 'Residual<br>cells', 'Células<br>restantes', '剩余细胞', 'الخلايا المتبقية'),
      combined_te_icm: local('ВКМ+ТЭ', 'ICM+TE', 'MCI+TE', '内细胞团<br>及滋养外胚层', 'ICM+TE'),
    },
    countWarning: local('Размах зависит от числа исследованных частей.', 'The range depends on the number of samples.', 'El rango depende del número de muestras.', '极差受取样数量影响。', 'يتأثر المدى بعدد العينات المفحوصة.'),
    parts: local('части', 'parts', 'partes', '份样本', 'أجزاء'),
    plotted: local('На графике', 'Plotted', 'En el gráfico', '图中所示', 'معروض في الرسم'),
    teNote: local('Биоптат может быть исследовательским. При наличии нескольких проб одной части показано их среднее.', 'Some biopsies were taken for research. Multiple samples of one part are represented by their mean.', 'Algunas biopsias se realizaron con fines de investigación. Si hay varias muestras de una misma parte, se muestra la media.', '部分活检仅用于研究。同一部分有多份样本时，图中显示平均值。', 'أُخذت بعض الخزعات لأغراض البحث. عند فحص عدة عينات من الجزء نفسه يُعرض متوسطها.'),
    medianTitle: local('Медиана размаха', 'Median range', 'Mediana del rango', '极差中位数', 'وسيط المدى'),
    mean: local('Среднее', 'Mean', 'Media', '平均值', 'المتوسط'),
    twoND: local('Оба результата ниже предела обнаружения. Точный размах неизвестен.', 'Both results were below the detection limit. The exact range is unknown.', 'Ambos resultados están por debajo del límite de detección. Se desconoce el rango exacto.', '两份样本均低于检出限，无法确定极差。', 'النتيجتان دون حد الكشف. لا يُعرف المدى الدقيق.'),
    quantitative: local('Два числовых результата', 'Two quantitative results', 'Dos resultados cuantitativos', '两份样本均有定量结果', 'نتيجتان كمّيتان'),
    singleND: local('В одной пробе вариант не выявлен', 'Variant not detected in one sample only', 'Variante no detectada en una sola muestra', '只有一份样本未检出该变异', 'لم يُكشف عن المتغيّر في عيّنة واحدة فقط'),
    low: local('В описательную группу ≤18% включены также результаты «не выявлено». При неизвестном пределе обнаружения нельзя подтвердить, что уровень ≤18%.', 'The descriptive ≤18% group also includes non-detections. If the detection limit is unknown, a level ≤18% cannot be confirmed.', 'El grupo descriptivo ≤18 % también incluye los casos sin detección. Si se desconoce el límite de detección, no puede confirmarse un nivel ≤18 %.', '在描述性分组时，未检出的结果也归入≤18%组。检出限未知时，无法确认实际水平是否≤18%。', 'تشمل الفئة الوصفية ≤18% أيضًا حالات عدم الكشف. إذا كان حد الكشف مجهولًا فلا يمكن تأكيد أن المستوى ≤18%.'),
    showC5d: local('Показать верхнюю границу C5d', 'Show the upper bound for C5d', 'Mostrar el límite superior de C5d', '显示C5d的上限', 'عرض الحد الأعلى للحالة C5d'),
    excluded: local('Вне основного сравнения', 'Outside the main comparison', 'Fuera de la comparación principal', '未纳入主要比较的记录', 'خارج المقارنة الأساسية'),
    group: local('Совпадающие координаты. Выберите запись.', 'Shared coordinates. Select a record.', 'Coordenadas coincidentes. Seleccione un registro.', '多个结果的位置重合。请选择一条记录。', 'تتطابق الإحداثيات. اختر سجلًا.'),
    reviews: local('По данным обзоров', 'Via reviews', 'Según revisiones', '数据引自综述', 'بحسب المراجعات'),
    noIdentity: local('Перенесены два эмбриона с одинаковой категорией результата. Какой из них имплантировался, неизвестно.', 'Both transferred embryos had the same result category. It is unknown which implanted.', 'Ambos embriones transferidos tenían resultados de la misma categoría. Se desconoce cuál se implantó.', '移植的两枚胚胎检测结果属于同一类别，无法确定哪一枚着床。', 'نُقل جنينان لهما الفئة نفسها من النتائج. ولا يُعرف أيهما انغرس.'),
    tajima: local('Причина исключения', 'Reason for exclusion', 'Motivo de exclusión', '排除原因', 'سبب الاستبعاد'),
    notes: {
      C2: local('Castelluccio (табл. 1) и текст Smeets указывают 4%, в табл. 14.1 Smeets приведено 3–5%.', 'Castelluccio (Table 1) and the text of Smeets report 4%. Table 14.1 of Smeets gives 3–5%.', 'Castelluccio (tabla 1) y el texto de Smeets indican un 4 %. La tabla 14.1 de Smeets indica un 3–5 %.', 'Castelluccio的表1及Smeets的正文为4%，Smeets的表14.1为3%至5%。', 'ترد نسبة 4% في الجدول 1 لدى كاستيلوتشو وفي نص سميتس، بينما يورد الجدول 14.1 لدى سميتس نطاقًا من 3 إلى 5%.'),
      C5: local('Различаются сроки, образцы и методы. Вклад одного лишь метода установить нельзя.', 'Samples, timing and methods differed. The effect of the method alone cannot be isolated.', 'Variaron las muestras, el momento y los métodos. No se puede aislar el efecto del método.', '取样时间、样本及检测方法不同，无法单独判断检测方法的影响。', 'اختلفت العينات ومواعيد أخذها وطرق التحليل، فلا يمكن عزل أثر الطريقة وحدها.'),
      C6a: local('В методах указан буккальный мазок, в результатах — слюна.', 'The methods specify a buccal swab, the results refer to saliva.', 'Los métodos indican un frotis bucal y los resultados mencionan saliva.', '方法部分注明口腔拭子，结果部分写的是唾液。', 'يذكر قسم الطرق مسحة من الخد ويذكر قسم النتائج اللعاب.'),
      C9b: local('Две пробы через 2 и 3 недели. В обеих вариант не выявлен.', 'Two samples at 2 and 3 weeks. The variant was not detected in either.', 'Dos muestras a las 2 y 3 semanas. No se detectó la variante en ninguna.', '第2周和第3周的两份样本均未检出该变异。', 'لم يُكشف عن المتغيّر في أي من العينتين في الأسبوعين 2 و3.'),
      C12a: local('Срок беременности в публикации расходится. В результатах указано 20 недель, в обсуждении — 22.', 'Gestational age differs within the article. The results state 20 weeks and the discussion 22 weeks.', 'La edad gestacional difiere en el artículo. Se indican 20 semanas en los resultados y 22 en la discusión.', '文章中孕周的记录不一致，结果部分为20周，讨论部分为22周。', 'يختلف عمر الحمل في المقالة بين 20 أسبوعًا في النتائج و22 أسبوعًا في المناقشة.'),
      C14: local('В статье m.3250T>C отнесён к вариантам неопределённой клинической значимости.', 'The paper classified m.3250T>C as a variant of uncertain significance.', 'El artículo clasifica m.3250T>C como variante de significado incierto.', '原文将m.3250T>C归为临床意义未明的变异。', 'صُنّف المتغيّر m.3250T>C في المقالة على أنه متغيّر غير مؤكّد الدلالة السريرية.'),
    } as Record<string, string>,
  }
}

/** Journal section names and specimen identifiers are stored verbatim in CSV.
 * Translate locator prose on screen while preserving identifiers and page numbers. */
const locatorTerms: [string, string, string, string, string][] = [
  ['Prenatal genetic diagnosis and postnatal follow-up', 'Пренатальная генетическая диагностика и наблюдение после рождения', 'Diagnóstico genético prenatal y seguimiento posnatal', '产前遗传学诊断和出生后随访', 'التشخيص الوراثي قبل الولادة والمتابعة بعدها'],
  ['Analysis of Oocytes, Embryos, and Newborn DNA', 'Анализ ДНК ооцитов, эмбрионов и новорождённого', 'Análisis del ADN de los ovocitos, los embriones y el recién nacido', '卵母细胞、胚胎和新生儿的DNA分析', 'تحليل الحمض النووي للبويضات والأجنة والمولود'],
  ['Clinical follow-up', 'Клиническое наблюдение', 'Seguimiento clínico', '临床随访', 'المتابعة السريرية'],
  ['Supplementary Table', 'Доп. табл.', 'Tabla suplementaria', '补充表', 'الجدول التكميلي'],
  ['Supplemental Table', 'Доп. табл.', 'Tabla suplementaria', '补充表', 'الجدول التكميلي'],
  ['maternal urine 23%; separate carrier', 'в моче матери 23%, у C18 и C19 разные матери', '23 % en la orina materna, las madres de C18 y C19 son distintas', '母亲尿样为23%，C18和C19的母亲不是同一人', '23% في بول الأم، ووالدتا C18 وC19 امرأتان مختلفتان'],
  ['<3% in day-3 test blastomere and newborn blood spot', '<3% в бластомере на 3-й день и в пятне крови новорождённого', '<3 % en el blastómero del día 3 y en la gota de sangre del recién nacido', '第3天的卵裂球和新生儿血斑中的检测结果均<3%', 'أقل من 3% في القسيم الأرومي في اليوم الثالث وفي بقعة دم المولود'],
  ['single-transfer row', 'одиночный перенос', 'transferencia de un solo embrión', '单胚胎移植', 'نقل جنين واحد'],
  ['weeks 2 and 3', '2-я и 3-я недели', 'semanas 2 y 3', '第2周和第3周', 'الأسبوعان الثاني والثالث'],
  ['Table', 'Табл.', 'Tabla', '表', 'الجدول'], ['Fig.', 'Рис.', 'Fig.', '图', 'الشكل'],
  ['p. ', 'с. ', 'p. ', '页码 ', 'ص. '], ['days', 'дни', 'días', '天数', 'الأيام'],
  ['Results', 'Результаты', 'Resultados', '结果', 'النتائج'], ['Methods', 'Методы', 'Métodos', '方法', 'الطرائق'],
  ['blastocyst', 'бластоциста', 'blastocisto', '囊胚', 'الكيسة الأريمية'],
  ['blastomeres', 'бластомеры', 'blastómeros', '卵裂球', 'القسيمان الأُروميان'],
  ['embryo', 'эмбрион', 'embrión', '胚胎', 'الجنين'], ['patient', 'пациентка', 'paciente', '患者', 'المريضة'],
  ['Child', 'ребёнок', 'descendiente', '子代', 'الطفل'], ['lane', 'дорожка', 'carril', '泳道', 'المسار'],
  ['caption', 'подпись', 'pie de figura', '图注', 'شرح الشكل'], ['text', 'текст', 'texto', '正文', 'النص'],
]

export function locatorText(locator: string, lang: Lang) {
  const part = locator.startsWith('Hyslop et al., 2025, ') ? locator.slice('Hyslop et al., 2025, '.length) : locator
  if (lang === 'en') return part
  const i = { ru: 1, es: 2, 'zh-Hans': 3, ar: 4 }[lang]
  return locatorTerms.reduce((s, row) => s.replaceAll(row[0], row[i]), part)
}

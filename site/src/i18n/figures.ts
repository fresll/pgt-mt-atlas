import type { Lang } from '../data/atlas'

/** Подписи рисованных графиков (знак эмбриона, поле, гантели, наклоны). Пропущенный язык — ошибка типов. */
export function figureCopy(lang: Lang) {
  const local = (ru: string, en: string, es: string, zh: string, ar: string) => ({ ru, en, es, 'zh-Hans': zh, ar })[lang]
  return {
    howToRead: local('Как читать знак', 'How to read the symbol', 'Cómo leer el símbolo', '图标说明', 'كيفية قراءة الرمز'),
    fill: local('заливка — доля мтДНК с вариантом', 'fill: share of mtDNA carrying the variant', 'relleno: proporción de ADNmt con la variante', '填充：携带变异的mtDNA比例', 'التعبئة: نسبة mtDNA الحامل للمتغيّر'),
    nd: local('пунктир — не выявлено, но это не ноль', 'dashed outline: not detected, which is not zero', 'contorno discontinuo: no detectada, lo que no equivale a cero', '虚线：未检出，不等于零', 'إطار متقطع: لم يُكشف عن المتغيّر، وهذا لا يعني صفرًا'),
    interval: local('бледный слой — опубликован только интервал', 'pale layer: only an interval was published', 'capa pálida: solo se publicó un intervalo', '浅色层：仅发表了区间', 'طبقة باهتة: لم يُنشر سوى مجال'),
    derived: local('тонкий контур — среднее, снято с рисунка или взято из обзора', 'thin outline: averaged, read from a figure or taken from a review', 'contorno fino: media, valor leído de un gráfico o tomado de una revisión', '细轮廓：均值、读自图表或引自综述', 'إطار رفيع: متوسّط أو قيمة مقروءة من رسم أو مأخوذة من مراجعة'),
    special: local('ромб — 1PN/3PN, не кандидат на перенос', 'diamond: 1PN/3PN, not a transfer candidate', 'rombo: 1PN/3PN, no candidato a transferencia', '菱形：1PN/3PN，不作为移植候选', 'معيّن: 1PN/3PN، غير مرشّح للنقل'),
    layout: local('Расположение', 'Arrangement', 'Disposición', '排列方式', 'الترتيب'),
    byVariant: local('По вариантам мтДНК', 'By mtDNA variant', 'Por variante del ADNmt', '按mtDNA变异', 'حسب متغيّر mtDNA'),
    byPublication: local('По публикациям', 'By publication', 'Por publicación', '按文献', 'حسب المنشور'),
    together: local('Все вместе', 'All together', 'Todos juntos', '全部显示', 'الكل معًا'),
    notDetected: local('не выявлено', 'not detected', 'no detectada', '未检出', 'لم يُكشف عنه'),
    keys: local('С клавиатуры записи переключают стрелки.', 'With a keyboard, use the arrow keys to move between records.', 'Con el teclado, use las flechas para pasar de un registro a otro.', '使用键盘时，可用方向键切换记录。', 'من لوحة المفاتيح، استخدم الأسهم للتنقل بين السجلات.'),
    passport: local('паспорт эмбриона', 'embryo record', 'ficha del embrión', '胚胎档案', 'بطاقة الجنين'),
    openRecord: local('Постоянный адрес записи', 'Permanent link to this record', 'Enlace permanente a este registro', '此记录的固定链接', 'رابط دائم لهذا السجل'),
    showRecord: local('Открыть запись', 'Open the record', 'Abrir el registro', '打开该记录', 'فتح السجل'),
    diveLabel: local('Бластоциста, клетка трофэктодермы, митохондрия и кольца мтДНК', 'Blastocyst, trophectoderm cell, mitochondrion and mtDNA rings', 'Blastocisto, célula del trofoectodermo, mitocondria y anillos de ADNmt', '囊胚、滋养外胚层细胞、线粒体和环状mtDNA', 'كيسة أريمية وخلية من الأديم الظاهر المغذّي وميتوكوندريا وحلقات mtDNA'),
    tableHint: local('Таблица шире экрана: прокрутите её вбок →', 'The table is wider than the screen: scroll sideways →', 'La tabla es más ancha que la pantalla: desplácela lateralmente →', '表格宽于屏幕，可横向滚动查看 →', 'الجدول أعرض من الشاشة: مرّره أفقيًا ←'),
    savePicture: local('Скачать рисунок (PNG)', 'Download picture (PNG)', 'Descargar imagen (PNG)', '下载图片（PNG）', 'تنزيل الصورة (PNG)'),
    pictureError: local('Не удалось сохранить рисунок.', 'The picture could not be saved.', 'No se pudo guardar la imagen.', '无法保存图片。', 'تعذّر حفظ الصورة.'),
    scale: local('Шкала', 'Scale', 'Escala', '刻度', 'المقياس'),
    scaleLevel: local('Уровень, %', 'Level, %', 'Nivel, %', '水平，%', 'المستوى، %'),
    scaleDifference: local('Отличие от биоптата ТЭ, п. п.', 'Difference from the TE biopsy, pp', 'Diferencia respecto a la biopsia del TE, p. p.', '与滋养外胚层活检的差值，百分点', 'الفرق عن خزعة TE، نقاط مئوية'),
    wide: local('Красным — размах больше 5 п. п.', 'Red: range above 5 pp.', 'Rojo: amplitud superior a 5 p. p.', '红色：极差大于5个百分点。', 'الأحمر: المجال أكبر من 5 نقاط مئوية.'),
    medianIs: local('медиана {{v}}', 'median {{v}}', 'mediana {{v}}', '中位数 {{v}}', 'الوسيط {{v}}'),
    embryoSide: local('Перенесённый эмбрион', 'Transferred embryo', 'Embrión transferido', '移植胚胎', 'الجنين المنقول'),
    tissueSide: local('Ткань плода или ребёнка', 'Foetal or child tissue', 'Tejido del feto o del niño', '胎儿或儿童组织', 'نسيج الجنين في الرحم أو الطفل'),
    fetalMean: local('Ткани плода и плаценты, среднее', 'Foetal tissues and placenta, mean', 'Tejidos fetales y placenta, media', '胎儿组织与胎盘，均值', 'أنسجة الجنين والمشيمة، متوسّط'),
    bothND: local('{{n}} из {{all}}: не выявлено ни в эмбрионе, ни в ткани', '{{n}} of {{all}}: not detected in embryo or tissue', '{{n}} de {{all}}: no detectada ni en el embrión ni en el tejido', '{{n}}/{{all}}：胚胎与组织均未检出', '{{n}} من {{all}}: لم يُكشف عنه في الجنين ولا في النسيج'),
    oneChild: local('один ребёнок, разные пробы', 'one child, different samples', 'un solo niño, muestras distintas', '同一儿童，不同样本', 'طفل واحد، عينات مختلفة'),
    children: local('Форма знака справа — материал пробы. Незакрашенный знак — вариант не выявлен. Красным выделены пробы ребёнка, у которого результаты расходятся.',
      'The shape on the right shows the sample material. An open shape means the variant was not detected. Red marks the child whose results differ.',
      'La forma a la derecha indica el material de la muestra. Una forma vacía significa que no se detectó la variante. El rojo señala al niño cuyos resultados difieren.',
      '右侧形状表示样本材料。空心表示未检出变异。红色标出结果不一致的儿童。',
      'يشير الشكل على اليمين إلى مادة العينة. الشكل المفرّغ يعني أنه لم يُكشف عن المتغيّر. يميّز الأحمر الطفل الذي تتباين نتائجه.'),
    fieldTitle: local('Каждый эмбрион отдельно', 'Every embryo on its own', 'Cada embrión por separado', '逐一呈现每枚胚胎', 'كل جنين على حدة'),
    fieldNote: local('нажмите на любой', 'select any of them', 'seleccione cualquiera', '点击任意一枚', 'اختر أيًّا منها'),
    fieldText: local('Красная заливка показывает долю мтДНК с вариантом. Пунктирный круг означает, что вариант не выявлен. За каждым знаком стоят источник и способ, которым получено значение.',
      'The red fill shows the share of mtDNA carrying the variant. A dashed circle means the variant was not detected. Behind each symbol is its source and the way the value was obtained.',
      'El relleno rojo muestra la proporción de ADNmt con la variante. Un círculo discontinuo indica que la variante no se detectó. Cada símbolo remite a su fuente y a la forma en que se obtuvo el valor.',
      '红色填充表示携带变异的mtDNA比例。虚线圆表示未检出变异。每个图标均对应数据来源和取值方式。',
      'تُظهر التعبئة الحمراء نسبة mtDNA الحامل للمتغيّر. وتعني الدائرة المتقطعة أنه لم يُكشف عن المتغيّر. ولكل رمز مصدره والطريقة التي حُدّدت بها قيمته.'),
    dive: [
      [local('Эмбрион', 'Embryo', 'Embrión', '胚胎', 'الجنين'),
        local('Бластоциста на 5–6-й день. Снаружи трофэктодерма, внутри скопление клеток — внутренняя клеточная масса.', 'A blastocyst on day 5–6. The trophectoderm is on the outside; the cluster of cells inside is the inner cell mass.', 'Un blastocisto en el día 5–6. Por fuera, el trofoectodermo; el grupo de células del interior es la masa celular interna.', '第5–6天的囊胚。外层是滋养外胚层，内部的细胞团是内细胞团。', 'كيسة أريمية في اليوم 5–6. في الخارج الأديم الظاهر المغذّي، وفي الداخل تجمّع خلايا هو الكتلة الخلوية الداخلية.')],
      [local('Клетка', 'Cell', 'Célula', '细胞', 'الخلية'),
        local('На анализ берут несколько клеток трофэктодермы. В каждой есть ядро и митохондрии.', 'A few trophectoderm cells are taken for testing. Each has a nucleus and mitochondria.', 'Para el análisis se toman unas pocas células del trofoectodermo. Cada una tiene núcleo y mitocondrias.', '取数个滋养外胚层细胞进行检测。每个细胞都有细胞核和线粒体。', 'تؤخذ للتحليل بضع خلايا من الأديم الظاهر المغذّي. لكل منها نواة وميتوكوندريا.')],
      [local('Митохондрия', 'Mitochondrion', 'Mitocondria', '线粒体', 'الميتوكوندريا'),
        local('Внутри лежат кольца мтДНК. Во многих клетках их сотни или тысячи.', 'Inside are rings of mtDNA. Many cells contain hundreds or thousands of them.', 'En su interior hay anillos de ADNmt. Muchas células contienen cientos o miles de ellos.', '内部是环状mtDNA。许多细胞含有数百至数千个拷贝。', 'في داخلها حلقات mtDNA. وفي كثير من الخلايا مئات أو آلاف منها.')],
      [local('Доля красных колец', 'The share of red rings', 'La proporción de anillos rojos', '红色环的比例', 'نسبة الحلقات الحمراء'),
        local('Красные копии несут патогенный вариант. Их доля среди всех копий и есть уровень гетероплазмии. Дальше её показывает заливка каждого знака.', 'Red copies carry the pathogenic variant. Their share among all copies is the level of heteroplasmy. Below, the fill of each symbol shows it.', 'Las copias rojas llevan la variante patogénica. Su proporción entre todas las copias es el nivel de heteroplasmia. A continuación la muestra el relleno de cada símbolo.', '红色拷贝携带致病性变异。其在全部拷贝中的比例即异质性水平。下方各图标的填充即表示该比例。', 'تحمل النسخ الحمراء المتغيّر الممرض. ونسبتها بين جميع النسخ هي مستوى تغاير البلازمية. وتوضحها أدناه تعبئة كل رمز.')],
    ] as [string, string][],
    openField: local('Открыть поле с источниками', 'Open the field with sources', 'Abrir el gráfico con las fuentes', '打开带来源的图表', 'فتح الرسم مع المصادر'),
  }
}

/** Подстановка {{имя}} в строках этого модуля. */
export const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(v[k] ?? ''))

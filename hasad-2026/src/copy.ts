import type { Line, Seg } from "./parts/Text";

/** فقيه's own colour on the opening's plum. */
export const FAQIEH = "#45cdc6";

export type Lang = "ar" | "en";
/** a measure for 9:16, 4:5 and 16:9 */
type Three = [number, number, number];
type Head = { lines: Line[]; size: Three };

export type Copy = {
  name: string;
  /** what the data calls by its Arabic name */
  names?: Record<string, string>;
  /** thousands, as a short count */
  k: (thousands: number) => string;
  digits: (n: number) => string;
  quote: (text: string) => string;
  cover: { lines: string[]; sizes: [Three, Three]; high: [number, number] };
  launches: { quiet: Head; two: Line; burst: (tally: Seg) => Head; least: number; year: string[]; until: string; before: string; months: string[]; chip: Three; chipOpen: Three; chipSmall: Three; first: Three };
  aljam3: Head & { name: string; sub: string; note: string };
  arabi: Head & { name: string; sub: string; tools: { name: string; note: string }[]; note: Three; title: Three };
  baheth: Head & { name: string; small: string[]; smallSize: Three; /** how much of the measure each stroke covers */ strokes: number[]; smallStrokes: number[]; col: number };
  faqieh: Head & { name: string; opens: Head; sub: string; subSize: Three; years: string; yearsSize: Three; cell: string };
  mofied: Head & { name: string; over: string };
  musicless: Head & { name: string };
  free: Head & { free: string; total: string; zero: string; ask: string; prayer: string };
  downloads: Head & { apps: string; books: string };
  readers: Head;
  words: Head & { about: (app: string) => string; source: string; fit: (length: number) => number };
  next: Head;
  recap: { title: [string, string]; titleSize: Three; tiles: { big: string; small: string }[]; big: Three; books: Three; small: Three; views: Three; praise: string; praiseSize: Three };
};

const ar: Copy = {
  name: "الكتب المُيسّرة",
  k: (n) => (n > 1 ? `${indic(n)} ألف` : "ألف"),
  digits: (n) => indic(n),
  quote: (s) => `«${s}»`,
  cover: { lines: ["حصاد", "٢٠٢٦"], sizes: [[240, 176, 230], [240, 176, 230]], high: [1.22, 1.22] },
  launches: {
    quiet: { lines: ["تسعة أشهر", ["في بناء ", { hi: "فقيه", color: FAQIEH }, "،"]], size: [130, 109.2, 117] },
    two: { hi: "وإطلاقان." },
    burst: (tally) => ({ lines: [["ثم ", tally, { hi: " إطلاقات" }], "في ١١ أسبوعًا."], size: [130, 109.2, 117] }),
    least: 3, // «إطلاقات» only reads right from three up
    year: ["يناير", "ديسمبر"],
    until: "يناير – سبتمبر",
    before: "حتى سبتمبر",
    months: ["أكتوبر", "نوفمبر", "ديسمبر"],
    chip: [38, 35, 35],
    chipOpen: [38, 36, 35],
    chipSmall: [31, 31, 28],
    first: [212, 212, 186],
  },
  aljam3: { name: "الجامع", lines: ["مكتبة فيها", { hi: "٦٣ ألف كتاب" }, "صارت على حاسوبك."], size: [92, 77.28, 82.8], sub: "اقرأ فيها وابحث، ونزّل منها ما تشاء.", note: "على ويندوز وماك" },
  arabi: {
    name: "أدوات العربية",
    lines: ["ثلاث أدوات مجانية", { hi: "للغة العربية." }],
    size: [96, 80.64, 86.4],
    sub: "بلا حساب ولا تثبيت.",
    tools: [
      { name: "تفريغ الصوت", note: "تسجيلك يصير نصًّا وملف ترجمة" },
      { name: "استخراج النص", note: "من الصور وملفات PDF" },
      { name: "تشكيل النص", note: "يضيف الحركات إلى نصّك" },
    ],
    title: [44, 37, 41],
    note: [30, 27, 28],
  },
  baheth: {
    name: "باحث",
    lines: ["بعد أكثر من", "٣ سنوات معكم،", "طوينا صفحة باحث."],
    size: [97, 88, 88],
    strokes: [0.65, 0.88, 1],
    small: ["خدم مئات آلاف المسلمين", "وطلبة العلم حول العالم،", "وجمع لهم مئات الآلاف من", "الدروس والمحاضرات المفرّغة."],
    smallSize: [60, 54, 50],
    smallStrokes: [0.78, 0.75, 0.8, 0.95],
    col: 700,
  },
  faqieh: {
    name: "فقيه",
    opens: { lines: ["وفتحنا", { hi: "صفحة فقيه." }], size: [144, 120.96, 129.6] },
    lines: ["ابحث في أكثر من", { hi: "١٠٠ ألف ساعة" }, "من دروس العلماء."],
    size: [96, 80.64, 86.4],
    sub: "لو سمعتها ليلًا ونهارًا بلا توقّف، لأخذت منك",
    subSize: [43, 38, 39],
    years: "أكثر من ١١ سنة",
    yearsSize: [62, 44, 53],
    cell: "كل مربّع هنا شهر",
  },
  mofied: { name: "مفيد", lines: ["مقاطع قصيرة،", "ولجلستك نهاية."], size: [100, 84, 90], over: "انتهت الجلسة" },
  musicless: { name: "بلا موسيقى", lines: ["تذهب الموسيقى،", { hi: "ويبقى الكلام." }], size: [100, 84, 90] },
  free: { lines: ["كلها مجانية،", { hi: "وبلا إعلانات." }], size: [114, 95.76, 102.6], free: "مجانًا", total: "الإجمالي", zero: "صفر", ask: "المطلوب", prayer: "دعوة صالحة" },
  downloads: { lines: ["حمّلتم برامجنا", [{ hi: "٢٦٠ ألف مرة" }, "،"], ["وكتبنا ", { hi: "٨ ملايين" }, "."]], size: [104, 87.36, 93.6], apps: "البرامج", books: "الكتب" },
  readers: { lines: ["شاهدتم منشوراتنا", { hi: "٥٠٠ ألف مرة" }, "على كل المنصات."], size: [100, 84, 90] },
  words: { lines: ["أجمل ما قرأناه", "هذا العام", { hi: "كتبتموه أنتم." }], size: [106, 89.04, 95.4], about: (app) => `عن ${app}`, source: "من تقييماتكم على Google Play", fit: (n) => (n < 24 ? 72 : 52) },
  next: { lines: [["وفي ", { hi: "٢٠٢٧" }], "صفحات جديدة،", "بإذن الله."], size: [120, 100.8, 108] },
  recap: {
    title: ["حصاد", "٢٠٢٦"],
    titleSize: [92, 78, 90],
    tiles: [
      { big: "٨ إطلاقات", small: "في ١١ أسبوعًا" },
      { big: "٦٣ ألف كتاب", small: "على حاسوبك في الجامع" },
      { big: "٣ أدوات", small: "مجانية للغة العربية" },
      { big: "١٠٠ ألف", small: "ساعة تبحث فيها في فقيه" },
      { big: "٨ ملايين", small: "تحميل لكتبنا وبرامجنا" },
      { big: "٥٠٠ ألف", small: "مشاهدة على كل المنصات" },
    ],
    big: [70, 62, 72],
    books: [62, 57, 72],
    small: [32, 30, 34],
    views: [29, 28, 34],
    praise: "الحمد لله الذي بنعمته تتمّ الصالحات",
    praiseSize: [50, 42, 44],
  },
};

const en: Copy = {
  name: "EasyBooks",
  names: {
    "تحويل لسطح المكتب": "Tahweel for desktop",
    "موقع الكتب المُيسّرة": "EasyBooks website",
    "الجامع لسطح المكتب": "Aljam3 for desktop",
    "الجامع MCP": "Aljam3 MCP",
    "أدوات العربية": "arabi.tools",
    "موقع الكتب المُيسّرة الجديد": "New EasyBooks website",
    "بلا موسيقى": "Musicless",
    "بلا موسيقى للملفات": "Musicless audio files",
    فقيه: "Faqieh",
    مفيد: "Mofied",
    تفريغ: "Tafrigh",
    تحويل: "Tahweel",
    الجامع: "Aljam3",
  },
  k: (n) => `${n}K`,
  digits: String,
  quote: (s) => `“${s}”`,
  cover: { lines: ["2026", "Wrapped"], sizes: [[346, 250, 316], [184, 133, 168]], high: [1.0, 1.24] },
  launches: {
    quiet: { lines: ["Nine months", ["building ", { hi: "Faqieh", color: FAQIEH }, ","]], size: [96, 96, 82] },
    two: { hi: "and two launches." },
    burst: (tally) => ({ lines: [["Then ", tally, { hi: " launches" }], "in 11 weeks."], size: [108, 104, 92] }),
    least: 2,
    year: ["January", "December"],
    until: "January – September",
    before: "Jan – Sep",
    months: ["October", "November", "December"],
    chip: [33, 33, 30],
    chipOpen: [38, 36, 35],
    chipSmall: [26, 28, 24],
    first: [180, 184, 164],
  },
  aljam3: { name: "Aljam3", lines: ["A library of", [{ hi: "63,000 books" }, ", now"], "on your desktop."], size: [92, 80, 80], sub: "Read, search and download what you like.", note: "For Windows and macOS" },
  arabi: {
    name: "arabi.tools",
    lines: ["Three free tools", { hi: "for Arabic." }],
    size: [104, 88, 96],
    sub: "No account, nothing to install.",
    tools: [
      { name: "Audio to text", note: "A transcript and a subtitle file" },
      { name: "Image to text", note: "From images and PDFs" },
      { name: "Diacritics", note: "Adds the vowel marks to your text" },
    ],
    title: [42, 36, 38],
    note: [27, 25, 24],
  },
  baheth: {
    name: "Baheth",
    lines: ["After 3+ years", "with you, we closed", "Baheth’s chapter."],
    size: [87, 87, 77],
    strokes: [0.72, 1, 0.9],
    small: ["It brought hundreds of thousands", "of transcribed lessons to hundreds", "of thousands of Muslims", "around the world."],
    smallSize: [50, 51, 45],
    smallStrokes: [0.96, 0.98, 0.72, 0.54],
    col: 830,
  },
  faqieh: {
    name: "Faqieh",
    opens: { lines: ["And opened", { hi: "Faqieh’s." }], size: [140, 120, 126] },
    lines: ["Search more than", [{ hi: "100,000 hours" }, " of"], "scholars’ lectures."],
    size: [96, 80.64, 86.4],
    sub: "Listening day and night, you’d need",
    subSize: [43, 38, 39],
    years: "over 11 years",
    yearsSize: [64, 47, 55],
    cell: "Each square is a month",
  },
  mofied: { name: "Mofied", lines: ["Short clips,", "and a clear end."], size: [106, 90, 96], over: "Session complete" },
  musicless: { name: "Musicless", lines: ["The music goes,", { hi: "the voices stay." }], size: [106, 90, 96] },
  free: { lines: ["All of it free,", { hi: "and no ads." }], size: [120, 100, 108], free: "Free", total: "Total", zero: "0.00", ask: "All we ask", prayer: "A du’a for us" },
  downloads: { lines: ["You downloaded our", ["apps ", { hi: "260,000 times" }, ","], ["and ", { hi: "8 million" }, " books."]], size: [84, 84, 73], apps: "Apps", books: "Books" },
  readers: { lines: ["You saw our posts", { hi: "500,000 times" }, "across all platforms."], size: [86, 86, 75] },
  words: { lines: ["The best words", "we read this year", { hi: "were yours." }], size: [102, 90, 88], about: (app) => `About ${app}`, source: "Translated from your Google Play reviews", fit: (n) => (n < 40 ? 56 : 46) },
  next: { lines: [["And in ", { hi: "2027" }, ","], "new pages,", "in sha Allah."], size: [126, 104, 112] },
  recap: {
    title: ["2026", "Wrapped"],
    titleSize: [78, 78, 90],
    tiles: [
      { big: "8 launches", small: "in 11 weeks" },
      { big: "63,000 books", small: "on desktop, in Aljam3" },
      { big: "3 free tools", small: "for Arabic" },
      { big: "100,000 hours", small: "to search in Faqieh" },
      { big: "8 million", small: "app and book downloads" },
      { big: "500,000 views", small: "across all platforms" },
    ],
    big: [50, 51, 63],
    books: [50, 51, 63],
    small: [30, 30, 34],
    views: [30, 30, 34],
    praise: "All praise is for Allah, by whose favor good works are completed.",
    praiseSize: [40, 34, 40],
  },
};

const indic = (n: number) => String(n).replace(/\d/g, (d) => String.fromCharCode(0x660 + Number(d)));

export const COPY: Record<Lang, Copy> = { ar, en };

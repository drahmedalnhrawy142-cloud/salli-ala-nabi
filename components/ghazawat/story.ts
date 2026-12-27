// تسلسل الأحداث لكل غزوة في وضع الفيلم: لقطات بالترتيب، وجيوش تدخل المشهد وتتحرك.
// النصوص مأخوذة من بطاقات battles (notes/facts) الموثّقة؛ ولا أرسم تفاصيل قتال لم أجد لها مصدرًا —
// حركة الصفوف عند الالتحام «تمثيلية» وتُوسَم كذلك على الشاشة.

import type { Battle } from './battles';

export type Snd = { march?: number; gallop?: number; clash?: number; siege?: number };
export type Chapter = {
  title: string;
  text: string;
  src?: string;
  at: [number, number, number];
  /** إزاحة كل مجموعة عند نهاية اللقطة (نسبةً لموضعها النهائي المرسوم) */
  to?: Record<string, [number, number]>;
  snd?: Snd;
  /** منظور أول: كاميرا بعين مقاتل داخل الصف تتقدّم نحو الخصم */
  pov?: boolean;
};
export type Story = { init: Record<string, [number, number]>; chapters: Chapter[] };

const REP = 'حركة الصفوف هنا تمثيلية.';

export function buildStory(b: Battle): Story {
  return withPov(buildStory0(b));
}

function withPov(st: Story): Story {
  const hasEnemy = [...storyGroups(st)].some((g) => g.startsWith('q'));
  const k = st.chapters.findIndex((c) => (c.snd?.clash ?? 0) >= 0.8);
  if (!hasEnemy || k < 0) return st;
  const c = st.chapters[k];
  const pov: Chapter = {
    title: 'منظور أول — من داخل الصفوف',
    text: `مشهد تمثيلي بعين مقاتل في الصف: الكاميرا تتقدّم مع الصف نحو الخصم، وأعداد الطرفين كما في اللقطة السابقة. ${REP}`,
    at: c.at,
    pov: true,
    snd: { march: 0.5, clash: 1, gallop: 0.5 },
  };
  return { ...st, chapters: [...st.chapters.slice(0, k + 1), pov, ...st.chapters.slice(k + 1)] };
}

function buildStory0(b: Battle): Story {
  const N = (i: number, to?: Chapter['to'], snd?: Snd, over?: Partial<Chapter>): Chapter => {
    const n = b.notes[i];
    return { title: n.title, text: n.text, src: n.src, at: [n.x, n.z, n.r], to, snd, ...over };
  };
  const F = (...keys: string[]) => {
    const fs = keys.map((k) => b.facts.find((f) => f.k === k)).filter(Boolean) as Battle['facts'];
    return { text: fs.map((f) => `${f.k}: ${f.v}`).join('\n'), src: fs.map((f) => f.src).join('؛ ') };
  };
  const Z: [number, number] = [0, 0];
  const C = (title: string, keys: string[], at: Chapter['at'], to?: Chapter['to'], snd?: Snd, extra = ''): Chapter => {
    const f = F(...keys);
    return { title, text: f.text + (extra ? `\n${extra}` : ''), src: f.src, at, to, snd };
  };
  const mAll = (o: [number, number]) => ({ m: o, mh: o, mc: o });
  const qAll = (o: [number, number]) => ({ q: o, qh: o, qc: o, qa: o, qb: o });

  switch (b.id) {
    case 'saweeq':
      return {
        init: { q: [0, -300], qh: [0, -300], m: [0, 300] },
        chapters: [
          C('١ — الإغارة على العريض', ['ركب قريش', 'الحدث'], [0, -50, 140], { q: Z, qh: Z }, { march: 0.6, gallop: 0.5 }),
          C('٢ — المسلمون في الأثر', ['المسلمون'], [0, 40, 180], { m: Z }, { march: 0.8 }),
          N(0, { q: [0, -260], qh: [0, -260] }, { gallop: 0.7 }, { title: '٣ — هروب وجُرُب السويق' }),
        ],
      };
    case 'dhiamr':
      return {
        init: { m: [0, 300], mh: [0, 300] },
        chapters: [
          C('١ — الخروج', ['المسلمون', 'السبب'], [0, 70, 150], { m: Z, mh: Z }, { march: 0.8, gallop: 0.3 }),
          N(0, undefined, undefined, { title: '٢ — تفرّقوا في الجبال' }),
        ],
      };
    case 'hamra':
      return {
        init: { m: [0, 280] },
        chapters: [
          C('١ — الخروج صبيحة أحد', ['المسلمون', 'الموضع', 'اللواء'], [0, 30, 150], { m: Z }, { march: 0.7 }),
          N(0, undefined, { march: 0.1 }, { title: '٢ — ثلاث ليال والنيران' }),
          C('٣ — النتيجة', ['نتيجتها'], [0, 0, 220], undefined, undefined),
        ],
      };
    case 'riqa':
      return {
        init: { m: [0, 300], mc: [0, 300] },
        chapters: [
          C('١ — المسير الشاق', ['المسلمون', 'الرواحل'], [0, 70, 150], { m: Z, mc: Z }, { march: 0.9 }),
          N(0, undefined, { march: 0.2 }, { title: '٢ — نخل وصلاة الخوف' }),
          C('٣ — التسمية والنتيجة', ['التسمية', 'القتال'], [0, 0, 240], undefined, undefined),
        ],
      };
    case 'mawid':
      return {
        init: { m: [0, -300], mh: [0, -300], q: [0, 300], qh: [0, 300] },
        chapters: [
          C('١ — الموعد', ['الموعد', 'المسلمون'], [0, -50, 220], { m: Z, mh: Z }, { march: 0.8, gallop: 0.4 }),
          C('٢ — قريش في الطريق', ['قريش', 'سبب رجوع أبي سفيان'], [0, 150, 220], { q: Z, qh: Z }, { march: 0.6, gallop: 0.5 }),
          { title: '٣ — يرجعون', text: F('سبب رجوع أبي سفيان').text, src: F('سبب رجوع أبي سفيان').src, at: [0, 120, 240], to: { q: [0, 380], qh: [0, 380] }, snd: { march: 0.5, gallop: 0.4 } },
          C('٤ — الانتظار', ['الانتظار'], [0, -40, 200], undefined, undefined),
        ],
      };
    case 'dumat':
      return {
        init: { m: [0, 400] },
        chapters: [
          C('١ — الخروج', ['المسلمون', 'المسافة', 'الدليل'], [0, 80, 200], { m: Z }, { march: 0.9 }),
          N(0, undefined, undefined, { title: '٢ — السير ليلًا' }),
          C('٣ — النتيجة', ['النتيجة'], [0, -40, 220], undefined, undefined),
        ],
      };
    case 'qada':
      return {
        init: { m: [0, 320], mc: [0, 320] },
        chapters: [
          C('١ — الوصول إلى مكة', ['العدد', 'الهدي', 'المدة'], [0, 70, 200], { m: Z, mc: Z }, { march: 0.7 }),
          N(0, undefined, undefined, { title: '٢ — إظهار القوة' }),
          C('٣ — السلاح والأمن', ['السلاح', 'قريش'], [0, -30, 220], undefined, undefined),
        ],
      };
    case 'badr':
      return {
        init: { ...qAll([0, 260]), ...mAll([0, -230]) },
        chapters: [
          N(1, qAll(Z), { march: 0.7, gallop: 0.3 }, { title: '١ — قريش تنزل العدوة القصوى' }),
          N(0, mAll(Z), { march: 0.8 }, { title: '٢ — المسلمون عند أدنى ماء' }),
          C('٣ — الالتحام', ['المسلمون', 'القتلى'], [0, 10, 120], { ...mAll([0, 70]), ...qAll([0, -80]) }, { clash: 0.9, march: 0.4, gallop: 0.4 }, `(${REP})`),
        ],
      };
    case 'uhud':
      return {
        init: { ...qAll([0, 420]), ...mAll([0, 520]) },
        chapters: [
          N(2, qAll(Z), { march: 0.7, gallop: 0.4 }, { title: '١ — قريش عند عينين' }),
          N(1, mAll(Z), { march: 0.7 }, { title: '٢ — المسلمون يصطفّون' }),
          N(0, undefined, undefined, { title: '٣ — الرماة على الجبل' }),
          C('٤ — القتال والنتيجة', ['قريش وحلفاؤها', 'القتلى'], [0, -200, 220], { q: [0, -50] }, { clash: 0.9, gallop: 0.5 }, `(${REP})`),
        ],
      };
    case 'khandaq':
      return {
        init: { m: [0, 220], qa: [-120, -380], qb: [120, -380] },
        chapters: [
          N(0, undefined, undefined, { title: '١ — الخندق' }),
          N(1, { m: Z }, { march: 0.5 }, { title: '٢ — معسكر المسلمين' }),
          N(2, { qa: Z, qb: Z }, { march: 0.8, gallop: 0.4 }, { title: '٣ — الأحزاب يصلون' }),
          C('٤ — الحصار', ['مدة الحصار', 'الأحزاب'], [0, -40, 200], undefined, { siege: 0.8 }),
          { title: '٥ — الانتهاء', text: 'انتهى الحصار بالريح الباردة وتفرّقهم (السيرة الحلبية؛ islamonline).', src: 'السيرة الحلبية؛ islamonline.net', at: [0, -140, 240], to: { qa: [-120, -380], qb: [120, -380] }, snd: { march: 0.6 } },
        ],
      };
    case 'hunayn':
      return {
        init: { m: [0, 340] },
        chapters: [
          { title: '١ — الدخول إلى الوادي', text: 'خرج المسلمون في اثني عشر ألفًا، وقال بعضهم: «لن نُغلب اليوم من قلّة». نزل مالك بن عوف الوادي وكمن في شعابه بإشارة دريد بن الصمّة، وجاؤوا بنسائهم وأموالهم.', src: 'islamonline.net/137379؛ alkafeel.net؛ alukah.net', at: [0, 120, 130], to: { m: Z }, snd: { march: 0.8 } },
          { title: '٢ — الكمين', text: 'دخل المسلمون الوادي في الصباح فخرج عليهم الكمين من شعابه، وانكشف الناس في أول الأمر.\n(' + REP + ')', src: 'islamonline.net؛ alkafeel.net', at: [0, 20, 130], to: { qa: [110, 70], qb: [-110, 70] }, snd: { clash: 0.8, gallop: 0.5 } },
          { title: '٣ — الثبات', text: 'التفّ المسلمون حول رسول الله ﷺ وجالدوا الأعداء فقال: «الآن حمي الوطيس».\n(' + REP + ')', src: 'alukah.net/culture/0/113209', at: [0, 20, 130], to: { m: [0, -90], qa: [60, 110], qb: [-60, 110] }, snd: { clash: 1 } },
          C('٤ — النتيجة', ['القتلى', 'بعدها'], [0, 0, 220], undefined, { march: 0.3 }),
        ],
      };
    case 'fath':
      return {
        init: { ma: [0, 320], mb: [-320, 0], mc: [320, 0], md: [0, -320] },
        chapters: [
          { title: '١ — معسكر مرّ الظهران', text: F('الجيش', 'المعسكر').text, src: F('الجيش', 'المعسكر').src, at: [0, 0, 500], snd: { march: 0.3 } },
          { title: '٢ — الدخول من أربع جهات', text: F('المداخل').text, src: F('المداخل').src, at: [0, 0, 400], to: { ma: Z, mb: Z, mc: Z, md: Z }, snd: { march: 0.9 } },
          C('٣ — القتال القليل', ['القتال'], [-200, 100, 200], undefined, { clash: 0.4 }),
        ],
      };
    case 'mutah':
      return {
        init: { m: [0, 280] },
        chapters: [
          N(0, { m: Z }, { march: 0.8 }, { title: '١ — الأمراء الثلاثة' }),
          C('٢ — اللقاء', ['العدو', 'المسار'], [0, -20, 260], { m: [0, -90] }, { clash: 0.8, march: 0.4 }, `(${REP})`),
          C('٣ — بعد الأمراء', ['بعد الأمراء'], [0, 0, 260], undefined, { clash: 0.3 }),
        ],
      };
    case 'tabuk':
      return {
        init: { m: [0, 520], mh: [0, 520] },
        chapters: [
          N(0, { m: Z, mh: Z }, { march: 0.9, gallop: 0.5 }, { title: '١ — جيش العسرة يصل' }),
          C('٢ — الإقامة بلا قتال', ['الإقامة', 'القتال'], [0, 40, 260], undefined, { march: 0 }),
        ],
      };
    case 'taif':
      return {
        init: { m: [0, 220] },
        chapters: [
          { title: '١ — الوصول والحصار', text: F('المسلمون').text, src: F('المسلمون').src, at: [0, 0, 160], to: { m: Z }, snd: { march: 0.8 } },
          N(0, { m: [0, 60] }, { siege: 0.9 }, { title: '٢ — الرمي ونقل المعسكر' }),
          C('٣ — رفع الحصار', ['العبيد', 'النهاية'], [0, 60, 200], { m: [0, 320] }, { march: 0.6 }),
        ],
      };
    case 'qurayza':
      return {
        init: { m: [0, 260], mh: [0, 260] },
        chapters: [
          N(0, { m: Z, mh: Z }, { march: 0.8, gallop: 0.3 }, { title: '١ — المسلمون عند بئر أنّا' }),
          C('٢ — الحصار', ['الحصار', 'عدد قريظة'], [0, -30, 220], undefined, { siege: 0.7 }),
        ],
      };
    case 'muraysi':
      return {
        init: { m: [0, 330], mh: [0, 330] },
        chapters: [
          N(0, { m: Z, mh: Z }, { march: 0.8, gallop: 0.4 }, { title: '١ — الوصول إلى ماء المريسيع' }),
          C('٢ — التفاصيل', ['شعار المسلمين', 'أثرها'], [0, -20, 200], undefined, { clash: 0.3 }),
        ],
      };
    case 'hudaybiyah':
      return {
        init: { m: [0, 300], mc: [0, 300] },
        chapters: [
          C('١ — الوصول معتمرين', ['عدد المسلمين', 'الهدي', 'الغرض'], [0, 60, 220], { m: Z, mc: Z }, { march: 0.7 }),
          N(0, undefined, undefined, { title: '٢ — بيعة الرضوان' }),
          C('٣ — الصلح', ['الصلح'], [0, 0, 240], undefined, undefined),
        ],
      };
    case 'khaybar':
      return {
        init: { m: [0, 320] },
        chapters: [
          C('١ — الطريق إلى خيبر', ['المسلمون', 'الموضع'], [-30, 80, 260], { m: Z }, { march: 0.8 }),
          N(0, undefined, undefined, { title: '٢ — حصون خيبر' }),
        ],
      };
    case 'nadir':
      return {
        init: { m: [0, 250] },
        chapters: [
          C('١ — الحصار', ['الحصار'], [0, 20, 220], { m: Z }, { march: 0.7, siege: 0.4 }),
          N(0, undefined, { siege: 0.6 }, { title: '٢ — قطع النخيل' }),
          C('٣ — الجلاء', ['الجلاء'], [0, -20, 240], undefined, undefined),
        ],
      };
    case 'dhiqarad':
      return {
        init: { m: [0, 330], qh: [0, 30], qc: [0, 30] },
        chapters: [
          C('١ — الإغارة على اللقاح', ['السبب', 'المغيرون', 'أول من علم'], [0, -40, 140], { qh: [0, -150], qc: [0, -150] }, { gallop: 0.8 }),
          C('٢ — النداء والخروج', ['النداء', 'المسلمون'], [0, 60, 180], { m: Z }, { march: 0.8, gallop: 0.6 }),
          N(0, { qh: [0, -330], qc: [0, -330] }, { gallop: 0.6 }, { title: '٣ — في الأثر' }),
          C('٤ — المدة', ['المدة', 'الترتيب'], [0, 0, 240], undefined, undefined),
        ],
      };
    default: {
      // قالب عام من بيانات الغزوة نفسها: خروج، ثم الموقف الموثّق، ثم النتيجة
      const keys = b.facts.map((f) => f.k);
      const first = keys.slice(0, 2);
      const last = keys.find((k) => k === 'النتيجة') ?? keys[keys.length - 1];
      const fleeing: Chapter['to'] = { q: [0, -330], qh: [0, -330], qc: [0, -330] };
      const chapters: Chapter[] = [C('١ — الخروج', first, [0, 40, 200], { m: Z, mh: Z, mc: Z }, { march: 0.8, gallop: 0.3 })];
      if (b.notes.length) chapters.push(N(0, undefined, { march: 0.2 }, { title: '٢ — ' + b.notes[0].title }));
      chapters.push(C(`${chapters.length + 1} — النتيجة`, [last], [0, 0, 240], undefined, undefined));
      void fleeing;
      return { init: { m: [0, 300], mh: [0, 300], mc: [0, 300] }, chapters };
    }
  }
}

const ease = (t: number) => t * t * (3 - 2 * t);
/** إزاحة مجموعة عند اللقطة shot (٠ = الافتتاح) وتقدّمها t داخلها. */
export function offsetAt(s: Story, g: string, shot: number, t: number): [number, number] {
  let cur: [number, number] = s.init[g] ?? [0, 0];
  for (let k = 0; k < s.chapters.length; k++) {
    const tgt = s.chapters[k].to?.[g];
    if (!tgt) continue;
    const idx = k + 1;
    if (shot > idx) cur = tgt;
    else if (shot === idx) {
      const e = ease(Math.min(1, Math.max(0, t)));
      return [cur[0] + (tgt[0] - cur[0]) * e, cur[1] + (tgt[1] - cur[1]) * e];
    } else return cur;
  }
  return cur;
}
export function storyGroups(s: Story): string[] {
  const set = new Set(Object.keys(s.init));
  s.chapters.forEach((c) => Object.keys(c.to ?? {}).forEach((g) => set.add(g)));
  return [...set];
}

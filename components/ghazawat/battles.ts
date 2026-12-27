// الغزوات: بدر وأحد والخندق. كل رقم له مصدره في `facts`، وكل ما لا مصدر له وُسم استنتاجيًا في `notes`.
// الأشخاص مجسّمات بلا وجوه، كل مجسّم يمثّل عددًا ثابتًا من المقاتلين (يُذكر في البطاقة)، والنبي ﷺ لا يُصوَّر.
// مواضع القوات: الاتجاهات النسبية موثّقة، والمسافات الدقيقة بين الجيشين استنتاجية إلا ما ذُكر.

import type { Label, Prim } from '../scene3d/renderer';
import type { WalkNote } from '../scene3d/WalkTour';
import { camel } from '../madinah/scenes1';
import { EXTRA, EXTRA_LIST } from './battles2';

type RGB = [number, number, number];
export type BattleId =
  | 'badr' | 'uhud' | 'khandaq'
  | 'wadan' | 'buwat' | 'ushayra' | 'safwan' | 'sulaym' | 'buhran' | 'lahyan' | 'dhiqarad' | 'wadiqura'
  | 'saweeq' | 'dhiamr' | 'hamra' | 'riqa' | 'mawid' | 'dumat' | 'qada'
  | 'qaynuqa' | 'nadir' | 'qurayza' | 'muraysi' | 'hudaybiyah' | 'khaybar' | 'mutah' | 'fath' | 'hunayn' | 'taif' | 'tabuk';
export type Fact = { k: string; v: string; src: string };
export type Battle = {
  id: BattleId;
  name: string;
  when: string;
  ratio: string;
  facts: Fact[];
  prims: Prim[];
  labels: Label[];
  notes: WalkNote[];
  start: { x: number; z: number; yaw: number };
  cams: { id: string; label: string; cam: { theta: number; phi: number; r: number; tx: number; ty: number; tz: number } }[];
};

export const SAND: RGB = [214, 196, 156];
export const MTN: RGB = [150, 98, 74];
export const MUS: RGB = [238, 232, 214]; // عمائم المسلمين بيضاء
export const QUR: RGB = [92, 70, 58]; // قريش وحلفاؤها: داكن للتمييز
export const ARMOR: RGB = [128, 132, 138];

let uid = 0;
/** مقاتل مبسّط بلا ملامح: ثوب وصدر ورأس وعمامة. */
export function soldier(x: number, z: number, side: 'm' | 'q', i: number, armored = false): Prim[] {
  const id = `s${uid++}`;
  const robe: RGB = side === 'm' ? [226 - (i % 3) * 10, 218 - (i % 3) * 10, 196 - (i % 3) * 8] : [176 - (i % 4) * 8, 150 - (i % 4) * 8, 118 - (i % 4) * 6];
  const out: Prim[] = [
    { id: `${id}_a`, kind: 'cyl', x, z, r: 0.25, h: 0.95, seg: 7, color: robe, flat: true },
    { id: `${id}_b`, kind: 'cyl', x, z, r: 0.2, h: 0.55, y: 0.95, seg: 7, color: armored ? ARMOR : robe, flat: true },
    { id: `${id}_h`, kind: 'cyl', x, z, r: 0.12, h: 0.28, y: 1.5, seg: 7, color: side === 'm' ? MUS : QUR, flat: true },
    // رمح (يظهر فوق الكتف) ودرقة خشب مستديرة مغطّاة بالجلد (تقريبًا بمستطيل رقيق)
    { id: `${id}_sp`, kind: 'box', x: x + 0.32, z, w: 0.05, d: 0.05, h: 2.4, color: [96, 74, 50], flat: true },
    { id: `${id}_sh`, kind: 'box', x: x - 0.28, z: z + (side === 'm' ? 0.12 : -0.12), w: 0.08, d: 0.46, h: 0.46, y: 0.85, color: side === 'm' ? [122, 88, 56] : [92, 52, 44], flat: true },
  ];
  if (armored) out.push({ id: `${id}_hl`, kind: 'cone', x, z, r: 0.14, h: 0.16, y: 1.78, seg: 7, color: [150, 154, 160], flat: true });
  return out;
}

export function horse(x: number, z: number, rot: number, tone = 0): Prim[] {
  const id = `h${uid++}`;
  const a = (rot * Math.PI) / 180;
  const fx = Math.cos(a);
  const fz = Math.sin(a);
  const c: RGB = [110 + tone, 78 + tone, 52 + tone];
  const at = (f: number) => ({ x: x + fx * f, z: z + fz * f });
  return [
    { id: `${id}_b`, kind: 'box', x, z, w: 1.5, d: 0.5, h: 0.6, y: 0.8, rot, color: c, flat: true },
    { id: `${id}_n`, kind: 'box', ...at(0.85), w: 0.25, d: 0.22, h: 0.7, y: 1.1, rot, color: c, flat: true },
    { id: `${id}_hd`, kind: 'box', ...at(1.08), w: 0.42, d: 0.17, h: 0.2, y: 1.74, rot, color: c, flat: true },
    ...[[0.55, 0.15], [0.55, -0.15], [-0.55, 0.15], [-0.55, -0.15]].map(([f, s], k) => ({
      id: `${id}_l${k}`,
      kind: 'box' as const,
      x: x + fx * f - fz * s,
      z: z + fz * f + fx * s,
      w: 0.1,
      d: 0.1,
      h: 0.85,
      rot,
      color: [c[0] - 20, c[1] - 14, c[2] - 10] as RGB,
      flat: true,
    })),
  ];
}

/** صفوف مقاتلين في مستطيل مركزه (cx,cz). */
export function block(cx: number, cz: number, w: number, d: number, n: number, side: 'm' | 'q', armoredN = 0): Prim[] {
  const out: Prim[] = [];
  const cols = Math.max(1, Math.round(Math.sqrt((n * w) / d)));
  const rows = Math.ceil(n / cols);
  for (let k = 0; k < n; k++) {
    const r = Math.floor(k / cols);
    const c = k % cols;
    const jx = (((k * 37) % 7) - 3) * 0.06;
    const jz = (((k * 53) % 7) - 3) * 0.06;
    out.push(...soldier(cx - w / 2 + (c + 0.5) * (w / cols) + jx, cz - d / 2 + (r + 0.5) * (d / rows) + jz, side, k, k < armoredN));
  }
  return out;
}

/** يسمّي مجموعة متحركة: تُدمج في جسم واحد لكل خامة ويُزاح كلها معًا في وضع الفيلم */
export const G = (g: string, ps: Prim[]): Prim[] => {
  const out: Prim[] = [];
  for (const p of ps) {
    out.push({ ...p, id: `animg_${g}_${p.id}` });
    // فارس على كل فرس: جذع ورأس وعمامة ورمح، بلون حسب الجانب (m = المسلمون)
    if (/^h\d+_b$/.test(String(p.id)) && p.kind === 'box') {
      const m = g[0] === 'm';
      const b = String(p.id).replace('_b', '');
      const robe: RGB = m ? [230, 222, 200] : [150, 120, 92];
      out.push(
        { id: `animg_${g}_${b}_r1`, kind: 'cyl', x: p.x, z: p.z, r: 0.22, h: 0.7, y: 1.1, seg: 7, color: robe, flat: true },
        { id: `animg_${g}_${b}_r2`, kind: 'cyl', x: p.x, z: p.z, r: 0.12, h: 0.28, y: 1.8, seg: 7, color: m ? MUS : QUR, flat: true },
        { id: `animg_${g}_${b}_r3`, kind: 'box', x: p.x + 0.2, z: p.z, w: 0.05, d: 0.05, h: 2.8, y: 0.4, color: [96, 74, 50], flat: true },
      );
    }
  }
  return out;
};
export const ground = (id: string, w: number, d: number, cx = 0, cz = 0): Prim => ({ id, kind: 'box', x: cx, z: cz, w, d, h: 0.1, y: -0.1, color: SAND, tex: 'plaster' });

function dune(id: string, x: number, z: number, w: number, d: number, h: number): Prim[] {
  return [
    { id: `${id}_a`, kind: 'box', x, z, w, d, h: h * 0.55, color: [226, 206, 164], flat: true },
    { id: `${id}_b`, kind: 'box', x: x + w * 0.05, z, w: w * 0.78, d: d * 0.7, h, color: [232, 212, 170], flat: true },
  ];
}

// ============ بدر ============
function badr(): Battle {
  const prims: Prim[] = [ground('badr_g', 700, 520)];
  // الكثيب (العقنقل) بين الجيشين — موضعه الأفقي النسبي موثّق؛ طوله وارتفاعه استنتاجي
  prims.push(...dune('badr_dune', 0, 30, 260, 40, 9));
  // آبار بدر: أقربها إلى المسلمين (شمالًا) وما وراءها غُوِّر (دُفن)؛ مواضعها تقريبية
  [[-40, -30], [30, -26], [90, -20]].forEach(([x, z], i) => prims.push({ id: `well${i}`, kind: 'cyl', x, z, r: 1.4, h: 0.3, seg: 10, color: [48, 40, 34], flat: true }));
  // حوض الحباب بن المنذر عند أدنى ماء من القوم
  prims.push({ id: 'hawd', kind: 'box', x: -40, z: -38, w: 7, d: 5, h: 0.6, color: [96, 120, 132], flat: true });
  // المسلمون (٣١٣): ١ : ٥ = ٦٣ مجسّمًا، شمال الوادي
  prims.push(...G('m', block(-30, -80, 60, 22, 63, 'm')));
  // حصانان وسبعون بعيرًا (١ : ٥ للإبل = ١٤)
  prims.push(...G('mh', horse(-52, -62, 90)), ...G('mh', horse(-46, -62, 90, 12)));
  for (let i = 0; i < 14; i++) prims.push(...G('mc', camel(`bc${i}`, -70 + (i % 7) * 9, -108 - Math.floor(i / 7) * 7, 90)));
  // قريش (٩٠٠–١٠٠٠، المرسوم ٩٥٠): ١ : ٥ = ١٩٠ مجسّمًا، جنوب الكثيب (العدوة القصوى)
  prims.push(...G('q', block(10, 100, 150, 46, 190, 'q', 28)));
  for (let i = 0; i < 20; i++) prims.push(...G('qh', horse(-60 + i * 7.5, 70, 270, (i % 3) * 8)));
  for (let i = 0; i < 34; i++) prims.push(...G('qc', camel(`qc${i}`, -90 + (i % 17) * 11, 140 + Math.floor(i / 17) * 8, 270)));
  const labels: Label[] = [
    { id: 'l_m', text: 'المسلمون ٣١٣', x: -30, y: 4, z: -80, strong: true },
    { id: 'l_q', text: 'قريش ٩٠٠–١٠٠٠', x: 10, y: 4, z: 100, strong: true },
    { id: 'l_d', text: 'الكثيب (العقنقل)', x: 0, y: 10, z: 30 },
    { id: 'l_w', text: 'حوض الحباب والآبار', x: -40, y: 3, z: -34 },
    { id: 'l_n', text: 'العدوة الدنيا (شمال)', x: 120, y: 2, z: -140 },
    { id: 'l_s', text: 'العدوة القصوى (جنوب)', x: 120, y: 2, z: 170 },
  ];
  const notes: WalkNote[] = [
    {
      x: -30, z: -60, r: 40, title: 'معسكر المسلمين عند أدنى ماء',
      src: 'ابن هشام والإصابة (حديث الحباب بن المنذر) كما في shamela.ws/book/23657؛ الدرس على audio.islamweb.net/208085',
      text: 'قال الحباب: «انهض بالناس حتى نأتي أدنى ماء من القوم فننزله، ثم نغوّر ما وراءه من القُلُب، ثم نبني عليه حوضًا فنملؤه ماءً، ثم نقاتل القوم فنشرب ولا يشربون». وقد نزل المسلمون في العدوة الدنيا شمال الوادي.\nالمرسوم: الحوض والآبار والمسافات استنتاجي (المصدر يحدد الفكرة لا الأبعاد).',
    },
    {
      x: 10, z: 70, r: 50, title: 'جيش قريش خلف الكثيب',
      src: 'Wikishia (غزوة بدر)؛ islamweb؛ ويكيبيديا (Battle of Badr)',
      text: 'قريش عسكرت في العدوة القصوى جنوب الوادي، خلف التلال الرملية. عددهم بين ٩٠٠ و١٠٠٠، ومعهم نحو ١٠٠ فرس و١٧٠ بعيرًا. مع المسلمين ٣١٣ (٨٢ مهاجرًا و٢٣١ أنصاريًّا) وفرسان اثنان و٧٠ بعيرًا.\nكل مجسّم = ٥ مقاتلين. اللون الداكن لقريش للتمييز فقط.',
    },
  ];
  return {
    id: 'badr', name: 'غزوة بدر الكبرى', when: '١٧ رمضان ٢ هـ (١٣ مارس ٦٢٤م)', ratio: 'كل مجسّم = ٥ مقاتلين',
    facts: [
      { k: 'المسلمون', v: '٣١٣ (٨٢ مهاجرًا، ٢٣١ أنصاريًّا)؛ الروايات ٣١٣–٣١٧', src: 'ويكيبيديا Battle of Badr' },
      { k: 'الخيل والإبل (المسلمون)', v: 'فرسان اثنان و٧٠ بعيرًا', src: 'ويكيبيديا / ويكي معرفة' },
      { k: 'قريش', v: '٩٠٠–١٠٠٠ مقاتل', src: 'Wikishia؛ islamweb' },
      { k: 'الخيل والإبل (قريش)', v: '١٠٠ فرس و١٧٠ بعيرًا', src: 'ويكيبيديا / ويكي معرفة' },
      { k: 'القتلى', v: '١٤ شهيدًا من المسلمين؛ ٧٠ قتيلًا و٧٠ أسيرًا من قريش', src: 'Wikishia؛ New World Encyclopedia' },
      { k: 'الموقع', v: 'بدر، نحو ١٣٠ كم جنوب غرب المدينة؛ ساحة المعركة اليوم نحو ١٠٠ ألف م²', src: 'New World Encyclopedia؛ Madain Project' },
    ],
    prims, labels, notes, start: { x: -30, z: -125, yaw: Math.PI / 2 + Math.PI / 2 },
    cams: [
      { id: 'all', label: 'الميدان كله', cam: { theta: Math.PI + 0.7, phi: 0.95, r: 420, tx: 0, ty: 0, tz: 10 } },
      { id: 'm', label: 'المسلمون', cam: { theta: Math.PI + 0.6, phi: 1.2, r: 90, tx: -30, ty: 2, tz: -75 } },
      { id: 'q', label: 'قريش', cam: { theta: 0.5, phi: 1.2, r: 130, tx: 10, ty: 2, tz: 100 } },
      { id: 'top', label: 'من فوق', cam: { theta: Math.PI, phi: 0.15, r: 430, tx: 0, ty: 0, tz: 10 } },
    ],
  };
}

// ============ أحد ============
function uhud(): Battle {
  const prims: Prim[] = [ground('uhud_g', 1400, 1100, 0, -250)];
  // جبل أحد شمالًا: كتلة حمراء التربة (احمرار تربته مذكور) — ارتفاعها المرسوم تمثيلي
  prims.push({ id: 'uhud_mtn', kind: 'prism', pts: [[-600, -720], [600, -720], [520, -560], [-520, -560]], h: 110, color: MTN });
  prims.push({ id: 'uhud_mtn2', kind: 'prism', pts: [[-420, -560], [420, -560], [340, -470], [-340, -470]], h: 55, color: [164, 108, 82] });
  // جبل الرماة (عينين): ١٥٠ م × ٤٠ م، نحو ٤٠٠ م جنوب أقرب نقطة من أحد
  prims.push({ id: 'rumat', kind: 'box', x: 0, z: -210, w: 150, d: 40, h: 9, color: [176, 130, 98], flat: true });
  // المسلمون (٧٠٠): ١ : ١٠ = ٧٠ مجسّمًا، ظهرهم لأحد ووجههم للمدينة (جنوبًا)
  prims.push(...G('m', block(0, -330, 90, 28, 65, 'm')));
  prims.push(...G('mh', horse(-44, -305, 90)), ...G('mh', horse(-39, -305, 90, 14)));
  // الرماة خمسون على الجبل (يُرسمون فردًا فردًا لأنهم مذكورون بالعدد)
  for (let i = 0; i < 50; i++) prims.push(...soldier(-60 + (i % 25) * 4.8, -212 + Math.floor(i / 25) * 6, 'm', i));
  // قريش (٣٠٠٠): ١ : ١٠ = ٣٠٠ مجسّم، فيهم ٧٠٠ دارع (٧٠ مجسّمًا)، عند عينين جنوبًا
  prims.push(...G('q', block(0, -110, 170, 70, 300, 'q', 70)));
  // ميمنة خالد بن الوليد وميسرة عكرمة: ٢٠٠ فارس = ٢٠ مجسّمًا
  for (let i = 0; i < 10; i++) prims.push(...G('qh', horse(95 + i * 5, -150, 90, (i % 3) * 8)));
  for (let i = 0; i < 10; i++) prims.push(...G('qh', horse(-190 + i * 5, -150, 90, (i % 3) * 8)));
  const labels: Label[] = [
    { id: 'u_m', text: 'المسلمون ٧٠٠', x: 0, y: 4, z: -330, strong: true },
    { id: 'u_r', text: 'الرماة ٥٠ (جبل عينين)', x: 0, y: 14, z: -210, strong: true },
    { id: 'u_q', text: 'قريش ٣٠٠٠', x: 0, y: 4, z: -110, strong: true },
    { id: 'u_k', text: 'ميمنة: خالد', x: 120, y: 4, z: -150 },
    { id: 'u_i', text: 'ميسرة: عكرمة', x: -165, y: 4, z: -150 },
    { id: 'u_u', text: 'جبل أحد', x: 0, y: 60, z: -640, strong: true },
    { id: 'u_c', text: '← المدينة', x: 0, y: 2, z: 110 },
  ];
  const notes: WalkNote[] = [
    {
      x: 0, z: -230, r: 45, title: 'الرماة على جبل عينين',
      src: 'masrawy.com (غزوة أحد)؛ mawdoo3 (أين كانت غزوة أحد)؛ الفايدي في al-madina.com/article/206727؛ Wikishia (جبل الرماة)',
      text: 'وضع النبي ﷺ على الجبل خمسين رجلًا بقيادة عبد الله بن جبير، وأوصاهم: «انضح الخيل عنا بالنبل لا يأتونا من خلفنا، فاثبت في مكانك لا تؤتين من قبلك».\nالجبل صغير نحو ١٥٠ م طولًا و٤٠ م عرضًا (Wikishia)، ويبعد نحو ٤٠٠ م عن أقرب نقطة من أحد (جريدة المدينة)، وفي ارتفاعه تفاوت لأن الطمي رفع الأرض حوله (سعوديبيديا) — والارتفاع المرسوم ٩ م استنتاجي.',
    },
    {
      x: 0, z: -330, r: 50, title: 'صفّ المسلمين',
      src: 'masrawy.com؛ mawdoo3؛ sotor.com',
      text: 'جعل المسلمون ظهورهم لجبل أحد ووجوههم للمدينة. عددهم نحو ٧٠٠ بعد رجوع ابن أبيّ بثلث الجيش، ومعهم فرسان اثنان فقط (فرس لرسول الله ﷺ وفرس لأبي بردة بن نيار).\nالمرسوم: كل مجسّم = ١٠ مقاتلين.',
    },
    {
      x: 0, z: -110, r: 70, title: 'جيش قريش عند عينين',
      src: 'mawdoo3؛ areq.net (غزوة أحد)؛ Wikishia',
      text: 'ثلاثة آلاف مقاتل (وقيل خمسة آلاف)، فيهم سبعمائة دارع ومئتا فارس: في الميمنة كتيبة خالد بن الوليد، وفي الميسرة كتيبة عكرمة بن أبي جهل. قيادة الجيش لأبي سفيان، واللواء لبني عبد الدار.\nعدد الإبل مذكور بين ألف وثلاثة آلاف فلم أرسمها. المواضع بين الصفوف استنتاجية.',
    },
  ];
  return {
    id: 'uhud', name: 'غزوة أحد', when: 'السبت ٧ شوال ٣ هـ (٢٣ مارس ٦٢٥م)', ratio: 'كل مجسّم = ١٠ مقاتلين (الرماة فردًا فردًا)',
    facts: [
      { k: 'المسلمون', v: 'نحو ٧٠٠ بعد انسحاب ثلث الجيش (من ألف تقريبًا)', src: 'mawdoo3؛ areq.net؛ sotor.com' },
      { k: 'الرماة', v: '٥٠ بقيادة عبد الله بن جبير', src: 'masrawy؛ mawdoo3' },
      { k: 'خيل المسلمين', v: 'فرسان اثنان: لرسول الله ﷺ ولأبي بردة بن نيار', src: 'sotor.com' },
      { k: 'قريش وحلفاؤها', v: '٣٠٠٠ (وقيل ٥٠٠٠) منهم ٧٠٠ دارع و٢٠٠ فارس', src: 'masrawy؛ Wikishia؛ mawdoo3' },
      { k: 'القتلى', v: '٧٠ شهيدًا من المسلمين؛ ٢٢ من قريش (وفي رواية ٣٥)', src: 'areq.net؛ al-madina.com/article/665709' },
      { k: 'الموضع', v: 'نحو ٣–٥ كم من المسجد النبوي؛ الميدان بين قاعدة أحد وجبل الرماة', src: 'سعوديبيديا؛ جريدة المدينة' },
    ],
    prims, labels, notes, start: { x: 0, z: -290, yaw: Math.PI },
    cams: [
      { id: 'all', label: 'الميدان كله', cam: { theta: Math.PI + 0.55, phi: 0.95, r: 640, tx: 0, ty: 0, tz: -280 } },
      { id: 'rumat', label: 'جبل الرماة', cam: { theta: Math.PI + 0.5, phi: 1.15, r: 120, tx: 0, ty: 6, tz: -210 } },
      { id: 'q', label: 'قريش', cam: { theta: 0.45, phi: 1.15, r: 180, tx: 0, ty: 3, tz: -110 } },
      { id: 'top', label: 'من فوق', cam: { theta: Math.PI, phi: 0.15, r: 700, tx: 0, ty: 0, tz: -300 } },
    ],
  };
}

// ============ الخندق ============
const CUBIT = 0.4719;
function khandaq(): Battle {
  const prims: Prim[] = [ground('kh_g', 900, 600, 0, 0)];
  // الخندق: عرضه ٩ أذرع، عمقه ٧–١٠ أذرع، يمتد شرقًا وغربًا شمال المدينة (الجزء المرسوم ٥٠٠ م منه)
  const tw = 9 * CUBIT;
  prims.push({ id: 'trench', kind: 'box', x: 0, z: 0, w: 500, d: tw, h: 0.12, y: 0, color: [58, 44, 34], flat: true });
  // حاجز تصادمي غير مرئي: لا يُعبَر (عمقه ٣٫٣–٤٫٧ م)
  prims.push({ id: 'trench_block', kind: 'box', x: 0, z: 0, w: 500, d: tw + 0.6, h: 2, alpha: 0.05, color: [0, 0, 0] });
  // كومة التراب على جانب المسلمين
  prims.push({ id: 'spoil', kind: 'box', x: 0, z: tw / 2 + 1.4, w: 500, d: 2.2, h: 1.1, color: [190, 164, 124], flat: true });
  // سلع خلف ظهور المسلمين
  prims.push({ id: 'sal', kind: 'prism', pts: [[-160, 240], [-40, 230], [40, 235], [150, 250], [120, 330], [-130, 330]], h: 70, color: [160, 112, 84] });
  // المسلمون (٣٠٠٠): ١ : ٢٠ = ١٥٠ مجسّمًا بين الخندق وسلع
  prims.push(...G('m', block(0, 60, 280, 70, 150, 'm')));
  // الأحزاب (١٠٠٠٠): ١ : ٢٠ = ٥٠٠ مجسّم شمال الخندق: قريش (٤٠٠٠) غربًا وغطفان (٦٠٠٠) شرقًا
  prims.push(...G('qa', block(-130, -120, 180, 90, 200, 'q')));
  prims.push(...G('qb', block(130, -120, 200, 100, 300, 'q')));
  const labels: Label[] = [
    { id: 'k_t', text: 'الخندق: ٩ أذرع عرضًا', x: 0, y: 3, z: 0, strong: true },
    { id: 'k_m', text: 'المسلمون ٣٠٠٠', x: 0, y: 4, z: 60, strong: true },
    { id: 'k_s', text: 'جبل سلع', x: 0, y: 50, z: 290, strong: true },
    { id: 'k_q', text: 'قريش ٤٠٠٠', x: -130, y: 4, z: -120 },
    { id: 'k_g', text: 'غطفان ٦٠٠٠', x: 130, y: 4, z: -120 },
    { id: 'k_n', text: 'شمال ↑ (عورة المدينة)', x: -200, y: 2, z: -200 },
  ];
  const notes: WalkNote[] = [
    {
      x: 0, z: 14, r: 40, title: 'الخندق',
      src: 'جريدة المدينة (al-madina.com/ampArticle/91890)؛ alukah.net/sharia/1063/161033؛ فتح الباري ٣/٣٩٧',
      text: 'طوله «أكثر من ٥٠٠٠ ذراع» (حدّدته بعض المصادر ٢٧٢٥ م؛ وبذراع ٠٫٤٧١٩ م يخرج نحو ٢٣٦٠ م — فبين الرقمين تفاوت)، وعرضه ٩ أذرع (≈٤٫٢ م)، وعمقه ٧–١٠ أذرع (≈٣٫٣–٤٫٧ م). على كل عشرة من المسلمين حفر أربعين ذراعًا.\nيمتد من أجم الشيخين شرقًا إلى المذاد غربًا. المرسوم جزء ٥٠٠ م منه، ولا يمكن عبوره هنا.',
    },
    {
      x: 0, z: 70, r: 80, title: 'معسكر المسلمين',
      src: 'جريدة المدينة؛ السيرة الحلبية (ويكي مصدر)؛ mawdoo3 (عدد المشاركين في غزوة الخندق)',
      text: 'عسكر المسلمون إلى سفح سلع وجعلوه خلف ظهورهم، وهم ثلاثة آلاف. جُمع النساء والأطفال في حصون قوية داخل المدينة.\nالمرسوم: كل مجسّم = ٢٠ مقاتلًا.',
    },
    {
      x: 0, z: -100, r: 120, title: 'الأحزاب',
      src: 'السيرة الحلبية؛ mawdoo3؛ ويكي مصدر (سيدنا محمد ﷺ/الخندق)',
      text: 'نحو عشرة آلاف: قريش (٤٠٠٠) نزلوا بمجتمع الأسيال، وغطفان (٦٠٠٠) نزلوا بذنب نقمى بجانب أحد، بقيادة أبي سفيان. حاصروا المدينة نحو ثلاثة أسابيع، وانتهى بالريح الباردة وتفرّقهم.\nأماكن الصفوف أمام الخندق استنتاجية.',
    },
  ];
  return {
    id: 'khandaq', name: 'غزوة الخندق (الأحزاب)', when: 'شوال ٥ هـ (٦٢٧م)', ratio: 'كل مجسّم = ٢٠ مقاتلًا',
    facts: [
      { k: 'المسلمون', v: '٣٠٠٠', src: 'السيرة الحلبية؛ mawdoo3' },
      { k: 'الأحزاب', v: 'نحو ١٠٠٠٠ (قريش ٤٠٠٠ وغطفان ٦٠٠٠)', src: 'mawdoo3؛ السيرة الحلبية' },
      { k: 'طول الخندق', v: '٥٠٠٠ ذراع؛ ٢٧٢٥ م في بعض المصادر', src: 'جريدة المدينة؛ alukah.net' },
      { k: 'عرضه وعمقه', v: '٩ أذرع عرضًا (≈٤٫٢ م) و٧–١٠ أذرع عمقًا (≈٣٫٣–٤٫٧ م)', src: 'جريدة المدينة؛ فتح الباري' },
      { k: 'مدة الحفر', v: 'من ٦ أيام إلى ٢٤ يومًا بحسب الروايات', src: 'alukah.net' },
      { k: 'مدة الحصار', v: 'نحو ثلاثة أسابيع', src: 'islamonline.net' },
    ],
    prims, labels, notes, start: { x: 0, z: 40, yaw: 0 },
    cams: [
      { id: 'all', label: 'الميدان كله', cam: { theta: Math.PI + 0.8, phi: 0.9, r: 520, tx: 0, ty: 0, tz: 40 } },
      { id: 'tr', label: 'الخندق', cam: { theta: Math.PI + 0.5, phi: 1.2, r: 45, tx: 0, ty: 1, tz: 0 } },
      { id: 'ah', label: 'الأحزاب', cam: { theta: 0.4, phi: 1.15, r: 220, tx: 0, ty: 2, tz: -110 } },
      { id: 'top', label: 'من فوق', cam: { theta: Math.PI, phi: 0.15, r: 560, tx: 0, ty: 0, tz: 40 } },
    ],
  };
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a * 1664525 + 1013904223) >>> 0;
    return a / 4294967296;
  };
}

/** رايات تتحرك مع جيوشها، وصخور وشجيرات ونخيل وتلال بعيدة تحيط بالميدان (تزيين استنتاجي). */
function dress(b: Battle): Battle {
  const prims = b.prims;
  const groups = new Map<string, { x: number; z: number; n: number }>();
  for (const p of prims) {
    const m = /^animg_([a-z0-9]+)_s\d+_a$/.exec(String(p.id));
    if (!m || p.kind === 'prism') continue;
    const g = groups.get(m[1]) ?? { x: 0, z: 0, n: 0 };
    g.x += p.x; g.z += p.z; g.n++;
    groups.set(m[1], g);
  }
  groups.forEach((c, g) => {
    const x = c.x / c.n, z = c.z / c.n;
    const mus = g[0] === 'm';
    prims.push(
      { id: `animg_${g}_flagp`, kind: 'box', x, z, w: 0.14, d: 0.14, h: 7, color: [88, 66, 44], flat: true },
      { id: `animg_${g}_flagc`, kind: 'box', x: x + 1, z, w: 2, d: 0.06, h: 1.3, y: 5.6, color: mus ? [240, 238, 228] : [128, 36, 36], flat: true },
    );
  });
  const gr = prims.find((p) => String(p.id).endsWith('_g') && p.kind === 'box');
  if (gr && gr.kind === 'box') {
    const R = rng(b.name.length * 7919);
    const hw = gr.w / 2, hd = gr.d / 2;
    const edge = () => {
      for (let k = 0; k < 20; k++) {
        const x = gr.x + (R() * 2 - 1) * hw, z = gr.z + (R() * 2 - 1) * hd;
        if (Math.abs(x - gr.x) > hw * 0.62 || Math.abs(z - gr.z) > hd * 0.62) return [x, z] as const;
      }
      return [gr.x + hw * 0.8, gr.z] as const;
    };
    for (let i = 0; i < 70; i++) {
      const [x, z] = edge();
      const s2 = 0.5 + R() * 1.6;
      prims.push({ id: `env_r${i}`, kind: 'box', x, z, w: s2 * 1.4, d: s2, h: s2 * 0.7, rot: R() * 90, color: [150 + R() * 30, 128 + R() * 20, 102 + R() * 16], flat: true });
    }
    for (let i = 0; i < 60; i++) {
      const [x, z] = edge();
      prims.push({ id: `env_s${i}`, kind: 'cone', x, z, r: 0.5 + R() * 0.6, h: 0.5 + R() * 0.6, seg: 6, color: [98 + R() * 20, 104 + R() * 20, 64], flat: true });
    }
    for (let k = 0; k < 4; k++) {
      const [cx, cz] = edge();
      for (let i = 0; i < 6; i++) {
        const x = cx + (R() * 2 - 1) * 14, z = cz + (R() * 2 - 1) * 14;
        prims.push({ id: `env_pt${k}_${i}`, kind: 'cyl', x, z, r: 0.28, h: 6.5, seg: 6, color: [112, 84, 56], flat: true });
        prims.push({ id: `env_pc${k}_${i}`, kind: 'cone', x, z, r: 2.4, h: 2.4, y: 6.5, seg: 7, color: [64, 96, 52], flat: true });
      }
    }
    // تلال بعيدة تحيط بالأفق
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rr = Math.max(hw, hd) + 160 + R() * 120;
      const w = 160 + R() * 180;
      prims.push({ id: `env_h${i}`, kind: 'box', x: gr.x + Math.cos(a) * rr, z: gr.z + Math.sin(a) * rr, w, d: 60 + R() * 60, h: 30 + R() * 50, rot: (a * 180) / Math.PI + 90, color: [158 + R() * 20, 112 + R() * 14, 84 + R() * 10], flat: true });
    }
  }
  return b;
}

export function buildBattle(id: Battle['id']): Battle {
  uid = 0;
  if (id === 'badr') return dress(badr());
  if (id === 'uhud') return dress(uhud());
  if (id === 'khandaq') return dress(khandaq());
  return dress(EXTRA[id]());
}
const ORDER: string[] = ['wadan','buwat','ushayra','safwan','badr','sulaym','qaynuqa','saweeq','dhiamr','buhran','uhud','hamra','nadir','riqa','mawid','dumat','muraysi','khandaq','qurayza','lahyan','dhiqarad','hudaybiyah','khaybar','wadiqura','qada','mutah','fath','hunayn','taif','tabuk'];
const UNSORTED: { id: Battle['id']; label: string }[] = [
  { id: 'badr', label: 'بدر' },
  { id: 'uhud', label: 'أحد' },
  { id: 'khandaq', label: 'الخندق' },
  ...EXTRA_LIST,
];
export const BATTLE_LIST: { id: Battle['id']; label: string }[] = [...UNSORTED].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

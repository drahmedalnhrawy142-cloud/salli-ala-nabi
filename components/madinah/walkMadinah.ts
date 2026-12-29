// عالم «امشِ في المدينة»: نفس مشهد المسجد النبوي الأول (masjid1.ts) لكن مفتوح للمشي:
// أبواب حقيقية في السور، وحجرات مجوّفة تدخلها من الروضة، وبطاقات وصف مصدرها النصوص.
// ما لم يُوثَّق (الأثاث، تفاصيل الداخل) موسوم «استنتاجي» في البطاقة نفسها.

import type { Label, Prim } from '../scene3d/renderer';
import type { WalkNote } from '../scene3d/WalkTour';
import { beams, jar, lanes } from './scenes1';
import { atam, man, type Part } from './life1';
import { anonHouses, buildMasjid1, chambers, COLORS, figure, market, MOSQUE, palmsAround, people, suffa, wallTrim } from './masjid1';

const L = MOSQUE.lengthM / 2;
const W = MOSQUE.widthM / 2;
const T = MOSQUE.wallT;
const H = MOSQUE.wallH;

type Gap = [number, number]; // [من, إلى] على امتداد السور

/** يقطع سورًا مستقيمًا إلى قطع تتخلّلها فتحات حقيقية. */
function segments(id: string, axis: 'x' | 'z', fixed: number, from: number, to: number, thick: number, gaps: Gap[], out: Prim[], h = H) {
  const sorted = [...gaps].sort((a, b) => a[0] - b[0]);
  let cur = from;
  let n = 0;
  const put = (a: number, b: number) => {
    if (b - a < 0.05) return;
    const mid = (a + b) / 2;
    const len = b - a;
    out.push(
      axis === 'x'
        ? { id: `${id}_${n++}`, kind: 'box', x: mid, z: fixed, w: len, d: thick, h, color: COLORS.mudbrick, tex: 'plaster' }
        : { id: `${id}_${n++}`, kind: 'box', x: fixed, z: mid, w: thick, d: len, h, color: COLORS.mudbrick, tex: 'plaster' },
    );
  };
  for (const [a, b] of sorted) {
    put(cur, a);
    cur = b;
  }
  put(cur, to);
}

export type WalkWorld = {
  prims: Prim[];
  labels: Label[];
  notes: WalkNote[];
  start: { x: number; z: number; yaw: number };
  mountOpts: Record<string, unknown>;
  /** نماذج GLB اختيارية (تُتجاهل إن لم توجد الملفات) */
  props: { url: string; x: number; z: number; rot?: number; scale?: number }[];
  /** مشاهد حيّة: يُنادى به كل إطار بالزمن بالثواني ويعيد مواضع الأشخاص */
  animate: (t: number) => { id: string; x: number; z: number }[];
};

const DEPTH = 3.0; // عمق الحجرة على المحور x (تقدير)
const WIDTH = 3.4; // عرضها على z
const CH_H = 2.15; // استنتاجي
const DOOR_W = 1.15;

export function buildWalkWorld(): WalkWorld {
  const base = buildMasjid1();
  const ch = chambers();
  const sf = suffa();
  const mk = market();

  // نزيل الأسوار المصمتة وعلامات الأبواب والحجرات الصلبة ونعيد بناءها مفتوحة
  const drop = /^(wall_w|wall_e|wall_n|door_west_atika|door_east_uthman|door_north|chamber_\d|person_|anim_)/;
  const prims: Prim[] = [...base.prims, ...wallTrim(), ...sf.prims, ...mk.prims, ...palmsAround(), ...anonHouses(), ...people()].filter((p) => !drop.test(String(p.id)));
  void ch;
  // ناس بلباسهم بدل الأسطوانات: نأخذ مواضع المشهد الأصلي ونبدّل الأشكال
  const spots = [...base.prims, ...people()]
    .filter((q) => /^person_\d+_body$/.test(String(q.id)))
    .map((q) => ({ x: (q as { x: number }).x, z: (q as { z: number }).z, rot: (q as { rot?: number }).rot ?? 0 }));
  // أشكال الناس رجعت بتصميم جديد (قميص وأكمام وإزار وعمامة، بلا ملامح) بطلب المستخدم 29 ديسمبر.
  // لو ظهرت أسطوانات تُقرأ سيئًا على هاتف حقيقي: الفلاج واحد، والإيقاف سطر واحد.
  const SHOW_FIGURES = true;
  if (SHOW_FIGURES) spots.forEach((sp, i) => prims.push(...man(`man_${i}`, sp.x, sp.z, sp.rot, i).prims));
  // أزقّة وسياجات وجِمال وسلالم كما في الفيديو المرجعي
  prims.push(
    ...lanes(
      prims
        .filter((q) => /^anon_\d+$/.test(String(q.id)))
        .map((q) => ({ x: (q as { x: number }).x, z: (q as { z: number }).z, w: (q as { w: number }).w, d: (q as { d: number }).d })),
    ),
  );
  // آطام حجرية على أطراف العمران (استنتاجي: عددها وأماكنها وأطوالها)
  [[20, 56, 5.2, 3], [95, 54, 4.6, 2], [170, 58, 5.0, 3], [250, 55, 4.8, 2], [320, 57, 5.4, 3]].forEach(([deg, r, w, t], i) => {
    const a = (deg * Math.PI) / 180;
    prims.push(...atam(`atam_${i}`, Math.cos(a) * r, Math.sin(a) * r, w, t));
  });

  const gapsW: Gap[] = [[-1.3 - 0.8, -1.3 + 0.8]]; // باب عاتكة غربًا (٠٫٤٥)
  const gapsN: Gap[] = [[-0.8, 0.8]]; // الباب الشمالي
  const gapsE: Gap[] = [];

  // الحجرات التسع: أولها شمالًا، وحجرة عائشة عند موضعها في السجل (z≈٨)
  const startZ = -W + 1.8;
  const step = 3.9;
  const chz: number[] = [];
  for (let i = 0; i < 9; i++) chz.push(startZ + i * step);
  const AISHA = 5;
  const notes: WalkNote[] = [];
  const labels: Label[] = [...base.labels, ...sf.labels, ...mk.labels];

  chz.forEach((z, i) => {
    const insideMosque = z + DOOR_W / 2 < W - T; // الباب يفتح على صحن المسجد
    const dz = insideMosque ? z : Math.min(z, 99);
    if (insideMosque) gapsE.push([z - DOOR_W / 2, z + DOOR_W / 2]);
    const x0 = L; // الوجه الخارجي للسور الشرقي
    const xc = x0 + DEPTH / 2;
    const wt = 0.22;
    const col: [number, number, number] = COLORS.mudbrick2;
    prims.push({ id: `room${i}_n`, kind: 'box', x: xc, z: z - WIDTH / 2 + wt / 2, w: DEPTH, d: wt, h: CH_H, color: col, tex: 'plaster' });
    prims.push({ id: `room${i}_s`, kind: 'box', x: xc, z: z + WIDTH / 2 - wt / 2, w: DEPTH, d: wt, h: CH_H, color: col, tex: 'plaster' });
    prims.push({ id: `room${i}_e`, kind: 'box', x: x0 + DEPTH - wt / 2, z, w: wt, d: WIDTH, h: CH_H, color: col, tex: 'plaster' });
    // الباب في الجهة الغربية: إن كانت الحجرة بعد الركن الجنوبي للمسجد فجدارها الغربي كامل بفتحة
    if (!insideMosque) {
      // حجرة خارج صحن المسجد: بابها نحو الغرب، على أرض مفتوحة
      segments(`room${i}_w`, 'z', x0 + wt / 2, z - WIDTH / 2, z + WIDTH / 2, wt, [[z + 0.9 - DOOR_W / 2, z + 0.9 + DOOR_W / 2]], prims, CH_H);
    }
    // سقف جريد مطروح بطين، وأرض مدكوكة داخل الحجرة
    prims.push({ id: `room${i}_roof`, kind: 'box', x: xc, z, w: DEPTH + 0.5, d: WIDTH + 0.4, h: 0.12, y: CH_H, color: COLORS.frond, flat: true });
    prims.push({ id: `room${i}_floor`, kind: 'box', x: xc, z, w: DEPTH, d: WIDTH, h: 0.05, color: [150, 132, 104], flat: true });
    // ستارة من مسوح الشعر الأسود عند الباب (لا تُعيق المشي)
    const cz = insideMosque ? z : z + 0.9;
    const cx = insideMosque ? x0 - T / 2 : x0 + wt / 2;
    prims.push({ id: `room${i}_curtain`, kind: 'box', x: cx, z: cz - DOOR_W / 2 + 0.24, w: 0.06, d: 0.47, h: 1.42, y: 0.33, color: [28, 24, 22], flat: true });
    // حِجر الجريد على الباب من الخارج: عصيّ جريد مغشاة بالطين (أربع حجرات من تسع)
    if (i % 2 === 0) {
      prims.push({ id: `room${i}_hijr`, kind: 'box', x: x0 + DEPTH + 0.12, z, w: 0.1, d: WIDTH - 0.3, h: 1.9, color: [150, 128, 84], flat: true });
    }
    // جذوع السقف تحت الجريد وجرّة فخار في الركن (من الفيديو المرجعي؛ الموضع استنتاجي)
    prims.push(...beams(`room${i}`, xc, z, DEPTH - 0.3, WIDTH - 0.5, CH_H - 0.16));
    prims.push(...jar(`room${i}_jar`, x0 + DEPTH - 0.45, z - WIDTH / 2 + 0.5));
    // أثاث استنتاجي
    const fz = z - 0.6;
    prims.push({ id: `room${i}_mat`, kind: 'box', x: xc + 0.2, z: fz, w: 1.5, d: 1.9, h: 0.03, y: 0.05, color: [168, 146, 98], flat: true });
    prims.push({ id: `room${i}_bed`, kind: 'box', x: x0 + DEPTH - 0.8, z: z + 0.7, w: 0.85, d: 1.85, h: 0.38, color: [140, 118, 76], flat: true });
    prims.push({ id: `room${i}_pillow`, kind: 'box', x: x0 + DEPTH - 0.8, z: z + 1.45, w: 0.5, d: 0.28, h: 0.12, y: 0.38, color: [110, 80, 52], flat: true });
    void dz;
  });

  segments('wall_w', 'z', -L + T / 2, -W + T, W - T, T, gapsW, prims);
  segments('wall_e', 'z', L - T / 2, -W + T, W - T, T, gapsE, prims);
  segments('wall_n', 'x', -W + T / 2, -L, L, T, gapsN, prims);
  // عتبات الأبواب الأربعة
  prims.push({ id: 'sill_w', kind: 'box', x: -L + T / 2, z: -1.3, w: T, d: 1.6, h: 0.04, color: COLORS.door });
  prims.push({ id: 'sill_n', kind: 'box', x: 0, z: -W + T / 2, w: 1.6, d: T, h: 0.04, color: COLORS.door });

  labels.push({ id: 'hujurat', text: 'الحجرات', x: L + 1.5, y: CH_H + 1.3, z: -W + 5, strong: true });
  labels.push({ id: 'aisha', text: 'حجرة عائشة (موضعها من السجل)', x: L + 1.5, y: CH_H + 1.1, z: chz[AISHA], strong: false });
  labels.push({ id: 'door_w', text: 'باب عاتكة', x: -L - 1, y: 2.4, z: -1.3 });
  labels.push({ id: 'door_n', text: 'المسجد النبوي — الباب الشمالي', x: 0, y: 2.6, z: -W - 1, strong: true });

  // ===== البطاقات: كل نص منقول من مصدر منشور، والاستنتاجي موسوم =====
  const az = chz[AISHA];
  notes.push({
    x: L + 4.5,
    z: -3,
    r: 5.5,
    title: 'الحجرات من الخارج',
    src: 'الأدب المفرد (رواية داود بن قيس)؛ عطاء الخراساني؛ عبد الله بن يزيد الهذلي — كما أوردها rasoulallah.net وsunnah.global',
    text:
      '«رأيتُ الحجرات من جريد النخل مُغشّاة من خارج بمسوح الشعر» (داود بن قيس).\n' +
      '«رأيتُ بيوت أزواج النبي ﷺ حين هدمها عمر بن عبد العزيز، كانت بيوتًا باللبن ولها حُجَر من جريد مطرورة بالطين» (الهذلي).\n' +
      'المرسوم: أربع حجرات من تسع عليها حِجر الجريد، كما في رواية عمر بن أبي أنس (أربعة بحجر وخمسة بلا حجر)؛ وأيّ الحجرات هي — استنتاجي.',
  });
  notes.push({
    x: L - 1.2,
    z: az,
    r: 2.6,
    title: 'باب الحجرة على المسجد',
    src: 'وفاء الوفا ج٢ ص٥١–٥٥؛ سعوديبيديا (الحجرة النبوية)؛ طبقات ابن سعد ١/٤٩٩–٥٠٠ عبر guidetosirah.com',
    text:
      'الحجرات تسع، وأبوابها شارعة في المسجد، وبيت عائشة رضي الله عنها كان بابه يفتح على جهة الروضة شرق المسجد.\n' +
      'على الباب ستارة من شعر أسود (مسوح)؛ ذكر عمر بن أبي أنس أنه قاس ستارة منها فكانت ثلاثة أذرع في ذراع — وهذا المقاس هو المرسوم.\n' +
      'موضع حجرة عائشة من السجل (z≈٨). ترتيب بقية الحجرات واحدة واحدة استنتاجي.',
  });
  notes.push({
    x: L + DEPTH / 2,
    z: az,
    r: 1.9,
    title: 'من داخل الحجرة',
    src: 'الحسن البصري؛ داود بن قيس؛ سعوديبيديا؛ طبقات ابن سعد (guidetosirah.com) — والأثاث من مقال الرياض 271554 (مصدر ثانوي)',
    text:
      'الجدران لبن، والسقف جريد النخل مطروح بالطين. قال الحسن البصري: «كنتُ أدخل بيوت أزواج النبي ﷺ في خلافة عثمان فأتناول سقفها بيدي».\n' +
      'وقال داود بن قيس: «وأظنّ سُمكه بين الثمان والسبع» (أذرع) — فالروايتان في الارتفاع متعارضتان؛ رسمتُه ٢٫١٥ م (استنتاجي) وفي السجل ارتفاع حجرة عائشة مترين.\n' +
      'مساحة حجرة عائشة في العمارة القائمة ١٧٫٧٥ م²، وأضلاعها ٥٫٢٤ و٣٫٥ م؛ والمرسوم هنا أصغر لأن التفاصيل الداخلية غير موثقة.\n' +
      'الحصير وسرير الجريد المضفور بالليف ووسادة الجلد المحشوة بالليف: وصفها وارد في مقال ثانوي، وموضعها داخل الحجرة استنتاجي.',
  });
  notes.push({
    x: 0,
    z: -W + 1.6,
    r: 4.5,
    title: 'الصُّفة',
    src: 'وفاء الوفا ج٢ ص٤٧–٤٨',
    text: '«الصفة ظلة في مؤخر مسجد النبي ﷺ يأوي إليها المساكين». ثبت الموضع، أما الأبعاد المرسومة فاستنتاجية.',
  });
  notes.push({
    x: 0,
    z: W - 6,
    r: 5,
    title: 'العريش وجذوع النخل',
    src: 'وفاء الوفا ج١ ص٢٥٦ وص٢٦١',
    text:
      'بُني المسجد بلبن على أساس حجارة، وسقفه جريد على جذوع نخل، وأرضه مدكوكة. القبلة هنا جنوبًا بعد التحويل، وتحتها ظلة العريش.\n' +
      'الأبعاد المأخوذة ٦٣ × ٥٤⅔ ذراعًا بذراع ٠٫٤٧١٩ م؛ أما عمق الظلة وتباعد الجذوع فاستنتاجي.',
  });
  notes.push({
    x: -L - 1,
    z: -1.3,
    r: 3,
    title: 'باب عاتكة (غربًا)',
    src: 'مواضع الأبواب كما في masjid1.ts / السجل',
    text: 'للمسجد أبواب في الغرب والشمال والشرق (من جهة الحجرات)، وسُدّ الباب الجنوبي بعد تحويل القبلة. عرض الفتحة ١٫٦ م تقدير.',
  });

  // ===== مشاهد حيّة (أشخاص بلا وجوه؛ والنبي ﷺ لا يُصوَّر) =====
  const groups = new Map<string, Part[]>();
  const spawn = (id: string, x: number, z: number, rot: number, i: number, load: boolean) => {
    if (!SHOW_FIGURES) return;
    const m = man(`anim_${id}`, x, z, rot, i, load);
    prims.push(...m.prims);
    groups.set(id, m.parts);
  };
  const move = (out: { id: string; x: number; z: number }[], id: string, x: number, z: number) => {
    for (const q of groups.get(id) ?? []) out.push({ id: q.id, x: x + q.dx, z: z + q.dz });
  };
  // ١) حَمَلة اللبن إلى المسجد: كومة غرب الباب، والموضع داخل الصحن
  const PILE = -L - 6;
  const SITE = -L + 7;
  const NB = 6;
  // لا أشكال بشرية في المشي حتى تُبنى أجسامًا تُقرأ ناسًا: المخروط على الرمل أسوأ من شارع فاضي
  for (let k = 0; k < 6; k++) spawn(`b${k}`, -L - 6, -1.3, 0, k + 2, true);
  // كومة لبن مبنية على الأرض عند موضع البناء — لا لبن معلّق في الهواء
  for (let k = 0; k < 9; k++) {
    const row = Math.floor(k / 3);
    const col = k % 3;
    prims.push({
      id: `brickpile_${k}`,
      kind: 'box',
      x: SITE + (col - 1) * 0.5,
      z: 0.9 + row * 0.24,
      w: 0.46,
      d: 0.23,
      h: 0.11,
      y: row === 0 ? 0 : 0.11,
      color: [190, 168, 132],
      flat: true,
    });
  }
  // ٢) سوق: روّاد يتنقلون بين البضائع
  const MC = { x: -L - 16, z: -W - 16 };
  const NS = 5;
  for (let k = 0; k < NS; k++) spawn(`s${k}`, MC.x, MC.z, 0, k + 7, false);

  const animate = (t: number) => {
    const out: { id: string; x: number; z: number }[] = [];
    for (let k = 0; k < NB; k++) {
      const off = (k % 3 - 1) * 0.5;
      const z = -1.3 + off;
      const per = 20;
      const u = ((t + k * 3.3) % per) / per;
      let x: number;
      if (u < 0.45) x = PILE + (SITE - PILE) * (u / 0.45);
      else if (u < 0.55) x = SITE;
      else x = SITE + (PILE - SITE) * ((u - 0.55) / 0.45);
      move(out, `b${k}`, x, z);
    }
    for (let k = 0; k < NS; k++) {
      const x = MC.x + 7 * Math.cos(0.11 * t + k * 1.3);
      const z = MC.z + 6 * Math.sin(0.08 * t + k * 2.1);
      move(out, `s${k}`, x, z);
    }
    return out;
  };
  notes.push({
    x: -L - 2,
    z: -1.3,
    r: 11,
    title: 'بناء المسجد: الصحابة يحملون اللبن',
    src: 'صحيح البخاري ٤٤٧ (أبو سعيد الخدري) و٤٤٦ (ابن عمر) — كما في dorar.net وhadeethenc.com',
    text:
      '«كنا نحمل لبنةً لبنةً وعمّارٌ لبنتين لبنتين» — فرآه النبي ﷺ فجعل ينفض عنه التراب.\n' +
      'وعن ابن عمر: كان المسجد على عهد النبي ﷺ «مبنيًّا باللبن، وسقفه الجريد، وعُمُدُه خشب النخل».\n' +
      'المرسوم: ستة أشخاص بلا وجوه يحملون اللبن (أحدهم بلبنتين). النبي ﷺ لا يُصوَّر. موضع الكومة ومسار الحمل استنتاجي.',
  });
  notes.push({
    x: MC.x,
    z: MC.z,
    r: 13,
    title: 'السوق',
    src: 'ابن شبّة عبر مقال صحيفة المدينة (al-madina.com/article/275298)',
    text:
      'روى ابن شبة أن النبي ﷺ قال عن موضع سوق المدينة: «هذا سوقكم، فلا يُنقَص منه ولا يُضرَبنّ عليه خراج».\n' +
      'الموضع التاريخي للسوق في الجزء الجنوبي من المدينة (المناخة)؛ فهذا السوق الصغير قرب المسجد تمثيل استنتاجي، وحركة الناس وبضائعهم غير موثقة بالتفصيل.',
  });

  // نفس خامات المشهد العلوي وإضاءته: الصور المصوّرة الحقيقية وخريطة البيئة HDR،
  // وإلا رسم المشي نسخة باهتة من نفس المكان.
  notes.push({
    x: MC.x,
    z: MC.z,
    r: 30,
    title: 'اللباس والآطام',
    src: 'رياض الصالحين (كتاب اللباس: أبو داود والترمذي عن أم سلمة؛ مسلم عن جابر وعمرو بن حريث)؛ mawdoo3.com؛ islamweb (الحِبَرة والبياض)؛ ابن عمر في نهي النبي ﷺ عن هدم آطام المدينة (al-jazirah.com)',
    text:
      'القميص «كان أحبّ الثياب إلى رسول الله ﷺ»، ومعه الإزار والرداء، والعمامة وقد أرخى طرفيها بين كتفيه؛ والغالب البياض مع بُرود خضراء وحمراء مذكورة في الأحاديث.\n' +
      'الآطام: حصون ودور حجرية مربعة ذات طبقات، «زينة» للمدينة ونهى النبي ﷺ عن هدمها؛ المرسوم خمسة منها على أطراف العمران.\n' +
      'ألوان الثياب الفردية وعدد الآطام وأماكنها وارتفاعاتها استنتاجي، والوجوه بلا ملامح.',
  });

  // مواضع النماذج الحقيقية إن وُضعت في public/models (راجع README هناك)
  const props: WalkWorld['props'] = [];
  prims
    .filter((q) => /^lp_\d+_trunk_0$/.test(String(q.id)) || /^camel_\d+_body$/.test(String(q.id)))
    .forEach((q) => {
      const { x, z } = q as { x: number; z: number };
      props.push(String(q.id).startsWith('camel') ? { url: '/models/camel.glb', x, z, rot: 0 } : { url: '/models/palm.glb', x, z });
    });

  return {
    props,
    animate,
    prims,
    labels,
    notes,
    start: { x: 0.5, z: -W + 6, yaw: Math.PI },
    mountOpts: {
      props,
      pbr: true,
      env: '/tex/env.hdr',
      light: { exposure: 1.05, hemi: 0.95, sun: 2.2, sunPos: [-46, 54, 58] },
      air: { fogNear: 22, fogFar: 260, fogColor: 0xd9d0bd, horizon: 0.78, dust: 520, overlay: false },
    },
  };
}

/** داخل إحدى الحجرات (مسقوفة) — لخفض الريح وكتم الخطوات */
export function isIndoor(x: number, z: number): boolean {
  if (x < L || x > L + DEPTH) return false;
  const startZ = -W + 1.8;
  for (let i = 0; i < 9; i++) if (Math.abs(z - (startZ + i * 3.9)) < WIDTH / 2) return true;
  return false;
}

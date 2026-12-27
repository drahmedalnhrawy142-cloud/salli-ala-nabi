// مشهد الهجرة — الأساس: ليل، طين دافي، فوانيس هي مصدر الدفء الوحيد، حيطان مايلة وزوايا مكسورة.
// الألوان مقاسة من إطارات المرجع (كليب «الهجرة النبوية Video360 VR»):
// سما #152342 · طين #61393a (في نور الفانوس #d77e75) · أرض #5e2e22.
// أشكال آدمية بعيدة في الشارع (حركة وحياة) — من غير وشوش خالص، ولا شخصية معروفة، ولا النبي ﷺ ولا صحابته.

import type { Label, Prim } from '../scene3d/renderer';
import type { WalkNote } from '../scene3d/WalkTour';

export const NIGHT = {
  sky: [0x15, 0x23, 0x42] as [number, number, number], // #152342
  mud: [0x61, 0x39, 0x3a] as [number, number, number], // #61393a
  mudLit: [0xd7, 0x7e, 0x75] as [number, number, number], // #d77e75
  ground: [0x5a, 0x36, 0x2c] as [number, number, number], // #5e2e22 (مغمّق ومقلّل التشبع)
  lantern: [0xff, 0xcf, 0x8a] as [number, number, number],
};

const MUD = [0x6a, 0x50, 0x50] as [number, number, number]; // أفتح من #61393a عشان بعد إضاءة الليل يوصلها
const GROUND = [0x58, 0x35, 0x2b] as [number, number, number];
const LANTERN = NIGHT.lantern;
const WOOD = [0x4a, 0x2f, 0x22] as [number, number, number];

export type WalkWorld = {
  prims: Prim[];
  labels: Label[];
  notes: WalkNote[];
  start: { x: number; z: number; yaw: number };
  mountOpts: Record<string, unknown>;
  animate: (t: number) => { id: string; x: number; z: number }[];
};

/** حيطة طينية مايلة: تتقطّع لطبقات كل واحدة مزحوفة شوية ناحية الميل (1-3°). */
function leanWall(
  id: string,
  from: [number, number],
  to: [number, number],
  h: number,
  thick: number,
  leanDeg: number,
  out: Prim[],
) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  const ang = (Math.atan2(dz, dx) * 180) / Math.PI;
  const layers = 4;
  const step = (Math.tan((leanDeg * Math.PI) / 180) * h) / layers;
  const nx = -dz / len;
  const nz = dx / len;
  for (let i = 0; i < layers; i++) {
    const off = step * i;
    // فرق بسيط في الدرجة بين الطبقات: خطوط المدماك وتباين رأسي خفيف من غير أي خامة
    const k = 1 + (i % 2 === 0 ? 0.12 : -0.11) + (i === layers - 1 ? 0.05 : 0);
    const tint = [
      Math.min(255, Math.round(MUD[0] * k)),
      Math.min(255, Math.round(MUD[1] * k)),
      Math.min(255, Math.round(MUD[2] * k)),
    ] as [number, number, number];
    out.push({
      id: `${id}_L${i}`,
      kind: 'box',
      x: (from[0] + to[0]) / 2 + nx * off,
      z: (from[1] + to[1]) / 2 + nz * off,
      w: len,
      d: thick,
      h: h / layers,
      y: (h / layers) * i,
      rot: -ang,
      color: tint,
      flat: true,
      rough: 0.98,
    });
    // خط المداميك: شريحة غامقة رقيقة بين كل طبقة والتانية
    if (i > 0) {
      out.push({
        id: `${id}_J${i}`,
        kind: 'box',
        x: (from[0] + to[0]) / 2 + nx * off,
        z: (from[1] + to[1]) / 2 + nz * off,
        w: len,
        d: thick + 0.03,
        h: 0.035,
        y: (h / layers) * i - 0.017,
        rot: -ang,
        color: [Math.round(MUD[0] * 0.55), Math.round(MUD[1] * 0.55), Math.round(MUD[2] * 0.55)],
        flat: true,
        rough: 1,
      });
    }
  }
}

/** فانوس: جسم منوّر + نقطة ضوء دافية. */
function lantern(id: string, x: number, z: number, out: Prim[], lights: { x: number; z: number; y: number; intensity: number; distance: number; color: number }[], y = 1.95) {
  out.push({ id: `${id}_arm`, kind: 'box', x, z: z + 0.16, w: 0.07, d: 0.34, h: 0.06, y: y + 0.3, color: [0x2a, 0x1c, 0x16], flat: true });
  out.push({ id: `${id}_b`, kind: 'box', x, z, w: 0.22, d: 0.22, h: 0.3, y, color: LANTERN, flat: true, glow: 2.2 });
  out.push({ id: `${id}_cap`, kind: 'box', x, z, w: 0.3, d: 0.3, h: 0.06, y: y + 0.3, color: [0x2a, 0x1c, 0x16], flat: true });
  lights.push({ x, z, y: y + 0.1, intensity: 9, distance: 12, color: 0xffc9a6 });
}

export function buildWalkWorld(): WalkWorld {
  const prims: Prim[] = [];
  const lights: { x: number; z: number; y: number; intensity: number; distance: number; color: number }[] = [];

  // الأرض: رمل دافي، خشونة عالية عشان ما تلمعش زي البلاط
  prims.push({ id: 'ground', kind: 'box', x: 0, z: 0, w: 46, d: 46, h: 0.2, y: 0.02, color: GROUND, flat: true, rough: 0.99 });
  // الأرض مش مستوية ولا لون واحد: بقع طين، خطوط عجل، حصى صغير، وظل ملازق للحيطان
  const patch: [number, number, number, number, number][] = [
    [0.9, -3.2, 3.4, 2.2, 0x4e2a1e],
    [-1.4, -0.6, 2.6, 1.8, 0x422219],
    [1.6, 2.2, 2.2, 1.4, 0x53301f],
    [-0.6, 4.6, 3.0, 1.6, 0x472518],
    [0.4, -6.4, 4.0, 1.8, 0x4b2919],
    [-2.0, -8.0, 2.4, 1.4, 0x402116],
  ];
  patch.forEach(([x, z, w, d, c], i) =>
    prims.push({ id: `gp_${i}`, kind: 'box', x, z, w, d, h: 0.015, y: 0.125, color: [(c >> 16) & 255, (c >> 8) & 255, c & 255], flat: true, rough: 1, rot: i * 11 }),
  );
  // خطين عجل في نص الشارع
  prims.push({ id: 'rut1', kind: 'box', x: 0.55, z: -1.0, w: 0.16, d: 13.0, h: 0.012, y: 0.128, color: [0x46, 0x24, 0x18], flat: true, rough: 1, rot: 1.5 });
  prims.push({ id: 'rut2', kind: 'box', x: 1.15, z: -1.0, w: 0.14, d: 13.0, h: 0.012, y: 0.128, color: [0x46, 0x24, 0x18], flat: true, rough: 1, rot: 1.5 });
  // حصى
  for (let i = 0; i < 26; i++) {
    const a = (i * 2.399) % (Math.PI * 2);
    const rr = 1.2 + ((i * 7) % 9) * 0.55;
    prims.push({ id: `st_${i}`, kind: 'box', x: Math.cos(a) * rr, z: Math.sin(a) * rr - 1.5, w: 0.1 + (i % 3) * 0.05, d: 0.09 + (i % 4) * 0.04, h: 0.05, y: 0.125, color: [0x3a, 0x22, 0x18], flat: true, rough: 1, rot: i * 17 });
  }

  // الشارع: حيطان على الجنبين بزوايا مكسورة (مش 90°) وميل 1.5-2.5°
  // الجنب الغربي: ثلاث قطع بزوايا مختلفة، عشان الشارع ما يبقاش خط مستقيم
  leanWall('w1', [-2.6, -9.0], [-2.8, -3.4], 2.45, 0.55, 2.4, prims);
  leanWall('w2', [-2.8, -3.4], [-3.7, 1.2], 2.4, 0.55, 1.8, prims);
  leanWall('w3', [-3.7, 1.2], [-3.5, 7.0], 2.5, 0.55, 2.1, prims);
  // الجنب الشرقي: قطعتين، والزاوية بينهم 112° مش 90°
  leanWall('e1', [2.7, -8.6], [3.2, -2.6], 2.35, 0.5, 1.6, prims);
  leanWall('e2', [3.2, -2.6], [4.5, 2.4], 2.45, 0.5, 2.6, prims);
  leanWall('e3', [4.5, 2.4], [4.2, 8.2], 2.4, 0.5, 1.9, prims);

  // بيت على الجنب الشرقي: بلوك طين وباب خشبي مفتوح بنور من جوّه
  // مداميك طوب على واجهة بيت الدورين (النموذج خامته ناعمة زي الجبس) — شرائح رقيقة بارزة
  for (let i = 1; i <= 9; i++) {
    prims.push({
      id: `course_${i}`,
      kind: 'box',
      x: 3.36,
      z: 7.4,
      w: 0.1,
      d: 2.55,
      h: 0.055,
      y: 0.28 + i * 0.5,
      color: i % 2 === 0 ? [0x4c, 0x2e, 0x24] : [0x59, 0x38, 0x2b],
      flat: true,
      rot: -80,
    });
  }
  // البيوت بقت موديلات GLB حقيقية (شوف props تحت): دورين ٥.٤م ودور واحد ٣.٤م على scale 0.65
  lights.push({ x: 3.4, z: 4.6, y: 1.5, intensity: 3.5, distance: 6, color: 0xffa860 });

  // فوانيس على الحيطة: مصدر الدفء الوحيد
  lantern('lan1', -1.85, -2.6, prims, lights);
  lantern('lan2', 2.45, 0.2, prims, lights);
  lantern('lan3', -2.95, 4.6, prims, lights);

  // ── أشكال آدمية في الشارع: حركة وحياة، من غير وشوش خالص ──
  // بلبس تقليدي (أثواب وأردية) وألوان ترابية، أحجام مختلفة، ماشية في اتجاهين.
  // الرأس كتلة واحدة بلا أي ملامح، والمسافة تخلي الشكل silhouette مش وش.
  const figs: { x: number; z0: number; dir: number; speed: number; s: number; robe: [number, number, number] }[] = [
    { x: -1.05, z0: -3.5, dir: 1, speed: 0.28, s: 0.97, robe: [0xa8, 0x95, 0x79] },
    { x: 1.2, z0: -0.6, dir: 1, speed: 0.32, s: 1.0, robe: [0x45, 0x2f, 0x24] },
    { x: 0.2, z0: 1.9, dir: -1, speed: 0.24, s: 0.92, robe: [0x62, 0x36, 0x2d] },
    { x: -1.7, z0: 4.4, dir: 1, speed: 0.2, s: 0.86, robe: [0x7a, 0x5c, 0x42] },
    { x: 1.9, z0: 6.2, dir: -1, speed: 0.22, s: 0.82, robe: [0x4c, 0x3a, 0x2f] },
    { x: 0.9, z0: 7.4, dir: 1, speed: 0.18, s: 0.78, robe: [0x8c, 0x76, 0x5c] },
    { x: -0.85, z0: -2.3, dir: 1, speed: 0, s: 1.0, robe: [0x9a, 0x86, 0x6c] },
  ];
  // شكل آدمي من بدائيات: رجلين منفصلتين، توب بيتسع من تحت، كتف أعرض من الوسط،
  // دراعين مجسمين بره الجسم، وراس بغطا مستدير — بلا أي ملامح وش.
  const SKIN: [number, number, number] = [0xa2, 0x7e, 0x5e];
  const FIG_PARTS = ['leg0', 'leg1', 'tunic', 'sh', 'arm0', 'arm1', 'neck', 'head', 'wrap', 'drape'] as const;
  const figIds = (i: number) => FIG_PARTS.map((k) => `fig${i}_${k}`);
  figs.forEach((f, i) => {
    const u = f.s; // 1.0 = 1.70 م
    const c = f.robe;
    const X = f.x, Z = f.z0;
    const push = (k: string, o: Record<string, unknown>) => prims.push({ id: `fig${i}_${k}`, flat: true, rough: 1, color: c, ...o } as Prim);
    // رجلين: كل واحدة مجسم لوحده بفرجة ٩ سم
    push('leg0', { kind: 'cyl', x: X - 0.085 * u, z: Z, r: 0.058 * u, h: 0.72 * u, y: 0.04, color: c });
    push('leg1', { kind: 'cyl', x: X + 0.085 * u, z: Z, r: 0.058 * u, h: 0.72 * u, y: 0.04, color: c });
    // توب بيتسع من تحت (مخروط قاعدته تحت) ويضيق عند الوسط
    push('tunic', { kind: 'cone', x: X, z: Z, r: 0.26 * u, h: 0.64 * u, y: 0.62, seg: 12 });
    // كتف أعرض من الوسط
    push('sh', { kind: 'box', x: X, z: Z, w: 0.42 * u, d: 0.17 * u, h: 0.1 * u, y: 1.22 * u });
    // دراعين بره الجسم بانحناء بسيط (فوق لتحت مع ميل للقدّام)
    push('arm0', { kind: 'cyl', x: X - 0.235 * u, z: Z + 0.02, r: 0.048 * u, h: 0.48 * u, y: 0.78 * u, color: c });
    push('arm1', { kind: 'cyl', x: X + 0.235 * u, z: Z - 0.02, r: 0.048 * u, h: 0.48 * u, y: 0.78 * u, color: c });
    // رقبة قصيرة، وراس مستدير بغطا (عمامة + طرف شال من ورا)
    push('neck', { kind: 'cyl', x: X, z: Z, r: 0.045 * u, h: 0.07 * u, y: 1.32 * u, color: SKIN });
    push('head', { kind: 'cyl', x: X, z: Z, r: 0.088 * u, h: 0.2 * u, y: 1.38 * u, seg: 12, color: SKIN });
    push('wrap', { kind: 'cyl', x: X, z: Z, r: 0.098 * u, h: 0.1 * u, y: 1.5 * u, seg: 12, color: c });
    push('drape', { kind: 'box', x: X, z: Z - 0.075 * u, w: 0.17 * u, d: 0.05 * u, h: 0.22 * u, y: 1.34 * u, color: c });
  });

  // عتبات وأحجار عند الأرض: تكسر الخط المستقيم للحيطة
  prims.push({ id: 'plinth_w', kind: 'box', x: -3.0, z: -1.0, w: 0.75, d: 12.0, h: 0.24, y: 0.2, color: [0x4d, 0x2e, 0x2b], flat: true });
  prims.push({ id: 'plinth_e', kind: 'box', x: 3.4, z: -1.0, w: 0.7, d: 11.5, h: 0.22, y: 0.2, color: [0x4d, 0x2e, 0x2b], flat: true });


  // ── جوّه البيت: الغرفة اللي المشي يبدأ منها، والباب على الشارع ──
  const RX0 = -2.2, RX1 = 2.6, RZ0 = 8.0, RZ1 = 13.0, RH = 2.55;
  // جدران الغرفة الأربعة (الغربي والشرقي والجنوبي)، والشمالي فيه فتحة الباب
  prims.push({ id: 'room_w', kind: 'box', x: RX0, z: (RZ0 + RZ1) / 2, w: 0.45, d: RZ1 - RZ0, h: RH, color: MUD, flat: true, rough: 0.98 });
  prims.push({ id: 'room_e', kind: 'box', x: RX1, z: (RZ0 + RZ1) / 2, w: 0.45, d: RZ1 - RZ0, h: RH, color: MUD, flat: true, rough: 0.98 });
  prims.push({ id: 'room_s', kind: 'box', x: (RX0 + RX1) / 2, z: RZ1, w: RX1 - RX0, d: 0.45, h: RH, color: MUD, flat: true, rough: 0.98 });
  // الشمالي: قطعتين وسيب فتحة باب 1.15 م
  prims.push({ id: 'room_n1', kind: 'box', x: RX0 + 0.9, z: RZ0, w: 1.8, d: 0.4, h: RH, color: MUD, flat: true, rough: 0.98 });
  prims.push({ id: 'room_n2', kind: 'box', x: RX1 - 0.75, z: RZ0, w: 1.5, d: 0.4, h: RH, color: MUD, flat: true, rough: 0.98 });
  // سقف على شكل قبو ضحل: 3 شرائح بزوايا مختلفة
  prims.push({ id: 'roof_a', kind: 'box', x: RX0 + 1.2, z: (RZ0 + RZ1) / 2, w: 2.4, d: RZ1 - RZ0, h: 0.18, y: RH - 0.05, color: [0x4e, 0x3a, 0x3a], flat: true, rot: 0 });
  prims.push({ id: 'roof_b', kind: 'box', x: 0.2, z: (RZ0 + RZ1) / 2, w: 2.6, d: RZ1 - RZ0, h: 0.2, y: RH + 0.05, color: [0x55, 0x3f, 0x3f], flat: true });
  prims.push({ id: 'roof_c', kind: 'box', x: RX1 - 1.0, z: (RZ0 + RZ1) / 2, w: 2.2, d: RZ1 - RZ0, h: 0.18, y: RH - 0.05, color: [0x4e, 0x3a, 0x3a], flat: true });
  // سجاد شرقي على الأرض

  // دكة وبطانية زرقا

  prims.push({ id: 'blanket', kind: 'box', x: RX0 + 1.45, z: 12.0, w: 0.8, d: 0.78, h: 0.12, y: 0.455, color: [0x6b, 0x43, 0x2c], flat: true, rough: 1 });
  // جرار فخار

  // نار/فانوس جوّه البيت: مصدر الدفء الوحيد جوه
  prims.push({ id: 'hearth', kind: 'box', x: RX1 - 1.3, z: 9.2, w: 0.5, d: 0.5, h: 0.28, y: 0.24, color: [0x33, 0x22, 0x1a], flat: true });
  prims.push({ id: 'hearth_fire', kind: 'box', x: RX1 - 1.3, z: 9.2, w: 0.22, d: 0.22, h: 0.16, y: 0.5, color: [0xff, 0xb0, 0x8a], flat: true, glow: 2.4 });
  lights.push({ x: RX1 - 1.3, z: 9.2, y: 0.75, intensity: 8, distance: 9, color: 0xffc2a4 });
  // نور عند الباب من جوّه: الباب لازم يبان منوّر من الشارع
  lights.push({ x: 0.35, z: 8.7, y: 1.0, intensity: 13, distance: 5, color: 0xffb877 });


  // ── إطار الباب الخشبي: عمودين وعتبة ──
  prims.push({ id: 'door_post_w', kind: 'box', x: -0.42, z: 8.0, w: 0.14, d: 0.5, h: 2.15, color: [0x3f, 0x2a, 0x1e], flat: true });
  prims.push({ id: 'door_post_e', kind: 'box', x: 1.12, z: 8.0, w: 0.14, d: 0.5, h: 2.15, color: [0x3f, 0x2a, 0x1e], flat: true });
  prims.push({ id: 'door_lintel', kind: 'box', x: 0.35, z: 8.0, w: 1.68, d: 0.52, h: 0.18, y: 2.15, color: [0x36, 0x24, 0x1a], flat: true });

  // ── الفناء: حوش صغير بعد الباب، سوره بزوايا مكسورة، وفيه نخلة وجرار ──
  leanWall('y1', [-3.4, 7.6], [-3.9, 2.6], 2.2, 0.45, 1.7, prims);
  leanWall('y2', [-3.9, 2.6], [-0.6, 1.4], 2.15, 0.45, 2.3, prims);
  leanWall('y3', [1.4, 1.6], [4.8, 2.2], 2.2, 0.45, 1.5, prims);
  // النخلة بقت موديل حقيقي (GLB) في الشارع — شوف props تحت


  // عارضة الساقية: ١٤ قطعة مربعة المقطع متراكبة على خط ميل واحد (البدائيات بتلف حول y بس)
  {
    const A = { x: -2.97, z: 3.19, y: 0.58 };
    const B = { x: -1.31, z: 3.93, y: 1.79 };
    const N = 44;
    const rotDeg = (Math.atan2(B.z - A.z, B.x - A.x) * 180) / Math.PI;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N;
      prims.push({
        id: `shaduf_beam${i}`,
        kind: 'box',
        x: A.x + (B.x - A.x) * t,
        z: A.z + (B.z - A.z) * t,
        w: 0.075,
        d: 0.12,
        h: 0.13,
        y: A.y + (B.y - A.y) * t - 0.06,
        rot: rotDeg,
        color: WOOD,
        flat: true,
        rough: 0.95,
      });
    }
  }

  // ── الكهف: كتلة صخرية غرب البلد، التجويف جوّاها، ومدخل واحد على الغرب ──
  // شرط ثابت: مفيش أي شكل ممكن يتلخبط مع إنسان — صخور عريضة أقصر من عرضها، رمل، عتمة.
  // الصخر كله شبكة صخور صغيرة متراكمة مش بلوكات كبيرة: عشان ما يبانش أوضة.
  const CX = -16.0, CZ = 2.0;
  const ROCK = [0x9a, 0x78, 0x56] as [number, number, number];
  // تبديد ثابت (مش عشوائي) عشان الكادر يبقى زي ما هو كل مرة
  const jit = (n: number) => {
    const s = Math.sin(n * 12.9898) * 43758.5453;
    return s - Math.floor(s);
  };
  const rockTint = (k: number) =>
    [
      Math.min(255, Math.round(ROCK[0] * k)),
      Math.min(255, Math.round(ROCK[1] * k)),
      Math.min(255, Math.round(ROCK[2] * k)),
    ] as [number, number, number];
  // الصخرة مش صندوق: مضلّع ٥-٧ أضلاع برؤوس مش متساوية، مرفوع لارتفاع h
  let rc = 0;
  const rock = (id: string, x: number, z: number, w: number, d: number, h: number, y: number, rot: number, k: number) => {
    const n0 = ++rc;
    const sides = 5 + Math.floor(jit(n0 * 3.7) * 3);
    const a0 = (rot * Math.PI) / 180;
    const pts: [number, number][] = [];
    for (let i = 0; i < sides; i++) {
      const a = a0 + (i / sides) * Math.PI * 2;
      const rr = 0.7 + jit(n0 * 11.3 + i) * 0.55;
      pts.push([x + Math.cos(a) * (w / 2) * rr, z + Math.sin(a) * (d / 2) * rr]);
    }
    prims.push({ id, kind: 'prism', pts, h, y, color: rockTint(k), flat: true, rough: 1, pbr: 'earth', tile: 1.2 });
  };

  // صحرا مفتوحة ورا المدخل: الأرض الأساسية بتخلص عند -23، فبنمدّها لغرب
  prims.push({ id: 'desert_w', kind: 'box', x: -44, z: 0, w: 46, d: 90, h: 0.14, y: -0.02, color: [0x45, 0x29, 0x20], flat: true, rough: 1 });

  // أرض التجويف: رمل أغمق من الشارع، مش مستوية
  prims.push({ id: 'cave_floor', kind: 'box', x: CX, z: CZ, w: 6.6, d: 6.0, h: 0.14, y: 0.07, color: [0x4a, 0x3b, 0x2e], flat: true, rough: 1 });
  for (let i = 0; i < 4; i++) {
    prims.push({
      id: `cave_gp_${i}`,
      kind: 'box',
      x: CX + (jit(i + 1) - 0.5) * 4.6,
      z: CZ + (jit(i + 11) - 0.5) * 4.2,
      w: 0.55 + jit(i + 21) * 1.5,
      d: 0.45 + jit(i + 31) * 1.2,
      h: 0.012,
      y: 0.142,
      rot: jit(i + 41) * 60,
      color: [0x43, 0x35, 0x29],
      flat: true,
      rough: 1,
    });
  }

  // ── حيطة الكهف من كتل صخرية كبيرة غير منتظمة (مش كومة مكعبات) ──
  // كل كتلة مضلّع ٧-١٠ أضلاع بنصف قطر متغيّر لكل رأس، بارتفاع كامل، فوشوشها بزوايا مختلفة
  // والنور بيقع عليها بتفاوت، والفراغات بينها بتفضل عتمة.
  const slab = (id: string, cx: number, cz: number, rx: number, rz: number, h: number, y: number, k: number, seed: number) => {
    const sides = 7 + Math.floor(jit(seed + 0.7) * 4);
    const pts: [number, number][] = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + (jit(seed + i) - 0.5) * 0.4;
      const rr = 0.62 + jit(seed + i + 40) * 0.62;
      pts.push([cx + Math.cos(a) * rx * rr, cz + Math.sin(a) * rz * rr]);
    }
    prims.push({ id, kind: 'prism', pts, h, y, color: rockTint(k), flat: true, rough: 1, pbr: 'earth', tile: 1.2 });
  };

  // الحيطة الشمالية (z-) والجنوبية (z+): ٣ كتل كبيرة لكل حيطة، متداخلة وبأعماق مختلفة
  for (const sgn of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const n = i * 37 + (sgn > 0 ? 211 : 0);
      slab(
        `cv_side${sgn > 0 ? 'p' : 'n'}${i}`,
        CX - 2.2 + i * 2.3 + (jit(n + 1) - 0.5) * 0.7,
        CZ + sgn * (2.35 + jit(n + 2) * 0.5),
        1.5 + jit(n + 3) * 0.5,
        1.1 + jit(n + 4) * 0.5,
        3.3 + jit(n + 5) * 0.6,
        -0.05,
        0.5 + jit(n + 6) * 0.45,
        n,
      );
    }
  }
  // الحيطة اللي ورا (شرق): كتلتين كبيرتين
  for (let i = 0; i < 2; i++) {
    const n = i * 53 + 401;
    slab(
      `cv_back${i}`,
      CX + 2.9 + jit(n + 1) * 0.4,
      CZ - 1.3 + i * 2.6,
      1.5 + jit(n + 2) * 0.4,
      1.8 + jit(n + 3) * 0.4,
      3.4 + jit(n + 4) * 0.5,
      -0.05,
      0.48 + jit(n + 5) * 0.4,
      n,
    );
  }
  // حيطة المدخل (غرب): كتلتين على الجنبين، والفتحة بينهم ~١.٩م
  for (const sgn of [-1, 1]) {
    const n = sgn > 0 ? 601 : 653;
    slab(
      `cv_front${sgn > 0 ? 'p' : 'n'}`,
      CX - 2.9 + jit(n + 1) * 0.3,
      CZ + sgn * (2.05 + jit(n + 2) * 0.3),
      1.2 + jit(n + 3) * 0.4,
      1.05 + jit(n + 4) * 0.35,
      3.2 + jit(n + 5) * 0.5,
      -0.05,
      0.5 + jit(n + 6) * 0.4,
      n,
    );
  }
  // العتبة: كتلة واحدة كبيرة غير منتظمة بتعدّي فوق الفتحة (تحتها ٢.٣م خلوص)
  slab('cv_head', CX - 3.0, CZ, 1.3, 2.5, 1.3, 2.3, 0.5, 707);
  // صخور تحت وش العتبة: تكسر الخط الأفقي والشريط المنوّر
  for (let i = 0; i < 5; i++) {
    const n = i * 73 + 2201;
    rock(
      `cv_under${i}`,
      CX - 3.1 - jit(n + 1) * 0.6,
      CZ + (jit(n + 2) - 0.5) * 3.2,
      0.5 + jit(n + 3) * 0.5,
      0.45 + jit(n + 4) * 0.45,
      0.3 + jit(n + 5) * 0.35,
      2.12 + jit(n + 6) * 0.16,
      jit(n + 7) * 180,
      0.45 + jit(n + 8) * 0.4,
    );
  }
  // تكسير حرف الفتحة: صخور صغيرة ناتية على الجناب وعلى العتبة — عشان الفتحة ما تبقاش مستطيل
  for (let i = 0; i < 16; i++) {
    const n = i * 29 + 907;
    const sgn = i % 2 === 0 ? -1 : 1;
    // مرتّبة على طول الحرف الرأسي من الأرض للسقف بمسافات مش متساوية
    const h = 0.18 + Math.floor(i / 2) * 0.26 + jit(n + 9) * 0.12;
    rock(
      `cave_lip${i}`,
      CX - 2.25 - jit(n + 1) * 1.1,
      CZ + sgn * (0.88 + jit(n + 2) * 0.42),
      0.26 + jit(n + 3) * 0.55,
      0.24 + jit(n + 4) * 0.5,
      0.18 + jit(n + 5) * 0.26,
      h,
      (jit(n + 7) - 0.5) * 70,
      0.55 + jit(n + 8) * 0.35,
    );
  }
  // صخور معلّقة تحت العتبة: تكسر سطحها المستوي وتعمل ظل متكسّر
  for (let i = 0; i < 8; i++) {
    const n = i * 53 + 1301;
    rock(
      `cave_hang${i}`,
      CX - 2.8 - jit(n + 1) * 0.5,
      CZ + (jit(n + 2) - 0.5) * 3.0,
      0.55 + jit(n + 3) * 0.6,
      0.45 + jit(n + 4) * 0.5,
      0.3 + jit(n + 5) * 0.4,
      1.99 + jit(n + 6) * 0.22,
      jit(n + 7) * 160,
      0.34 + jit(n + 8) * 0.22,
    );
  }
  // ركام برّه المدخل
  for (let i = 0; i < 8; i++) {
    const n = i * 13;
    rock(
      `cave_t${i}`,
      CX - 5.4 - jit(n + 1) * 2.8,
      CZ - 2.6 + i * 0.8 + jit(n + 3) * 0.6,
      0.7 + jit(n + 5) * 0.8,
      0.8 + jit(n + 7) * 0.7,
      0.34 + jit(n + 9) * 0.3,
      0.17 + jit(n + 11) * 0.1,
      jit(n + 13) * 180,
      0.66 + jit(n + 15) * 0.3,
    );
  }
  // حصى وصخور صغيرة على أرض التجويف — مضلّعة وواقفة، مش بلاطات
  for (let i = 0; i < 12; i++) {
    const n = i * 41 + 1701;
    rock(
      `cave_st_${i}`,
      CX + (jit(n + 1) - 0.5) * 4.8,
      CZ + (jit(n + 2) - 0.5) * 4.2,
      0.34 + jit(n + 3) * 0.5,
      0.3 + jit(n + 4) * 0.45,
      0.09 + jit(n + 5) * 0.12,
      0.13,
      jit(n + 6) * 180,
      0.5 + jit(n + 7) * 0.45,
    );
  }
  // سقف التجويف: كتل عريضة متراكبة على أعماق مختلفة — مش شريط مستوي
  for (let i = 0; i < 6; i++) {
    const n = i * 61 + 3301;
    slab(
      `cv_ceil${i}`,
      CX - 0.6 + (jit(n + 1) - 0.5) * 3.6,
      CZ + (jit(n + 2) - 0.5) * 3.4,
      1.3 + jit(n + 3) * 0.9,
      1.1 + jit(n + 4) * 0.8,
      0.45 + jit(n + 5) * 0.5,
      2.55 + jit(n + 6) * 0.55,
      0.34 + jit(n + 7) * 0.3,
      n,
    );
  }
  // النور كله جاي من برّه المدخل: بارد، ومنخفض، عشان يبان على الأرض ويضيع في السقف
  lights.push({ x: CX - 8.0, z: CZ + 0.3, y: 1.7, intensity: 11, distance: 22, color: 0xd6c8b0 });
  lights.push({ x: CX - 2.4, z: CZ, y: 1.8, intensity: 3.4, distance: 10, color: 0xc9b394 });
  // انعكاس خفيف جوّه التجويف عشان خامة الصخر تبان — مش مصدر نور حقيقي
  lights.push({ x: CX + 1.4, z: CZ + 0.3, y: 1.1, intensity: 1.5, distance: 6.5, color: 0xbdac93 });

  // سرير أرضي بسيط: دكة طين وحصير ومخدّة قماش — بدل موديل السرير اللي كان بيبان بمرتبة مودرن
  prims.push({ id: 'bed_base', kind: 'box', x: -1.3, z: 12.0, w: 1.9, d: 0.92, h: 0.3, y: 0.15, color: [0x6b, 0x4a, 0x36], flat: true, rough: 1 });
  prims.push({ id: 'bed_mat', kind: 'box', x: -1.3, z: 12.0, w: 1.72, d: 0.78, h: 0.07, y: 0.33, color: [0x8a, 0x6a, 0x4a], flat: true, rough: 1 });
  prims.push({ id: 'bed_pillow', kind: 'box', x: -1.95, z: 12.0, w: 0.42, d: 0.34, h: 0.13, y: 0.46, rot: 6, color: [0x8d, 0x76, 0x58], flat: true, rough: 1 });

  const notes: WalkNote[] = [
    {
      x: 0,
      z: 2.5,
      r: 8,
      title: 'كريديت النماذج (CC BY 4.0)',
      text:
        'Date Palm and Camel models by Polyfork (polyfork.dev), CC BY 4.0\n' +
        'Mud-Brick House Module by Polyfork (polyfork.dev/asset/mud-brick-house-module-970250), CC BY 4.0\n' +
        'Shaduf Well-Sweep by Polyfork (polyfork.dev/asset/shaduf-well-sweep-ff1813), CC BY 4.0\n' +
        'Clay Storage Pot by Polyfork (polyfork.dev/asset/clay-storage-pot-626452), CC BY 4.0\n' +
        'Layered Leaf Sleeping Cot by Polyfork (polyfork.dev/asset/layered-leaf-sleeping-cot-7ddad4), CC BY 4.0\n' +
        'Firewood Stack by Polyfork (polyfork.dev/asset/firewood-stack-810f49), CC BY 4.0\n' +
        'Canvas Ridge Tent by Polyfork (polyfork.dev/asset/canvas-ridge-tent-f0df0d), CC BY 4.0\n' +
        'Oil-Lamp Stand by Polyfork (polyfork.dev/asset/oil-lamp-stand-737e86), CC BY 4.0\n' +
        'Clay Wine Jar by Polyfork (polyfork.dev/asset/clay-wine-jar-8eea26), CC BY 4.0\n' +
        'Clay Wine Jug by Polyfork (polyfork.dev/asset/clay-wine-jug-b4ebd3), CC BY 4.0\n' +
        'Water Trough by Polyfork (polyfork.dev/asset/water-trough-318ee1), CC BY 4.0\n' +
        'Mud-Brick Bread Oven by Polyfork (polyfork.dev/asset/mud-brick-bread-oven-c8e06b), CC BY 4.0\n' +
        'Wool Rug by Polyfork (polyfork.dev/asset/wool-rug-ab2bd1), CC BY 4.0 (ألوانها متغيّرة: مكان الأبيض والرمادي)\n' +
        'Woven Storage Basket by Polyfork (polyfork.dev/asset/woven-storage-basket-983d80), CC BY 4.0\n' +
        'Hemp Grain Sack by Polyfork (polyfork.dev/asset/hemp-grain-sack-f91edc), CC BY 4.0\n' +
        'Waterskin by Polyfork (polyfork.dev/asset/waterskin-e2a8a2), CC BY 4.0\n' +
        'Saddle Quern Food Mill by Polyfork (polyfork.dev/asset/saddle-quern-food-mill-8e3657), CC BY 4.0 (حجرها متغيّر اللون: مكان الأخضر الفيروزي)',
      src: 'ترخيص CC BY 4.0 بيلزم بالأسطر دي زي ما هي.',
    },
    {
      x: 0,
      z: -2,
      r: 4,
      title: 'الطين والليل',
      text:
        'الطين #61393a، وفي نور الفانوس يوصل #d77e75؛ السما #152342؛ الأرض #5e2e22. الحيطان مايلة 1.6-2.6° والزوايا مكسورة (مش 90°).',
      src: 'ألوان مقاسة من إطارات كليب «الهجرة النبوية Video360 VR» (Clear Pictures) — قياس على الصورة، مش تقدير بالعين.',
    },
  ];

  return {
    animate: (t: number) => {
      const out: { id: string; x: number; z: number }[] = [];
      figs.forEach((f, i) => {
        const L = 14;
        const z = ((((f.z0 + f.dir * f.speed * t + 7) % L) + L) % L) - 7;
        figIds(i).forEach((id) => out.push({ id, x: f.x, z }));
      });
      return out;
    },
    prims,
    labels: [],
    notes,
    // الزائر بيبدأ في الشارع بره البيت وبيبص على الباب، وبعدين يخش — مش بيبدأ جوّه
    start: { x: 0.9, z: -5.5, yaw: Math.atan2(0.35 - 0.9, -5.5 - 8.0) },
    mountOpts: {
      pbr: true,
      groundSand: false,
      light: {
        exposure: 1.05,
        hemi: 0.55,
        sun: 0.10,
        sunPos: [-18, 42, 26],
        sunColor: 0x9fb4d8,
        hemiSky: 0x2a3350,
        hemiGround: 0x3a2018,
        lanterns: lights,
      },
      props: [
        // بيوت الطين: دورين ٥.٤م على شرق الشارع، دور واحد ٣.٤م على غربه
        { url: '/models/house-2storey.glb', x: 3.4, z: 7.4, rot: -80, scale: 0.65, tint: 0x7d5f45 },
        { url: '/models/house-1storey.glb', x: -3.9, z: 9.6, rot: 96, scale: 0.65, tint: 0x7d5f45 },
        // بئر الساقية جوّه الفناء (كان في الشارع وكان بيبان كعمود غامق)
        { url: '/models/well-shaduf.glb', x: -2.5, z: 3.4, rot: -24, scale: 0.42 },
        // عارضة خشب بديلة لذراع الساقية: مقطع ١٢×١٢ سم مايلة زي الشادوف الحقيقي، من فوهة البئر لفوق.
        // الذراع اللي جوه الموديل رفيع جدًا وبيبان في الليل كسلك، والعارضة دي بتغطيه (مش بتكبّر الأصل).
        // الفناء: خيمة، تنور، رحى، حوض، جرار، شوال، سلة، قربة، حطب، سراج
        { url: '/models/tent.glb', x: -1.0, z: 6.6, rot: 8, scale: 0.65 },
        { url: '/models/oven.glb', x: 1.7, z: 3.8, rot: 0, scale: 1.0 },
        { url: '/models/quern.glb', x: -1.6, z: 3.6, rot: 24, scale: 1.0 },
        { url: '/models/trough.glb', x: 1.5, z: 6.6, rot: 90, scale: 1.0 },
        { url: '/models/jars-three.glb', x: -2.9, z: 4.6, rot: 0, scale: 1.0 },
        { url: '/models/sack.glb', x: -1.5, z: 2.9, rot: 12, scale: 1.0 },
        { url: '/models/basket.glb', x: -2.9, z: 5.5, rot: 0, scale: 1.0 },
        { url: '/models/waterskin.glb', x: -2.9, z: 6.2, rot: 0, scale: 1.0 },
        { url: '/models/firewood.glb', x: 2.15, z: 9.15, rot: 20, scale: 0.55 },
        { url: '/models/lamp-stand.glb', x: -0.6, z: 7.3, rot: 0, scale: 0.75 },
        // جوّه البيت: سجادة، سرير، جرار
        { url: '/models/rug.glb', x: 0.2, z: 10.6, rot: 0, scale: 0.8, tint: 0xb08a5e },
        
        { url: '/models/jars-three.glb', x: 2.0, z: 12.3, rot: 30, scale: 0.9 },
        // زير وشوال جنب رجل الدكة: يعمّروا نص الكادر ويخلّوا الأوضة مسكونة
        { url: '/models/jar-zeer.glb', x: -0.05, z: 12.15, rot: 20, scale: 0.8 },
        { url: '/models/sack.glb', x: 0.55, z: 12.45, rot: -18, scale: 0.8 },
        // نخلة بلدي حقيقية في الشارع، أنيميشن «tick» هوا خفيف — أعلى من البيت (٧.١م مقابل ٢.٧م)
        { url: '/models/palm-date-dactylifera.glb', x: -1.9, z: 6.6, rot: 24, scale: 0.58, anim: 'tick', animSpeed: 0.5 },
        // جمل عربي بره بعيد في الشارع، بيمشي (Walk)
        // الجمل متوقف لحد ما نحل إزاحة الميش عن نقطة الأصل (أنيميشن Walk فيه ٢٦ مسار إزاحة)
        { url: '/models/camel-dromedary.glb', x: 0.9, z: 3.4, rot: 100, scale: 0.74, anim: 'Walk', animSpeed: 0.9 },
      ],
      air: {
        fogNear: 9,
        fogFar: 78,
        fogColor: 0x1b2740,
        horizon: 0.5,
        dust: 140,
        overlay: false,
        skyTop: 0x003c7d,
        skyBot: 0x004589,
        haze: 0x003061,
      },
    },
  };
}

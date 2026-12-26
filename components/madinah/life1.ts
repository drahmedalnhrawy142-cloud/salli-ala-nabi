// أناس وآطام المدينة في السنة الأولى. الوجوه بلا ملامح، والنبي ﷺ لا يُصوَّر.
// اللباس مأخوذ من الوارد في كتب السنة: القميص (أحب الثياب إليه ﷺ — أبو داود والترمذي)،
// الإزار والرداء، والعمامة وذؤابتها بين الكتفين (مسلم)، وغلبة البياض مع ألوان أخرى (برد أخضر/أحمر).
// الأحجام والتفاصيل التشكيلية استنتاجية.

import type { Prim } from '../scene3d/renderer';

type RGB = [number, number, number];
export type Part = { id: string; dx: number; dz: number };

const CLOTH: RGB[] = [
  [236, 228, 208], [226, 216, 192], [214, 204, 180], [232, 222, 200], [206, 198, 176],
  [140, 160, 120], // أخضر مخفّف (بُرد أخضر)
  [176, 112, 84], // أحمر ترابي (بُرد أحمر)
];
const SKIN: RGB[] = [[150, 112, 84], [132, 98, 72], [160, 124, 94], [120, 88, 64]];

/** رجل بلا ملامح: قميص وإزار ورداء وعمامة. rot بالدرجات (اتجاه النظر). */
export function man(id: string, x: number, z: number, rot: number, i: number, load = false): { prims: Prim[]; parts: Part[] } {
  const a = (rot * Math.PI) / 180;
  const fx = Math.cos(a);
  const fz = Math.sin(a);
  const px = -fz;
  const pz = fx;
  const H = 1.62 + ((i * 29) % 9) / 100;
  const cloth = CLOTH[i % 5 === 4 && i % 3 === 0 ? 5 + (i % 2) : i % 5];
  const t = (k: number): RGB => [cloth[0] + k, cloth[1] + k, cloth[2] + k];
  const skin = SKIN[i % SKIN.length];
  const rida: RGB = i % 3 === 0 ? [196, 178, 146] : i % 3 === 1 ? t(-24) : [120, 100, 78];
  const P: { n: string; p: Omit<Prim, 'id'>; dx: number; dz: number }[] = [];
  const add = (n: string, dx: number, dz: number, p: Omit<Prim, 'id'>) => P.push({ n, p, dx, dz });
  // الإزار: ثلاث حلقات تضيق نحو الخصر (يقرأ قماشًا ملفوفًا لا مخروطًا)
  add('iz0', 0, 0, { kind: 'cyl', x, z, r: 0.27, h: 0.34, y: 0.05, seg: 10, color: t(-6) });
  add('iz1', 0, 0, { kind: 'cyl', x, z, r: 0.25, h: 0.34, y: 0.39, seg: 10, color: t(0) });
  add('iz2', 0, 0, { kind: 'cyl', x, z, r: 0.225, h: 0.3, y: 0.73, seg: 10, color: t(4) });
  // القميص: جذع بكمّين إلى الرسغ
  add('qamis', 0, 0, { kind: 'box', x, z, w: 0.4, d: 0.25, h: 0.58, y: 0.98, rot, color: t(8) });
  add('arm_l', px * 0.25, pz * 0.25, { kind: 'box', x: x + px * 0.25, z: z + pz * 0.25, w: 0.09, d: 0.1, h: 0.62, y: 0.9, rot, color: t(-2) });
  add('arm_r', -px * 0.25, -pz * 0.25, { kind: 'box', x: x - px * 0.25, z: z - pz * 0.25, w: 0.09, d: 0.1, h: 0.62, y: 0.9, rot, color: t(-2) });
  // الرداء: قماش على الكتفين يتدلّى للخلف
  add('rida', -fx * 0.04, -fz * 0.04, { kind: 'box', x: x - fx * 0.04, z: z - fz * 0.04, w: 0.5, d: 0.3, h: 0.46, y: 1.06, rot, color: rida });
  // رأس وعنق بلا ملامح
  add('neck', 0, 0, { kind: 'cyl', x, z, r: 0.055, h: 0.08, y: 1.55, seg: 6, color: skin });
  add('head', 0, 0, { kind: 'cyl', x, z, r: 0.095, h: 0.2, y: 1.6, seg: 8, color: skin, flat: true });
  // عمامة ملفوفة + ذؤابة بين الكتفين
  add('imama', 0, 0, { kind: 'cyl', x, z, r: 0.125, h: 0.1, y: 1.74, seg: 10, color: i % 4 === 3 ? [58, 52, 48] : [240, 234, 218] });
  if (i % 2 === 0) {
    add('tail', -fx * 0.12, -fz * 0.12, { kind: 'box', x: x - fx * 0.12, z: z - fz * 0.12, w: 0.07, d: 0.04, h: 0.36, y: 1.38, rot, color: i % 4 === 3 ? [58, 52, 48] : [236, 230, 214] });
  }
  // نعلان
  add('shoe_l', px * 0.1 + fx * 0.06, pz * 0.1 + fz * 0.06, { kind: 'box', x: x + px * 0.1 + fx * 0.06, z: z + pz * 0.1 + fz * 0.06, w: 0.1, d: 0.26, h: 0.05, rot, color: [86, 64, 44], flat: true });
  add('shoe_r', -px * 0.1 + fx * 0.06, -pz * 0.1 + fz * 0.06, { kind: 'box', x: x - px * 0.1 + fx * 0.06, z: z - pz * 0.1 + fz * 0.06, w: 0.1, d: 0.26, h: 0.05, rot, color: [86, 64, 44], flat: true });
  if (load) add('load', fx * 0.28, fz * 0.28, { kind: 'box', x: x + fx * 0.28, z: z + fz * 0.28, w: 0.34, d: 0.2, h: 0.12, y: 1.0, rot, color: [190, 166, 128], flat: true });
  void H;
  return {
    prims: P.map(({ n, p }) => ({ id: `${id}_${n}`, ...p }) as Prim),
    parts: P.map(({ n, dx, dz }) => ({ id: `${id}_${n}`, dx, dz })),
  };
}

/** أُطُم: حصن/دار حجرية مربعة ذات طبقات (من الآطام التي نهى النبي ﷺ عن هدمها). */
export function atam(id: string, x: number, z: number, w: number, tiers = 3): Prim[] {
  const out: Prim[] = [];
  const stone: RGB = [170, 156, 130];
  let y = 0;
  let cw = w;
  for (let k = 0; k < tiers; k++) {
    const h = k === 0 ? 3.6 : 2.6;
    out.push({ id: `${id}_t${k}`, kind: 'box', x, z, w: cw, d: cw, h, y, color: [stone[0] - k * 6, stone[1] - k * 6, stone[2] - k * 5], tex: 'plaster' });
    // شرفة صغيرة داكنة (نافذة) على كل وجه
    const wy = y + h * 0.58;
    for (const [dx, dz, ww, dd] of [
      [0, -cw / 2 - 0.02, 0.5, 0.06],
      [0, cw / 2 + 0.02, 0.5, 0.06],
      [-cw / 2 - 0.02, 0, 0.06, 0.5],
      [cw / 2 + 0.02, 0, 0.06, 0.5],
    ] as [number, number, number, number][]) {
      if (k === 0 && dz > 0) continue;
      out.push({ id: `${id}_w${k}_${dx.toFixed(1)}_${dz.toFixed(1)}`, kind: 'box', x: x + dx, z: z + dz, w: ww, d: dd, h: 0.7, y: wy, color: [44, 34, 26], flat: true });
    }
    y += h;
    cw *= 0.88;
  }
  // سترة السطح
  out.push({ id: `${id}_cap`, kind: 'box', x, z, w: cw / 0.88 + 0.2, d: cw / 0.88 + 0.2, h: 0.3, y, color: [150, 136, 112], tex: 'plaster' });
  // باب
  out.push({ id: `${id}_door`, kind: 'box', x, z: z + w / 2 + 0.03, w: 1.0, d: 0.08, h: 1.8, color: [52, 40, 30], flat: true });
  return out;
}

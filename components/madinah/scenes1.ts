// تفاصيل أزقّة المدينة المأخوذة من الفيديو المرجعي «أنا المدينة»: سياج جذوع نخل مرصوصة،
// حجارة مركومة عند الأسوار، سلالم خشب على الجدران، جِمال قرب البيوت، جرار فخار وجذوع سقف.
// المصدر هنا بصري (الفيديو المرجعي) لا نصّي؛ والمواضع والأعداد استنتاجية.

import type { Prim } from '../scene3d/renderer';
import { palm } from './masjid1';

type Box = { x: number; z: number; w: number; d: number };

/** سياج من جذوع نخل رأسية متراصّة مع عارضة علوية. axis: 'x' يمتدّ على x. */
export function palisade(id: string, x: number, z: number, len: number, axis: 'x' | 'z', h = 1.45): Prim[] {
  const out: Prim[] = [];
  const n = Math.max(2, Math.round(len / 0.16));
  for (let i = 0; i < n; i++) {
    const t = (i / (n - 1) - 0.5) * len;
    const jitter = (((i * 53) % 7) - 3) * 0.03;
    out.push({
      id: `${id}_p${i}`,
      kind: 'cyl',
      x: axis === 'x' ? x + t : x,
      z: axis === 'z' ? z + t : z,
      r: 0.055,
      h: h + jitter,
      seg: 6,
      color: i % 3 === 0 ? [96, 76, 54] : [116, 92, 66],
      tex: 'trunk',
    });
  }
  out.push({ id: `${id}_rail`, kind: 'box', x, z, w: axis === 'x' ? len + 0.1 : 0.07, d: axis === 'z' ? len + 0.1 : 0.07, h: 0.08, y: h * 0.62, color: [84, 64, 44], tex: 'trunk' });
  return out;
}

/** ركام حجارة عند أسفل سور: صخور رمادية صغيرة. */
export function rubble(id: string, x: number, z: number, n = 6): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < n; i++) {
    const s = 0.28 + ((i * 37) % 5) * 0.1;
    out.push({
      id: `${id}_r${i}`,
      kind: 'box',
      x: x + (((i * 61) % 9) - 4) * 0.16,
      z: z + (((i * 29) % 7) - 3) * 0.15,
      w: s,
      d: s * 0.8,
      h: s * 0.7,
      rot: (i * 47) % 90,
      color: [122 + ((i * 13) % 20), 114 + ((i * 11) % 18), 100 + ((i * 7) % 14)],
      tex: 'plaster',
    });
  }
  return out;
}

/** سلّم خشبي مسنود إلى جدار وجهه +z أو -z أو ±x. */
export function ladder(id: string, x: number, z: number, h: number, face: 'e' | 'w' | 's' | 'n'): Prim[] {
  const out: Prim[] = [];
  const along = face === 'e' || face === 'w' ? 'z' : 'x';
  const rail = (sx: number, k: string) => {
    out.push({ id: `${id}_${k}`, kind: 'box', x: along === 'z' ? x : x + sx, z: along === 'z' ? z + sx : z, w: 0.05, d: 0.05, h, color: [92, 70, 46], tex: 'trunk' });
  };
  rail(-0.22, 'l');
  rail(0.22, 'r');
  const rungs = Math.floor(h / 0.32);
  for (let i = 1; i < rungs; i++) {
    out.push({ id: `${id}_s${i}`, kind: 'box', x, z, w: along === 'z' ? 0.05 : 0.46, d: along === 'z' ? 0.46 : 0.05, h: 0.04, y: i * 0.32, color: [104, 80, 54], tex: 'trunk' });
  }
  return out;
}

/** جمل واقف من مجسّمات بسيطة (جسم، سنام، عنق، رأس، أربع قوائم). rot بالدرجات. */
export function camel(id: string, x: number, z: number, rot: number): Prim[] {
  const a = (rot * Math.PI) / 180;
  const fx = Math.cos(a);
  const fz = Math.sin(a);
  const px = -fz;
  const pz = fx;
  const hide: [number, number, number] = [188, 150, 100];
  const dark: [number, number, number] = [160, 124, 82];
  const at = (f: number, s: number) => ({ x: x + fx * f + px * s, z: z + fz * f + pz * s });
  const out: Prim[] = [];
  out.push({ id: `${id}_body`, kind: 'box', ...at(0, 0), w: 1.9, d: 0.7, h: 0.8, y: 0.95, rot, color: hide, flat: true });
  out.push({ id: `${id}_hump`, kind: 'cyl', ...at(-0.1, 0), r: 0.3, h: 0.35, y: 1.7, seg: 8, color: dark, flat: true });
  out.push({ id: `${id}_neck`, kind: 'box', ...at(1.05, 0), w: 0.3, d: 0.26, h: 1.0, y: 1.3, rot, color: hide, flat: true });
  out.push({ id: `${id}_head`, kind: 'box', ...at(1.28, 0), w: 0.46, d: 0.2, h: 0.22, y: 2.18, rot, color: dark, flat: true });
  for (const [f, s, k] of [[0.7, 0.24, 'fl'], [0.7, -0.24, 'fr'], [-0.7, 0.24, 'bl'], [-0.7, -0.24, 'br']] as [number, number, string][]) {
    out.push({ id: `${id}_leg_${k}`, kind: 'box', ...at(f, s), w: 0.13, d: 0.13, h: 0.98, rot, color: dark, flat: true });
  }
  return out;
}

/** جرّة فخار بجانب جدار الحجرة. */
export function jar(id: string, x: number, z: number, r = 0.2): Prim[] {
  return [
    { id: `${id}_belly`, kind: 'cyl', x, z, r, h: 0.34, y: 0, seg: 10, color: [158, 92, 60], flat: true },
    { id: `${id}_neck`, kind: 'cyl', x, z, r: r * 0.55, h: 0.14, y: 0.34, seg: 10, color: [150, 86, 56], flat: true },
  ];
}

/** أحمال السقف: جذوع النخل عارضة تحت سطح الجريد. */
export function beams(id: string, x: number, z: number, wx: number, dz: number, y: number): Prim[] {
  const out: Prim[] = [];
  for (let i = 0; i < 3; i++) {
    out.push({ id: `${id}_b${i}`, kind: 'box', x, z: z + (i - 1) * (dz / 3), w: wx, d: 0.14, h: 0.14, y, color: [102, 80, 56], tex: 'trunk' });
  }
  return out;
}

/** شجيرة خضراء: كتل متداخلة صغيرة بألوان متقاربة. */
export function shrub(id: string, x: number, z: number, k = 0): Prim[] {
  const out: Prim[] = [];
  const n = 4 + (k % 3);
  for (let i = 0; i < n; i++) {
    const a = i * 2.1 + k;
    out.push({
      id: `${id}_s${i}`,
      kind: 'cyl',
      x: x + Math.cos(a) * 0.28,
      z: z + Math.sin(a) * 0.28,
      r: 0.26 + ((i * 7 + k) % 4) * 0.05,
      h: 0.45 + ((i * 5 + k) % 4) * 0.12,
      seg: 7,
      color: [70 + ((i * 9) % 20), 98 + ((i * 11) % 22), 50 + ((i * 7) % 14)],
      flat: true,
    });
  }
  return out;
}

/** سمرة/طلح: جذع رفيع وتاج مسطّح عريض. */
export function acacia(id: string, x: number, z: number, h = 3.2): Prim[] {
  return [
    { id: `${id}_trunk`, kind: 'cyl', x, z, r: 0.13, h, seg: 7, color: [88, 70, 52], tex: 'trunk' },
    { id: `${id}_c0`, kind: 'cyl', x, z, r: 1.7, h: 0.4, y: h - 0.1, seg: 9, color: [86, 104, 60], flat: true },
    { id: `${id}_c1`, kind: 'cyl', x: x + 0.7, z: z - 0.4, r: 1.1, h: 0.35, y: h + 0.25, seg: 8, color: [96, 114, 66], flat: true },
    { id: `${id}_c2`, kind: 'cyl', x: x - 0.8, z: z + 0.5, r: 1.0, h: 0.3, y: h + 0.15, seg: 8, color: [78, 98, 56], flat: true },
  ];
}

/** سياج ألواح سعف مضفورة (أصفر جاف) بين أوتاد. */
export function frondFence(id: string, x: number, z: number, len: number, axis: 'x' | 'z'): Prim[] {
  const out: Prim[] = [];
  const n = Math.max(1, Math.round(len / 1.2));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5 - n / 2) * 1.2;
    out.push({
      id: `${id}_f${i}`,
      kind: 'box',
      x: axis === 'x' ? x + t : x,
      z: axis === 'z' ? z + t : z,
      w: axis === 'x' ? 1.16 : 0.07,
      d: axis === 'z' ? 1.16 : 0.07,
      h: 1.3 + ((i * 3) % 3) * 0.08,
      color: i % 2 ? [186, 166, 92] : [172, 152, 84],
      flat: true,
    });
  }
  for (let i = 0; i <= n; i++) {
    const t = (i - n / 2) * 1.2;
    out.push({ id: `${id}_post${i}`, kind: 'cyl', x: axis === 'x' ? x + t : x, z: axis === 'z' ? z + t : z, r: 0.06, h: 1.5, seg: 6, color: [92, 72, 50], tex: 'trunk' });
  }
  return out;
}

/** باب من ألواح خشب رأسية بعارضتين أفقيتين وإطار داكن، على الوجه الجنوبي لبيت (من لقطات المرجع؛ الموضع استنتاجي). */
export function plankDoor(id: string, x: number, z: number): Prim[] {
  const out: Prim[] = [];
  const W = 0.92;
  const H = 1.9;
  out.push({ id: `${id}_fr`, kind: 'box', x, z: z + 0.02, w: W + 0.22, d: 0.08, h: H + 0.12, color: [58, 44, 32], tex: 'trunk' });
  for (let i = 0; i < 5; i++) {
    out.push({
      id: `${id}_pl${i}`,
      kind: 'box',
      x: x - W / 2 + (i + 0.5) * (W / 5),
      z: z + 0.07,
      w: W / 5 - 0.015,
      d: 0.05,
      h: H - 0.04 + ((i * 3) % 3) * 0.01,
      color: i % 2 ? [128, 98, 64] : [116, 88, 58],
      tex: 'trunk',
    });
  }
  out.push({ id: `${id}_b1`, kind: 'box', x, z: z + 0.11, w: W + 0.06, d: 0.04, h: 0.09, y: 0.38, color: [84, 62, 42], tex: 'trunk' });
  out.push({ id: `${id}_b2`, kind: 'box', x, z: z + 0.11, w: W + 0.06, d: 0.04, h: 0.09, y: 1.4, color: [84, 62, 42], tex: 'trunk' });
  return out;
}

export function lanes(anon: Box[]): Prim[] {
  const out: Prim[] = [];
  const free = (x: number, z: number, r: number) => anon.every((b) => Math.abs(x - b.x) > b.w / 2 + r && Math.abs(z - b.z) > b.d / 2 + r);
  anon.slice(0, 30).forEach((b, i) => {
    if (i % 2 === 1) out.push(...plankDoor(`door_${i}`, b.x + ((i % 3) - 1) * Math.min(0.6, b.w / 4), b.z + b.d / 2));
    if (i % 3 === 0) out.push(...ladder(`lad_${i}`, b.x + b.w / 2 + 0.06, b.z + 0.4, 2.3, 'e'));
    if (i % 2 === 0) {
      const fz = b.z + b.d / 2 + 1.6;
      if (free(b.x, fz, 0.6)) {
        out.push(...palisade(`pal_${i}`, b.x, fz, Math.min(5, b.w + 1.2), 'x'));
        out.push(...rubble(`rub_${i}`, b.x - b.w / 2 - 0.4, fz, 5));
      }
    }
    // خضرة كما في المرجع: شجيرات عند أسفل الجدران، ونخل وسمرة بين البيوت
    for (let k = 0; k < 2; k++) {
      const sx = b.x + (k ? b.w / 2 + 0.7 : -b.w / 2 - 0.7);
      const sz = b.z - b.d / 2 - 0.5 + k * 0.8;
      if (free(sx, sz, 0.5)) out.push(...shrub(`shr_${i}_${k}`, sx, sz, i + k));
    }
    if (i % 4 === 2 && free(b.x + b.w / 2 + 3, b.z - b.d / 2 - 3, 2)) out.push(...palm(`lp_${i}`, b.x + b.w / 2 + 3, b.z - b.d / 2 - 3, 6.2 + (i % 3)));
    if (i % 4 === 0 && free(b.x - b.w / 2 - 3.5, b.z + b.d / 2 + 3, 2.2)) out.push(...acacia(`ac_${i}`, b.x - b.w / 2 - 3.5, b.z + b.d / 2 + 3, 3 + (i % 3) * 0.3));
    if (i % 6 === 1 && free(b.x, b.z - b.d / 2 - 1.8, 0.4)) out.push(...frondFence(`ff_${i}`, b.x, b.z - b.d / 2 - 1.8, Math.min(4.8, b.w + 1), 'x'));
    if (i % 5 === 1) {
      const cx = b.x - b.w / 2 - 2.2;
      const cz = b.z + 0.5;
      if (free(cx, cz, 1.4)) out.push(...camel(`camel_${i}`, cx, cz, (i * 70) % 360));
    }
  });
  return out;
}

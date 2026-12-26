// المسجد النبوي في بنائه الأول: الأرقام من الوثيقة، لا من الذاكرة.
// الطول ٦٣ ذراعًا والعرض ٥٤ وثلثا الذراع، بذراع السمهودي ٠٫٤٧١٩ م ⇒ ٣٠ × ٢٦ م تقريبًا.
// الجدار قبل التسقيف قامة (١٫٨ م)، والعريش سبعة أذرع (٣٫٢ م عند الحافة العليا)،
// وسماكة الجدار ذراع ونصف (٠٫٦٩ م) بِلَبِن ٤٦×٢٣×١١ سم.

import type { Label, Prim } from '../scene3d/renderer';

export const CUBIT = 0.4719;
export const MOSQUE = {
  /** ٦٣ ذراعًا */
  lengthCubits: 63,
  /** ٥٤ وثلثا الذراع */
  widthCubits: 54 + 2 / 3,
  lengthM: 30,
  widthM: 26,
  wallH: 1.8,
  ridgeH: 3.2,
  wallT: 0.69,
  brick: { l: 0.46, w: 0.23, h: 0.11 },
  columns: 0,
};

export const COLORS = {
  mudbrick: [196, 170, 132] as [number, number, number],
  mudbrick2: [186, 158, 120] as [number, number, number],
  trunk: [138, 104, 64] as [number, number, number],
  frond: [150, 134, 88] as [number, number, number],
  clay: [172, 142, 104] as [number, number, number],
  earth: [198, 176, 142] as [number, number, number],
  door: [104, 74, 44] as [number, number, number],
};

/** الأبواب الأربعة: الباب الجنوبي (الخلفي) سُدّ بعد تحويل القبلة، وفُتح شماله باب. */
export type DoorId = 'south' | 'west_atika' | 'east_uthman' | 'north';
export const DOORS: { id: DoorId; side: 'S' | 'W' | 'E' | 'N'; at: number; w: number; blocked: boolean }[] = [
  { id: 'south', side: 'S', at: 0.5, w: 1.6, blocked: true },
  { id: 'west_atika', side: 'W', at: 0.45, w: 1.6, blocked: false },
  { id: 'east_uthman', side: 'E', at: 0.55, w: 1.6, blocked: false },
  { id: 'north', side: 'N', at: 0.5, w: 1.6, blocked: false },
];

export type Masjid1Scene = { prims: Prim[]; labels: Label[]; bounds: { x: number; z: number } };

/**
 * الهيكل وحده: سور قامة على أربعة أطراف، والعريش على الجانب الجنوبي (القبلة الأولى)
 * بجذوع نخل وسقف جريد وعليه طين خفيف. لا قبة ولا مئذنة ولا رخام ولا بلاط.
 */
export function buildMasjid1(): Masjid1Scene {
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const t = MOSQUE.wallT;
  const prims: Prim[] = [];
  const labels: Label[] = [];

  // أرض مدكوكة
  prims.push({ id: 'earth', kind: 'box', x: 0, z: 0, w: MOSQUE.lengthM, d: MOSQUE.widthM, h: 0.04, color: COLORS.earth });

  // الأسوار: أربعة أضلاع بسماكة ذراع ونصف، وكلها قامة
  const wall = (id: string, x: number, z: number, w: number, d: number) =>
    prims.push({ id, kind: 'box', x, z, w, d, h: MOSQUE.wallH, color: COLORS.mudbrick });
  wall('wall_s', 0, W - t / 2, MOSQUE.lengthM, t);
  wall('wall_n', 0, -W + t / 2, MOSQUE.lengthM, t);
  wall('wall_w', -L + t / 2, 0, t, MOSQUE.widthM - 2 * t);
  wall('wall_e', L - t / 2, 0, t, MOSQUE.widthM - 2 * t);

  // العريش: صفوف جذوع نخل على الجانب الجنوبي، وسقف جريد
  const rows = 3;
  const depth = 9; // عمق الظلة بالمتر (استنتاجي)
  for (let r = 0; r < rows; r++) {
    const z = W - t - 1.6 - r * (depth / rows);
    for (let i = 0; i < 7; i++) {
      const x = -L + 2.6 + i * ((MOSQUE.lengthM - 5.2) / 6);
      prims.push({ id: `trunk_${r}_${i}`, kind: 'cyl', x, z, r: 0.18, h: MOSQUE.ridgeH - 0.25, seg: 10, color: COLORS.trunk });
    }
  }
  prims.push({
    id: 'roof_s',
    kind: 'box',
    x: 0,
    z: W - t - 1.6 - depth / 2 + 0.8,
    w: MOSQUE.lengthM - 2 * t,
    d: depth,
    h: 0.18,
    color: COLORS.frond,
  });
  prims.push({
    id: 'roof_clay',
    kind: 'box',
    x: 0,
    z: W - t - 1.6 - depth / 2 + 0.8,
    w: MOSQUE.lengthM - 2 * t - 0.6,
    d: depth - 0.6,
    h: 0.06,
    color: COLORS.clay,
  });

  // الأبواب: فتحة أو جدار مسدود
  for (const d of DOORS) {
    const along = d.side === 'S' || d.side === 'N' ? (d.at - 0.5) * MOSQUE.lengthM : (d.at - 0.5) * MOSQUE.widthM;
    const x = d.side === 'S' || d.side === 'N' ? along : d.side === 'W' ? -L + t / 2 : L - t / 2;
    const z = d.side === 'S' ? W - t / 2 : d.side === 'N' ? -W + t / 2 : along;
    const w = d.side === 'S' || d.side === 'N' ? d.w : t + 0.04;
    const dp = d.side === 'S' || d.side === 'N' ? t + 0.04 : d.w;
    if (d.blocked) {
      // مسدود بلبن: نفس سماكة السور ولون أغمق قليلًا
      prims.push({ id: `door_${d.id}`, kind: 'box', x, z, w, d: dp, h: MOSQUE.wallH, color: COLORS.mudbrick2 });
    } else {
      prims.push({ id: `door_${d.id}`, kind: 'box', x, z, w, d: dp, h: 0.02, color: COLORS.door });
    }
  }

  labels.push({ id: 'masjid', text: 'المسجد', x: 0, y: MOSQUE.wallH + 1, z: 0, strong: true });
  labels.push({ id: 'shelter', text: 'العريش', x: 0, y: MOSQUE.ridgeH + 1, z: W - 6, strong: false });

  return { prims, labels, bounds: { x: L, z: W } };
}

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
  mudbrick: [214, 194, 162] as [number, number, number],
  mudbrick2: [186, 166, 134] as [number, number, number],
  trunk: [158, 142, 116] as [number, number, number],
  frond: [150, 134, 88] as [number, number, number],
  clay: [172, 142, 104] as [number, number, number],
  earth: [206, 186, 152] as [number, number, number],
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
  // أرض الصحن: مادة مسطّحة بلا خامة نقش — خامة الطين الملبَّن كانت تُرجع السطح فاتحًا مهما تغيّر لونه
  // أرض الصحن: نفس خامة الرمل المصوّرة اللي في المشهدين، بلون مدكوك أغمق قليلًا.
  // كانت flat بلون صريح: في المشهد العلوي بتاخد صورة الطين، وفي المشي بتاخد اللون الصريح،
  // فالاتنين ما كانوش بيتفقوا — واللون الصريح كان بيتحرق بالشمس فيبان كريمي.
  prims.push({ id: 'earth', kind: 'box', x: 0, z: 0, w: MOSQUE.lengthM + 8, d: MOSQUE.widthM + 8, h: 0.12, color: [196, 182, 154], pbr: 'earth', tile: 2.6, rough: 1 });
  // بقع أرضية متفاوتة داخل الصحن: الأرض مدكوكة لا مصبوغة
  {
    let seed = 771;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    // اصفرار رملي عند قدم السور حيث يزحف الرمل
    // رمل زاحف عند قدم السور: قطع متفاوتة الارتفاع، ويعلو بعضه على السور
    const drift = (side: 's' | 'n' | 'w' | 'e') => {
      const alongX = side === 's' || side === 'n';
      const len = alongX ? MOSQUE.lengthM - 2 * t : MOSQUE.widthM - 2 * t;
      const segs = 9;
      const sign = side === 's' || side === 'e' ? -1 : 1;
      const fixed = alongX ? W - t : L - t;
      for (let i = 0; i < segs; i++) {
        const u = -len / 2 + (i + 0.5) * (len / segs);
        const h = 0.03 + rnd() * 0.11;
        const d = 0.7 + rnd() * 1.5;
        const tone = 186 + Math.round(rnd() * 26);
        const col: [number, number, number] = [tone, tone - 14, tone - 44];
        const pos = fixed + sign * (t / 2 + d / 2);
        prims.push(
          alongX
            ? { id: `drift_${side}_${i}`, kind: 'box', x: u, z: pos, w: len / segs + 0.3, d, h, color: col, flat: true }
            : { id: `drift_${side}_${i}`, kind: 'box', x: pos, z: u, w: d, d: len / segs + 0.3, h, color: col, flat: true },
        );
      }
      for (let c = 0; c < 2; c++) {
        const u = -len / 2 + rnd() * len;
        const h = 0.28 + rnd() * 0.34;
        const pos = fixed + sign * (t / 2 + 0.13);
        prims.push(
          alongX
            ? { id: `drift_${side}_c${c}`, kind: 'box', x: u, z: pos, w: 1.1 + rnd() * 1.6, d: 0.26, h, color: [188, 170, 138], flat: true }
            : { id: `drift_${side}_c${c}`, kind: 'box', x: pos, z: u, w: 0.26, d: 1.1 + rnd() * 1.6, h, color: [188, 170, 138], flat: true },
        );
      }
    };
    (['s', 'n', 'w', 'e'] as const).forEach(drift);
    // رمل خارجي حول السور: يغطّي حرف أرضية الصحن فما يبانش مستطيل على الرملة
    const apron = (side: 's' | 'n' | 'w' | 'e') => {
      const alongX = side === 's' || side === 'n';
      const len = (alongX ? MOSQUE.lengthM : MOSQUE.widthM) + 10;
      const segs = 14;
      for (let i = 0; i < segs; i++) {
        const u = -len / 2 + (i + 0.5) * (len / segs);
        const h = 0.02 + rnd() * 0.05;
        const d = 1.4 + rnd() * 2.6;
        const tone = 186 + Math.round(rnd() * 18);
        const col: [number, number, number] = [tone, tone - 16, tone - 48];
        const off = (alongX ? W : L) + 0.6 + d / 2;
        const pos = side === 's' || side === 'e' ? off : -off;
        prims.push(
          alongX
            ? { id: `apron_${side}_${i}`, kind: 'box', x: u, z: pos, w: len / segs + 0.6, d, h, color: col, flat: true }
            : { id: `apron_${side}_${i}`, kind: 'box', x: pos, z: u, w: d, d: len / segs + 0.6, h, color: col, flat: true },
        );
      }
    };
    (['s', 'n', 'w', 'e'] as const).forEach(apron);
    // خط نداوة أغمق عند قدم السور من الداخل: الأرض بتفضل رطبة شوية جنب الحيطة
    const damp = (side: 's' | 'n' | 'w' | 'e') => {
      const alongX = side === 's' || side === 'n';
      const len = (alongX ? MOSQUE.lengthM : MOSQUE.widthM) - 2 * t;
      const fixed = alongX ? W - t : L - t;
      const sign = side === 's' || side === 'e' ? -1 : 1;
      const pos = fixed + sign * 0.34;
      prims.push(
        alongX
          ? { id: `damp_${side}`, kind: 'box', x: 0, z: pos, w: len, d: 0.62, h: 0.008, color: [158, 141, 112], flat: true, rough: 1 }
          : { id: `damp_${side}`, kind: 'box', x: pos, z: 0, w: 0.62, d: len, h: 0.008, color: [158, 141, 112], flat: true, rough: 1 },
      );
    };
    (['s', 'n', 'w', 'e'] as const).forEach(damp);
    // بقع مكنوسة/مدعوكة: أفتح أو أغمق شوية من الأرض، بلا حواف حادة
    for (let i = 0; i < 14; i++) {
      const px = (rnd() - 0.5) * (MOSQUE.lengthM - 6);
      const pz = (rnd() - 0.5) * (MOSQUE.widthM - 6);
      const pw = 1.6 + rnd() * 4.2;
      const pd = 1.4 + rnd() * 3.6;
      const tone = 168 + Math.round(rnd() * 34);
      prims.push({ id: `swept_${i}`, kind: 'box', x: px, z: pz, w: pw, d: pd, h: 0.004, color: [tone, tone - 13, tone - 40], flat: true, rough: 1 });
    }
  }

  // الأسوار: أربعة أضلاع بسماكة ذراع ونصف، وكلها قامة
  const wall = (id: string, x: number, z: number, w: number, d: number) => {
    prims.push({ id, kind: 'box', x, z, w, d, h: MOSQUE.wallH, color: COLORS.mudbrick, tex: 'plaster' });
    let sd = 8123 + Math.round(Math.abs(x * 7 + z * 13));
    const r = () => {
      sd = (sd * 1103515245 + 12345) % 2147483648;
      return sd / 2147483648;
    };
    const alongX = w > d;
    const len = alongX ? w : d;
    // سافلة أعرض قليلًا: السور ينحدر إلى قاعدته لا يقف عموديًا
    prims.push(
      alongX
        ? { id: `${id}_base`, kind: 'box', x, z, w: w + 0.02, d: d + 0.16, h: 0.44, color: COLORS.mudbrick, tex: 'plaster' }
        : { id: `${id}_base`, kind: 'box', x, z, w: w + 0.16, d: d + 0.02, h: 0.44, color: COLORS.mudbrick, tex: 'plaster' },
    );
    // انتفاخات في الوجه: تكسر استواء المستوى ببضعة سنتيمترات
    for (let i = 0; i < 4; i++) {
      const u = (r() - 0.5) * len * 0.82;
      const bh = 0.35 + r() * 0.9;
      const by = 0.1 + r() * Math.max(0.05, MOSQUE.wallH - bh - 0.18);
      const bw = 1.1 + r() * 2.2;
      prims.push(
        alongX
          ? { id: `${id}_bulge${i}`, kind: 'box', x: x + u, z, w: bw, d: d + 0.05 + r() * 0.04, h: bh, y: by, color: COLORS.mudbrick2, tex: 'plaster' }
          : { id: `${id}_bulge${i}`, kind: 'box', x, z: z + u, w: w + 0.05 + r() * 0.04, d: bw, h: bh, y: by, color: COLORS.mudbrick2, tex: 'plaster' },
      );
    }
    // مدماك يعلو حرف السور في موضعين، فيتعرّج أعلاه
    for (let i = 0; i < 2; i++) {
      const u = (r() - 0.5) * len * 0.7;
      prims.push(
        alongX
          ? { id: `${id}_cap${i}`, kind: 'box', x: x + u, z, w: 1.4 + r() * 2.4, d: d + 0.02, h: 0.05 + r() * 0.05, y: MOSQUE.wallH - 0.02, color: COLORS.mudbrick, tex: 'plaster' }
          : { id: `${id}_cap${i}`, kind: 'box', x, z: z + u, w: w + 0.02, d: 1.4 + r() * 2.4, h: 0.05 + r() * 0.05, y: MOSQUE.wallH - 0.02, color: COLORS.mudbrick, tex: 'plaster' },
      );
    }
  };
  wall('wall_s', 0, W - t / 2, MOSQUE.lengthM, t);
  wall('wall_n', 0, -W + t / 2, MOSQUE.lengthM, t);
  wall('wall_w', -L + t / 2, 0, t, MOSQUE.widthM - 2 * t);
  wall('wall_e', L - t / 2, 0, t, MOSQUE.widthM - 2 * t);

  // العريش: صفوف جذوع نخل على الجانب الجنوبي، وسقف جريد
  const rows = 3;
  const depth = 9; // عمق الظلة بالمتر (استنتاجي)
  // جذوع نخل (جذع) لا أعمدة مصنوعة: أقطار مختلفة، بعضها أغلظ عند القاعدة، وميل طفيف، وتباعد غير منتظم
  let seed = 4242;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  for (let r = 0; r < rows; r++) {
    const z = W - t - 1.6 - r * (depth / rows);
    let x = -L + 2.4;
    let i = 0;
    while (x < L - 2.4) {
      const rr = 0.15 + rnd() * 0.09;
      const hh = MOSQUE.ridgeH - 0.25 + (rnd() - 0.5) * 0.18;
      const lean = (rnd() - 0.5) * 0.16;
      const base = rnd() < 0.3 ? 0.06 : 0;
      prims.push({ id: `trunk_${r}_${i}`, kind: 'cyl', x, z, r: rr + base, h: hh * 0.35, seg: 12, color: [176, 162, 138], tex: 'trunk' });
      prims.push({ id: `trunk_${r}_${i}_up`, kind: 'cyl', x: x + lean, z, r: rr, h: hh * 0.65, y: hh * 0.35, seg: 12, color: [186, 172, 148], tex: 'trunk' });
      prims.push({ id: `trunk_${r}_${i}_foot`, kind: 'cyl', x, z, r: rr * 1.9 + 0.05, h: 0.02, seg: 10, color: [104, 92, 74], flat: true });
      prims.push({ id: `trunk_${r}_${i}_top`, kind: 'cyl', x: x + lean, z, r: rr * 1.15, h: 0.07, y: hh - 0.09, seg: 10, color: [96, 84, 66], flat: true });
      x += 3.1 + rnd() * 1.1;
      i++;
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
    y: MOSQUE.ridgeH - 0.18,
    color: [170, 150, 102],
    flat: true,
  });
  // عصب الجريد: خطوط عرضية رقيقة على سطح العريش
  for (let i = 0; i < 26; i++) {
    const rx = -L + 1.1 + i * ((MOSQUE.lengthM - 2.2) / 25);
    prims.push({
      id: `rib_${i}`,
      kind: 'box',
      x: rx,
      z: W - t - 1.6 - depth / 2 + 0.8,
      w: 0.13,
      d: depth + 0.16,
      h: 0.07,
      y: MOSQUE.ridgeH - 0.02,
      color: [196, 176, 130],
      flat: true,
    });
  }
  // الوجه السفلي: نفس الجريد مربوطًا، أغمق لأنه في الظل
  prims.push({
    id: 'deck_under',
    kind: 'box',
    x: 0,
    z: W - t - 1.6 - depth / 2 + 0.8,
    w: MOSQUE.lengthM - 2 * t,
    d: depth,
    h: 0.06,
    y: MOSQUE.ridgeH - 0.3,
    color: [112, 94, 62],
    flat: true,
  });
  for (let i = 0; i < 26; i++) {
    const rx = -L + 1.1 + i * ((MOSQUE.lengthM - 2.2) / 25);
    prims.push({
      id: `ribu_${i}`,
      kind: 'box',
      x: rx,
      z: W - t - 1.6 - depth / 2 + 0.8,
      w: 0.11,
      d: depth + 0.1,
      h: 0.06,
      y: MOSQUE.ridgeH - 0.36,
      color: [132, 112, 76],
      flat: true,
    });
  }
  // حافة العريش الأمامية: عارضة تحمل أطراف الجريد
  prims.push({
    id: 'eave',
    kind: 'box',
    x: 0,
    z: W - t - 1.6 + 0.1,
    w: MOSQUE.lengthM - 2 * t,
    d: 0.2,
    h: 0.22,
    y: MOSQUE.ridgeH - 0.24,
    color: [138, 112, 74],
    flat: true,
  });
  prims.push({
    id: 'roof_clay',
    kind: 'box',
    x: 0,
    z: W - t - 1.6 - depth / 2 + 0.8,
    w: MOSQUE.lengthM - 2 * t - 0.6,
    d: depth - 0.6,
    h: 0.06,
    y: MOSQUE.ridgeH - 0.06,
    color: COLORS.clay,
    flat: true,
  });

  // الوجه السفلي جريد: عيدان مركّبة طولًا، مش بلاطة — لأن المشي بيبصّ للسقف من تحته
  {
    let sd2 = 5521;
    const r2 = () => {
      sd2 = (sd2 * 1103515245 + 12345) % 2147483648;
      return sd2 / 2147483648;
    };
    const zc2 = W - t - 1.6 - depth / 2 + 0.8;
    for (let i = 0; i < 52; i++) {
      const x = -L + 0.9 + (i / 51) * (MOSQUE.lengthM - 1.8) + (r2() - 0.5) * 0.16;
      prims.push({
        id: `jareed_under_${i}`,
        kind: 'box',
        x,
        z: zc2 + (r2() - 0.5) * 0.2,
        w: 0.13 + r2() * 0.1,
        d: depth - 0.3 + (r2() - 0.5) * 0.5,
        h: 0.035,
        y: MOSQUE.ridgeH - 0.34,
        rot: (r2() - 0.5) * 1.6,
        color: r2() < 0.4 ? [112, 94, 62] : r2() < 0.7 ? [128, 108, 72] : [142, 120, 82],
        tex: 'trunk',
      });
    }
  }

  // جريد السقف: طبقة سعف مركّبة على العوارض، لها ثخانة وحرف مُشعَّث — لا بلاطة مسطّحة
  {
    let sd = 9137;
    const rr = () => {
      sd = (sd * 1103515245 + 12345) % 2147483648;
      return sd / 2147483648;
    };
    const zc = W - t - 1.6 - depth / 2 + 0.8;
    const N = 54;
    for (let i = 0; i < N; i++) {
      const x = -L + 0.8 + (i / (N - 1)) * (MOSQUE.lengthM - 1.6) + (rr() - 0.5) * 0.22;
      const len = depth + (rr() - 0.5) * 0.9;
      prims.push({
        id: `jareed_${i}`,
        kind: 'box',
        x,
        z: zc + (rr() - 0.5) * 0.3,
        w: 0.16 + rr() * 0.14,
        d: len,
        h: 0.045 + rr() * 0.03,
        y: MOSQUE.ridgeH - 0.03 + rr() * 0.05,
        rot: (rr() - 0.5) * 2.4,
        color: rr() < 0.35 ? [150, 134, 88] : rr() < 0.6 ? [168, 150, 104] : [186, 168, 122],
        tex: 'trunk',
      });
    }
    // سعف متدلّي على الحرف الجنوبي: حرف مُشعَّث لا خط مستقيم
    for (let i = 0; i < 40; i++) {
      const x = -L + 0.6 + (i / 39) * (MOSQUE.lengthM - 1.2);
      prims.push({
        id: `jareed_edge_${i}`,
        kind: 'box',
        x,
        z: W - t - 1.6 + 0.05 + rr() * 0.35,
        w: 0.13 + rr() * 0.1,
        d: 0.5 + rr() * 0.7,
        h: 0.035,
        y: MOSQUE.ridgeH - 0.12 - rr() * 0.1,
        rot: (rr() - 0.5) * 7,
        color: [156, 140, 94],
        flat: true,
      });
    }
  }

  // الأبواب: فتحة أو جدار مسدود
  for (const d of DOORS) {
    const along = d.side === 'S' || d.side === 'N' ? (d.at - 0.5) * MOSQUE.lengthM : (d.at - 0.5) * MOSQUE.widthM;
    const x = d.side === 'S' || d.side === 'N' ? along : d.side === 'W' ? -L + t / 2 : L - t / 2;
    const z = d.side === 'S' ? W - t / 2 : d.side === 'N' ? -W + t / 2 : along;
    const w = d.side === 'S' || d.side === 'N' ? d.w : t + 0.04;
    const dp = d.side === 'S' || d.side === 'N' ? t + 0.04 : d.w;
    if (d.blocked) {
      // مسدود بلبن: نفس سماكة السور ولون أغمق قليلًا
      prims.push({ id: `door_${d.id}`, kind: 'box', x, z, w, d: dp, h: MOSQUE.wallH, color: COLORS.mudbrick2, tex: 'plaster' });
    } else {
      prims.push({ id: `door_${d.id}`, kind: 'box', x, z, w, d: dp, h: 0.02, color: COLORS.door });
    }
  }

  labels.push({ id: 'masjid', text: 'المسجد', x: 0, y: MOSQUE.ridgeH + 0.9, z: 0, strong: true });
  labels.push({ id: 'shelter', text: 'العريش', x: 0, y: MOSQUE.ridgeH + 1, z: W - 6, strong: false });

  return { prims, labels, bounds: { x: L, z: W } };
}

// ===== ما بعد المسجد: الحجرات والدور والنخل والسوق =====
// الاتجاهات: +X شرق، +Z جنوب (فجهة القبلة بعد التحويل هي +Z، والصفة عند −Z).

export type Extra = { prims: Prim[]; labels: Label[] };

/** موضع كاميرا «من برّه»: لا شيء يقف في العدسة. */
export const OUTSIDE_CAM = { x: -18, z: 20 };

/** الحجرات: تسع، على الجانب الشرقي، أبوابها تفتح غربًا داخل المسجد، وعمقها ٢٫٧–٣٫٢ م. */
export function chambers(): Extra {
  const prims: Prim[] = [];
  const labels: Label[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const depth = 2.95; // تقدير: ٦–٧ أذرع
  const height = 2.15; // استنتاجي: سقف يناله الغلام بيده
  const startZ = -W + 1.8;
  const step = 3.9; // استنتاجي: لا مصدر للتباعد
  for (let i = 0; i < 9; i++) {
    const z = startZ + i * step;
    const cx = L + MOSQUE.wallT / 2 + depth / 2;
    prims.push({ id: `chamber_${i}`, kind: 'box', x: cx, z, w: depth, d: 3.4, h: height, color: COLORS.mudbrick2, tex: 'plaster' });
    // سقف جريد
    prims.push({ id: `chamber_${i}_roof`, kind: 'box', x: cx, z, w: depth + 0.4, d: 3.8, h: 0.12, y: height, color: COLORS.frond, flat: true });
    // الباب في الجهة الغربية: فتحة داكنة داخل الجدار
    prims.push({ id: `chamber_${i}_door`, kind: 'box', x: cx - depth / 2 + 0.04, z, w: 0.08, d: 1.1, h: 1.75, color: [46, 36, 26] });
  }
  labels.push({ id: 'chambers', text: 'الحجرات', x: L - 6, y: height + 3.2, z: -W + 7, strong: true });
  return { prims, labels };
}

/** الصفة عند الحارة الشمالية: ظلة وحبل بين ساريتين. */
export function suffa(): Extra {
  const prims: Prim[] = [];
  const labels: Label[] = [];
  const W = MOSQUE.widthM / 2;
  const z = -W + 1.4;
  prims.push({ id: 'suffa_roof', kind: 'box', x: 0, z, w: MOSQUE.lengthM - 3, d: 3.2, h: 0.14, y: 2.4, color: COLORS.frond, flat: true });
  for (let i = -5; i <= 5; i++) {
    const px = i * 2.6;
    if (Math.abs(px) > MOSQUE.lengthM / 2 - 2) continue;
    prims.push({ id: `suffa_post_${i}`, kind: 'cyl', x: px, z, r: 0.15, h: 2.4, seg: 8, color: COLORS.trunk });
  }
  prims.push({ id: 'suffa_rope', kind: 'box', x: 0, z, w: 8, d: 0.04, h: 0.04, y: 1.9, color: [92, 74, 48], flat: true });
  labels.push({ id: 'suffa', text: 'الصفة', x: -6.5, y: 3.7, z: -W + 3.2, strong: true });
  return { prims, labels };
}

/** نخلة: جذع، وتاج سعف عند أعلاه لا عند قدمه. */
function palm(id: string, x: number, z: number, h = 7): Prim[] {
  // جذع مستدقّ بثلاث قطع، كل واحدة أميل قليلًا: نخلة لا وتد
  const lean = ((h * 37) % 7) / 40 - 0.09;
  const out: Prim[] = [];
  // قطر الجذع ٠٫٤٤ م عند القاعدة (نخلة حقيقية)، لا ٠٫٦٨ م: كانت تبدو أضخم من الإنسان
  const segs: [number, number][] = [
    [0, 0.22],
    [h * 0.36, 0.185],
    [h * 0.68, 0.155],
  ];
  segs.forEach(([y0, r0], i) => {
    const dx = lean * (i + 1) * 0.6;
    const dz = lean * (i + 1) * 0.25;
    out.push({ id: `${id}_trunk_${i}`, kind: 'cyl', x: x + dx, z: z + dz, r: r0, h: h * (i === 2 ? 0.34 : 0.36), y: y0, seg: 12, color: i === 0 ? [176, 162, 138] : [186, 172, 148], tex: 'trunk' });
    if (i === 0) out.push({ id: `${id}_foot`, kind: 'cyl', x: x + dx, z: z + dz, r: r0 * 1.8, h: 0.02, y: y0, seg: 10, color: [104, 92, 74], flat: true });
  });
  const tx = x + lean * 1.8;
  const tz = z + lean * 0.75;
  // تاج نخل: سعف طويل رقيق يتوزّع على ارتفاعات مختلفة — يُقرأ نخلة لا صنوبرة
  out.push({ id: `${id}_core`, kind: 'cyl', x: tx, z: tz, r: 0.32, h: 0.55, y: h - 0.75, seg: 8, color: [122, 108, 66], flat: true });
  const n = 18;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + h * 0.37;
    const tier = i % 3;
    const len = 1.75 + (i % 4) * 0.16 - tier * 0.18;
    const lift = h - 0.15 - tier * 0.34;
    // السعفة مش لوح أفقي: ثلاث قطع بتنزل واحدة ورا التانية، فالسعفة بتتقرأ منحنية
    // ومتدلّية زي سعف النخل، مش شرائح خشب ممدودة.
    const segs3 = 3;
    for (let j = 0; j < segs3; j++) {
      const t0 = j / segs3;
      const segLen = len / segs3 + 0.06;
      const dist = 0.18 + t0 * len + segLen / 2;
      const drop = 0.06 + t0 * t0 * 0.95 + j * 0.16;
      const wdt = 0.3 - j * 0.07;
      out.push({
        id: `${id}_frond_${i}_${j}`,
        kind: 'box',
        x: tx + Math.cos(a) * dist,
        z: tz + Math.sin(a) * dist,
        w: segLen,
        d: wdt,
        h: 0.05,
        y: lift - drop,
        rot: (a * 180) / Math.PI,
        color: j === 2 ? [126, 118, 74] : tier === 2 ? [138, 126, 82] : COLORS.frond,
        flat: true,
      });
    }
  }
  // سعف ميّت متدلٍّ على الجذع
  out.push({ id: `${id}_skirt`, kind: 'cone', x: tx, z: tz, r: 0.5, h: 0.85, y: h - 1.6, seg: 8, color: [126, 112, 74], flat: true });
  // سعف ميّت طويل بيدلّى تحت التاج: النخلة الحقيقية مش تاج نضيف زي عمود نور
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.9;
    const len = 1.1 + (i % 3) * 0.22;
    for (let j = 0; j < 2; j++) {
      const dist = 0.35 + (j * len) / 2;
      out.push({
        id: `${id}_dead_${i}_${j}`,
        kind: 'box',
        x: tx + Math.cos(a) * dist,
        z: tz + Math.sin(a) * dist,
        w: len / 2 + 0.08,
        d: 0.16,
        h: 0.045,
        y: h - 0.9 - j * 0.42 - (i % 2) * 0.12,
        rot: (a * 180) / Math.PI,
        color: [132, 116, 78],
        flat: true,
      });
    }
  }
  return out;
}

/** السوق: أرض مفتوحة شمال غرب المسجد، بلا بناء، بحدّ مرسوم في الأرض. */
export function market(): Extra {
  const prims: Prim[] = [];
  const labels: Label[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const cx = -L - 16;
  const cz = -W - 16;
  prims.push({ id: 'market_ground', kind: 'box', x: cx, z: cz, w: 22, d: 20, h: 0.02, color: [206, 184, 148], flat: true });
  // بضائع على الأرض
  const seed = [
    [-6, -4], [-3, 2], [1, -6], [4, 3], [7, -2], [-8, 5], [2, 7], [6, 6],
  ];
  seed.filter(([dx, dz]) => Math.hypot(cx + dx - OUTSIDE_CAM.x, cz + dz - OUTSIDE_CAM.z) > 7).forEach(([dx, dz], i) => {
    prims.push({ id: `goods_${i}`, kind: 'box', x: cx + dx, z: cz + dz, w: 1.1, d: 0.8, h: 0.35, color: i % 2 ? [150, 120, 78] : [122, 96, 62] });
  });
  labels.push({ id: 'market', text: 'سوق المدينة', x: cx, y: 1.2, z: cz, strong: true });
  return { prims, labels };
}

/** ما حول المسجد من نخل مجهول النسبة. */
export function palmsAround(): Prim[] {
  const out: Prim[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const spots: [number, number, number][] = [
    [-L - 12, -W - 13, 7.5], [-L - 11, W + 5, 8], [L + 9, -W - 6, 6.5],
    [L + 14, W - 2, 7], [-6, W + 9, 8], [10, W + 12, 7], [-16, W + 14, 6.5],
    [L + 12, 6, 7.5], [-L - 14, 2, 6.8],
  ];
  spots
    .filter(([x, z]) => Math.hypot(x - OUTSIDE_CAM.x, z - OUTSIDE_CAM.z) > 11)
    .forEach(([x, z, h], i) => out.push(...palm(`palm_${i}`, x, z, h)));
  return out;
}

/**
 * نخل داخل الصحن نفسه: مواضعه استنتاجية (استنتاجي) — السيرة تذكر جذع النخلة داخل المسجد،
 * وما ثبتش مكان كل نخلة. الفايدة إن السعف يدخل أعلى الكادر من جوّه زي الفيديو المرجعي،
 * والمشي مايبقاش سما فاضية. النخل خارج السور زي ما هو في palmsAround.
 */
export function courtPalms(): Prim[] {
  const out: Prim[] = [];
  // صف نخل جوّه الصحن على الحافة الغربية (استنتاجي): مسار المشي بيعدّي تحته،
  // فالسعف بيدخل أعلى الكادر زي الفيديو المرجعي بدل سما فاضية.
  const spots: [number, number, number][] = [
    [-13.0, -6.4, 5.0],
    [-13.6, -1.0, 5.6],
    [-12.8, 4.6, 5.2],
    [-13.2, 9.4, 5.4],
  ];
  spots.forEach(([x, z, h], i) => out.push(...palm(`cpalm_${i}`, x, z, h)));
  return out;
}

/** الدور المجهولة النسبة حول المسجد: كتل طينية بسقوف جريد، موسومة استنتاجي في الملاحظة. */
export function anonHouses(): Prim[] {
  const out: Prim[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  let seed = 20261226;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const clear = (x: number, z: number) =>
    Math.abs(x) < L + 7 && Math.abs(z) < W + 7; // اترك المسجد والحجرات والسوق
  let placed = 0;
  let tries = 0;
  while (placed < 62 && tries < 4000) {
    tries++;
    const a = rnd() * Math.PI * 2;
    const r = 21 + rnd() * rnd() * 26;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (clear(x, z)) continue;
    if (Math.hypot(x - OUTSIDE_CAM.x, z - OUTSIDE_CAM.z) < 10) continue;
    if (x < -L - 4 && z < -W - 4 && Math.abs(x + L + 16) < 13 && Math.abs(z + W + 16) < 12) continue; // السوق
    const w = 3.6 + rnd() * 3.4;
    const d = 3.4 + rnd() * 3.2;
    const h = 2.1 + rnd() * 1.5;
    // طين حجازي: مغرة إلى رمادي-بني. التغيّر في الإضاءة والدفء، لا في درجة اللون.
    const light = 0.82 + rnd() * 0.2; // إضاءة البناء: سقفها منخفض حتى لا تُبيّض الشمس الجدار
    const warm = 0.9 + rnd() * 0.18; // دفء الطين
    const grey = rnd() < 0.28 ? 0.9 : 1; // بعض الدور أرمد
    const tint: [number, number, number] = [
      Math.min(222, Math.round(206 * light * warm * grey)),
      Math.min(204, Math.round(190 * light * (0.96 + (warm - 0.9) * 0.6) * grey)),
      Math.min(174, Math.round(164 * light * (0.9 + (warm - 0.9) * 0.3) * grey)),
    ];
    out.push({ id: `anon_${placed}`, kind: 'box', x, z, w, d, h, color: tint, tex: 'plaster' });
    // باب: فتحة داكنة على أحد الجانبين
    const face = Math.floor(rnd() * 4);
    const dw = 0.95;
    const dx = face === 0 ? -w / 2 - 0.03 : face === 1 ? w / 2 + 0.03 : 0;
    const dz = face === 2 ? -d / 2 - 0.03 : face === 3 ? d / 2 + 0.03 : 0;
    out.push({
      id: `anon_${placed}_door`,
      kind: 'box',
      x: x + dx,
      z: z + dz,
      w: face < 2 ? 0.08 : dw,
      d: face < 2 ? dw : 0.08,
      h: 1.75,
      color: [52, 40, 30],
      flat: true,
    });
    // سترة حول السطح
    for (const [px, pz, pw, pd] of [
      [x, z - d / 2, w + 0.16, 0.18],
      [x, z + d / 2, w + 0.16, 0.18],
      [x - w / 2, z, 0.18, d + 0.16],
      [x + w / 2, z, 0.18, d + 0.16],
    ] as [number, number, number, number][]) {
      out.push({ id: `anon_${placed}_par_${px.toFixed(1)}_${pz.toFixed(1)}`, kind: 'box', x: px, z: pz, w: pw, d: pd, h: 0.34, y: h + 0.08, color: tint, tex: 'plaster' });
    }
    out.push({ id: `anon_${placed}_roof`, kind: 'box', x, z, w: w + 0.22, d: d + 0.22, h: 0.08, y: h, color: [188, 168, 126], tex: 'trunk' });
    placed++;
  }
  return out;
}

/** حدّ السور: كسوة طينية أعلاه وتآكل أسفله. */
export function wallTrim(): Prim[] {
  const out: Prim[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const t = MOSQUE.wallT;
  const top = MOSQUE.wallH;
  const add = (id: string, x: number, z: number, w: number, d: number, y: number, h: number, color: [number, number, number]) =>
    out.push({ id, kind: 'box', x, z, w, d, h, color, y, tex: 'plaster' });
  // كسوة أعلى السور
  add('cope_s', 0, W - t / 2, MOSQUE.lengthM + 0.1, t + 0.14, top, 0.1, [172, 146, 108]);
  add('cope_n', 0, -W + t / 2, MOSQUE.lengthM + 0.1, t + 0.14, top, 0.1, [172, 146, 108]);
  add('cope_w', -L + t / 2, 0, t + 0.14, MOSQUE.widthM, top, 0.1, [172, 146, 108]);
  add('cope_e', L - t / 2, 0, t + 0.14, MOSQUE.widthM, top, 0.1, [172, 146, 108]);
  // تآكل عند القاعدة: رِجل أعرض وأغمق حيث يضرب المطر
  add('base_s', 0, W - t / 2, MOSQUE.lengthM + 0.2, t + 0.2, 0, 0.62, [172, 148, 114]);
  add('base_n', 0, -W + t / 2, MOSQUE.lengthM + 0.2, t + 0.2, 0, 0.62, [172, 148, 114]);
  add('base_w', -L + t / 2, 0, t + 0.2, MOSQUE.widthM + 0.2, 0, 0.62, [172, 148, 114]);
  add('base_e', L - t / 2, 0, t + 0.2, MOSQUE.widthM + 0.2, 0, 0.62, [172, 148, 114]);
  // شطفة دنيا أغمق تحت الرِجل
  add('foot_s', 0, W - t / 2, MOSQUE.lengthM + 0.3, t + 0.3, 0, 0.16, [156, 132, 100]);
  add('foot_n', 0, -W + t / 2, MOSQUE.lengthM + 0.3, t + 0.3, 0, 0.16, [156, 132, 100]);
  add('foot_w', -L + t / 2, 0, t + 0.3, MOSQUE.widthM + 0.3, 0, 0.16, [156, 132, 100]);
  add('foot_e', L - t / 2, 0, t + 0.3, MOSQUE.widthM + 0.3, 0, 0.16, [156, 132, 100]);
  // خط رطوبة وانجراف رمل عند قدم السور من الداخل
  const inner = 0.42;
  add('damp_s', 0, W - t - inner / 2, MOSQUE.lengthM - 2 * t, inner, 0, 0.42, [150, 128, 98]);
  add('damp_n', 0, -W + t + inner / 2, MOSQUE.lengthM - 2 * t, inner, 0, 0.42, [146, 124, 94]);
  add('damp_w', -L + t + inner / 2, 0, inner, MOSQUE.widthM - 2 * t, 0, 0.42, [148, 126, 96]);
  add('damp_e', L - t - inner / 2, 0, inner, MOSQUE.widthM - 2 * t, 0, 0.42, [148, 126, 96]);
  // أركان مشطوفة باليد: أعمدة ركن أسمك قليلًا وأغمق
  for (const [cx, cz] of [[-L, -W], [L, -W], [L, W], [-L, W]] as [number, number][]) {
    add(`pier_${cx}_${cz}`, cx, cz, 1.0, 1.0, 0, MOSQUE.wallH + 0.14, [186, 162, 126]);
  }
  return out;
}

/** أناس على البعد: كتلة وكتف ورأس بلا وجه. الوجوه لا تُقرأ، والنبي ﷺ لا يُصوَّر. */
/**
 * شخص واحد يقرأ إنسانًا على ارتفاع العين: ثوب مخروطي، كتفان، ذراعان، رأس مغطّى.
 * لا وجه: الرأس قماش، واللثام يغطّي أسفل الوجه. النبي ﷺ لا يُصوَّر.
 * rot بالدرجات: ٠ يتّجه نحو +س، وكل الأجزاء تدور معه.
 */
export function figure(id: string, x: number, z: number, rot: number, i: number, h = 1.66, load = false): Prim[] {
  const ROBES: [number, number, number][] = [
    [176, 160, 132], [148, 132, 106], [124, 112, 92], [164, 148, 120], [136, 128, 112], [110, 100, 86],
  ];
  const a = (rot * Math.PI) / 180;
  const fx = Math.cos(a);
  const fz = Math.sin(a);
  const px = -fz;
  const pz = fx;
  const robe = ROBES[i % ROBES.length];
  const tone = (k: number): [number, number, number] => [robe[0] + k, robe[1] + k, robe[2] + k];
  const out: Prim[] = [
    // ثوب: مخروط من الأرض إلى الصدر
    { id: `${id}_robe`, kind: 'cone', x, z, r: 0.33, h: h * 0.56, y: 0, seg: 12, color: robe },
    // جسم وكتفان
    { id: `${id}_body`, kind: 'box', x, z, w: 0.36, d: 0.24, h: h * 0.34, y: h * 0.52, rot, color: tone(-6) },
    { id: `${id}_sh`, kind: 'box', x, z, w: 0.40, d: 0.22, h: h * 0.06, y: h * 0.84, rot, color: tone(4) },
    // ذراعان
    { id: `${id}_arm_l`, kind: 'box', x: x + px * 0.22, z: z + pz * 0.22, w: 0.085, d: 0.1, h: h * 0.3, y: h * 0.53, rot, color: tone(-14) },
    { id: `${id}_arm_r`, kind: 'box', x: x - px * 0.22, z: z - pz * 0.22, w: 0.085, d: 0.1, h: h * 0.3, y: h * 0.53, rot, color: tone(-14) },
    // رأس بلا ملامح + غطاء
    { id: `${id}_head`, kind: 'cyl', x, z, r: 0.093, h: h * 0.12, y: h * 0.87, seg: 8, color: [140, 120, 96], flat: true },
    { id: `${id}_cap`, kind: 'cyl', x, z, r: 0.105, h: h * 0.05, y: h * 0.955, seg: 8, color: tone(-26) },
    // لثام على أسفل الوجه من الجهة الأمامية
    { id: `${id}_veil`, kind: 'box', x: x + fx * 0.072, z: z + fz * 0.072, w: 0.17, d: 0.06, h: h * 0.055, y: h * 0.885, rot, color: [78, 68, 56], flat: true },
  ];
  if (load) {
    // حمل على الصدر: يقرأ محمولًا لأن الذراعين حوله
    out.push({ id: `${id}_load`, kind: 'box', x: x + fx * 0.27, z: z + fz * 0.27, w: 0.34, d: 0.22, h: h * 0.09, y: h * 0.56, rot, color: [186, 162, 124], flat: true });
  }
  return out;
}

export function people(): Prim[] {
  const out: Prim[] = [];
  const L = MOSQUE.lengthM / 2;
  const W = MOSQUE.widthM / 2;
  const spots: [number, number, number][] = [
    // داخل الصحن: جماعة تحت العريش وفي الصحن، صغيرة في الكادر وبلا وجوه
    [6.5, 8.2, 0.4], [4.2, 9.0, 2.2], [7.8, 6.4, 1.1], [-3.5, 7.6, 3.4],
    [-1.2, 3.2, 0.8], [8.6, -1.4, 2.9], [-7.4, 1.6, 1.7], [2.4, -5.8, 4.2],
    // في السوق
    [-L - 12, -W - 12, 0.2], [-L - 18, -W - 9, 2.1], [-L - 9, -W - 18, 4.4],
    [-L - 21, -W - 16, 1.1], [-L - 14, -W - 21, 5.3],
    // بين الدور غربًا وشمالًا
    [-L - 8, 2, 0.6], [-L - 10, 10, 3.9], [-6, -W - 9, 2.6],
    [8, -W - 11, 5.1], [-16, W + 8, 1.4], [L + 7, W + 6, 4.7],
    [L + 9, -W - 8, 0.9], [-L - 13, -6, 2.8],
  ];
  const cam = OUTSIDE_CAM;
  spots
    .filter(([x, z]) => Math.hypot(x - cam.x, z - cam.z) > 14)
    .filter(([x, z]) => Math.hypot(x - OUTSIDE_CAM.x, z - OUTSIDE_CAM.z) > 11)
    .forEach(([x, z, rot], i) => {
      const H = 1.58 + ((i * 37) % 11) / 100;
      out.push(...figure(`person_${i}`, x, z, (rot * 180) / Math.PI, i, H));
    });
  return out;
}

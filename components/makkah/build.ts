// بناء مشهد مكة من السجل: لا موضع هنا إلا من places.json، وما ليس فيه يُولَّد
// كبيوت مجهولة النسبة داخل الحلقة (الشكل من النص، والموضع ليس لأحد بعينه).
import type { Cam, Label, Prim } from '../scene3d/renderer';

export type StateId = 'quraysh' | 'zubayr' | 'hajjaj';
export type PresetId = 'all' | 'front' | 'above_kaaba' | 'map';

export type Mark = {
  pts: [number, number, number][];
  text?: string;
  anchor?: [number, number, number];
  dashed?: boolean;
  dim?: boolean;
  fill?: string;
};

export type Registry = {
  meta: { cubit_m: number; notice_ar: string };
  states: {
    id: StateId;
    name_ar: string;
    date_ar: string;
    height_cubits: number;
    sides_cubits: { black_shami: number; shami_gharbi: number; gharbi_yemeni: number; yemeni_black: number };
    hijr: string;
    doors: string;
    supports: number;
    quote_ar: string;
    sources: { work: string; loc?: string }[];
  }[];
  places: {
    id: string;
    name_ar: string;
    kind?: string;
    group: string;
    side_ar?: string;
    confidence: string;
    form: string;
    basis_ar?: string;
    quote_ar?: string;
    today_ar?: string;
    dims_note_ar?: string;
    sources?: { work: string; loc?: string; url?: string }[];
    geom?: { w?: number; d?: number; h?: number; x?: number; z?: number; rot_deg?: number };
  }[];
  walls?: { id: string; name_ar: string; x: number; z: number; quote_ar: string }[];
  outer?: { name_ar: string; why_ar: string }[];
};

const D = Math.SQRT1_2;
const NE: [number, number] = [D, -D];
const NW: [number, number] = [-D, -D];
const SW: [number, number] = [-D, D];
const SE: [number, number] = [D, D];

export const STATE_CAM: Cam = { theta: 3.93, phi: 1.16, r: 47, tx: 0, ty: 5.5, tz: 0 };

export const COLORS = {
  sand: '#efe6d2',
  court: '#e6d9bf',
  house: '#2b2a2b',
  named: [169, 118, 47] as [number, number, number],
  anonymous: [176, 160, 134] as [number, number, number],
  mountain: [186, 172, 146] as [number, number, number],
  rock: [138, 126, 105] as [number, number, number],
  well: [47, 111, 143] as [number, number, number],
  maqam: [201, 162, 39] as [number, number, number],
  masa: [222, 210, 184] as [number, number, number],
  door: [143, 106, 54] as [number, number, number],
};

/** مرجع ثابت: مركز البيت في ردّ الحجاج (البيت القائم)، فالحائط الشمالي الغربي وحده هو الذي يتحرك. */
const REF: [number, number] = (() => {
  const pts: [number, number][] = [];
  let x = 0;
  let z = 0;
  pts.push([x, z]);
  const walk = (len: number, dir: [number, number]) => {
    x += len * 0.514 * dir[0];
    z += len * 0.514 * dir[1];
    pts.push([x, z]);
  };
  walk(25, NW);
  walk(21, SW);
  walk(25, SE);
  walk(20, NE);
  return [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
})();

/** زوايا البيت بحسب الحالة: مسيرة على الأضلاع الأربعة ثم إغلاق على الركن الأسود. */
export function houseQuad(state: StateId, cubit: number): [number, number][] {
  // القاعدة: بناء قريش (وردّ الحجاج عليها): الضلع الشمالي الغربي ٢١ ذراعاً.
  // وابن الزبير بنى على قواعد إبراهيم، أي أخرج ذلك الضلع ٦ أذرع وشبراً إلى الأمام.
  const pts: [number, number][] = [];
  let x = 0;
  let z = 0;
  pts.push([x, z]);
  const walk = (len: number, dir: [number, number]) => {
    x += len * cubit * dir[0];
    z += len * cubit * dir[1];
    pts.push([x, z]);
  };
  walk(25, NW); // الأسود -> الشامي: الوجه الشمالي الشرقي، وفيه الباب
  walk(21, SW); // الشامي -> الغربي: الوجه الشمالي الغربي، وفيه الحجر
  walk(25, SE);
  walk(20, NE);
  let quad = pts.slice(0, 4);
  if (state === 'zubayr') {
    const out = 6.25 * cubit;
    quad = [quad[0], [quad[1][0] + out * NW[0], quad[1][1] + out * NW[1]] as [number, number], [quad[2][0] + out * NW[0], quad[2][1] + out * NW[1]] as [number, number], quad[3]];
  }
  return quad.map(([px, pz]) => [px - REF[0], pz - REF[1]] as [number, number]);
}

function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function buildScene(reg: Registry, state: StateId, preset: PresetId) {
  const cubit = reg.meta.cubit_m;
  const st = reg.states.find((s) => s.id === state) ?? reg.states[0];
  const prims: Prim[] = [];
  const labels: Label[] = [];
  const close = preset === 'front' || preset === 'above_kaaba';

  // ===== البيت =====
  const quad = houseQuad(state, cubit);
  const h = st.height_cubits * cubit;
  prims.push({ kind: 'prism', id: 'kaaba', pts: quad, h, color: [43, 42, 43] });
  labels.push({ id: 'kaaba', text: 'البيت الحرام', x: 0, y: h + 3, z: 0, strong: true });

  // الباب: وجه الركن الأسود–الشامي (الشمالي الشرقي)، مرتفع عن الأرض
  const doorFace = [quad[0], quad[1]];
  const doorMid: [number, number] = [(doorFace[0][0] + doorFace[1][0]) / 2, (doorFace[0][1] + doorFace[1][1]) / 2];
  const doorOut: [number, number] = [doorMid[0] + 0.25 * NE[0], doorMid[1] + 0.25 * NE[1]];
  prims.push({
    kind: 'box',
    id: 'door_east',
    x: doorOut[0],
    z: doorOut[1],
    w: 2.0,
    d: 0.5,
    h: 3.2,
    rot: 45,
    color: COLORS.door,
  });
  // الباب الغربي في بناء ابن الزبير وحده
  if (state === 'zubayr') {
    const westFace = [quad[2], quad[3]];
    const wMid: [number, number] = [(westFace[0][0] + westFace[1][0]) / 2, (westFace[0][1] + westFace[1][1]) / 2];
    prims.push({
      kind: 'box',
      id: 'door_west',
      x: wMid[0] - 0.25 * NE[0],
      z: wMid[1] - 0.25 * NE[1],
      w: 2.0,
      d: 0.5,
      h: 3.2,
      rot: 45,
      color: COLORS.door,
    });
  }

  // ===== الحجر: منطقة على الجدار الشمالي الغربي، تُرسم حيث كان خارج البيت =====
  const nwA = quad[1];
  const nwB = quad[2];
  if (state !== 'zubayr') {
    const depth = 6.25 * cubit;
    const zone: [number, number][] = [
      nwA,
      nwB,
      [nwB[0] + depth * NW[0], nwB[1] + depth * NW[1]],
      [nwA[0] + depth * NW[0], nwA[1] + depth * NW[1]],
    ];
    prims.push({ kind: 'prism', id: 'hijr', pts: zone, h: 0.6, color: [206, 196, 170], alpha: 0.95, hatch: true });
    labels.push({
      id: 'hijr',
      text: 'الحجر (خارج البيت)',
      x: (nwA[0] + nwB[0]) / 2 + depth * NW[0] * 1.45,
      y: 1.6,
      z: (nwA[1] + nwB[1]) / 2 + depth * NW[1] * 1.45,
      strong: close,
    });
  }

  // ===== المقام وزمزم والميزاب =====
  prims.push({ kind: 'box', id: 'maqam', x: 13.53, z: -13.53, w: 1.6, d: 1.6, h: 0.9, rot: 45, color: COLORS.maqam });
  labels.push({ id: 'maqam', text: 'مقام إبراهيم', x: 13.53, y: 2.4, z: -13.53, strong: close });
  prims.push({ kind: 'cyl', id: 'zamzam', x: 29, z: -0.7, r: 1.9, h: 1.0, color: COLORS.well, seg: 20 });
  labels.push({ id: 'zamzam', text: 'بئر زمزم', x: 29, y: 2.6, z: -0.7, strong: close });

  // ===== أرض العرصة: لا جدار ولا سقف، فرق لون فقط =====
  const court: [number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const t = (i / 40) * Math.PI * 2;
    court.push([Math.cos(t) * 27, Math.sin(t) * 27]);
  }
  prims.push({ kind: 'prism', id: 'court', pts: court, h: 0.06, color: [230, 217, 191], alpha: 0.9 });

  // ===== المسعى بين الصفا والمروة =====
  const safa: [number, number] = [114, 106];
  const marwa: [number, number] = [259, -39];
  const mx = (safa[0] + marwa[0]) / 2;
  const mz = (safa[1] + marwa[1]) / 2;
  const len = Math.hypot(marwa[0] - safa[0], marwa[1] - safa[1]);
  prims.push({
    kind: 'box',
    id: 'masa',
    x: mx,
    z: mz,
    w: 14,
    d: len,
    h: 0.08,
    rot: 45,
    color: COLORS.masa,
    alpha: 0.55,
  });
  prims.push({ kind: 'cone', id: 'safa', x: safa[0], z: safa[1], r: 13, h: 8, color: COLORS.rock, seg: 12 });
  prims.push({ kind: 'cone', id: 'marwa', x: marwa[0], z: marwa[1], r: 13, h: 8, color: COLORS.rock, seg: 12 });
  labels.push({ id: 'safa', text: 'الصفا', x: safa[0], y: 9, z: safa[1], strong: true });
  labels.push({ id: 'marwa', text: 'المروة', x: marwa[0], y: 9, z: marwa[1], strong: true });

  // ===== الدور المسماة في السجل =====
  const named = reg.places.filter((p) => p.group === 'الحلقة' && p.geom);
  for (const p of named) {
    const g = p.geom!;
    prims.push({
      kind: 'cyl',
      id: p.id,
      x: g.x ?? 0,
      z: g.z ?? 0,
      r: Math.max(g.w ?? 14, g.d ?? 12) / 2.4,
      h: 6.5,
      color: COLORS.named,
      seg: 16,
    });
    labels.push({ id: p.id, text: p.name_ar, x: g.x ?? 0, y: (g.h ?? 4.5) + 2.5, z: g.z ?? 0 });
  }

  // ===== بيوت مجهولة النسبة: تحيط بالعرصة وتملأ الحلقة =====
  const rnd = lcg(20260806);
  const blocked = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    if (r < 30) return true; // العرصة
    // ممر المسعى
    const t = ((x - safa[0]) * (marwa[0] - safa[0]) + (z - safa[1]) * (marwa[1] - safa[1])) / (len * len);
    if (t > -0.05 && t < 1.05) {
      const px = safa[0] + t * (marwa[0] - safa[0]);
      const pz = safa[1] + t * (marwa[1] - safa[1]);
      if (Math.hypot(x - px, z - pz) < 20) return true;
    }
    return false;
  };
  let placed = 0;
  let tries = 0;
  while (placed < 240 && tries < 9000) {
    tries++;
    const ang = rnd() * Math.PI * 2;
    const rad = 29 + rnd() * rnd() * 95;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;
    if (blocked(x, z)) continue;
    const r = 3.6 + rnd() * 2.2;
    // اترك فجوة عند الدور المسماة
    if (named.some((p) => Math.hypot((p.geom!.x ?? 0) - x, (p.geom!.z ?? 0) - z) < 16)) continue;
    prims.push({
      kind: 'cyl',
      id: 'anon_' + placed,
      x,
      z,
      r,
      h: 5.0 + rnd() * 3.2,
      color: COLORS.anonymous,
      hatch: true,
      seg: 14,
    });
    placed++;
  }

  // ===== الجبال =====
  const mounts: [string, number, number, number, number, string][] = [
    ['abu_qubays', 340, 130, 190, 74, 'جبل أبي قبيس'],
    ['quayqian', -300, -120, 205, 70, 'جبل قعيقعان'],
    ['khundama', 290, -260, 150, 58, 'خطم الخندمة'],
  ];
  for (const [id, x, z, r, mh, name] of mounts) {
    // سلسلة قمم متفاوتة تكسر شكل المخروط المفرد
    const ridge: [number, number, number, number][] = [
      [-0.55, 0.1, 0.62, 0.66],
      [-0.2, -0.12, 0.78, 0.92],
      [0.18, 0.08, 0.86, 1.0],
      [0.55, -0.06, 0.6, 0.72],
    ];
    for (let i = 0; i < ridge.length; i++) {
      const [ox, oz, rr, hh] = ridge[i];
      prims.push({
        kind: 'cone',
        id: id + '_' + i,
        x: x + ox * r,
        z: z + oz * r,
        r: r * rr,
        h: mh * hh,
        color: COLORS.mountain,
        seg: 20,
      });
    }
    labels.push({ id, text: name, x, y: mh * 1.15, z });
  }

  // ===== الكاميرا =====
  const cams: Record<PresetId, Cam> = {
    all: { theta: 0.62, phi: 0.9, r: 400, tx: 20, ty: 3, tz: 10 },
    front: { theta: 0.95, phi: 1.08, r: 40, tx: 0, ty: 4.5, tz: 0 },
    above_kaaba: { theta: 0.35, phi: 0.24, r: 85, tx: 0, ty: 0, tz: 0 },
    map: { theta: 0, phi: 0.03, r: 700, tx: 30, ty: 0, tz: 20 },
  };

  // ===== علامات: خطوط البيت في الحالات الثلاث، وخط قياس على الجدار الذي يتحرك =====
  const marks: Mark[] = [];
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

  // جدار ابن الزبير يُرسم دائمًا في موضعه: فحين تكون الحالة الحالية هي بنائه يقع على الجدار نفسه،
  // وحين تكون قريش أو الحجاج يقف خارج البيت بمقدار ٦ أذرع وشبر — وهو الفرق الذي يجب أن يُرى.
  const qz = houseQuad('zubayr', cubit);
  const hz = 27 * cubit;
  marks.push({
    pts: [
      [qz[1][0], 0.15, qz[1][1]],
      [qz[2][0], 0.15, qz[2][1]],
      [qz[2][0], hz, qz[2][1]],
      [qz[1][0], hz, qz[1][1]],
      [qz[1][0], 0.15, qz[1][1]],
    ],
    text: state === 'zubayr' ? 'جدار ابن الزبير = جدار البيت هنا' : 'جدار ابن الزبير (٢٧ وربع)',
    fill: 'rgba(138,59,59,0.10)',
    anchor: [mid(qz[1], qz[2])[0], hz * 0.72, mid(qz[1], qz[2])[1]],
    dashed: true,
  });
  if (state !== 'zubayr') {
    const a = mid(qz[1], qz[2]);
    const b = mid(quad[1], quad[2]);
    marks.push({ pts: [[a[0], 0.15, a[1]], [b[0], 0.15, b[1]]], dim: true, text: '٦ أذرع وشبر', anchor: [(a[0] + b[0]) / 2, 0.9, (a[1] + b[1]) / 2] });
  } else {
    // في بناء ابن الزبير: الشريحة التي قُطعت بعدها تُرسم على السطح
    const qh = houseQuad('hajjaj', cubit);
    marks.push({
      pts: [
        [quad[1][0], h + 0.1, quad[1][1]],
        [quad[2][0], h + 0.1, quad[2][1]],
        [qh[2][0], h + 0.1, qh[2][1]],
        [qh[1][0], h + 0.1, qh[1][1]],
        [quad[1][0], h + 0.1, quad[1][1]],
      ],
      text: '٦ أذرع وشبر قُطعت في ردّ الحجاج',
      anchor: [mid(qh[1], qh[2])[0], h + 0.1, mid(qh[1], qh[2])[1]],
      dashed: true,
    });
  }

  // خط القياس على الجدار الشمالي الغربي (بين الركن الشامي والغربي)
  const sideC = st.sides_cubits.shami_gharbi;
  const out: [number, number] = [NW[0] * 3.6, NW[1] * 3.6];
  marks.push({
    pts: [
      [quad[1][0] + out[0], 0.2, quad[1][1] + out[1]],
      [quad[2][0] + out[0], 0.2, quad[2][1] + out[1]],
    ],
    text: sideC === 21 ? '٢١ ذراعاً' : '٢٧ ذراعاً وربع',
    anchor: [(quad[1][0] + quad[2][0]) / 2 + out[0], 0.2, (quad[1][1] + quad[2][1]) / 2 + out[1]],
    dim: true,
  });

  return { prims, labels, marks, cam: cams[preset], state: st, anonymousCount: placed };
}

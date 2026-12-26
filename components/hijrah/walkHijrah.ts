// مشهد الهجرة — الأساس: ليل، طين دافي، فوانيس هي مصدر الدفء الوحيد، حيطان مايلة وزوايا مكسورة.
// الألوان مقاسة من إطارات المرجع (كليب «الهجرة النبوية Video360 VR»):
// سما #152342 · طين #61393a (في نور الفانوس #d77e75) · أرض #5e2e22.
// لا شخص ولا شكل بشري في المشهد. الأماكن والطين والنخل بس.

import type { Label, Prim } from '../scene3d/renderer';
import type { WalkNote } from '../scene3d/WalkTour';

export const NIGHT = {
  sky: [0x15, 0x23, 0x42] as [number, number, number], // #152342
  mud: [0x61, 0x39, 0x3a] as [number, number, number], // #61393a
  mudLit: [0xd7, 0x7e, 0x75] as [number, number, number], // #d77e75
  ground: [0x8a, 0x5c, 0x4a] as [number, number, number], // #5e2e22
  lantern: [0xff, 0xcf, 0x8a] as [number, number, number],
};

const MUD = [0x6a, 0x50, 0x50] as [number, number, number]; // أفتح من #61393a عشان بعد إضاءة الليل يوصلها
const GROUND = NIGHT.ground;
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
    const k = 1 + (i % 2 === 0 ? 0.05 : -0.045) + (i === layers - 1 ? 0.03 : 0);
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
  prims.push({ id: 'house', kind: 'box', x: 7.4, z: 4.2, w: 5.2, d: 6.0, h: 2.7, color: MUD, flat: true, rough: 0.98, rot: 6 });
  prims.push({ id: 'house_door', kind: 'box', x: 3.95, z: 3.6, w: 0.12, d: 1.15, h: 1.95, color: WOOD, flat: true, rot: -4 });
  prims.push({ id: 'house_door_glow', kind: 'box', x: 3.9, z: 3.6, w: 0.06, d: 0.85, h: 1.55, color: [0xff, 0xc0, 0x86], flat: true, glow: 0.06 });
  lights.push({ x: 3.6, z: 3.6, y: 1.5, intensity: 4, distance: 6, color: 0xffa860 });

  // فوانيس على الحيطة: مصدر الدفء الوحيد
  lantern('lan1', -1.85, -2.6, prims, lights);
  lantern('lan2', 2.45, 0.2, prims, lights);
  lantern('lan3', -2.95, 4.6, prims, lights);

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
  prims.push({ id: 'rug', kind: 'box', x: 0.2, z: 10.6, w: 2.3, d: 3.1, h: 0.04, y: 0.24, color: [0x4a, 0x22, 0x2a], flat: true, rough: 0.99 });
  prims.push({ id: 'rug_in', kind: 'box', x: 0.2, z: 10.6, w: 1.6, d: 2.2, h: 0.05, y: 0.25, color: [0x5e, 0x2e, 0x34], flat: true, rough: 0.99 });
  // دكة وبطانية زرقا
  prims.push({ id: 'bench', kind: 'box', x: RX0 + 0.9, z: 12.0, w: 1.5, d: 0.85, h: 0.42, y: 0.24, color: [0x4a, 0x30, 0x24], flat: true });
  prims.push({ id: 'blanket', kind: 'box', x: RX0 + 0.9, z: 12.0, w: 1.2, d: 0.7, h: 0.14, y: 0.66, color: [0x2b, 0x3d, 0x5e], flat: true });
  // جرار فخار
  prims.push({ id: 'jar1', kind: 'cyl', x: RX1 - 0.55, z: 12.3, r: 0.24, h: 0.62, y: 0.24, color: [0x6a, 0x40, 0x30], flat: true });
  prims.push({ id: 'jar2', kind: 'cyl', x: RX1 - 0.9, z: 12.5, r: 0.17, h: 0.42, y: 0.24, color: [0x5c, 0x36, 0x28], flat: true });
  // نار/فانوس جوّه البيت: مصدر الدفء الوحيد جوه
  prims.push({ id: 'hearth', kind: 'box', x: RX1 - 1.3, z: 9.2, w: 0.5, d: 0.5, h: 0.28, y: 0.24, color: [0x33, 0x22, 0x1a], flat: true });
  prims.push({ id: 'hearth_fire', kind: 'box', x: RX1 - 1.3, z: 9.2, w: 0.22, d: 0.22, h: 0.16, y: 0.5, color: [0xff, 0xb0, 0x8a], flat: true, glow: 2.4 });
  lights.push({ x: RX1 - 1.3, z: 9.2, y: 0.75, intensity: 8, distance: 9, color: 0xffc2a4 });


  // ── إطار الباب الخشبي: عمودين وعتبة ──
  prims.push({ id: 'door_post_w', kind: 'box', x: -0.42, z: 8.0, w: 0.14, d: 0.5, h: 2.15, color: [0x3f, 0x2a, 0x1e], flat: true });
  prims.push({ id: 'door_post_e', kind: 'box', x: 1.12, z: 8.0, w: 0.14, d: 0.5, h: 2.15, color: [0x3f, 0x2a, 0x1e], flat: true });
  prims.push({ id: 'door_lintel', kind: 'box', x: 0.35, z: 8.0, w: 1.68, d: 0.52, h: 0.18, y: 2.15, color: [0x36, 0x24, 0x1a], flat: true });

  // ── الفناء: حوش صغير بعد الباب، سوره بزوايا مكسورة، وفيه نخلة وجرار ──
  leanWall('y1', [-3.4, 7.6], [-3.9, 2.6], 2.2, 0.45, 1.7, prims);
  leanWall('y2', [-3.9, 2.6], [-0.6, 1.4], 2.15, 0.45, 2.3, prims);
  leanWall('y3', [1.4, 1.6], [4.8, 2.2], 2.2, 0.45, 1.5, prims);
  // النخلة بقت موديل حقيقي (GLB) في الشارع — شوف props تحت
  prims.push({ id: 'yard_jar', kind: 'cyl', x: 1.9, z: 3.0, r: 0.3, h: 0.75, y: 0.22, color: [0x6a, 0x40, 0x30], flat: true });

  const notes: WalkNote[] = [
    {
      x: 0,
      z: 2.5,
      r: 6,
      title: 'كريديت النماذج',
      text: 'Date Palm and Camel models by Polyfork (polyfork.dev), CC BY 4.0',
      src: 'ترخيص CC BY 4.0 بيلزم بسطر الكريديت ده.',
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
    animate: () => [],
    prims,
    labels: [],
    notes,
    // الزائر بيبدأ في الشارع بره البيت وبيبص على الباب، وبعدين يخش — مش بيبدأ جوّه
    start: { x: 0.3, z: -1.2, yaw: Math.atan2(0.35 - 0.3, -1.2 - 8.0) },
    mountOpts: {
      pbr: false,
      light: {
        exposure: 1.15,
        hemi: 1.0,
        sun: 0.10,
        sunPos: [-18, 42, 26],
        sunColor: 0x9fb4d8,
        hemiSky: 0x39456f,
        hemiGround: 0x3a2018,
        lanterns: lights,
      },
      props: [
        // نخلة بلدي حقيقية في الشارع، أنيميشن «tick» هوا خفيف — أعلى من البيت (٧.١م مقابل ٢.٧م)
        { url: '/models/palm-date-dactylifera.glb', x: -2.6, z: 7.0, rot: 24, scale: 0.72, anim: 'tick', animSpeed: 0.5 },
        // جمل عربي بره بعيد في الشارع، بيمشي (Walk)
        { url: '/models/camel-dromedary.glb', x: 1.5, z: 4.2, rot: 168, scale: 0.95, anim: 'Walk', animSpeed: 0.9 },
      ],
      air: {
        fogNear: 9,
        fogFar: 78,
        fogColor: 0x22304e,
        horizon: 0.5,
        dust: 140,
        overlay: false,
        skyTop: 0x51688b,
        skyBot: 0x57708f,
        haze: 0x4e6486,
      },
    },
  };
}

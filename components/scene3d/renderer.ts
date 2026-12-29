// محرّك عرض مشترك لكل مشاهد الشبكة (المدينة، مكة، الأقصى…): إسقاط منظوري على canvas
// ثنائي الأبعاد بترتيب الوجوه من الأبعد إلى الأقرب. لا WebGL ولا مكتبات.
//
// الإحداثيات: متر. +س شرقًا، +ص (z) جنوبًا، +ع (y) لأعلى.
// هذا الملف نسخة موسّعة من محرّك المدينة: يضيف الدوران والأسطوانة والمخروط والمنشور،
// ويبقى تنفيذًا واحدًا لا نسختين.

export type RGB = [number, number, number];

export type Base = {
  id: string;
  color: RGB;
  alpha?: number;
  /** تظليل مائل: الشكل استنتاجي */
  hatch?: boolean;
  /** بلا خامة نقش: لون صريح (كسوة البيت) */
  flat?: boolean;
  /** خامة السطح في العرض ثلاثي الأبعاد: لبن، أو طين ملبَّن */
  tex?: 'brick' | 'plaster' | 'trunk';
  /** خامة مصوّرة حقيقية (CC0): تُغني عن اللون المسطّح */
  pbr?: 'mud' | 'earth' | 'sand' | 'trunk' | 'reed' | 'wood' | 'cloth';
  /** مقاس البلاطة بالمتر: كم من المشهد تغطيه صورة الخامة الواحدة */
  tile?: number;
  /** خشونة السطح المسطّح: ١ يقطع لمعان السماء على الأرض */
  rough?: number;
  /** كارت مصوّر بألفا (سعف نخل): مستطيل بخامة شفافة بدل صندوق مصمت */
  card?: 'frond';
  /** ميل الكارت بالدرجات حول محوره الأفقي: السعفة بتميل لتحت */
  tilt?: number;
  /** إضاءة ذاتية: الفانوس نفسه يبقى منوّر في الليل */
  glow?: number;
};

export type Prim =
  | (Base & { kind: 'box'; x: number; z: number; w: number; d: number; h: number; rot?: number; y?: number })
  | (Base & { kind: 'cyl'; x: number; z: number; r: number; h: number; seg?: number; y?: number })
  | (Base & { kind: 'cone'; x: number; z: number; r: number; h: number; seg?: number; y?: number })
  | (Base & { kind: 'prism'; pts: [number, number][]; h: number; y?: number });

/** نفس Prim بدون id، موزَّعًا على أعضاء الاتحاد: Omit لوحده بيلمّ المفاتيح المشتركة بس. */
export type PrimNoId = Prim extends infer U ? (U extends Prim ? Omit<U, 'id'> : never) : never;

export type Cam = { theta: number; phi: number; r: number; tx: number; ty: number; tz: number };
export type P3 = [number, number, number];
export type Face = { pts: P3[]; n: P3; prim: Prim };
export type Projected = { x: number; y: number; z: number };

const LIGHT: P3 = [-0.42, 0.82, 0.39];

function sub(a: number[], b: number[]): number[] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: number[], b: number[]): number[] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(a: number[]): number[] {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function dot(a: number[], b: number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function makeProjector(cam: Cam, W: number, H: number) {
  const eye: P3 = [
    cam.tx + cam.r * Math.sin(cam.phi) * Math.sin(cam.theta),
    cam.ty + cam.r * Math.cos(cam.phi),
    cam.tz + cam.r * Math.sin(cam.phi) * Math.cos(cam.theta),
  ];
  const target: P3 = [cam.tx, cam.ty, cam.tz];
  const forward = unit(sub(target, eye));
  const right = unit(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const f = H / 2 / Math.tan((42 * Math.PI) / 360);
  const project = (p: number[]): Projected | null => {
    const d = sub(p, eye);
    const vz = dot(d, forward);
    if (vz < 0.3) return null;
    return { x: W / 2 + (dot(d, right) * f) / vz, y: H / 2 - (dot(d, up) * f) / vz, z: vz };
  };
  /** مضلّع مُقصوص عند مستوى الكاميرا القريب ثم مُسقَط: يُبقي الأرض ظاهرة حتى لو خلف الكاميرا بعض أركانها. */
  const clipProject = (poly: number[][]): Projected[] | null => {
    const NEAR = 0.32; // أعلى قليلًا من حدّ project (0.3) كي لا تسقط نقاط القصّ بخطأ التقريب
    const depth = (q: number[]) => dot(sub(q, eye), forward);
    const out: number[][] = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const da = depth(a);
      const db = depth(b);
      if (da >= NEAR) out.push(a);
      if ((da >= NEAR) !== (db >= NEAR)) {
        const t = (NEAR - da) / (db - da);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
      }
    }
    if (out.length < 3) return null;
    const pr = out.map(project);
    return pr.every((q) => q) ? (pr as Projected[]) : null;
  };
  return { eye, project, clipProject };
}

function shade(c: RGB, n: P3): string {
  const l = Math.max(0, dot(n, LIGHT));
  const s = 0.55 + 0.45 * l;
  return `rgb(${Math.round(c[0] * s)},${Math.round(c[1] * s)},${Math.round(c[2] * s)})`;
}

/** يحوّل الأوليات إلى وجوه مسطّحة. */
export function facesOf(prims: Prim[]): Face[] {
  const out: Face[] = [];
  for (const p of prims) {
    if (p.kind === 'box') {
      const a = ((p.rot ?? 0) * Math.PI) / 180;
      const cs = Math.cos(a);
      const sn = Math.sin(a);
      const corners = [
        [-0.5, -0.5],
        [0.5, -0.5],
        [0.5, 0.5],
        [-0.5, 0.5],
      ].map(([u, v]) => {
        const dx = u * p.w;
        const dz = v * p.d;
        return [p.x + dx * cs - dz * sn, p.z + dx * sn + dz * cs] as [number, number];
      });
      pushPrism(out, p, corners, p.y ?? 0, p.h);
    } else if (p.kind === 'prism') {
      pushPrism(out, p, p.pts, p.y ?? 0, p.h);
    } else {
      const seg = p.seg ?? 18;
      const ring: [number, number][] = [];
      for (let i = 0; i < seg; i++) {
        const t = (i / seg) * Math.PI * 2;
        ring.push([p.x + p.r * Math.cos(t), p.z + p.r * Math.sin(t)]);
      }
      if (p.kind === 'cyl') {
        pushPrism(out, p, ring, p.y ?? 0, p.h);
      } else {
        const y0 = p.y ?? 0;
        const top: [number, number][] = ring.map(([x, z]) => [p.x + (x - p.x) * 0.06, p.z + (z - p.z) * 0.06]);
        for (let i = 0; i < seg; i++) {
          const j = (i + 1) % seg;
          const quad: P3[] = [
            [ring[i][0], y0, ring[i][1]],
            [ring[j][0], y0, ring[j][1]],
            [top[j][0], y0 + p.h, top[j][1]],
            [top[i][0], y0 + p.h, top[i][1]],
          ];
          out.push({ pts: quad, n: sideNormal(quad), prim: p });
        }
        const cap: P3[] = top.map(([x, z]) => [x, p.h, z] as P3);
        out.push({ pts: cap, n: [0, 1, 0], prim: p });
      }
    }
  }
  return out;
}

function sideNormal(q: P3[]): P3 {
  const n = cross(sub(q[1], q[0]), sub(q[3], q[0]));
  const u = unit(n);
  return [u[0], u[1], u[2]];
}

function pushPrism(out: Face[], p: Prim, ring: [number, number][], y0: number, h: number) {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const quad: P3[] = [
      [ring[i][0], y0, ring[i][1]],
      [ring[j][0], y0, ring[j][1]],
      [ring[j][0], y0 + h, ring[j][1]],
      [ring[i][0], y0 + h, ring[i][1]],
    ];
    out.push({ pts: quad, n: sideNormal(quad), prim: p });
  }
  const top: P3[] = ring.map(([x, z]) => [x, y0 + h, z] as P3);
  out.push({ pts: top, n: [0, 1, 0], prim: p });
  const bottom: P3[] = ring.map(([x, z]) => [x, y0, z] as P3).reverse();
  out.push({ pts: bottom, n: [0, -1, 0], prim: p });
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  cam: Cam,
  prims: Prim[],
  sky: string,
  ground?: { r: number; color: string },
) {
  const { eye, project, clipProject } = makeProjector(cam, W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (ground) {
    const g = ground.r;
    const gp = clipProject([
      [-g, 0, -g],
      [g, 0, -g],
      [g, 0, g],
      [-g, 0, g],
    ]);
    if (gp) {
      ctx.beginPath();
      gp.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fillStyle = ground.color;
      ctx.fill();
    }
  }

  type Drawn = { pts: Projected[]; color: string; alpha: number; hatch: boolean; z: number; big: boolean };
  const list: Drawn[] = [];
  for (const f of facesOf(prims)) {
    const c: P3 = [
      f.pts.reduce((a, p) => a + p[0], 0) / f.pts.length,
      f.pts.reduce((a, p) => a + p[1], 0) / f.pts.length,
      f.pts.reduce((a, p) => a + p[2], 0) / f.pts.length,
    ];
    if (dot(f.n, sub(eye, c)) <= 0) continue;
    let pr: (Projected | null)[] = f.pts.map(project);
    // وجه كبير بعض أركانه خلف الكاميرا (أرضيات الميدان): نقصّه عند المستوى القريب بدل إسقاطه
    if (pr.some((p) => !p)) {
      const cl = clipProject(f.pts);
      if (!cl) continue;
      pr = cl;
    }
    // تخطّي الأوجه خارج الشاشة والدقيقة جدًّا (آلاف المقاتلين البعيدين): توفير كبير بلا فرق مرئي
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    for (const q of pr as Projected[]) {
      if (q.x < x1) x1 = q.x;
      if (q.x > x2) x2 = q.x;
      if (q.y < y1) y1 = q.y;
      if (q.y > y2) y2 = q.y;
    }
    if (x2 < -24 || x1 > W + 24 || y2 < -24 || y1 > H + 24) continue;
    if (x2 - x1 < 0.7 && y2 - y1 < 0.7) continue;
    list.push({
      pts: pr as Projected[],
      color: shade(f.prim.color, f.n),
      alpha: f.prim.alpha ?? 1,
      hatch: !!f.prim.hatch,
      big: x2 - x1 > 3 || y2 - y1 > 3,
      z: pr.reduce((a, p) => a + p!.z, 0) / pr.length,
    });
  }
  list.sort((a, b) => b.z - a.z);

  for (const d of list) {
    ctx.beginPath();
    d.pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.globalAlpha = d.alpha;
    ctx.fillStyle = d.color;
    ctx.fill();
    if (!d.big && !d.hatch) {
      ctx.globalAlpha = 1;
      continue;
    }
    ctx.strokeStyle = d.hatch ? 'rgba(90,72,48,0.6)' : 'rgba(58,44,26,0.5)';
    ctx.lineWidth = 0.7;
    if (d.hatch) ctx.setLineDash([3, 3]);
    ctx.stroke();
    if (d.hatch) ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  return { project };
}

export type Label = { id: string; text: string; x: number; y: number; z: number; strong?: boolean };

/** يرسم التسميات مع منع التراكب. */
export function drawLabels(
  ctx: CanvasRenderingContext2D,
  project: (p: number[]) => Projected | null,
  labels: Label[],
  opts: { color?: string; strongColor?: string; font?: string; max?: number; plate?: number },
) {
  const color = opts.color ?? '#5b4a33';
  const plate = opts.plate ?? 0.82;
  const strong = opts.strongColor ?? '#2c2318';
  const font = opts.font ?? '11px Tajawal, Tahoma, sans-serif';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const boxes: { x1: number; y1: number; x2: number; y2: number }[] = [];
  let drawn = 0;
  const max = opts.max ?? 60;
  const ordered = labels.slice().sort((a, b) => (b.strong ? 1 : 0) - (a.strong ? 1 : 0));
  for (const l of ordered) {
    if (drawn >= max) break;
    const p = project([l.x, l.y, l.z]);
    if (!p) continue;
    const w = ctx.measureText(l.text).width + 14;
    const h = 19;
    const box = { x1: p.x - w / 2, y1: p.y - h / 2, x2: p.x + w / 2, y2: p.y + h / 2 };
    if (boxes.some((b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2))) continue;
    boxes.push(box);
    // خيط رفيع من اللوحة لموضعها في الأرض: اللوحة معلّقة على مكانها لا على الشاشة
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = strong;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p.x, box.y2);
    ctx.lineTo(p.x, p.y + 26);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fffcf4';
    ctx.fillRect(box.x1, box.y1, w, h);
    ctx.strokeStyle = 'rgba(120,100,70,0.45)';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x1 + 0.5, box.y1 + 0.5, w - 1, h - 1);
    ctx.fillStyle = l.strong ? strong : color;
    ctx.fillText(l.text, p.x, p.y + 0.5);
    drawn++;
  }
}

export type Mark = {
  pts: [number, number, number][];
  text?: string;
  anchor?: [number, number, number];
  dashed?: boolean;
  dim?: boolean;
  fill?: string;
};

/** خطوط القياس وأشباح الحالات: تُرسم فوق المشهد. */
export function drawMarks(
  ctx: CanvasRenderingContext2D,
  project: (p: number[]) => Projected | null,
  marks: Mark[],
  opts: { color?: string; font?: string } = {},
) {
  const color = opts.color ?? '#8a3b3b';
  ctx.save();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = color;
  ctx.font = opts.font ?? '12px Tajawal, Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const m of marks) {
    const pr = m.pts.map(project);
    if (pr.some((p) => !p)) continue;
    ctx.beginPath();
    pr.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
    if (m.fill && pr.length > 2) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.fillStyle = m.fill;
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      pr.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
    }
    if (m.dashed) ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (m.dim && pr.length >= 2) {
      // شرطتا الطرف
      for (const p of [pr[0]!, pr[pr.length - 1]!]) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    }
    if (m.text && m.anchor) {
      const a = project(m.anchor);
      if (a) {
        const w = ctx.measureText(m.text).width + 10;
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = 'rgba(255,250,240,0.95)';
        ctx.fillRect(a.x - w / 2, a.y - 9, w, 18);
        ctx.globalAlpha = 1;
        ctx.fillStyle = color;
        ctx.fillText(m.text, a.x, a.y);
      }
    }
  }
  ctx.restore();
}

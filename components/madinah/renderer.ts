// محرّك عرض ثلاثي الأبعاد بلا أي اعتماديات: إسقاط منظوري على canvas ثنائي الأبعاد،
// بترتيب الوجوه من الأبعد إلى الأقرب (خوارزمية الرسّام). لا WebGL ولا مكتبات،
// فيعمل على كل الأجهزة، ويظل خفيفًا على الهواتف المتوسطة.
//
// الإحداثيات: متر. +س شرقًا، +ص (z) جنوبًا، +ع (y) لأعلى. الأصل وسط المسجد.

export type RGB = [number, number, number];

export type Box = {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: RGB;
  alpha: number;
  /** ارسم تظليلًا مائلًا (استنتاجي) */
  hatch?: boolean;
};

export type Cam = { theta: number; phi: number; r: number; tx: number; ty: number; tz: number };

type Face = { idx: number[]; n: [number, number, number] };

const CORNERS: [number, number, number][] = [
  [-0.5, 0, -0.5],
  [0.5, 0, -0.5],
  [0.5, 0, 0.5],
  [-0.5, 0, 0.5],
  [-0.5, 1, -0.5],
  [0.5, 1, -0.5],
  [0.5, 1, 0.5],
  [-0.5, 1, 0.5],
];

const FACES: Face[] = [
  { idx: [4, 5, 6, 7], n: [0, 1, 0] },
  { idx: [0, 3, 2, 1], n: [0, -1, 0] },
  { idx: [0, 1, 5, 4], n: [0, 0, -1] },
  { idx: [2, 3, 7, 6], n: [0, 0, 1] },
  { idx: [3, 0, 4, 7], n: [-1, 0, 0] },
  { idx: [1, 2, 6, 5], n: [1, 0, 0] },
];

const LIGHT: [number, number, number] = [-0.42, 0.82, 0.39];

function sub(a: number[], b: number[]): number[] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: number[], b: number[]): number[] {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a: number[]): number[] {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}
function dot(a: number[], b: number[]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export type Projector = (p: number[]) => { x: number; y: number; z: number } | null;

export function makeProjector(cam: Cam, W: number, H: number) {
  const eye: [number, number, number] = [
    cam.tx + cam.r * Math.sin(cam.phi) * Math.sin(cam.theta),
    cam.ty + cam.r * Math.cos(cam.phi),
    cam.tz + cam.r * Math.sin(cam.phi) * Math.cos(cam.theta),
  ];
  const target: [number, number, number] = [cam.tx, cam.ty, cam.tz];
  const forward = norm(sub(target, eye));
  const right = norm(cross(forward, [0, 1, 0]));
  const up = cross(right, forward);
  const f = (H / 2) / Math.tan((42 * Math.PI) / 360);
  const project = (p: number[]) => {
    const d = sub(p, eye);
    const vz = dot(d, forward);
    if (vz < 0.35) return null;
    const vx = dot(d, right);
    const vy = dot(d, up);
    return { x: W / 2 + (vx * f) / vz, y: H / 2 - (vy * f) / vz, z: vz };
  };
  return { eye, project };
}

function shade(c: RGB, n: [number, number, number], k: number): string {
  const l = Math.max(0, dot(n, LIGHT));
  const s = (0.58 + 0.42 * l) * k;
  return `rgb(${Math.round(c[0] * s)},${Math.round(c[1] * s)},${Math.round(c[2] * s)})`;
}

export function drawScene(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  cam: Cam,
  boxes: Box[],
  groundColor: string,
) {
  const { eye, project } = makeProjector(cam, W, H);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = groundColor;
  ctx.fillRect(0, 0, W, H);

  // الأرض
  const g = 150;
  const gp = [
    [-g, 0, -g],
    [g, 0, -g],
    [g, 0, g],
    [-g, 0, g],
  ].map(project);
  if (gp.every((p) => p)) {
    ctx.beginPath();
    gp.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,252,244,0.35)';
    ctx.fill();
  }

  type Poly = { pts: { x: number; y: number; z: number }[]; color: string; alpha: number; hatch: boolean; id: string; avgZ: number };
  const polys: Poly[] = [];

  for (const b of boxes) {
    const cx = b.x;
    const cz = b.z;
    const pts3 = CORNERS.map((c) => [cx + c[0] * b.w, c[1] * b.h, cz + c[2] * b.d]);
    for (const face of FACES) {
      const center = face.idx.reduce(
        (acc, i) => [acc[0] + pts3[i][0] / 4, acc[1] + pts3[i][1] / 4, acc[2] + pts3[i][2] / 4],
        [0, 0, 0],
      );
      // استبعاد الوجوه الخلفية
      const toEye = sub(eye, center);
      if (dot(face.n, toEye) <= 0) continue;
      const proj = face.idx.map((i) => project(pts3[i]));
      if (proj.some((p) => !p)) continue;
      const avgZ = proj.reduce((a, p) => a + p!.z, 0) / proj.length;
      polys.push({
        pts: proj as { x: number; y: number; z: number }[],
        color: shade(b.color, face.n, 1),
        alpha: b.alpha,
        hatch: !!b.hatch,
        id: b.id,
        avgZ,
      });
    }
  }

  polys.sort((a, b) => b.avgZ - a.avgZ);

  for (const p of polys) {
    ctx.beginPath();
    p.pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.fill();
    ctx.globalAlpha = Math.min(1, p.alpha);
    ctx.strokeStyle = p.hatch ? 'rgba(85,70,50,0.55)' : 'rgba(70,50,25,0.85)';
    ctx.lineWidth = 0.9;
    if (p.hatch) ctx.setLineDash([3, 3]);
    ctx.stroke();
    if (p.hatch) ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}

/** يرجع id أعلى وجه تحت النقطة، أو null */
export function pick(
  W: number,
  H: number,
  cam: Cam,
  boxes: Box[],
  px: number,
  py: number,
): string | null {
  const { eye, project } = makeProjector(cam, W, H);
  type Hit = { id: string; z: number };
  const hits: Hit[] = [];
  for (const b of boxes) {
    const pts3 = CORNERS.map((c) => [b.x + c[0] * b.w, c[1] * b.h, b.z + c[2] * b.d]);
    for (const face of FACES) {
      const center = face.idx.reduce(
        (acc, i) => [acc[0] + pts3[i][0] / 4, acc[1] + pts3[i][1] / 4, acc[2] + pts3[i][2] / 4],
        [0, 0, 0],
      );
      if (dot(face.n, sub(eye, center)) <= 0) continue;
      const proj = face.idx.map((i) => project(pts3[i]));
      if (proj.some((p) => !p)) continue;
      if (!inPoly(px, py, proj as { x: number; y: number }[])) continue;
      const z = proj.reduce((a, p) => a + p!.z, 0) / proj.length;
      hits.push({ id: b.id, z });
    }
  }
  if (!hits.length) return null;
  hits.sort((a, b) => a.z - b.z);
  return hits[0].id;
}

function inPoly(px: number, py: number, pts: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].x;
    const yi = pts[i].y;
    const xj = pts[j].x;
    const yj = pts[j].y;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

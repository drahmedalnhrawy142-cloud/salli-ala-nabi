'use client';

// الحرم القدسي: ساحة المسجد الأقصى وقبة الصخرة والمسجد القبلي والمآذن.
// مجسّم تعليمي مبسّط: كل مبنى له مدخل في places.json بمصادره ودرجة الثقة، وما لا مصدر له وُسم «استنتاجي».
// يستخدم نفس محرّك مشاهد مكة (three.js بالطلب، ثم المحرّك ثنائي الأبعاد لو مفيش WebGL).

import { useEffect, useMemo, useRef, useState } from 'react';
import reg from './places.json';
import { drawLabels, drawScene, makeProjector, type Cam, type Label, type Prim } from '../scene3d/renderer';
import type { Handle } from '../makkah/gl3d';
import { WalkTour } from '../scene3d/WalkTour';

type Src = { work: string; url?: string };
type Pl = { id: string; name_ar: string; confidence: string; form: string; basis_ar: string; dims_note_ar: string; sources: Src[] };
const PLACES = reg.places as Pl[];

// الإحداثيات: س شرقًا من الركن الجنوبي الغربي، ن شمالًا من السور الجنوبي (م)
const W_ = 491;
const E_ = 462;
const N_ = 310;
const S_ = 281;
function corners(): [number, number][] {
  // SW=(0,0) SE=(S,0) NW=(0,W). نقطة NE تبعد N عن NW وE عن SE
  const A: [number, number] = [0, W_];
  const B: [number, number] = [S_, 0];
  const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const a = (N_ * N_ - E_ * E_ + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, N_ * N_ - a * a));
  const mx = A[0] + (a * (B[0] - A[0])) / d;
  const my = A[1] + (a * (B[1] - A[1])) / d;
  const c1: [number, number] = [mx + (h * (B[1] - A[1])) / d, my - (h * (B[0] - A[0])) / d];
  const c2: [number, number] = [mx - (h * (B[1] - A[1])) / d, my + (h * (B[0] - A[0])) / d];
  const NE = c1[0] > c2[0] ? c1 : c2;
  return [[0, 0], [S_, 0], NE, [0, W_]];
}

const STONE: [number, number, number] = [214, 200, 168];
const WHITE: [number, number, number] = [236, 230, 214];
const BLUE: [number, number, number] = [48, 98, 150];
const GOLD: [number, number, number] = [214, 168, 58];
const LEAD: [number, number, number] = [138, 146, 154];

type PresetId = 'all' | 'dome' | 'qibli' | 'map';

function build() {
  const C = corners();
  const Z = (n: number) => -n;
  const prims: Prim[] = [];
  prims.push({ id: 'ground', kind: 'prism', pts: C.map(([x, n]) => [x, Z(n)] as [number, number]), h: 0.5, color: [226, 214, 188] });
  // السور
  // استنتاجي: ارتفاع سور الحرم ٤ م — لا مصدر له في السجل، والأطوال من places.json
  const wallH = 4;
  for (let i = 0; i < 4; i++) {
    const [x1, n1] = C[i];
    const [x2, n2] = C[(i + 1) % 4];
    const len = Math.hypot(x2 - x1, n2 - n1);
    const ang = (Math.atan2(n2 - n1, x2 - x1) * 180) / Math.PI;
    prims.push({ id: `wall${i}`, kind: 'box', x: (x1 + x2) / 2, z: Z((n1 + n2) / 2), w: len, d: 2.2, h: wallH, rot: ang, color: [196, 176, 138] });
  }
  // قبة الصخرة: ضلع ١٨ م، جدار ١١ م، قطر القبة ٢٠ م، تبدأ القبة عند ٢٠٫٤٠ م،
  // والقمة ٣٥٫٣٠ م فوق الساحة وفيها ٤٫١٠ م رأس/تفافيش
  const dx = 129;
  const dn = 240;
  const side = 18;
  const R = side / (2 * Math.sin(Math.PI / 8));
  const oct = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    return [dx + R * Math.cos(a), Z(dn) + R * Math.sin(a)] as [number, number];
  });
  prims.push({ id: 'dome_rock', kind: 'prism', pts: oct, h: 4.5, color: WHITE });
  prims.push({ id: 'dome_rock_u', kind: 'prism', pts: oct, y: 4.5, h: 6.5, color: BLUE });
  prims.push({ id: 'dome_rock_d', kind: 'cyl', x: dx, z: Z(dn), r: 10.3, h: 9, seg: 24, color: [60, 110, 160] });
  // القبة: شرائح أسطوانية متدرجة (٣٥٫٣٠ − ٢٠٫٤٠ = ١٤٫٩٠ م ارتفاعًا، نصف قطر ١٠ م)
  const steps = 8;
  for (let i = 0; i < steps; i++) {
    const t = i / steps;
    const r = 10 * Math.cos(Math.asin(t * 0.97));
    prims.push({ id: `dome_rock_c${i}`, kind: 'cyl', x: dx, z: Z(dn), r, h: 20.4 + (14.9 / steps) * (i + 1), seg: 24, color: GOLD });
  }
  // المسجد القبلي: ٨٠×٥٥ م
  const qx = 170;
  const qn = 30;
  prims.push({ id: 'qibli', kind: 'box', x: qx, z: Z(qn), w: 80, d: 55, h: 13, color: STONE });
  prims.push({ id: 'qibli_roof', kind: 'box', x: qx, z: Z(qn), w: 78, d: 53, h: 14.5, color: [176, 160, 128] });
  for (let i = 0; i < 5; i++) prims.push({ id: `qibli_dome${i}`, kind: 'cyl', x: qx, z: Z(qn), r: 8 - i * 1.5, h: 14.5 + (i + 1) * 1.8, seg: 20, color: LEAD });
  // المآذن الأربع (مواضع وارتفاعات تقريبية)
  // أطول مئذنة (الغوانمة) ٣٨٫٥ م، والباقي ٣٠ م
  const mins: [number, number, number][] = [[8, 8, 38.5], [4, 240, 30], [8, 483, 30], [215, 480, 30]];
  mins.forEach(([x, n, h], i) => {
    prims.push({ id: `min${i}`, kind: 'box', x, z: Z(n), w: 3.6, d: 3.6, h, color: STONE });
    prims.push({ id: `minc${i}`, kind: 'cone', x, z: Z(n), r: 2.6, h: 6, seg: 10, color: LEAD });
  });
  const labels: Label[] = [
    { id: 'dome_rock', text: 'قبة الصخرة', x: dx, y: 38, z: Z(dn), strong: true },
    { id: 'qibli', text: 'المسجد القبلي', x: qx, y: 24, z: Z(qn), strong: true },
    { id: 'minarets', text: 'مئذنة باب المغاربة', x: 8, y: 45, z: Z(8) },
    { id: 'haram', text: 'ساحة الحرم', x: 150, y: 2, z: Z(380), strong: true },
  ];
  return { prims, labels, dome: { x: dx, z: Z(dn) }, qibli: { x: qx, z: Z(qn) } };
}

function camFor(p: PresetId, s: ReturnType<typeof build>): Cam {
  if (p === 'dome') return { theta: Math.PI + 0.55, phi: 1.1, r: 110, tx: s.dome.x, ty: 12, tz: s.dome.z };
  if (p === 'qibli') return { theta: Math.PI + 0.5, phi: 1.05, r: 150, tx: s.qibli.x, ty: 6, tz: s.qibli.z };
  if (p === 'map') return { theta: Math.PI, phi: 0.2, r: 1050, tx: 140, ty: 0, tz: -245 };
  return { theta: Math.PI + 0.6, phi: 0.95, r: 1000, tx: 140, ty: 0, tz: -230 };
}

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'all', label: 'الساحة كلها' },
  { id: 'dome', label: 'قبة الصخرة' },
  { id: 'qibli', label: 'القبلي' },
  { id: 'map', label: 'من فوق' },
];

const INK = '#2c2318';
const INK2 = '#6b5c46';
const LINE = '#e5d9c0';
const CARD = '#fffaf0';
const GREEN = '#1f5e4b';

export default function AqsaSite() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLCanvasElement | null>(null);
  const [preset, setPreset] = useState<PresetId>('all');
  const [sel, setSel] = useState<string | null>(null);
  const [walk, setWalk] = useState(false);
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const handleRef = useRef<Handle | null>(null);
  const hits = useRef<{ id: string; x: number; y: number }[]>([]);
  const scene = useMemo(() => build(), []);
  const camRef = useRef<Cam>(camFor('all', scene));

  useEffect(() => {
    let dead = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('../makkah/gl3d');
        const h = await mod.mountMakkah3D(canvas, scene.prims, camRef.current, { interactive: true });
        if (dead) {
          h?.dispose();
          return;
        }
        if (h) {
          handleRef.current = h;
          setMode('gl');
          return;
        }
      } catch {}
      if (!dead) setMode('2d');
    })();
    return () => {
      dead = true;
      handleRef.current?.dispose();
      handleRef.current = null;
    };
  }, [scene]);

  useEffect(() => {
    camRef.current = camFor(preset, scene);
    handleRef.current?.setCam(camRef.current);
  }, [preset, scene]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mode === 'unknown') return;
    const draw = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const rect = canvas.getBoundingClientRect();
      const W = Math.round(rect.width * dpr);
      const H = Math.round(rect.height * dpr);
      if (W < 4 || H < 4) return;
      let project: (p: number[]) => { x: number; y: number; z: number } | null;
      if (mode === '2d') {
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        project = drawScene(ctx, W, H, camRef.current, scene.prims, '#e9e2d2', { r: 900, color: '#efe6d2' }).project;
      } else {
        const h = handleRef.current;
        project = (p) => {
          const q = h?.project?.(p[0], p[1], p[2]);
          return q && q.on ? { x: q.x, y: q.y, z: 1 } : null;
        };
        void makeProjector;
      }
      const lc = labelRef.current;
      const lctx = lc ? lc.getContext('2d') : null;
      if (!lc || !lctx) return;
      if (lc.width !== W || lc.height !== H) {
        lc.width = W;
        lc.height = H;
      }
      lctx.clearRect(0, 0, W, H);
      const strongOnly = preset === 'all' || preset === 'map';
      drawLabels(lctx, project, scene.labels.filter((l) => !strongOnly || l.strong), { max: 10, font: `${Math.round(13 * dpr)}px Tajawal, Tahoma, sans-serif` });
      hits.current = scene.labels.flatMap((l) => {
        const p = project([l.x, l.y, l.z]);
        return p ? [{ id: l.id, x: p.x, y: p.y }] : [];
      });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [scene, preset, mode]);

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const r = canvas.getBoundingClientRect();
    const dpr = canvas.width / r.width;
    const x = (e.clientX - r.left) * dpr;
    const y = (e.clientY - r.top) * dpr;
    let best: { id: string; d: number } | null = null;
    for (const p of hits.current) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < 46 * dpr && (!best || d < best.d)) best = { id: p.id, d };
    }
    if (best) setSel(best.id);
  };

  const place = PLACES.find((p) => p.id === sel);
  const seg = (a: boolean): React.CSSProperties => ({ border: 0, background: a ? GREEN : 'transparent', color: a ? '#fff' : INK2, font: 'inherit', fontSize: 12.5, padding: '7px 10px', borderRadius: 8, minHeight: 36, cursor: 'pointer' });

  return (
    <div dir="rtl" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#efe6d2', border: `1px solid ${LINE}`, fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <div style={{ padding: '12px 14px 8px' }}>
        <button onClick={() => setWalk(true)} style={{ float: 'left', border: 0, background: GREEN, color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}>
          🚶 امشِ في الساحة
        </button>
        <h2 style={{ margin: 0, fontSize: 17, color: INK }}>المسجد الأقصى المبارك</h2>
        <p style={{ margin: '2px 0 0', fontSize: 12, color: INK2 }}>ساحة الحرم وقبة الصخرة والمسجد القبلي والمآذن</p>
      </div>
      <div style={{ margin: '0 10px', padding: '7px 10px', background: CARD, border: `1px solid ${LINE}`, borderRadius: 10, fontSize: 11.5, color: '#5b4a33', lineHeight: 1.5 }}>
        <b style={{ color: '#8a3b3b' }}>مجسّم تعليمي مبسّط.</b> {reg.meta.notice_ar}
      </div>

      <div style={{ position: 'relative', marginTop: 8, height: 'min(56vh, 420px)', minHeight: 300 }}>
        <canvas ref={canvasRef} onClick={onTap} aria-label="مجسم ثلاثي الأبعاد للمسجد الأقصى" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }} />
        <canvas ref={labelRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      </div>

      <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 10px 0' }}>
        <div style={{ display: 'flex', gap: 3, background: CARD, border: `1px solid ${LINE}`, borderRadius: 11, padding: 3 }}>
          {PRESETS.map((p) => (
            <button key={p.id} aria-pressed={preset === p.id} onClick={() => setPreset(p.id)} style={seg(preset === p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>
      <p style={{ margin: 0, padding: '8px 12px 12px', fontSize: 11, color: INK2, textAlign: 'center' }}>اسحب للدوران، واضغط على اسم معلم لترى مصدره وأبعاده.</p>

      {walk && (
        <WalkTour prims={scene.prims} labels={scene.labels} start={{ x: 170, z: -75, yaw: 0 }} title="ساحة المسجد الأقصى" note="مجسّم تعليمي مبسّط • ما لا مصدر له وُسم استنتاجيًّا" onClose={() => setWalk(false)} />
      )}
      {place && (
        <div style={{ position: 'absolute', insetInline: 0, bottom: 0, maxHeight: '76%', overflow: 'auto', background: '#fffdf7', borderRadius: '16px 16px 0 0', boxShadow: '0 -8px 30px #0002', padding: '14px 16px 18px', zIndex: 20 }}>
          <button onClick={() => setSel(null)} aria-label="إغلاق" style={{ position: 'absolute', insetInlineStart: 12, top: 10, border: 0, background: '#f0e7d5', width: 30, height: 30, borderRadius: '50%', fontSize: 15, color: '#5b4a33', cursor: 'pointer' }}>
            ×
          </button>
          <h3 style={{ margin: '0 0 2px', fontSize: 16, color: INK, paddingInlineStart: 34 }}>{place.name_ar}</h3>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0 9px' }}>
            <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 20, background: place.confidence === 'موثق' ? '#e3efe6' : '#fbf0d8', color: place.confidence === 'موثق' ? GREEN : '#8a6a1f', border: '1px solid #e2d6bd' }}>{place.confidence}</span>
            <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 20, background: '#f0e7d5', color: '#5b4a33', border: '1px solid #e2d6bd' }}>{place.form === 'documented' ? 'الأبعاد من المصدر' : 'الشكل استنتاجي'}</span>
          </div>
          <p style={{ margin: '0 0 6px', fontSize: 13, color: INK }}>{place.basis_ar}</p>
          <dl style={{ margin: '6px 0 0', fontSize: 13, color: INK }}>
            <dt style={{ color: INK2, fontSize: 11, marginTop: 7 }}>الأبعاد</dt>
            <dd style={{ margin: '1px 0 0' }}>{place.dims_note_ar}</dd>
          </dl>
          <p style={{ margin: '10px 0 0', fontSize: 11, color: INK2 }}>المصادر: {place.sources.map((s) => s.work).join(' · ')}</p>
          <p style={{ margin: '8px 0 0', fontSize: 11, color: INK2 }}>{reg.meta.ref_note_ar}</p>
        </div>
      )}
    </div>
  );
}

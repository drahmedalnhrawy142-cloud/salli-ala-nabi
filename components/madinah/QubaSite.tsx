'use client';

// مسجد قباء: مشهد تعليمي رمزي. لا توجد أبعاد موثّقة للبناء الأول، فالمخطّط كله «استنتاجي» بلا مقاييس حقيقية.
// المعلومات المكتوبة مأخوذة من مصادر منشورة (سعودي بيديا، الإسلام سؤال وجواب) وموسومة بها.
// لا تظهر أي شخصية للنبي ﷺ؛ كومة الحجارة رمز لنقله الحجارة مع الصحابة.

import { useEffect, useMemo, useRef, useState } from 'react';
import { drawLabels, drawScene, type Cam, type Label, type Prim } from '../scene3d/renderer';
import type { Handle } from '../makkah/gl3d';
import { WalkTour } from '../scene3d/WalkTour';

type Info = { id: string; title: string; text: string; kind: 'مصدر' | 'استنتاجي'; src: string };

const INFO: Info[] = [
  { id: 'hall', title: 'المسجد', kind: 'استنتاجي', text: 'أول مسجد بُني في الإسلام، وهو المسجد الذي أُسّس على التقوى. بُني سنة ١هـ (٦٢٢م) على طريق الهجرة، على نحو ٣٫٥ كم جنوب غرب المسجد النبوي. الشكل المرسوم هنا رمزي: لا يُعرف تخطيط البناء الأول ولا أبعاده، وليس في المبنى الحالي شيء من البناء الأول.', src: 'سعودي بيديا؛ الإسلام سؤال وجواب (للاتجاه والتاريخ والتأكيد أن المبنى الحالي لا يحوي شيئًا من الأول)' },
  { id: 'well', title: 'بئر قباء', kind: 'مصدر', text: 'سُمّي المسجد وما حوله باسم بئر قباء، ويُعرف أيضًا بمسجد بني عمرو بن عوف. موضع البئر في المشهد رمزي.', src: 'سعودي بيديا' },
  { id: 'stones', title: 'الحجارة', kind: 'مصدر', text: 'ورد أن النبي ﷺ حمل الحجارة بنفسه مع أصحابه في بنائه. الكومة هنا رمز فقط ولا يظهر أحد.', src: 'الإسلام سؤال وجواب' },
  { id: 'house', title: 'دار كلثوم بن الهدم', kind: 'مصدر', text: 'نزل النبي ﷺ عند كلثوم بن الهدم في بني عمرو بن عوف. في مدة الإقامة خلاف: نحو أربعة أيام في رواية، وأربع عشرة ليلة في أخرى. موضع الدار في المشهد رمزي.', src: 'الإسلام سؤال وجواب؛ أريق' },
  { id: 'virtue', title: 'فضل الصلاة فيه', kind: 'مصدر', text: 'جاء في الحديث: «من تطهّر في بيته ثم أتى مسجد قباء فصلّى فيه صلاة كان له كأجر عمرة». وكان النبي ﷺ يزوره كل سبت ماشيًا وراكبًا.', src: 'الإسلام سؤال وجواب؛ سعودي بيديا' },
];

const SAND: [number, number, number] = [226, 210, 176];
const STONE: [number, number, number] = [196, 176, 138];
const WHITE: [number, number, number] = [236, 230, 214];

function build() {
  const prims: Prim[] = [];
  prims.push({ id: 'ground', kind: 'box', x: 0, z: 0, w: 140, d: 120, h: 0.4, color: [214, 188, 140] });
  // استنتاجي: ساحة مسوّرة وبيت صلاة مظلّل بجذوع ونخل — بلا مقاييس موثّقة
  const wall = (id: string, x: number, z: number, w: number, d: number) => prims.push({ id, kind: 'box', x, z, w, d, h: 2.4, color: STONE });
  wall('wn', 0, -30, 60, 1);
  wall('ws', 0, 30, 60, 1);
  wall('we', 30, 0, 1, 60);
  wall('ww', -30, 0, 1, 60);
  prims.push({ id: 'hall', kind: 'box', x: 0, z: 18, w: 40, d: 10, h: 0.5, color: [150, 120, 80] });
  prims.push({ id: 'hall_roof', kind: 'box', x: 0, z: 18, w: 42, d: 11, h: 4.2, color: [120, 94, 62] });
  for (let i = 0; i < 7; i++) prims.push({ id: `col${i}`, kind: 'cyl', x: -18 + i * 6, z: 14, r: 0.5, h: 4, seg: 8, color: [92, 70, 44] });
  prims.push({ id: 'well', kind: 'cyl', x: 18, z: -12, r: 2.2, h: 1.1, seg: 14, color: WHITE });
  prims.push({ id: 'house', kind: 'box', x: -46, z: -20, w: 12, d: 9, h: 3.2, color: [186, 160, 120] });
  for (let i = 0; i < 5; i++) prims.push({ id: `stone${i}`, kind: 'box', x: -8 + (i % 3) * 1.6, z: -8 + Math.floor(i / 3) * 1.6, w: 1.4, d: 1.1, h: 0.7 + (i % 2) * 0.5, color: [170, 160, 140] });
  const palms: [number, number][] = [[-48, 10], [-55, 28], [48, -22], [52, 20], [44, 40], [-44, -40]];
  palms.forEach(([x, z], i) => {
    prims.push({ id: `p${i}`, kind: 'cyl', x, z, r: 0.45, h: 7, seg: 8, color: [112, 84, 52] });
    prims.push({ id: `pl${i}`, kind: 'cone', x, z, y: 7, r: 3.2, h: 2.2, seg: 8, color: [58, 100, 58] });
  });
  const labels: Label[] = [
    { id: 'hall', text: 'مسجد قباء (رمزي)', x: 0, y: 7, z: 18, strong: true },
    { id: 'well', text: 'بئر قباء', x: 18, y: 3, z: -12, strong: true },
    { id: 'stones', text: 'حجارة البناء', x: -7, y: 3, z: -7 },
    { id: 'house', text: 'دار كلثوم بن الهدم', x: -46, y: 5, z: -20 },
  ];
  return { prims, labels };
}

const CAM: Cam = { theta: Math.PI + 0.5, phi: 0.95, r: 210, tx: -12, ty: 2, tz: 0 };

export default function QubaSite() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<Handle | null>(null);
  const hits = useRef<{ id: string; x: number; y: number }[]>([]);
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const [sel, setSel] = useState<string>('hall');
  const [walk, setWalk] = useState(false);
  const scene = useMemo(() => build(), []);
  const camRef = useRef<Cam>(CAM);

  useEffect(() => {
    let dead = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('../makkah/gl3d');
        const h = await mod.mountMakkah3D(canvas, scene.prims, camRef.current, { interactive: true });
        if (dead) { h?.dispose(); return; }
        if (h) { handleRef.current = h; setMode('gl'); return; }
      } catch {}
      if (!dead) setMode('2d');
    })();
    return () => { dead = true; handleRef.current?.dispose(); handleRef.current = null; };
  }, [scene]);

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
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        project = drawScene(ctx, W, H, camRef.current, scene.prims, '#e9e2d2', { r: 400, color: '#efe6d2' }).project;
      } else {
        const h = handleRef.current;
        project = (p) => { const q = h?.project?.(p[0], p[1], p[2]); return q && q.on ? { x: q.x, y: q.y, z: 1 } : null; };
      }
      const lc = labelRef.current;
      const lctx = lc ? lc.getContext('2d') : null;
      if (!lc || !lctx) return;
      if (lc.width !== W || lc.height !== H) { lc.width = W; lc.height = H; }
      lctx.clearRect(0, 0, W, H);
      drawLabels(lctx, project, scene.labels, { max: 10, font: `${Math.round(13 * dpr)}px Tajawal, Tahoma, sans-serif` });
      hits.current = scene.labels.flatMap((l) => { const p = project([l.x, l.y, l.z]); return p ? [{ id: l.id, x: p.x, y: p.y }] : []; });
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [scene, mode]);

  const onTap = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const dpr = c.width / r.width;
    const x = (e.clientX - r.left) * dpr;
    const y = (e.clientY - r.top) * dpr;
    let best: { id: string; d: number } | null = null;
    for (const p of hits.current) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < 46 * dpr && (!best || d < best.d)) best = { id: p.id, d };
    }
    if (best) setSel(best.id);
  };

  const info = INFO.find((i) => i.id === sel) ?? INFO[0];
  return (
    <div dir="rtl" style={{ borderRadius: 14, overflow: 'hidden', background: '#efe6d2', border: '1px solid #e5d9c0', fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <div style={{ padding: '12px 14px 6px' }}>
        <button onClick={() => setWalk(true)} style={{ float: 'left', border: 0, background: '#1f5e4b', color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}>🚶 امشِ في الساحة</button>
        <h2 style={{ margin: 0, fontSize: 17, color: '#2c2318' }}>مسجد قباء — أول مسجد في الإسلام</h2>
        <p style={{ margin: '4px 0 0', fontSize: 11.5, color: '#8a3b3b' }}>مشهد رمزي: تخطيط البناء الأول وأبعاده غير معروفة، فكل ما في الرسم من الشكل والمواضع استنتاجي.</p>
      </div>
      <div style={{ position: 'relative', height: 'min(50vh, 380px)', minHeight: 280 }}>
        <canvas ref={canvasRef} onClick={onTap} aria-label="مشهد رمزي لمسجد قباء" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'manipulation' }} />
        <canvas ref={labelRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', padding: '8px 10px 0' }}>
        {INFO.map((i) => (
          <button key={i.id} onClick={() => setSel(i.id)} aria-pressed={sel === i.id} style={{ border: '1px solid #e2d6bd', background: sel === i.id ? '#1f5e4b' : '#fffaf0', color: sel === i.id ? '#fff' : '#5b4a33', borderRadius: 20, fontSize: 12, padding: '6px 10px', minHeight: 34, cursor: 'pointer' }}>
            {i.title}
          </button>
        ))}
      </div>
      <div style={{ margin: 10, padding: '10px 12px', background: '#fffaf0', border: '1px solid #e5d9c0', borderRadius: 10 }}>
        <b style={{ fontSize: 14, color: '#2c2318' }}>{info.title}</b>{' '}
        <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 20, background: info.kind === 'مصدر' ? '#e3efe6' : '#fbf0d8', color: info.kind === 'مصدر' ? '#1f5e4b' : '#8a6a1f' }}>{info.kind === 'مصدر' ? 'من مصدر' : 'استنتاجي'}</span>
        <p style={{ margin: '6px 0 4px', fontSize: 13, color: '#2c2318', lineHeight: 1.7 }}>{info.text}</p>
        <p style={{ margin: 0, fontSize: 11, color: '#6b5c46' }}>المصدر: {info.src}</p>
      </div>
      {walk && <WalkTour prims={scene.prims} labels={scene.labels} start={{ x: 0, z: -22, yaw: Math.PI }} title="ساحة مسجد قباء (رمزي)" note="مجسّم رمزي • التخطيط استنتاجي" onClose={() => setWalk(false)} />}
    </div>
  );
}

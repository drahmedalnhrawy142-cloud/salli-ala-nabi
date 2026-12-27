'use client';

// الغزوات ثلاثية الأبعاد: بدر وأحد والخندق. الأرقام بمصادرها في البطاقة، والمجسّمات بلا وجوه
// (كل مجسّم يمثّل عددًا ثابتًا من المقاتلين)، والنبي ﷺ لا يُصوَّر. المواضع الدقيقة استنتاجية حيث وُسمت.

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildBattle, BATTLE_LIST, type Battle } from './battles';
import { drawLabels, drawScene, makeProjector, type Cam } from '../scene3d/renderer';
import type { Handle } from '../makkah/gl3d';
import { WalkTour } from '../scene3d/WalkTour';

const INK = '#2c2318';
const INK2 = '#6b5c46';
const LINE = '#e5d9c0';
const CARD = '#fffaf0';
const GREEN = '#1f5e4b';

export default function GhazawatSite() {
  const [bid, setBid] = useState<Battle['id']>('badr');
  const b = useMemo(() => buildBattle(bid), [bid]);
  const [camId, setCamId] = useState('all');
  const [walk, setWalk] = useState(false);
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<Handle | null>(null);
  const camRef = useRef<Cam>(b.cams[0].cam);

  useEffect(() => {
    setCamId('all');
    camRef.current = b.cams[0].cam;
  }, [b]);

  useEffect(() => {
    let dead = false;
    setMode('unknown');
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('../makkah/gl3d');
        const h = await mod.mountMakkah3D(canvas, b.prims, camRef.current, { interactive: true, merge: true, maxPixelRatio: 1.75 });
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
  }, [b]);

  useEffect(() => {
    const c = b.cams.find((x) => x.id === camId) ?? b.cams[0];
    camRef.current = c.cam;
    handleRef.current?.setCam(c.cam);
  }, [camId, b]);

  // اللافتات تُسقط من الكاميرا الفعلية كل إطار فتثبت على مكانها
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mode === 'unknown') return;
    let raf = 0;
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
        project = drawScene(ctx, W, H, camRef.current, b.prims, '#cfe0f0', { r: 2500, color: '#e6d9bf' }).project;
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
      drawLabels(lctx, project, b.labels, { max: 9, plate: 1, font: `${Math.round(13 * dpr)}px Tajawal, Tahoma, sans-serif` });
    };
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [b, mode]);

  const seg = (a: boolean): React.CSSProperties => ({ border: 0, background: a ? GREEN : 'transparent', color: a ? '#fff' : INK2, font: 'inherit', fontSize: 12.5, padding: '7px 10px', borderRadius: 8, minHeight: 36, cursor: 'pointer' });

  return (
    <div dir="rtl" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#efe6d2', border: `1px solid ${LINE}`, fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <div style={{ padding: '12px 14px 6px' }}>
        <button onClick={() => setWalk(true)} style={{ float: 'left', border: 0, background: GREEN, color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}>
          🚶 امشِ في الميدان
        </button>
        <h2 style={{ margin: 0, fontSize: 17, color: INK }}>{b.name}</h2>
        <p style={{ margin: '2px 0 0', fontSize: 12, color: INK2 }}>{b.when}</p>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '4px 10px' }}>
        <div style={{ display: 'flex', gap: 3, background: CARD, border: `1px solid ${LINE}`, borderRadius: 11, padding: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
          {BATTLE_LIST.map((x) => (
            <button key={x.id} aria-pressed={bid === x.id} onClick={() => setBid(x.id)} style={seg(bid === x.id)}>
              {x.label}
            </button>
          ))}
        </div>
      </div>
      <div style={{ margin: '4px 10px 0', padding: '7px 10px', background: CARD, border: `1px solid ${LINE}`, borderRadius: 10, fontSize: 11.5, color: '#5b4a33', lineHeight: 1.5 }}>
        <b style={{ color: '#8a3b3b' }}>مجسّم تعليمي.</b> المجسّمات بلا وجوه ولا يُصوَّر النبي ﷺ. {b.ratio}. الأرقام لها مصادر تحت، ومواضع الصفوف بالضبط استنتاجية إلا ما ذُكر في البطاقات.
      </div>

      <div style={{ position: 'relative', marginTop: 8, height: 'min(52vh, 400px)', minHeight: 280 }}>
        <canvas ref={canvasRef} aria-label={b.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }} />
        <canvas ref={labelRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 10px 0' }}>
        <div style={{ display: 'flex', gap: 3, background: CARD, border: `1px solid ${LINE}`, borderRadius: 11, padding: 3, flexWrap: 'wrap', justifyContent: 'center' }}>
          {b.cams.map((c) => (
            <button key={c.id} aria-pressed={camId === c.id} onClick={() => setCamId(c.id)} style={seg(camId === c.id)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ margin: '10px 10px 12px', background: CARD, border: `1px solid ${LINE}`, borderRadius: 12, padding: '4px 12px 8px' }}>
        {b.facts.map((f) => (
          <div key={f.k} style={{ padding: '7px 0', borderBottom: `1px dashed ${LINE}` }}>
            <div style={{ fontSize: 11, color: INK2 }}>{f.k}</div>
            <div style={{ fontSize: 13.5, color: INK }}>{f.v}</div>
            <div style={{ fontSize: 10.5, color: INK2, opacity: 0.85 }}>المصدر: {f.src}</div>
          </div>
        ))}
      </div>

      {walk && (
        <WalkTour
          prims={b.prims}
          labels={b.labels}
          notes={b.notes}
          start={b.start}
          mountOpts={{ air: { fogNear: 120, fogFar: 1400, fogColor: 0xe8dcc0, horizon: 0.7, dust: 400, overlay: false } }}
          title={b.name}
          note="مجسّم تعليمي • الأرقام لها مصادر في البطاقات"
          onClose={() => setWalk(false)}
        />
      )}
    </div>
  );
}

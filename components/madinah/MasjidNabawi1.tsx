'use client';

// المسجد النبوي في بنائه الأول: سور قامة، عريش على جذوع نخل، أرض مدكوكة.
// الأرقام كلها من masjid1.ts (الوثيقة)، وما لم يُوثَّق موسوم استنتاجي في الملاحظة.

import { useEffect, useMemo, useRef, useState } from 'react';
import { MOSQUE } from './masjid1';
import { drawLabels, drawScene, type Cam } from '../scene3d/renderer';
import type { Handle } from '../makkah/gl3d';
import { WalkTour } from '../scene3d/WalkTour';
import { buildWalkWorld, isIndoor } from './walkMadinah';

type PresetId = 'outside' | 'court' | 'above';

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'outside', label: 'من برّه' },
  { id: 'court', label: 'الصحن' },
  { id: 'above', label: 'من فوق' },
];

const CAMS: Record<PresetId, Cam> = {
  outside: { theta: 5.55, phi: 1.565, r: 27, tx: 0, ty: 1.7, tz: 0 },
  court: { theta: 0.0, phi: 1.57, r: 8, tx: 0, ty: 1.6, tz: -7 },
  above: { theta: 0.7, phi: 0.62, r: 56, tx: -3, ty: 0, tz: -3 },
};

const C = { sand: '#efe6d2', ink: '#2c2318', ink2: '#6b5c46', line: '#e5d9c0', card: '#fffaf0', doc: '#1f5e4b' };

// خامات مصوّرة حقيقية (CC0) بحسب نوع الجسم — المصدر في public/tex/SOURCES.md
const PBR_RULES: [RegExp, 'mud' | 'earth' | 'sand' | 'trunk' | 'reed' | 'wood' | 'cloth', number][] = [
  // الجدران والدور على خامة اللبن المرسومة بمدامك صحيحة المقاس، لا صورة الطين الملساء:
  // الصورة كانت بتدّي دورة ٠٫٢٧ م فكانت الحيطة بتتقرأ خشب.
  // أرض الصحن: صورة تراب مدكوك بحصى صغير — الخامة كانت صح والغلط كان في حساب التكرار
  [/^(earth|market_ground)$/, 'earth', 2.6],
  [/^(drift_|apron_)/, 'sand', 1.4],
  [/^trunk_/, 'trunk', 0.55],
  [/^(roof_|rib_|ribu_|deck_under|suffa_roof|eave)/, 'reed', 0.9],
  [/^person_/, 'cloth', 0.6],
];
const withPbr = (prims: import('../scene3d/renderer').Prim[]) =>
  prims.map((pr) => {
    const hit = PBR_RULES.find(([re]) => re.test(pr.id));
    return hit ? { ...pr, pbr: hit[1], tile: hit[2] } : pr;
  });

export default function MasjidNabawi1({ bare = false }: { bare?: boolean } = {}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLCanvasElement | null>(null);
  const handleRef = useRef<Handle | null>(null);
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const [preset, setPreset] = useState<PresetId>('outside');
  const [walk, setWalk] = useState(false);
  // المشهد الأول هو نفس عالم المشي: أبواب مفتوحة وحجرات مجوّفة وناس يتحركون
  const world = useMemo(() => buildWalkWorld(), []);
  const scene = useMemo(() => ({ prims: world.prims, labels: world.labels, bounds: { x: MOSQUE.lengthM / 2, z: MOSQUE.widthM / 2 } }), [world]);
  const walkW = walk ? world : null;
  const cam = CAMS[preset];

  useEffect(() => {
    let dead = false;
    let animRaf = 0;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('../makkah/gl3d');
        const h = await mod.mountMakkah3D(canvas, withPbr(scene.prims), cam, { interactive: true, merge: true, props: world.props, maxPixelRatio: 1.75, pbr: true, env: '/tex/env.hdr', light: { exposure: 1.05, hemi: 0.95, sun: 2.2, sunPos: [-46, 54, 58] }, air: { fogNear: 22, fogFar: 260, fogColor: 0xd9d0bd, horizon: 0.78, dust: 520, overlay: false } });
        if (dead) {
          h?.dispose();
          return;
        }
        if (h) {
          handleRef.current = h;
          setMode('gl');
          const tick = (ts: number) => {
            if (dead) return;
            for (const m of world.animate(ts / 1000)) h.move?.(m.id, m.x, m.z);
            animRaf = requestAnimationFrame(tick);
          };
          animRaf = requestAnimationFrame(tick);
          return;
        }
      } catch {}
      if (!dead) setMode('2d');
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(animRaf);
      handleRef.current?.dispose();
      handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene]);

  // تغيير الكاميرا (زر «من فوق» مثلًا) يصل للمحرك فورًا
  useEffect(() => {
    if (mode === 'gl') handleRef.current?.setCam(cam);
  }, [cam, mode]);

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
      // اللافتات تُسقط من الكاميرا الحالية كل إطار: تثبت على مكانها ولا تتحرك مع الصورة
      let project: (p: [number, number, number]) => { x: number; y: number; z: number } | null;
      if (mode === '2d') {
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        project = drawScene(ctx, W, H, cam, scene.prims, '#cfe0f0', { r: 900, color: '#e6d9bf' }).project;
      } else {
        const h = handleRef.current;
        project = (p) => {
          const q = h?.project?.(p[0], p[1], p[2]);
          if (!q || !q.on) return null;
          return { x: q.x, y: q.y, z: 1 };
        };
      }
      const lc = labelRef.current;
      const lctx = lc ? lc.getContext('2d') : null;
      if (!lc || !lctx) return;
      if (lc.width !== W || lc.height !== H) {
        lc.width = W;
        lc.height = H;
      }
      lctx.clearRect(0, 0, W, H);
      const pad = 18 * dpr;
      drawLabels(
        lctx,
        (pt) => {
          const r = project(pt as [number, number, number]);
          if (!r) return null;
          if (r.x < pad || r.x > W - pad || r.y < pad || r.y > H - pad) return null;
          return { x: r.x, y: r.y - 16 * dpr, z: r.z };
        },
        scene.labels,
        { max: 12, plate: 1, font: `${Math.round(13 * dpr)}px Tajawal, Tahoma, sans-serif` },
      );
    };
    const loop = () => {
      draw();
      raf = requestAnimationFrame(loop);
    };
    loop();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [scene, cam, mode]);

  if (bare) {
    return (
      <div dir="rtl" style={{ position: 'absolute', inset: 0, background: C.sand, fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
        <canvas ref={labelRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
    );
  }

  const btn = (active: boolean): React.CSSProperties => ({
    border: `1px solid ${active ? C.doc : C.line}`,
    background: active ? C.doc : C.card,
    color: active ? '#fff' : C.ink2,
    borderRadius: 8,
    fontSize: 12,
    padding: '6px 10px',
    cursor: 'pointer',
  });

  return (
    <div dir="rtl" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: C.sand, border: `1px solid ${C.line}`, fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <div style={{ padding: '12px 14px 8px' }}>
        <h2 style={{ margin: 0, fontSize: 17, color: C.ink }}>المسجد النبوي في بنائه الأول</h2>
        <p style={{ margin: '2px 0 0', fontSize: 12, color: C.ink2 }}>
          ٦٣ ذراعًا في ٥٤ وثلثي الذراع (نحو ٣٠ × ٢٦ م) • سور قامة ١٫٨ م • عريش سبعة أذرع • لا قبة ولا مئذنة ولا رخام
        </p>
      </div>
      <div style={{ position: 'relative', width: '100%', aspectRatio: '390 / 420', background: '#efe6d2' }}>
        <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
        <canvas ref={labelRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
      </div>
      <div style={{ display: 'flex', gap: 6, padding: '8px 10px', flexWrap: 'wrap' }}>
        {PRESETS.map((p) => (
          <button key={p.id} onClick={() => setPreset(p.id)} style={btn(preset === p.id)}>{p.label}</button>
        ))}
        <button onClick={() => setWalk(true)} style={{ ...btn(false), marginInlineStart: 'auto', background: C.doc, color: '#fff', borderColor: C.doc }}>
          🚶 امشِ في المسجد
        </button>
      </div>
      <p style={{ margin: '0 8px 10px', fontSize: 11, color: C.ink2, lineHeight: 1.7 }}>
        الأبعاد من الوثيقة: ٦٣ × ٥٤ وثلثي الذراع، وسماكة السور ذراع ونصف (٠٫٦٩ م)، والعريش سبعة أذرع.
        ما لم يُوثَّق — عمق الظلة ومواضع الأعمدة — استنتاجي.
      </p>
      {walk && walkW && (
        <WalkTour
          prims={walkW.prims}
          labels={walkW.labels}
          notes={walkW.notes}
          indoor={isIndoor}
          animate={walkW.animate}
          mountOpts={walkW.mountOpts}
          start={
            typeof window !== 'undefined' && /walk=court/.test(window.location.search)
              ? { x: 0, z: 2, yaw: 0 }
              : walkW.start
          }
          title="المسجد النبوي في بنائه الأول"
          note="إعادة بناء من النصوص: لا قبة ولا مئذنة ولا رخام، وكل ما لم يُوثَّق موسوم استنتاجي"
          onClose={() => setWalk(false)}
        />
      )}
    </div>
  );
}

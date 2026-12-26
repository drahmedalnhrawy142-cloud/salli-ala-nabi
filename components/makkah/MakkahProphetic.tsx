'use client';

// مكة زمن النبوة: مشهد واحد داخل شبكة المشاهد. كل ما يُرسم هنا من places.json،
// وما ليس في السجل لا يُرسم. لا شخص، ولا داخل البيت، ولا مسجد — لأنه لم يكن.

import { useEffect, useMemo, useRef, useState } from 'react';
import places from './places.json';
import { buildScene, COLORS, type PresetId, type Registry, type StateId } from './build';
import { drawLabels, drawMarks, drawScene, makeProjector } from '../scene3d/renderer';
import type { Handle } from './gl3d';
import { WalkTour } from '../scene3d/WalkTour';

const REG = places as unknown as Registry;

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'all', label: 'المنطقة كلها' },
  { id: 'front', label: 'قدام البيت' },
  { id: 'above_kaaba', label: 'البيت من فوق' },
  { id: 'map', label: 'خريطة من فوق' },
];

const STATES: { id: StateId; label: string }[] = [
  { id: 'quraysh', label: 'بناء قريش' },
  { id: 'zubayr', label: 'ابن الزبير ٦٥هـ' },
  { id: 'hajjaj', label: 'ردّ الحجاج' },
];

const C = {
  sand: '#efe6d2',
  ink: '#2c2318',
  ink2: '#6b5c46',
  line: '#e5d9c0',
  card: '#fffaf0',
  doc: '#1f5e4b',
  prob: '#8a6a1f',
  inf: '#8a3b3b',
};

const chip = (bg: string, fg: string, border: string): React.CSSProperties => ({
  fontSize: 11,
  padding: '3px 8px',
  borderRadius: 20,
  background: bg,
  color: fg,
  border: `1px solid ${border}`,
});

export default function MakkahProphetic() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRef = useRef<HTMLCanvasElement | null>(null);
  const glTried = useRef(false);
  const [preset, setPreset] = useState<PresetId>('front');
  const [stateId, setStateId] = useState<StateId>('quraysh');
  const [sel, setSel] = useState<{ kind: 'place' | 'state'; id: string } | null>(null);
  const [labelsOn, setLabelsOn] = useState(true);
  const [walk, setWalk] = useState(false);
  const walkScene = useMemo(() => (walk ? buildScene(REG, stateId, 'all') : null), [walk, stateId]);

  const scene = useMemo(() => buildScene(REG, stateId, preset), [stateId, preset]);
  const state = scene.state;
  const hits = useRef<{ id: string; x: number; y: number }[]>([]);

  // المشهد: three.js لو اتوفّر، وإلا المحرّك ثنائي الأبعاد. التسميات دائمًا على طبقة فوق.
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const handleRef = useRef<Handle | null>(null);

  useEffect(() => {
    let dead = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('./gl3d');
        const h = await mod.mountMakkah3D(canvas, scene.prims, scene.cam, { interactive: true });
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
    // نبنيه مرة لكل حالة مشهد (الحالة أو المجموعة)، لا لكل تغيير في التسميات
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        project = drawScene(ctx, W, H, scene.cam, scene.prims, '#e9e2d2', { r: 620, color: COLORS.sand }).project;
      } else {
        project = makeProjector(scene.cam, W, H).project;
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
      const list = labelsOn ? scene.labels.filter((l) => !strongOnly || l.strong) : [];
      // التسميات جوه الإطار وما فوق الشيء اللي بتسمّيه
      // التسمية تظهر بس لو مرساها جوه الإطار، وما تتحركش للطرف
      const pad = 18 * dpr;
      const safe = (p: { x: number; y: number }) => ({
        x: p.x,
        y: p.y - 18 * dpr,
      });
      const inFrame = (p: { x: number; y: number }) =>
        p.x > pad && p.x < W - pad && p.y > pad && p.y < H - pad;
      drawLabels(
        lctx,
        (pt) => {
          const r = project(pt);
          if (!r || !inFrame(r)) return null;
          return { ...r, ...safe(r) };
        },
        list,
        {
          max: strongOnly ? 10 : 34,
          font: `${Math.round(13 * dpr)}px Tajawal, Tahoma, sans-serif`,
        },
      );
      drawMarks(lctx, project, scene.marks ?? [], {
        font: `${Math.round(12 * dpr)}px Tajawal, Tahoma, sans-serif`,
      });
      const pts: { id: string; x: number; y: number }[] = [];
      for (const l of scene.labels) {
        const p = project([l.x, l.y, l.z]);
        if (p) pts.push({ id: l.id, x: p.x, y: p.y });
      }
      hits.current = pts;
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(canvas);
    return () => ro.disconnect();
  }, [scene, preset, labelsOn, mode]);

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
    if (!best) return;
    if (best.id === 'kaaba' || best.id === 'hijr') setSel({ kind: 'state', id: stateId });
    else setSel({ kind: 'place', id: best.id });
  };

  const selPlace = sel?.kind === 'place' ? REG.places.find((p) => p.id === sel.id) : undefined;

  const segBtn = (active: boolean): React.CSSProperties => ({
    border: 0,
    background: active ? C.doc : 'transparent',
    color: active ? '#fff' : C.ink2,
    font: 'inherit',
    fontSize: 12.5,
    padding: '7px 10px',
    borderRadius: 8,
    minHeight: 36,
    cursor: 'pointer',
  });

  return (
    <div dir="rtl" style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: C.sand, border: `1px solid ${C.line}`, fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <div style={{ padding: '12px 14px 8px' }}>
        <button
          onClick={() => setWalk(true)}
          style={{ float: 'left', border: 0, background: C.doc, color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}
        >
          🚶 امشِ في مكة
        </button>
        <h2 style={{ margin: 0, fontSize: 17, color: C.ink }}>مكة زمن النبوة</h2>
        <p style={{ margin: '2px 0 0', fontSize: 12, color: C.ink2 }}>العرصة والبيت في وسطها، ودور محدقة بها، بلا مسجد</p>
      </div>

      <div style={{ margin: '0 10px', padding: '7px 10px', background: C.card, border: `1px solid ${C.line}`, borderRadius: 10, fontSize: 11.5, color: '#5b4a33', lineHeight: 1.5 }}>
        <b style={{ color: C.inf }}>لا مسجد هنا.</b> في زمن النبي ﷺ لم يكن بمكة مسجد ولا جدار، إنما عرصة والبيت في وسطها ودور محدقة بها. وهذا إعادة بناء: المواضع من المصادر، والأشكال ليست كذلك.
      </div>

      <div style={{ position: 'relative', marginTop: 8, height: 'min(56vh, 420px)', minHeight: 300, background: C.sand }}>
        <canvas
          ref={canvasRef}
          onClick={onTap}
          aria-label="مشهد مكة ثلاثي الأبعاد"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation' }}
        />
        <canvas
          ref={labelRef}
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
        />
      </div>

      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap', padding: '8px 10px 0' }}>
        <div style={{ display: 'flex', gap: 3, background: C.card, border: `1px solid ${C.line}`, borderRadius: 11, padding: 3 }}>
          {PRESETS.map((p) => (
            <button key={p.id} aria-pressed={preset === p.id} onClick={() => setPreset(p.id)} style={segBtn(preset === p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', padding: '6px 10px 0' }}>
        <div style={{ display: 'flex', gap: 3, background: C.card, border: `1px solid ${C.line}`, borderRadius: 11, padding: 3 }}>
          {STATES.map((s) => (
            <button key={s.id} aria-pressed={stateId === s.id} onClick={() => setStateId(s.id)} style={segBtn(stateId === s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={() => setSel({ kind: 'state', id: stateId })}
        style={{ display: 'block', width: 'calc(100% - 20px)', margin: '8px 10px 0', textAlign: 'right', background: C.card, border: `1px solid ${C.line}`, borderRadius: 9, padding: '6px 10px', fontSize: 12, color: '#5b4a33', cursor: 'pointer' }}
      >
        <b style={{ color: C.ink }}>{state.name_ar}</b> · {state.date_ar} · ارتفاع {state.height_cubits} ذراعاً · الحجر: {state.hijr}
      </button>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', alignItems: 'center', padding: '8px 10px 12px', fontSize: 11, color: '#5b4a33', flexWrap: 'wrap' }}>
        <span>
          <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: '#a9762f', marginInlineEnd: 4, verticalAlign: -1 }} />
          دار مسمّاة
        </span>
        <span>
          <i
            style={{
              display: 'inline-block',
              width: 10,
              height: 10,
              borderRadius: 2,
              background: 'repeating-linear-gradient(45deg,#b0a086,#b0a086 2px,#efe6d2 2px,#efe6d2 4px)',
              border: '1px solid #8d7a63',
              marginInlineEnd: 4,
              verticalAlign: -1,
            }}
          />
          بيوت لا تُنسب
        </span>
        <span>
          <i style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: '#baac92', marginInlineEnd: 4, verticalAlign: -1 }} />
          جبال
        </span>
        <button
          onClick={() => setLabelsOn((v) => !v)}
          aria-pressed={labelsOn}
          style={{ border: `1px solid ${C.line}`, background: labelsOn ? C.doc : C.card, color: labelsOn ? '#fff' : C.ink2, borderRadius: 8, fontSize: 11, padding: '4px 9px', cursor: 'pointer' }}
        >
          التسميات
        </button>
      </div>

      {walk && walkScene && (
        <WalkTour
          prims={walkScene.prims}
          labels={walkScene.labels}
          start={{ x: 22, z: -22, yaw: (-135 * Math.PI) / 180 }}
          title="مكة زمن النبوة"
          note="إعادة بناء: المواضع من المصادر والأشكال ليست كذلك • لا مسجد ولا جدار في هذا الزمن"
          onClose={() => setWalk(false)}
        />
      )}
      {sel && (
        <div
          style={{
            position: 'absolute',
            insetInline: 0,
            bottom: 0,
            maxHeight: '76%',
            overflow: 'auto',
            background: '#fffdf7',
            borderRadius: '16px 16px 0 0',
            boxShadow: '0 -8px 30px #0002',
            padding: '14px 16px 18px',
            zIndex: 20,
          }}
        >
          <button
            onClick={() => setSel(null)}
            aria-label="إغلاق"
            style={{ position: 'absolute', insetInlineStart: 12, top: 10, border: 0, background: '#f0e7d5', width: 30, height: 30, borderRadius: '50%', fontSize: 15, color: '#5b4a33', cursor: 'pointer' }}
          >
            ×
          </button>
          {sel.kind === 'state' ? (
            <div>
              <h3 style={{ margin: '0 0 2px', fontSize: 16, color: C.ink, paddingInlineStart: 34 }}>{state.name_ar}</h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0 9px' }}>
                <span style={chip('#f0e7d5', '#5b4a33', '#e2d6bd')}>{state.date_ar}</span>
                <span style={chip('#f0e7d5', '#5b4a33', '#e2d6bd')}>ارتفاع {state.height_cubits} ذراعاً</span>
                <span style={chip('#f0e7d5', '#5b4a33', '#e2d6bd')}>دعامات: {state.supports}</span>
              </div>
              <dl style={{ margin: '6px 0 0', fontSize: 13, color: C.ink }}>
                <dt style={{ color: C.ink2, fontSize: 11, marginTop: 7 }}>الأضلاع الأربعة (ذراعاً)</dt>
                <dd style={{ margin: '1px 0 0' }}>
                  الأسود–الشامي {state.sides_cubits.black_shami} · الشامي–الغربي {state.sides_cubits.shami_gharbi} · الغربي–اليماني{' '}
                  {state.sides_cubits.gharbi_yemeni} · اليماني–الأسود {state.sides_cubits.yemeni_black}
                </dd>
                <dt style={{ color: C.ink2, fontSize: 11, marginTop: 7 }}>الحجر</dt>
                <dd style={{ margin: '1px 0 0' }}>{state.hijr}</dd>
                <dt style={{ color: C.ink2, fontSize: 11, marginTop: 7 }}>الأبواب</dt>
                <dd style={{ margin: '1px 0 0' }}>{state.doors}</dd>
              </dl>
              <blockquote style={{ margin: '7px 0', padding: '8px 10px', borderInlineStart: '3px solid #d9c49a', background: '#faf5ea', borderRadius: '0 8px 8px 0', fontSize: 13, color: '#43362a' }}>
                {state.quote_ar}
              </blockquote>
              <p style={{ margin: 0, fontSize: 11, color: C.ink2 }}>
                {state.sources.map((s) => `${s.work}${s.loc ? '، ' + s.loc : ''}`).join(' · ')}
              </p>
            </div>
          ) : selPlace ? (
            <div>
              <h3 style={{ margin: '0 0 2px', fontSize: 16, color: C.ink, paddingInlineStart: 34 }}>{selPlace.name_ar}</h3>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0 9px' }}>
                <span
                  style={
                    selPlace.confidence === 'موثق'
                      ? chip('#e3efe6', C.doc, '#bcd8c6')
                      : selPlace.confidence === 'مرجح'
                        ? chip('#fbf0d8', C.prob, '#eadcb5')
                        : chip('#f6ecec', C.inf, '#e8cccc')
                  }
                >
                  {selPlace.confidence}
                </span>
                <span style={chip('#f0e7d5', '#5b4a33', '#e2d6bd')}>{selPlace.form === 'documented' ? 'الشكل من المصدر' : 'الشكل استنتاجي'}</span>
                <span style={chip('#f0e7d5', '#5b4a33', '#e2d6bd')}>{selPlace.group}</span>
              </div>
              {selPlace.basis_ar && <p style={{ margin: '0 0 6px', fontSize: 13, color: C.ink }}>{selPlace.basis_ar}</p>}
              {selPlace.quote_ar && (
                <blockquote style={{ margin: '7px 0', padding: '8px 10px', borderInlineStart: '3px solid #d9c49a', background: '#faf5ea', borderRadius: '0 8px 8px 0', fontSize: 13, color: '#43362a' }}>
                  {selPlace.quote_ar}
                </blockquote>
              )}
              <dl style={{ margin: '6px 0 0', fontSize: 13, color: C.ink }}>
                {selPlace.dims_note_ar && (
                  <>
                    <dt style={{ color: C.ink2, fontSize: 11, marginTop: 7 }}>الأبعاد</dt>
                    <dd style={{ margin: '1px 0 0' }}>{selPlace.dims_note_ar}</dd>
                  </>
                )}
                {selPlace.today_ar && (
                  <>
                    <dt style={{ color: C.ink2, fontSize: 11, marginTop: 7 }}>اليوم</dt>
                    <dd style={{ margin: '1px 0 0' }}>{selPlace.today_ar}</dd>
                  </>
                )}
              </dl>
              <p style={{ margin: '8px 0 0', fontSize: 11, color: C.ink2 }}>
                {(selPlace.sources ?? []).map((s) => `${s.work}${s.loc ? '، ' + s.loc : ''}`).join(' · ')}
              </p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

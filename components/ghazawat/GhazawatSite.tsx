'use client';

// الغزوات ثلاثية الأبعاد: بدر وأحد والخندق. الأرقام بمصادرها في البطاقة، والمجسّمات بلا وجوه
// (كل مجسّم يمثّل عددًا ثابتًا من المقاتلين)، والنبي ﷺ لا يُصوَّر. المواضع الدقيقة استنتاجية حيث وُسمت.

import { useEffect, useMemo, useRef, useState } from 'react';
import { buildBattle, BATTLE_LIST, type Battle } from './battles';
import { drawLabels, drawScene, makeProjector, type Cam } from '../scene3d/renderer';
import type { Handle } from '../makkah/gl3d';
import { WalkTour } from '../scene3d/WalkTour';
import { buildShots, lerpCam } from './film';
import { buildStory, offsetAt, storyGroups } from './story';
import { createBattleAudio, type BattleAudio } from './battleAudio';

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
  const [film, setFilm] = useState(false);
  const [shotI, setShotI] = useState(0);
  const [fade, setFade] = useState(1);
  const [prog, setProg] = useState(0);
  const shots = useMemo(() => buildShots(b), [b]);
  const skipRef = useRef(0);
  const povRef = useRef(false);
  const grainRef = useRef<HTMLDivElement | null>(null);
  const [bar, setBar] = useState(0);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const story = useMemo(() => buildStory(b), [b]);
  const audioRef = useRef<BattleAudio | null>(null);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  const baseRef = useRef<Map<string, [number, number]>>(new Map());
  /** يضع كل مجموعة متحركة في موضعها عند اللقطة shot وتقدّمها t */
  const applyOffsets = (shot: number, t: number, zero = false) => {
    for (const g of storyGroups(story)) {
      const [ox, oz] = zero ? [0, 0] : offsetAt(story, g, shot, t);
      handleRef.current?.move?.(`animg_${g}`, ox, oz);
      if (mode === '2d') {
        for (const p of b.prims) {
          if (p.kind === 'prism' || !String(p.id).startsWith(`animg_${g}_`)) continue;
          const base = baseRef.current.get(String(p.id));
          if (base) {
            p.x = base[0] + ox;
            p.z = base[1] + oz;
          }
        }
      }
    }
  };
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
        const h = await mod.mountMakkah3D(canvas, b.prims, camRef.current, { interactive: true, merge: true, maxPixelRatio: 1.75, air: { fogNear: 260, fogFar: 2400, fogColor: 0xe8dcc0, horizon: 0.7, dust: 500, overlay: false } });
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

  // وضع الفيلم: الكاميرا تتحرك وحدها بين لقطات مولَّدة من البطاقات الموثّقة
  useEffect(() => {
    if (!film || mode === 'unknown') return;
    let raf = 0;
    let i = 0;
    let t0 = performance.now();
    setShotI(0);
    baseRef.current = new Map();
    for (const p of b.prims) if (p.kind !== 'prism' && String(p.id).startsWith('animg_')) baseRef.current.set(String(p.id), [p.x, p.z]);
    const au = createBattleAudio();
    audioRef.current = au;
    au?.setMuted(mutedRef.current);
    {
      // شريط سينمائي: ٢٫٣٩:١ على الشاشات العريضة، وأضيق قليلًا على الهاتف الطولي
      const r = wrapRef.current?.getBoundingClientRect();
      if (r) {
        const ratio = Math.max(1.5, Math.min(2.39, (r.width / r.height) * 1.6));
        setBar(Math.max(0, (r.height - r.width / ratio) / 2));
      }
    }
    applyOffsets(0, 0);
    const step = (now: number) => {
      if (skipRef.current) {
        i = Math.min(shots.length, i + skipRef.current);
        if (i < 0) i = 0;
        skipRef.current = 0;
        t0 = now;
        setShotI(i);
      }
      if (i >= shots.length) {
        setFilm(false);
        return;
      }
      const sh = shots[i];
      const el = now - t0;
      if (el >= sh.dur) {
        i++;
        t0 = now;
        if (i < shots.length) setShotI(i);
        raf = requestAnimationFrame(step);
        return;
      }
      applyOffsets(i, el / sh.dur);
      const snd = i >= 1 && i <= story.chapters.length ? story.chapters[i - 1].snd : undefined;
      audioRef.current?.set(snd ?? {});
      povRef.current = !!sh.pov;
      let c = lerpCam(sh.from, sh.to, sh.pov ? el / sh.dur + 0.06 * Math.sin((el / sh.dur) * Math.PI * 2) : el / sh.dur);
      if (sh.pov) {
        // كاميرا محمولة باليد: اهتزاز خفيف وارتجاج خطوات
        const tt = now / 1000;
        c = { ...c, theta: c.theta + 0.006 * Math.sin(tt * 1.9) + 0.004 * Math.sin(tt * 4.3), phi: c.phi + 0.006 * Math.sin(tt * 2.7), ty: c.ty + 0.05 * Math.abs(Math.sin(tt * 4.4)) };
      }
      if (grainRef.current && Math.floor(now / 70) % 2 === 0) grainRef.current.style.backgroundPosition = `${Math.random() * 200}px ${Math.random() * 200}px`;
      camRef.current = c;
      handleRef.current?.setCam(c, true);
      setFade(Math.min(1, Math.min(el, sh.dur - el) / 700));
      setProg((i + el / sh.dur) / shots.length);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      setFade(1);
      povRef.current = false;
      applyOffsets(0, 0, true);
      audioRef.current?.dispose();
      audioRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [film, mode, shots]);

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
      if (povRef.current && lc) {
        lc.getContext('2d')?.clearRect(0, 0, lc.width, lc.height);
        return;
      }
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
        <button onClick={() => setFilm((v) => !v)} style={{ float: 'left', marginLeft: 6, border: 0, background: film ? '#8a3b3b' : '#2c2318', color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}>
          {film ? '⏹ إيقاف' : '🎬 شاهدها كفيلم'}
        </button>
        <button onClick={() => { setFilm(false); setWalk(true); }} style={{ float: 'left', border: 0, background: GREEN, color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}>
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

      <div style={{ position: 'relative', marginTop: 8, height: film ? 'min(66vh, 520px)' : 'min(52vh, 400px)', minHeight: 280, background: '#000' }} ref={wrapRef}>
        <canvas ref={canvasRef} aria-label={b.name} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'manipulation', filter: film ? 'contrast(1.1) saturate(.82) sepia(.16) brightness(.96)' : undefined }} />
        <canvas ref={labelRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }} />
        {film && shots[shotI] && (
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto', direction: 'rtl' }}>
            <div style={{ position: 'absolute', inset: 0, background: '#000', opacity: 1 - fade, transition: 'opacity .1s' }} />
            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: bar || '9%', background: '#000' }} />
            <div ref={grainRef} style={{ position: 'absolute', inset: 0, opacity: 0.16, mixBlendMode: 'overlay', pointerEvents: 'none', backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='200' height='200' filter='url(%23n)'/></svg>\")" }} />
            <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.5) 100%)' }} />
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, minHeight: bar || '30%', background: bar ? 'linear-gradient(transparent,#000 14px)' : 'linear-gradient(transparent,#000 55%)', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', padding: '0 14px 12px', opacity: fade, color: '#f3e8cf' }}>
              <div style={{ fontSize: 16, color: '#e4c46e', marginBottom: 3 }}>{shots[shotI].title}</div>
              <div style={{ fontSize: 12.5, lineHeight: 1.65, whiteSpace: 'pre-line' }}>{shots[shotI].text}</div>
              {shots[shotI].src && <div style={{ fontSize: 9.5, opacity: 0.6, marginTop: 3 }}>المصدر: {shots[shotI].src}</div>}
            </div>
            <div style={{ position: 'absolute', top: bar || '9%', left: 0, right: 0, height: 2, background: 'rgba(255,255,255,.15)' }}>
              <div style={{ width: `${prog * 100}%`, height: '100%', background: '#e4c46e', marginInlineStart: 'auto' }} />
            </div>
            <button onClick={() => { const m = !mutedRef.current; mutedRef.current = m; setMuted(m); audioRef.current?.setMuted(m); }} style={{ position: 'absolute', top: bar ? bar + 8 : '11%', right: 10, border: 0, background: 'rgba(0,0,0,.5)', color: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 12 }}>
              {muted ? '🔇 الصوت' : '🔊 الصوت'}
            </button>
            <button onClick={() => { skipRef.current = 1; }} style={{ position: 'absolute', top: bar ? bar + 8 : '11%', left: 10, border: 0, background: 'rgba(0,0,0,.5)', color: '#fff', borderRadius: 8, padding: '6px 10px', fontSize: 12 }}>
              التالي ⏭
            </button>
          </div>
        )}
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

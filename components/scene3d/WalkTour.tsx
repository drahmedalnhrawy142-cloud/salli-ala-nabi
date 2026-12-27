'use client';

// جولة مشي بمنظور الشخص الأول داخل أي مشهد مبني من Prim (مكة، المدينة…).
// الكاميرا على ارتفاع العين (١٫٦٥ م)؛ عصا حركة على اليسار، وسحب الشاشة للنظر.
// لا شخص ولا شكل بشري في المشهد: يرى الزائر المكان فقط.
// three.js بالطلب عبر محرّك مكة، ولو غاب WebGL يرجع للمحرّك ثنائي الأبعاد.

import { createWalkAudio, type WalkAudio } from './walkAudio';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { drawScene, type Cam, type Label, type Prim } from './renderer';
import type { Handle } from '../makkah/gl3d';

const NO_GATES: { x: number; z: number; w: number; d: number }[] = [];
export type WalkStart = { x: number; z: number; yaw: number; pitch?: number };

const EYE = 1.65;
const RAD = 0.45;

function inPoly(x: number, z: number, pts: [number, number][]): boolean {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, zi] = pts[i];
    const [xj, zj] = pts[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** هل النقطة داخل جسم مانع (ارتفاعه فوق ١٫٢ م)؟ والبوابات تُعبَر */
function makeBlocker(prims: Prim[], gates: { x: number; z: number; w: number; d: number }[]) {
  const solid = prims.filter((p) => {
    if (String(p.id).endsWith('_block')) return true; // حاجز غير مرئي (خندق…)
    if (String(p.id).endsWith('_curtain')) return false; // الستارة تُزاح بالمرور
    if (p.kind === 'prism') return (p.y ?? 0) + p.h > 1.2 && (p.y ?? 0) < 1.2 && (p.alpha ?? 1) >= 0.35;
    return p.h > 1.2 && (p.alpha ?? 1) >= 0.35;
  });
  return (x: number, z: number): boolean => {
    for (const g of gates) if (Math.abs(x - g.x) < g.w / 2 + 0.9 && Math.abs(z - g.z) < g.d / 2 + 0.9) return false;
    for (const p of solid) {
      if (p.kind === 'box') {
        const a = ((p.rot ?? 0) * Math.PI) / 180;
        const dx = x - p.x;
        const dz = z - p.z;
        const lx = dx * Math.cos(a) + dz * Math.sin(a);
        const lz = -dx * Math.sin(a) + dz * Math.cos(a);
        if (Math.abs(lx) < p.w / 2 + RAD && Math.abs(lz) < p.d / 2 + RAD) return true;
      } else if (p.kind === 'cyl') {
        if (Math.hypot(x - p.x, z - p.z) < p.r + RAD) return true;
      } else if (p.kind === 'cone') {
        continue;
      } else if (p.kind === 'prism') {
        if (inPoly(x, z, p.pts)) return true;
        // هامش بسيط حول الحافة
        for (const [dx, dz] of [[RAD, 0], [-RAD, 0], [0, RAD], [0, -RAD]]) if (inPoly(x + dx, z + dz, p.pts)) return true;
      }
    }
    return false;
  };
}

export type WalkNote = { x: number; z: number; r: number; title: string; text: string; src: string };
const NO_NOTES: WalkNote[] = [];

const DIRS = ['شمال', 'شمال شرق', 'شرق', 'جنوب شرق', 'جنوب', 'جنوب غرب', 'غرب', 'شمال غرب'];

export function WalkTour({
  prims,
  labels,
  start,
  title,
  note,
  gates = NO_GATES,
  mountOpts,
  notes = NO_NOTES,
  indoor,
  animate,
  onClose,
}: {
  prims: Prim[];
  labels: Label[];
  start: WalkStart;
  title: string;
  note?: string;
  gates?: { x: number; z: number; w: number; d: number }[];
  /** خيارات مشهد WebGL (إضاءة/ضباب) لتطابق المشهد الأصلي */
  mountOpts?: Record<string, unknown>;
  /** بطاقات وصف تظهر عند الاقتراب من موضع (وصف من الداخل بمصادره) */
  notes?: WalkNote[];
  /** هل الموضع داخل بناء مسقوف؟ (يخفّض الريح ويكتم الخطوات) */
  indoor?: (x: number, z: number) => boolean;
  /** مشاهد حيّة: مواضع أشخاص (معرّفاتهم تبدأ بـ anim_) بالزمن */
  animate?: (t: number) => { id: string; x: number; z: number }[];
  onClose: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const handle = useRef<Handle | null>(null);
  const [mode, setMode] = useState<'unknown' | 'gl' | '2d'>('unknown');
  const pose = useRef({ x: start.x, z: start.z, yaw: start.yaw, pitch: start.pitch ?? 0 });
  const joy = useRef({ x: 0, y: 0 });
  const keys = useRef<Record<string, boolean>>({});
  const [run, setRun] = useState(false);
  const runRef = useRef(false);
  const [hud, setHud] = useState({ near: '', dir: DIRS[0] });
  const [hint, setHint] = useState(true);
  const [noteIdx, setNoteIdx] = useState(-1);
  const [noteOpen, setNoteOpen] = useState(true);
  const lastNote = useRef(-1);
  const audio = useRef<WalkAudio | null>(null);
  const [muted, setMuted] = useState(false);
  const indoorRef = useRef(indoor);
  indoorRef.current = indoor;
  const wasIn = useRef(false);
  const vel = useRef({ x: 0, z: 0 });
  const bobAmp = useRef(0);
  const animRef = useRef(animate);
  animRef.current = animate;
  const primById = useMemo(() => new Map(prims.map((q) => [String(q.id), q])), [prims]);
  useEffect(() => {
    const a = createWalkAudio();
    audio.current = a;
    a?.resume();
    const kick = () => a?.resume();
    window.addEventListener('pointerdown', kick);
    return () => {
      window.removeEventListener('pointerdown', kick);
      a?.dispose();
      audio.current = null;
    };
  }, []);
  useEffect(() => {
    audio.current?.setMuted(muted);
  }, [muted]);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const blocked = useMemo(() => makeBlocker(prims, gates), [prims, gates]);
  runRef.current = run;

  const camOf = (): Cam => {
    const { x, z, yaw, pitch } = pose.current;
    const cp = Math.cos(pitch);
    const d = [Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
    return { theta: -yaw, phi: Math.PI / 2 + pitch, r: 1, tx: x + d[0], ty: EYE + d[1], tz: z + d[2] };
  };

  useEffect(() => {
    let dead = false;
    (async () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      try {
        const mod = await import('../makkah/gl3d');
        const h = await mod.mountMakkah3D(canvas, prims, camOf(), { interactive: false, merge: true, maxPixelRatio: 1.5, ...(mountOpts as object) } as never);
        if (dead) {
          h?.dispose();
          return;
        }
        if (h) {
          handle.current = h;
          setMode('gl');
          return;
        }
      } catch {}
      if (!dead) setMode('2d');
    })();
    return () => {
      dead = true;
      handle.current?.dispose();
      handle.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prims]);

  // حلقة الحركة
  useEffect(() => {
    if (mode === 'unknown') return;
    let raf = 0;
    let last = performance.now();
    let bob = 0;
    let hudT = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const p = pose.current;
      const k = keys.current;
      let fx = joy.current.y * -1;
      let sx = joy.current.x;
      if (k.ArrowUp || k.w) fx += 1;
      if (k.ArrowDown || k.s) fx -= 1;
      if (k.ArrowRight || k.d) sx += 1;
      if (k.ArrowLeft || k.a) sx -= 1;
      const mag = Math.min(1, Math.hypot(fx, sx));
      if (k.q) p.yaw -= dt * 1.6;
      if (k.e) p.yaw += dt * 1.6;
      let moved = false;
      // سرعة بتسارع وتباطؤ ناعمين: لا بدء مفاجئ ولا وقوف حادّ، كمشية إنسان
      const top = runRef.current ? 5.2 : 2.4;
      const n = Math.hypot(fx, sx) || 1;
      const tvx = mag > 0.05 ? ((fx / n) * Math.sin(p.yaw) + (sx / n) * Math.cos(p.yaw)) * top * mag : 0;
      const tvz = mag > 0.05 ? ((fx / n) * -Math.cos(p.yaw) + (sx / n) * Math.sin(p.yaw)) * top * mag : 0;
      const ease = 1 - Math.exp(-dt * (mag > 0.05 ? 7 : 9));
      vel.current.x += (tvx - vel.current.x) * ease;
      vel.current.z += (tvz - vel.current.z) * ease;
      const spd = Math.hypot(vel.current.x, vel.current.z);
      if (spd > 0.04) {
        const nx = p.x + vel.current.x * dt;
        const nz = p.z + vel.current.z * dt;
        const stuck = blocked(p.x, p.z);
        if (stuck || !blocked(nx, nz)) {
          p.x = nx;
          p.z = nz;
          moved = true;
        } else if (!blocked(nx, p.z)) {
          p.x = nx;
          vel.current.z *= 0.4;
          moved = true;
        } else if (!blocked(p.x, nz)) {
          p.z = nz;
          vel.current.x *= 0.4;
          moved = true;
        } else {
          vel.current.x = 0;
          vel.current.z = 0;
        }
        if (moved) {
          // الطور يتبع المسافة المقطوعة: الخطوة تساوي ~٠٫٧٥ م
          const before = Math.floor(bob / Math.PI);
          bob += spd * dt * 4.2;
          if (Math.floor(bob / Math.PI) !== before) audio.current?.step(runRef.current, wasIn.current);
        }
      }
      bobAmp.current += (Math.min(1, spd / 2.4) - bobAmp.current) * (1 - Math.exp(-dt * 8));
      {
        const inn = indoorRef.current ? indoorRef.current(p.x, p.z) : false;
        if (inn !== wasIn.current) {
          wasIn.current = inn;
          audio.current?.setIndoor(inn);
        }
      }
      audio.current?.listen(p.x, p.z, p.yaw);
      if (animRef.current) {
        const arr = animRef.current(now / 1000);
        for (const a of arr) {
          if (mode === 'gl') handle.current?.move?.(a.id, a.x, a.z);
          const q = primById.get(a.id) as { x: number; z: number } | undefined;
          if (q) {
            q.x = a.x;
            q.z = a.z;
          }
        }
      }
      const c = camOf();
      const by = Math.sin(bob) * 0.04 * bobAmp.current + Math.sin(bob * 0.5) * 0.006 * bobAmp.current;
      c.ty += by;
      if (mode === 'gl') handle.current?.setCam(c, true);
      else if (moved || hudT === 0) {
        const cv = canvasRef.current;
        const rect = cv?.getBoundingClientRect();
        if (cv && rect && rect.width > 4) {
          const dpr = Math.min(2, window.devicePixelRatio || 1);
          cv.width = Math.round(rect.width * dpr);
          cv.height = Math.round(rect.height * dpr);
          const ctx = cv.getContext('2d');
          if (ctx) drawScene(ctx, cv.width, cv.height, c, prims, '#cfe0f0', { r: 900, color: '#e6d9bf' });
        }
      }
      hudT += dt;
      if (hudT > 0.25 || hudT === dt) {
        hudT = 0.001;
        let near = '';
        let bd = 45;
        for (const l of labels) {
          const d = Math.hypot(l.x - p.x, l.z - p.z);
          if (d < bd) {
            bd = d;
            near = l.text;
          }
        }
        const a = (((p.yaw * 180) / Math.PI) % 360 + 360) % 360;
        const dir = DIRS[Math.round(a / 45) % 8];
        let ni = -1;
        let nd = 1e9;
        notes.forEach((n, i) => {
          const d = Math.hypot(n.x - p.x, n.z - p.z);
          if (d < n.r && d < nd) {
            nd = d;
            ni = i;
          }
        });
        if (ni !== lastNote.current) {
          lastNote.current = ni;
          setNoteIdx(ni);
          if (ni >= 0) setNoteOpen(true);
        }
        setHud((h) => (h.near === near && h.dir === dir ? h : { near, dir }));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const t = window.setTimeout(() => setHint(false), 7000);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, prims, labels, blocked]);

  useEffect(() => {
    const dn = (e: KeyboardEvent) => {
      keys.current[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true;
      if (e.key === 'Escape') onClose();
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false;
    };
    window.addEventListener('keydown', dn);
    window.addEventListener('keyup', up);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', dn);
      window.removeEventListener('keyup', up);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  // النظر بسحب الشاشة
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const onLookDown = (e: React.PointerEvent) => {
    look.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    try {
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };
  const onLookMove = (e: React.PointerEvent) => {
    const l = look.current;
    if (!l || l.id !== e.pointerId) return;
    pose.current.yaw += (e.clientX - l.x) * 0.005;
    pose.current.pitch = Math.max(-0.7, Math.min(0.7, pose.current.pitch - (e.clientY - l.y) * 0.004));
    l.x = e.clientX;
    l.y = e.clientY;
  };
  const onLookUp = () => {
    look.current = null;
  };

  // عصا الحركة
  const joyRef = useRef<HTMLDivElement | null>(null);
  const setJoy = (e: React.PointerEvent) => {
    const el = joyRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const R = r.width / 2;
    let dx = (e.clientX - (r.left + R)) / R;
    let dy = (e.clientY - (r.top + R)) / R;
    const m = Math.hypot(dx, dy);
    if (m > 1) {
      dx /= m;
      dy /= m;
    }
    joy.current = { x: dx, y: dy };
    setKnob({ x: dx, y: dy });
  };
  const joyEnd = () => {
    joy.current = { x: 0, y: 0 };
    setKnob({ x: 0, y: 0 });
  };

  const btn: React.CSSProperties = { border: '1px solid rgba(255,235,190,.5)', background: 'rgba(20,14,6,.55)', color: '#fff3d4', borderRadius: 12, padding: '8px 12px', fontSize: 13, backdropFilter: 'blur(4px)' };

  const ui = (
    <div dir="rtl" style={{ position: 'fixed', inset: 0, zIndex: 400, background: '#bcd3ea', touchAction: 'none', userSelect: 'none', fontFamily: 'Tajawal, Tahoma, sans-serif' }}>
      <canvas ref={canvasRef} aria-label={title} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {/* تدرّج لوني سينمائي خفيف: دفء الشمس، وتعتيم الأطراف، وهالة ضوء من أعلى — لا يلمس المحرك ولا يعيق اللمس */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(20,10,0,.38) 100%), linear-gradient(180deg, rgba(255,226,170,.16) 0%, rgba(255,226,170,0) 38%), linear-gradient(0deg, rgba(60,36,12,.14) 0%, rgba(60,36,12,0) 30%)', mixBlendMode: 'normal' }} />
      <div onPointerDown={onLookDown} onPointerMove={onLookMove} onPointerUp={onLookUp} onPointerCancel={onLookUp} style={{ position: 'absolute', inset: 0, touchAction: 'none' }} />

      <div style={{ position: 'absolute', top: 'calc(10px + env(safe-area-inset-top, 0px))', insetInline: 10, display: 'flex', gap: 8, alignItems: 'center', pointerEvents: 'none' }}>
        <button onClick={onClose} style={{ ...btn, pointerEvents: 'auto' }} aria-label="خروج من الجولة">
          ✕ خروج
        </button>
        <div style={{ ...btn, flex: 1, textAlign: 'center', fontSize: 14 }}>{title}</div>
        <div style={{ ...btn, minWidth: 74, textAlign: 'center' }}>🧭 {hud.dir}</div>
      </div>
      {hud.near && (
        <div style={{ position: 'absolute', top: 'calc(58px + env(safe-area-inset-top, 0px))', left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
          <span style={{ ...btn, display: 'inline-block', background: 'rgba(31,94,75,.8)' }}>قريب منك: {hud.near}</span>
        </div>
      )}
      {mode === 'unknown' && <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: '#3a2c14', fontSize: 16 }}>نجهّز المشهد…</div>}
      {hint && mode !== 'unknown' && (
        <div style={{ position: 'absolute', top: '38%', left: 0, right: 0, textAlign: 'center', pointerEvents: 'none' }}>
          <span style={{ ...btn, display: 'inline-block', padding: '10px 16px', lineHeight: 1.7 }}>اسحب الدائرة بإصبعك للمشي، واسحب الشاشة للنظر حولك</span>
        </div>
      )}

      <div
        ref={joyRef}
        onPointerDown={(e) => {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setJoy(e);
        }}
        onPointerMove={(e) => e.buttons || e.pointerType === 'touch' ? setJoy(e) : undefined}
        onPointerUp={joyEnd}
        onPointerCancel={joyEnd}
        style={{ position: 'absolute', left: 18, bottom: 'calc(46px + env(safe-area-inset-bottom, 0px))', width: 132, height: 132, borderRadius: '50%', background: 'rgba(20,14,6,.4)', border: '1.5px solid rgba(255,235,190,.55)', touchAction: 'none' }}
      >
        <div style={{ position: 'absolute', left: 66 - 24 + knob.x * 42, top: 66 - 24 + knob.y * 42, width: 48, height: 48, borderRadius: '50%', background: 'rgba(255,238,196,.85)', boxShadow: '0 2px 8px #0005' }} />
      </div>
      <button onClick={() => setMuted((v) => !v)} aria-pressed={muted} aria-label="الصوت" style={{ ...btn, position: 'absolute', right: 18, bottom: 'calc(130px + env(safe-area-inset-bottom, 0px))' }}>
        {muted ? '🔇' : '🔊'}
      </button>
      <button onClick={() => setRun((v) => !v)} aria-pressed={run} style={{ ...btn, position: 'absolute', right: 18, bottom: 'calc(80px + env(safe-area-inset-bottom, 0px))', background: run ? 'rgba(31,94,75,.85)' : btn.background }}>
        {run ? '🏃 هرولة' : '🚶 مشي'}
      </button>
      {noteIdx >= 0 && noteOpen && notes[noteIdx] && (
        <div style={{ position: 'absolute', left: 10, right: 10, top: 'calc(96px + env(safe-area-inset-top, 0px))', maxHeight: '30%', overflowY: 'auto', background: 'rgba(20,14,6,.82)', border: '1px solid rgba(255,235,190,.45)', borderRadius: 14, padding: '10px 12px', color: '#fff3d4', fontSize: 12, lineHeight: 1.7 }}>
          <button onClick={() => setNoteOpen(false)} aria-label="إغلاق" style={{ float: 'left', background: 'none', border: 0, color: '#fff3d4', fontSize: 18 }}>✕</button>
          <b style={{ color: '#f0d27a' }}>{notes[noteIdx].title}</b>
          <div style={{ whiteSpace: 'pre-line' }}>{notes[noteIdx].text}</div>
          <div style={{ fontSize: 11, opacity: 0.75, marginTop: 4 }}>المصدر: {notes[noteIdx].src}</div>
        </div>
      )}
      {note && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 'calc(8px + env(safe-area-inset-bottom, 0px))', textAlign: 'center', fontSize: 11, color: '#fff3d4', textShadow: '0 1px 3px #000', padding: '0 12px', pointerEvents: 'none' }}>{note}</div>
      )}
    </div>
  );
  return typeof document === 'undefined' ? null : createPortal(ui, document.body);
}

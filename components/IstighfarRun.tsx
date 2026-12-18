'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toAr } from '@/components/quran/data';
import { addStars, bump } from '@/components/kids/store';

/**
 * «أستغفر وأنجو»: الشخصية تقف على منصّات فوق بحيرة نار.
 * كل استغفار (نقرة أو مسافة) ينطّها منصّة لقدام والنار تتراجع،
 * ولو وقفت عن الاستغفار النار تزحف لحد ما تلمسه.
 * الهدف عدد استغفارات يختاره اللاعب (٣٣ / ١٠٠ / ٣٠٠ / ١٠٠٠)، واللعبة تخلص لما يوصله.
 * لا موسيقى ولا مؤثرات صوتية، وكل الأرقام عربية-هندية.
 */

const W = 360;
const H = 560;
const HY = 150; // خط الأفق
const PY = 430; // مستوى منصّة اللاعب
const K = 6.4; // معامل المنظور
const GAP_MAX = 5; // أقصى بُعد للنار عن اللاعب (بالمنصّات)
const GOALS = [33, 100, 300, 1000];
const BEST_KEY = 'istighfar.run.best';

type Phase = 'idle' | 'run' | 'over' | 'win';

type G = {
  p: number; // موضع اللاعب (متدرّج للحركة الناعمة)
  pT: number; // موضعه الفعلي بعد آخر استغفار
  gap: number; // بُعد النار عن اللاعب بالمنصّات
  hop: number; // 0..1 قفزة
  hopT: number;
  t: number; // زمن الرسم (مللي)
  phase: Phase;
  target: number;
  embers: { x: number; y: number; v: number; r: number; a: number }[];
  sparks: { x: number; y: number; vx: number; vy: number; a: number }[];
  last: number;
  raf: number;
  warn: boolean;
};

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const yOf = (rel: number) => PY - (PY - HY) * (rel / (rel + K));
const sOf = (rel: number) => K / (rel + K);
const sway = (i: number) => Math.sin(i * 0.8) * 30;
const HORIZON_FLOOR = HY + 76; // بداية بحيرة النار عند الأفق
const FIRE_TOP = PY + 30; // أقرب موضع للنار: عند قدمي اللاعب، من غير ما تغطّي جسمه
/** خطّ النار الأمامي: يتقدّم لفوق ناحية اللاعب كل ما قلّت المسافة */
const fireFront = (gap: number) => FIRE_TOP + (H - 10 - FIRE_TOP) * Math.pow(clamp(gap, 0, GAP_MAX) / GAP_MAX, 0.9);

function freshEmbers() {
  return Array.from({ length: 26 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    v: 0.25 + Math.random() * 0.7,
    r: 0.7 + Math.random() * 1.7,
    a: 0.25 + Math.random() * 0.55,
  }));
}

function drawSky(ctx: CanvasRenderingContext2D, g: G) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#20060a');
  sky.addColorStop(0.35, '#5c0d10');
  sky.addColorStop(0.62, '#a71f10');
  sky.addColorStop(0.8, '#d94a12');
  sky.addColorStop(1, '#ff8a1e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // شمس خلفية
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const sun = ctx.createRadialGradient(W * 0.72, 205, 4, W * 0.72, 205, 92);
  sun.addColorStop(0, 'rgba(255,226,150,.95)');
  sun.addColorStop(0.35, 'rgba(255,180,60,.55)');
  sun.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(W * 0.72, 205, 92, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,214,110,.9)';
  ctx.beginPath();
  ctx.arc(W * 0.72, 205, 40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // جبال على الجانبين
  const ridge = (side: 1 | -1) => {
    ctx.beginPath();
    const x0 = side === 1 ? W + 6 : -6;
    ctx.moveTo(x0, H);
    const pts = 7;
    for (let i = 0; i <= pts; i++) {
      const x = x0 - side * (i / pts) * (W * 0.46);
      const y = HY + 60 + Math.sin(i * 1.9) * 44 - i * 9;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(side === 1 ? W * 0.54 : W * 0.46, H);
    ctx.closePath();
    ctx.fillStyle = 'rgba(36,6,16,.92)';
    ctx.fill();
  };
  ridge(1);
  ridge(-1);

  // جمرات صاعدة
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of g.embers) {
    const a = e.a * (0.55 + 0.45 * Math.sin((g.t * 0.002) + e.x));
    ctx.fillStyle = `rgba(255,170,60,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlatform(ctx: CanvasRenderingContext2D, g: G, i: number, rel: number, goal: boolean) {
  const s = sOf(rel);
  const cx = W / 2 + (sway(i) - sway(g.p)) * s;
  const cy = yOf(rel);
  const rx = 47 * s;
  const ry = 13.5 * s;

  // هالة تحت المنصّة
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, rx * 1.8);
  glow.addColorStop(0, goal ? 'rgba(255,225,120,.42)' : 'rgba(255,150,40,.30)');
  glow.addColorStop(1, 'rgba(255,90,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 1.8, ry * 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // قرص المنصّة
  const disc = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  disc.addColorStop(0, '#33113a');
  disc.addColorStop(1, '#0d040f');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // الحافة الذهبية
  ctx.strokeStyle = goal ? 'rgba(255,242,170,1)' : 'rgba(246,206,110,.98)';
  ctx.lineWidth = Math.max(1.2, 3 * s);
  ctx.stroke();

  // نقش داخلي
  ctx.strokeStyle = goal ? 'rgba(255,226,120,.55)' : 'rgba(214,166,88,.5)';
  ctx.lineWidth = Math.max(0.6, 1.1 * s);
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.62, ry * 0.6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.3, ry * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (goal) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const p = 0.6 + 0.4 * Math.sin(g.t * 0.004);
    const gm = ctx.createRadialGradient(cx, cy - 10, 2, cx, cy - 10, 46 * s);
    gm.addColorStop(0, `rgba(255,240,170,${(0.5 * p).toFixed(3)})`);
    gm.addColorStop(1, 'rgba(255,200,60,0)');
    ctx.fillStyle = gm;
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 46 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.font = `${Math.max(9, 17 * s)}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🕌', cx, cy - 30 * s);
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, g: G, dead: boolean) {
  const cx = W / 2;
  const hop = g.hop;
  const cy = PY - hop * 34;
  const tint = dead ? '#f0c9a8' : '#ffffff';

  // ظلّ على المنصّة
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  ctx.ellipse(cx, PY + 2, 17 - hop * 4, 5 - hop, 0, 0, Math.PI * 2);
  ctx.fill();

  // وهج ذهبي عند القدمين
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const feet = ctx.createRadialGradient(cx, PY, 1, cx, PY, 30);
  feet.addColorStop(0, 'rgba(255,214,110,.55)');
  feet.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = feet;
  ctx.beginPath();
  ctx.ellipse(cx, PY, 30, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  const sc = 1.16 + hop * 0.06;
  ctx.scale(sc, sc);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = tint;
  ctx.fillStyle = tint;
  ctx.lineWidth = 6.5;
  ctx.shadowColor = dead ? 'rgba(255,140,60,.7)' : 'rgba(255,224,140,.9)';
  ctx.shadowBlur = 16;

  // الرأس
  ctx.beginPath();
  ctx.arc(0, -47, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // الجذع
  ctx.beginPath();
  ctx.moveTo(0, -37);
  ctx.lineTo(0, -13);
  ctx.stroke();

  // الأذرع مرفوعة بالذكر
  const arm = 4 * Math.sin(g.t * 0.006);
  ctx.beginPath();
  ctx.moveTo(0, -31);
  ctx.lineTo(-14, -45 + arm);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -31);
  ctx.lineTo(14, -45 - arm);
  ctx.stroke();

  // الأرجل
  const leg = hop * 4;
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(-9, -1 - leg);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -13);
  ctx.lineTo(9, -1 - leg);
  ctx.stroke();
  ctx.restore();
}

function drawLavaLake(ctx: CanvasRenderingContext2D, g: G) {
  // بحيرة النار: أرضية المشهد من الأفق لأسفل، والمنصّات عايمة فوقها
  const lake = ctx.createLinearGradient(0, HORIZON_FLOOR, 0, H);
  lake.addColorStop(0, '#6b1006');
  lake.addColorStop(0.35, '#b52c08');
  lake.addColorStop(0.7, '#ef6a12');
  lake.addColorStop(1, '#ffa326');
  ctx.fillStyle = lake;
  ctx.fillRect(0, HORIZON_FLOOR, W, H - HORIZON_FLOOR);

  // ضباب يلطّف انتقال الأفق
  const haze = ctx.createLinearGradient(0, HORIZON_FLOOR - 46, 0, HORIZON_FLOOR + 52);
  haze.addColorStop(0, 'rgba(92,13,16,0)');
  haze.addColorStop(0.5, 'rgba(150,32,14,.85)');
  haze.addColorStop(1, 'rgba(150,32,14,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON_FLOOR - 46, W, 98);

  // خطوط المنظور على سطح الحمم
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    const y = HORIZON_FLOOR + Math.pow(i / 14, 1.7) * (H - HORIZON_FLOOR);
    const a = 0.05 + 0.13 * (i / 14);
    ctx.strokeStyle = `rgba(255,206,110,${a.toFixed(3)})`;
    ctx.lineWidth = 1 + i * 0.18;
    ctx.beginPath();
    for (let x = -10; x <= W + 10; x += 12) {
      const yy = y + Math.sin(x * 0.06 + g.t * 0.0022 + i) * (1.5 + i * 0.35);
      if (x === -10) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  // قشور داكنة على السطح
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  for (let i = 0; i < 7; i++) {
    const y = HORIZON_FLOOR + 22 + Math.pow(i / 7, 1.5) * (H - HORIZON_FLOOR - 10);
    const w = 26 + i * 7;
    ctx.fillStyle = 'rgba(52,5,3,.26)';
    ctx.beginPath();
    ctx.ellipse(W / 2 + Math.sin(i * 2.1) * (60 + i * 6), y, w, 4 + i * 1.1, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFireWall(ctx: CanvasRenderingContext2D, g: G) {
  const gap = clamp(g.gap, 0, GAP_MAX);
  const fy = fireFront(gap);
  const near = 1 - gap / GAP_MAX;

  // جسم النار
  const body = ctx.createLinearGradient(0, fy - 10, 0, H);
  body.addColorStop(0, '#fff0b0');
  body.addColorStop(0.1, '#ffb02e');
  body.addColorStop(0.45, '#f2540f');
  body.addColorStop(1, '#8c1206');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-12, fy);
  for (let x = -12; x <= W + 12; x += 16) {
    ctx.lineTo(x, fy + Math.sin(x * 0.05 + g.t * 0.0028) * 4 + Math.sin(x * 0.12 - g.t * 0.0042) * 2);
  }
  ctx.lineTo(W + 12, H + 12);
  ctx.lineTo(-12, H + 12);
  ctx.closePath();
  ctx.fill();

  // ألسنة اللهب فوق الخط
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let x = -22; x <= W + 22; x += 9) {
    const ph = g.t * 0.0065 + x * 0.19;
    const h = (52 + 34 * Math.sin(ph) + 18 * Math.sin(ph * 1.7 + 1.1) + 6 * Math.sin(ph * 3.1)) * (0.7 + 0.7 * near);
    const w = 8 + 3 * Math.sin(ph * 2.2);
    const fl = ctx.createLinearGradient(x, fy - h, x, fy + 6);
    fl.addColorStop(0, 'rgba(255,248,200,.9)');
    fl.addColorStop(0.45, 'rgba(255,164,36,.6)');
    fl.addColorStop(1, 'rgba(226,60,10,.05)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo(x - w, fy + 8);
    ctx.quadraticCurveTo(x - w * 0.45, fy - h * 0.55, x, fy - h);
    ctx.quadraticCurveTo(x + w * 0.45, fy - h * 0.55, x + w, fy + 8);
    ctx.closePath();
    ctx.fill();
  }

  // وهج النار على المشهد
  const glow = ctx.createRadialGradient(W / 2, fy, 10, W / 2, fy, W * 1.05);
  glow.addColorStop(0, `rgba(255,150,40,${(0.30 + 0.34 * near).toFixed(3)})`);
  glow.addColorStop(0.5, 'rgba(255,96,20,.13)');
  glow.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // شرر متطاير
  for (const s of g.sparks) {
    ctx.fillStyle = `rgba(255,222,140,${s.a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawChains(ctx: CanvasRenderingContext2D, g: G) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const bx of [14, W - 14]) {
    for (let y = HY + 24; y < H; y += 26) {
      const a = 0.16 + 0.2 * Math.sin(g.t * 0.003 + y * 0.05 + bx);
      ctx.fillStyle = `rgba(255,206,110,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(bx, y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function draw(ctx: CanvasRenderingContext2D, g: G) {
  ctx.clearRect(0, 0, W, H);
  drawSky(ctx, g);
  drawLavaLake(ctx, g);

  // المنصّات من الأبعد للأقرب
  const first = Math.ceil(g.p) + 10;
  const last = Math.max(0, Math.floor(g.p) - 2);
  for (let i = first; i >= last; i--) {
    if (i < 0) continue;
    const rel = i - g.p;
    if (rel < -2.2 || rel > 11) continue;
    drawPlatform(ctx, g, i, rel, i === g.target);
  }

  drawPlayer(ctx, g, g.phase === 'over');
  drawFireWall(ctx, g);
  drawChains(ctx, g);
}

export function IstighfarRun() {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const stage = useRef<HTMLDivElement | null>(null);
  const g = useRef<G>({
    p: 0,
    pT: 0,
    gap: 3.6,
    hop: 0,
    hopT: 1,
    t: 0,
    phase: 'idle',
    target: 100,
    embers: freshEmbers(),
    sparks: [],
    last: 0,
    raf: 0,
    warn: false,
  });
  const winTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phase, setPhase] = useState<Phase>('idle');
  const [goal, setGoal] = useState(100);
  const [count, setCount] = useState(0);
  const [best, setBest] = useState(0);
  const [warn, setWarn] = useState(false);
  const [pulse, setPulse] = useState(0);

  /** يوسّط المشهد في الشاشة لما اللعبة تفتح أو تبدأ، علشان الزرار والعدّاد يبانوا من غير نزول */
  const center = useCallback(() => {
    requestAnimationFrame(() => {
      try {
        stage.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch {}
    });
  }, []);

  useEffect(() => {
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    } catch {}
    center();
    return () => {
      if (winTimer.current) clearTimeout(winTimer.current);
      cancelAnimationFrame(g.current.raf);
    };
  }, []);

  const loop = useCallback(() => {
    const ctx = cv.current?.getContext('2d');
    if (!ctx) return;
    const s = g.current;
    const tick = (now: number) => {
      const dt = s.last ? Math.min(0.05, (now - s.last) / 1000) : 0.016;
      s.last = now;
      s.t = now;

      if (s.phase === 'run') {
        s.p += (s.pT - s.p) * Math.min(1, dt * 9);
        s.gap -= dt * 0.45;
        if (s.hopT < 1) {
          s.hopT = Math.min(1, s.hopT + dt / 0.32);
          s.hop = Math.sin(Math.PI * s.hopT);
        } else {
          s.hop = 0;
        }
        const w = s.gap < 1.5;
        if (w !== s.warn) {
          s.warn = w;
          setWarn(w);
        }
        if (s.gap <= 0.06) {
          s.gap = 0;
          s.phase = 'over';
          setPhase('over');
          const reached = Math.round(s.pT);
          setBest((b) => {
            if (reached <= b) return b;
            try {
              localStorage.setItem(BEST_KEY, String(reached));
            } catch {}
            return reached;
          });
        }
      }

      // جمرات
      s.embers = s.embers.map((e) => {
        const y = e.y - e.v * (1 + (H - e.y) * 0.004);
        return y < -6 ? { ...e, y: H + 6, x: Math.random() * W } : { ...e, y };
      });
      // شرر
      if (s.sparks.length) {
        s.sparks = s.sparks
          .map((p) => ({ ...p, x: p.x + p.vx, y: p.y + p.vy, vy: p.vy + 0.09, a: p.a - 0.022 }))
          .filter((p) => p.a > 0);
      }

      draw(ctx, s);
      s.raf = requestAnimationFrame(tick);
    };
    cancelAnimationFrame(g.current.raf);
    g.current.last = 0;
    g.current.raf = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    loop();
    return () => cancelAnimationFrame(g.current.raf);
  }, [loop]);

  const start = useCallback(
    (n: number) => {
      const s = g.current;
      if (winTimer.current) clearTimeout(winTimer.current);
      s.p = 0;
      s.pT = 0;
      s.gap = 3.6;
      s.hop = 0;
      s.hopT = 1;
      s.target = n;
      s.phase = 'run';
      s.warn = false;
      s.sparks = [];
      setGoal(n);
      setCount(0);
      setWarn(false);
      setPhase('run');
      center();
      try {
        navigator.vibrate?.(8);
      } catch {}
    },
    [center],
  );

  const tap = useCallback(() => {
    const s = g.current;
    if (s.phase !== 'run') return;
    if (s.pT >= s.target) return;
    s.pT = Math.min(s.target, s.pT + 1);
    s.gap = Math.min(GAP_MAX, s.gap + 1.1);
    s.hopT = 0;
    s.warn = false;
    setWarn(false);
    setCount(s.pT);
    setPulse((p) => p + 1);
    for (let i = 0; i < 5; i++) {
      s.sparks.push({
        x: W / 2 + (Math.random() * 26 - 13),
        y: PY - 6,
        vx: (Math.random() - 0.5) * 1.6,
        vy: -1.4 - Math.random() * 1.4,
        a: 0.9,
      });
    }
    try {
      navigator.vibrate?.(9);
    } catch {}
    if (s.pT >= s.target) {
      winTimer.current = setTimeout(() => {
        const st = g.current;
        if (st.phase !== 'run') return;
        st.phase = 'win';
        setPhase('win');
        addStars(s.target >= 1000 ? 5 : s.target >= 300 ? 4 : s.target >= 100 ? 3 : 2);
        bump('plays');
        setBest((b) => {
          if (s.target <= b) return b;
          try {
            localStorage.setItem(BEST_KEY, String(s.target));
          } catch {}
          return s.target;
        });
      }, 480);
    }
  }, []);

  useEffect(() => {
    if (phase !== 'run') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowUp') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, tap]);

  const remaining = Math.max(0, goal - count);

  return (
    <div className="if-wrap">
      <div className="if-stage" ref={stage}>
        <canvas ref={cv} width={W} height={H} className="if-cv" onPointerDown={tap} aria-label="لعبة أستغفر وأنجو" />

        <div className="if-hud">
          <p className={`if-dhikr${pulse ? ' if-pulse' : ''}`} key={pulse}>
            أستغفر الله
          </p>
          <p className="if-sub">أطلب المغفرة من الله</p>
          <p className="if-count">
            <b>{toAr(count)}</b>
            <span>/ {toAr(goal)}</span>
          </p>
        </div>

        {phase === 'run' && (
          <button type="button" className="if-tap" onClick={tap}>
            أستغفر
          </button>
        )}

        {phase === 'run' && warn && <div className="if-warn">النار قرّبت — استغفر!</div>}

        {phase === 'idle' && (
          <div className="if-ov">
            <h3>أستغفر وأنجو 🔥</h3>
            <p>كل استغفار ينطّك منصّة لقدام والنار تتراجع. لو وقفت، النار تزحف لحد ما تلمسك.</p>
            <p className="if-pick">اختار هدفك:</p>
            <div className="if-goals">
              {GOALS.map((n) => (
                <button key={n} type="button" className={goal === n ? 'on' : ''} onClick={() => setGoal(n)}>
                  {toAr(n)}
                </button>
              ))}
            </div>
            <button type="button" className="if-go" onClick={() => start(goal)}>
              ابدأ — {toAr(goal)} استغفار
            </button>
            {best > 0 && <p className="if-best">أحسن نتيجة: {toAr(best)}</p>}
          </div>
        )}

        {phase === 'over' && (
          <div className="if-ov">
            <h3>النار لمستك 🔥</h3>
            <p>
              وصلت {toAr(count)} من {toAr(goal)}. محتاج تستغفر من غير ما تبطّل.
            </p>
            <button type="button" className="if-go" onClick={() => start(goal)}>
              حاول تاني
            </button>
          </div>
        )}

        {phase === 'win' && (
          <div className="if-ov if-win">
            <h3>ما شاء الله ✨</h3>
            <p>
              استغفرت {toAr(goal)} مرة ووصلت لآخر الطريق. ربنا يتقبّل.
            </p>
            <button type="button" className="if-go" onClick={() => start(goal)}>
              العب تاني
            </button>
            <button type="button" className="if-ghost" onClick={() => setPhase('idle')}>
              غيّر الهدف
            </button>
          </div>
        )}
      </div>

      {phase === 'run' && (
        <p className="if-note">
          {remaining > 0 ? `فاضل ${toAr(remaining)} استغفار` : 'خلصت!'} · أو المس أي حتة في المشهد
        </p>
      )}

      <style>{`
        .if-wrap { display:flex; flex-direction:column; gap:10px; align-items:center; width:100%; max-width:380px; margin-inline:auto; }
        .if-stage { position:relative; width:100%; aspect-ratio:${W}/${H}; border-radius:22px; overflow:hidden;
          border:1px solid rgba(232,194,90,.35); background:#20060a;
          box-shadow:0 18px 44px rgba(0,0,0,.45), inset 0 0 70px rgba(255,90,0,.14); }
        .if-cv { display:block; width:100%; height:100%; touch-action:none; }
        .if-hud { position:absolute; inset-inline:0; top:14px; display:flex; flex-direction:column; align-items:center; gap:2px; pointer-events:none; }
        .if-dhikr { margin:0; font-family:var(--font-ruqaa), serif; font-weight:700; line-height:1.5;
          font-size:clamp(26px, 9vw, 42px);
          background:linear-gradient(180deg,#fff3c4,#f2c65a 48%,#b9852b);
          -webkit-background-clip:text; background-clip:text; color:transparent;
          filter:drop-shadow(0 2px 4px rgba(0,0,0,.65)) drop-shadow(0 2px 14px rgba(255,170,40,.55)); }
        .if-dhikr.if-pulse { animation:if-pop .28s ease-out; }
        @keyframes if-pop { from { transform:scale(1.1); } to { transform:scale(1); } }
        .if-sub { margin:0; font-family:var(--font-kufi), sans-serif; font-size:12px; color:rgba(255,231,180,.8); text-shadow:0 1px 6px rgba(0,0,0,.6); }
        .if-count { margin:8px 0 0; padding:2px 20px 4px; display:flex; align-items:baseline; gap:8px; border-radius:999px;
          background:rgba(26,4,8,.58); border:1px solid rgba(232,194,90,.3); font-family:var(--font-kufi), sans-serif;
          text-shadow:0 2px 10px rgba(0,0,0,.85); box-shadow:0 8px 24px rgba(0,0,0,.35); }
        .if-count b { font-size:clamp(34px, 11vw, 50px); line-height:1.05; color:#ffd465; }
        .if-count span { font-size:clamp(16px, 4.8vw, 22px); color:#ffe7bd; }
        .if-warn { position:absolute; left:50%; transform:translateX(-50%); bottom:96px; white-space:nowrap; padding:7px 16px; border-radius:999px;
          background:rgba(38,3,6,.8); border:1px solid rgba(255,150,60,.55); font-family:var(--font-kufi), sans-serif;
          font-size:14px; font-weight:700; color:#ffdca8; text-shadow:0 0 12px rgba(255,90,20,.9); animation:if-blink 1s infinite; }
        @keyframes if-blink { 0%,100% { opacity:.55; } 50% { opacity:1; } }
        .if-ov { position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px;
          padding:22px 18px; text-align:center; background:linear-gradient(180deg, rgba(20,3,8,.82), rgba(20,3,8,.94));
          font-family:var(--font-kufi), sans-serif; color:#fff1c4; }
        .if-ov h3 { margin:0; font-size:22px; color:#f6cf5c; }
        .if-ov p { margin:0; font-size:13px; line-height:1.9; color:#f2e6c8; opacity:.92; }
        .if-pick { margin-top:6px !important; font-size:12px !important; opacity:.7 !important; }
        .if-goals { display:flex; gap:7px; flex-wrap:wrap; justify-content:center; }
        .if-goals button { min-width:62px; padding:9px 12px; border-radius:999px; border:1.5px solid rgba(201,160,50,.7);
          background:rgba(74,14,30,.9); color:#f3d77a; font-family:inherit; font-size:14px; font-weight:700; }
        .if-goals button.on { background:linear-gradient(180deg,#e8c25a,#b8902f); color:#2a0610; border-color:#f0d68b; }
        .if-go { margin-top:8px; width:100%; max-width:250px; padding:14px; border:0; border-radius:16px;
          background:linear-gradient(180deg,#f7dd93,#d3a63a); color:#2a0610; font-family:inherit; font-size:16px; font-weight:700;
          box-shadow:0 10px 26px rgba(211,166,58,.3); }
        .if-ghost { background:none; border:0; color:#e8c25a; font-family:inherit; font-size:13px; }
        .if-best { font-size:11px !important; opacity:.6 !important; }
        .if-win h3 { color:#ffe79a; }
        .if-tap { position:absolute; left:50%; bottom:16px; transform:translateX(-50%); width:min(80%,260px);
          padding:15px; border:2px solid #fff1c0; border-radius:18px;
          background:linear-gradient(180deg,#ffe8a8,#d8a834); color:#2a0610;
          font-family:var(--font-kufi), sans-serif; font-size:22px; font-weight:700; touch-action:manipulation;
          box-shadow:0 10px 26px rgba(0,0,0,.45), 0 0 26px rgba(255,190,60,.5); }
        .if-tap:active { transform:translateX(-50%) scale(.97); }
        .if-note { margin:0; font-family:var(--font-kufi), sans-serif; font-size:11.5px; color:rgba(255,241,196,.62); text-align:center; }
      `}</style>
    </div>
  );
}

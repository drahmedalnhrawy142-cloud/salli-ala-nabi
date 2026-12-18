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
const sway = (i: number) => Math.sin(i * 0.8) * 7; // مسار شبه مستقيم زي الأصل
const HORIZON_FLOOR = HY + 76; // بداية بحيرة النار عند الأفق
const FIRE_TOP = PY - 28; // عند الخسارة تلتهم النار الشخصية نفسها
/** خطّ النار الأمامي: يتقدّم لفوق ناحية اللاعب كل ما قلّت المسافة */
const fireFront = (gap: number) => FIRE_TOP + (H - 10 - FIRE_TOP) * Math.pow(clamp(gap, 0, GAP_MAX) / GAP_MAX, 0.9);

// شقوق الحمم المضيئة: ثابتة (بذرة) علشان ما تتغيّرش كل إطار
const CRACKS = (() => {
  let sd = 7;
  const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 46 }, () => {
    const x0 = r() * W;
    const d = r();
    const pts: [number, number][] = [];
    let x = x0;
    let y = d;
    for (let k = 0; k < 5; k++) {
      pts.push([x, y]);
      x += (r() - 0.5) * 46;
      y += 0.02 + r() * 0.05;
    }
    return { d, pts, ph: r() * 6 };
  });
})();

function freshEmbers() {
  return Array.from({ length: 26 }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    v: 0.25 + Math.random() * 0.7,
    r: 0.7 + Math.random() * 1.7,
    a: 0.25 + Math.random() * 0.55,
  }));
}

function crystal(ctx: CanvasRenderingContext2D, x: number, base: number, w: number, h: number, lean: number) {
  ctx.fillStyle = '#35104f';
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x + lean, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(176,96,230,.55)';
  ctx.beginPath();
  ctx.moveTo(x + lean, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.lineTo(x + w * 0.06, base);
  ctx.closePath();
  ctx.fill();
}

function drawSky(ctx: CanvasRenderingContext2D, g: G) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#12031c');
  sky.addColorStop(0.3, '#4a0b33');
  sky.addColorStop(0.55, '#a3152a');
  sky.addColorStop(0.78, '#e2491a');
  sky.addColorStop(1, '#ffa21e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const sx = W * 0.74;
  const sy = 178;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // أشعة الشمس
  for (let k = 0; k < 14; k++) {
    const an = (k * Math.PI * 2) / 14 + g.t * 0.00012;
    ctx.fillStyle = 'rgba(255,170,70,.075)';
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(an - 0.06) * 520, sy + Math.sin(an - 0.06) * 520);
    ctx.lineTo(sx + Math.cos(an + 0.06) * 520, sy + Math.sin(an + 0.06) * 520);
    ctx.closePath();
    ctx.fill();
  }
  const sun = ctx.createRadialGradient(sx, sy, 4, sx, sy, 100);
  sun.addColorStop(0, 'rgba(255,236,150,.95)');
  sun.addColorStop(0.35, 'rgba(255,184,60,.5)');
  sun.addColorStop(1, 'rgba(255,120,20,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 100, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,224,110,.97)';
  ctx.beginPath();
  ctx.arc(sx, sy, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // جبال بلّورية بنفسجية على الجانبين
  const base = HORIZON_FLOOR + 8;
  ctx.fillStyle = '#240839';
  ctx.beginPath();
  ctx.moveTo(-6, base);
  for (let i = 0; i <= 8; i++) ctx.lineTo((i / 8) * W, base - 26 - Math.abs(Math.sin(i * 2.3)) * 34);
  ctx.lineTo(W + 6, base);
  ctx.closePath();
  ctx.fill();
  crystal(ctx, W * 0.9, base, 96, 150, -8);
  crystal(ctx, W * 0.72, base, 70, 96, 6);
  crystal(ctx, W * 0.1, base, 90, 138, 10);
  crystal(ctx, W * 0.3, base, 64, 84, -6);
  crystal(ctx, W * 0.98, base, 60, 104, -10);

  // جمرات صاعدة
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const e of g.embers) {
    const a = e.a * (0.55 + 0.45 * Math.sin(g.t * 0.002 + e.x));
    ctx.fillStyle = `rgba(255,190,70,${a.toFixed(3)})`;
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

  // نقش متموّج على القرص
  ctx.strokeStyle = 'rgba(190,120,255,.42)';
  ctx.lineWidth = Math.max(0.6, 1.2 * s);
  ctx.beginPath();
  for (let a2 = 0; a2 <= Math.PI * 2 + 0.05; a2 += 0.2) {
    const rr = 0.78 + 0.12 * Math.sin(a2 * 5 + i);
    const px = cx + Math.cos(a2) * rx * rr;
    const py = cy + Math.sin(a2) * ry * rr;
    if (a2 === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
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
  const cy = PY - hop * 36;

  ctx.fillStyle = 'rgba(0,0,0,.4)';
  ctx.beginPath();
  ctx.ellipse(cx, PY + 3, 22 - hop * 5, 6.5 - hop, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const feet = ctx.createRadialGradient(cx, PY, 1, cx, PY, 38);
  feet.addColorStop(0, 'rgba(255,214,110,.6)');
  feet.addColorStop(1, 'rgba(255,160,40,0)');
  ctx.fillStyle = feet;
  ctx.beginPath();
  ctx.ellipse(cx, PY, 38, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  const sc = 1.55 + hop * 0.07;
  ctx.scale(sc, sc);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const body = ctx.createLinearGradient(-12, 0, 12, 0);
  body.addColorStop(0, dead ? '#d9b79a' : '#cfc7dc');
  body.addColorStop(0.45, dead ? '#fbe2c8' : '#ffffff');
  body.addColorStop(1, dead ? '#c79c80' : '#b9b0cc');
  ctx.strokeStyle = body;
  ctx.shadowColor = dead ? 'rgba(255,120,40,.85)' : 'rgba(255,226,150,.8)';
  ctx.shadowBlur = 14;
  ctx.lineWidth = 8.4;

  // الأرجل
  const leg = hop * 5;
  ctx.beginPath();
  ctx.moveTo(-3, -14);
  ctx.lineTo(-8, -1 - leg);
  ctx.moveTo(3, -14);
  ctx.lineTo(8, -1 - leg);
  ctx.stroke();
  // الجذع
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(0, -35);
  ctx.stroke();
  // الأذرع
  ctx.lineWidth = 7;
  const arm = 3 * Math.sin(g.t * 0.006) + hop * 5;
  ctx.beginPath();
  ctx.moveTo(-5, -34);
  ctx.lineTo(-15, -22 - arm);
  ctx.moveTo(5, -34);
  ctx.lineTo(15, -22 + arm);
  ctx.stroke();
  // الرأس (كرة مظلّلة)
  ctx.shadowBlur = 10;
  const head = ctx.createRadialGradient(-3, -50, 1, 0, -47, 12);
  head.addColorStop(0, '#ffffff');
  head.addColorStop(1, dead ? '#cfa98c' : '#bdb4d0');
  ctx.fillStyle = head;
  ctx.beginPath();
  ctx.arc(0, -46, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLavaLake(ctx: CanvasRenderingContext2D, g: G) {
  const lake = ctx.createLinearGradient(0, HORIZON_FLOOR, 0, H);
  lake.addColorStop(0, '#5a0b14');
  lake.addColorStop(0.3, '#c1300a');
  lake.addColorStop(0.65, '#ff8a14');
  lake.addColorStop(1, '#ffd24a');
  ctx.fillStyle = lake;
  ctx.fillRect(0, HORIZON_FLOOR, W, H - HORIZON_FLOOR);

  const haze = ctx.createLinearGradient(0, HORIZON_FLOOR - 40, 0, HORIZON_FLOOR + 46);
  haze.addColorStop(0, 'rgba(120,20,20,0)');
  haze.addColorStop(0.5, 'rgba(170,40,18,.8)');
  haze.addColorStop(1, 'rgba(170,40,18,0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, HORIZON_FLOOR - 40, W, 86);

  // شقوق مضيئة على الحمم
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const c of CRACKS) {
    const sc = 0.4 + c.d * 0.9;
    const a = 0.35 + 0.35 * Math.sin(g.t * 0.003 + c.ph);
    ctx.strokeStyle = `rgba(255,240,150,${a.toFixed(3)})`;
    ctx.lineWidth = 0.8 + sc * 1.7;
    ctx.beginPath();
    c.pts.forEach(([x, d], k) => {
      const y = HORIZON_FLOOR + Math.pow(Math.min(1, d), 1.5) * (H - HORIZON_FLOOR);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
  // موجات لامعة
  for (let i = 0; i < 12; i++) {
    const y = HORIZON_FLOOR + Math.pow(i / 12, 1.7) * (H - HORIZON_FLOOR);
    ctx.strokeStyle = `rgba(255,214,120,${(0.05 + 0.1 * (i / 12)).toFixed(3)})`;
    ctx.lineWidth = 1 + i * 0.16;
    ctx.beginPath();
    for (let x = -10; x <= W + 10; x += 12) {
      const yy = y + Math.sin(x * 0.06 + g.t * 0.0022 + i) * (1.4 + i * 0.3);
      if (x === -10) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** عمود ذهبي بكرة مضيئة، وسلسلة معلّقة للعمود الأبعد */
function drawPost(ctx: CanvasRenderingContext2D, g: G, i: number, rel: number, side: 1 | -1) {
  const s = sOf(rel);
  const cx = W / 2 + (sway(i) - sway(g.p)) * s;
  const x = cx + side * 76 * s;
  const y = yOf(rel);
  const h = 58 * s;
  ctx.strokeStyle = '#2b1030';
  ctx.lineWidth = Math.max(1.5, 3.4 * s);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h);
  ctx.stroke();
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gl = ctx.createRadialGradient(x, y - h, 0, x, y - h, 11 * s + 2);
  gl.addColorStop(0, 'rgba(255,226,130,.95)');
  gl.addColorStop(1, 'rgba(255,170,40,0)');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.arc(x, y - h, 11 * s + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#f2c65a';
  ctx.beginPath();
  ctx.arc(x, y - h, Math.max(1.6, 4.6 * s), 0, Math.PI * 2);
  ctx.fill();

  // السلسلة للعمود التالي (الأبعد)
  const rel2 = rel + 1;
  const s2 = sOf(rel2);
  const cx2 = W / 2 + (sway(i + 1) - sway(g.p)) * s2;
  const x2 = cx2 + side * 76 * s2;
  const y2 = yOf(rel2) - 58 * s2;
  const y1 = y - h;
  const mx = (x + x2) / 2;
  const my = (y1 + y2) / 2 + 13 * (s + s2) / 2;
  ctx.strokeStyle = 'rgba(206,178,110,.85)';
  ctx.lineWidth = Math.max(0.8, 1.9 * s);
  ctx.setLineDash([Math.max(1.5, 3 * s), Math.max(1, 2 * s)]);
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.quadraticCurveTo(mx, my, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);
}

function flameBank(ctx: CanvasRenderingContext2D, g: G, x0: number, x1: number, base: number, hMul: number, sc = 1) {
  for (let x = x0; x <= x1; x += 8 * sc) {
    const ph = g.t * 0.0068 + x * 0.21;
    const h = (46 + 34 * Math.sin(ph) + 18 * Math.sin(ph * 1.8 + 1) + 6 * Math.sin(ph * 3.2)) * hMul * sc;
    const w = (7 + 3 * Math.sin(ph * 2.1)) * sc;
    const fl = ctx.createLinearGradient(x, base - h, x, base + 8);
    fl.addColorStop(0, 'rgba(255,250,210,.92)');
    fl.addColorStop(0.35, 'rgba(255,205,60,.75)');
    fl.addColorStop(0.7, 'rgba(255,110,20,.55)');
    fl.addColorStop(1, 'rgba(210,40,10,.1)');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo(x - w, base + 8);
    ctx.quadraticCurveTo(x - w * 0.4, base - h * 0.55, x, base - h);
    ctx.quadraticCurveTo(x + w * 0.4, base - h * 0.55, x + w, base + 8);
    ctx.closePath();
    ctx.fill();
  }
}

/** نار قدّام الشخصية: تهجم عليها من آخر الطريق، وكل استغفار يبعدها */
function drawFrontFire(ctx: CanvasRenderingContext2D, g: G) {
  const gap = clamp(g.gap, 0, GAP_MAX);
  const f = gap / GAP_MAX;
  const rel = 0.3 + 12 * Math.pow(f, 1.15);
  const sc = sOf(rel) * 1.15;
  const y = yOf(rel) + 6 * sc;
  const near = 1 - f;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const glow = ctx.createRadialGradient(W / 2, y, 4, W / 2, y, 190 * sc + 20);
  glow.addColorStop(0, `rgba(255,170,50,${(0.35 + 0.35 * near).toFixed(3)})`);
  glow.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(W / 2, y, 190 * sc + 20, 80 * sc + 14, 0, 0, Math.PI * 2);
  ctx.fill();
  flameBank(ctx, g, W / 2 - 150 * sc - 20, W / 2 + 150 * sc + 20, y, 1.0 + 0.9 * near, Math.max(0.35, sc * 1.1));
  ctx.restore();
}

function drawFireWall(ctx: CanvasRenderingContext2D, g: G) {
  const gap = clamp(g.gap, 0, GAP_MAX);
  const fy = fireFront(gap);
  const near = 1 - gap / GAP_MAX;

  // جسم النار من الخلف
  const body = ctx.createLinearGradient(0, fy - 10, 0, H);
  body.addColorStop(0, '#fff3b8');
  body.addColorStop(0.1, '#ffbd33');
  body.addColorStop(0.45, '#f4560f');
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

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // ألسنة اللهب الخلفية: تكبر وتعلو كل ما قرّبت
  flameBank(ctx, g, -20, W + 20, Math.min(fy, H - 24), 0.75 + 1.25 * near);
  // ألسنة جانبية تزحف نحو الشخصية من الجانبين حتى تحيط به
  const reach = 40 + (W / 2 - 52) * Math.pow(near, 1.5);
  const sb = H * 0.8 - near * 40;
  flameBank(ctx, g, -10, reach, sb, 1.15 + 1.2 * near);
  flameBank(ctx, g, W - reach, W + 10, sb, 1.15 + 1.2 * near);

  const glow = ctx.createRadialGradient(W / 2, fy, 10, W / 2, fy, W * 1.05);
  glow.addColorStop(0, `rgba(255,150,40,${(0.28 + 0.4 * near).toFixed(3)})`);
  glow.addColorStop(0.5, 'rgba(255,96,20,.14)');
  glow.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  for (const sp of g.sparks) {
    ctx.fillStyle = `rgba(255,222,140,${sp.a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 2.3, 0, Math.PI * 2);
    ctx.fill();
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
    drawPost(ctx, g, i, rel, 1);
    drawPost(ctx, g, i, rel, -1);
  }

  drawFrontFire(ctx, g);
  drawPlayer(ctx, g, g.phase === 'over');
  drawFireWall(ctx, g);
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
        .if-warn { position:absolute; left:50%; transform:translateX(-50%); bottom:126px; white-space:nowrap; padding:7px 16px; border-radius:999px;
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
        .if-tap { position:absolute; left:50%; bottom:22px; transform:translateX(-50%); width:92px; height:92px; padding:0;
          border:3px solid #fff1c0; border-radius:50%;
          background:radial-gradient(circle at 50% 30%,#fff2bd,#e8b93e 60%,#b98a22);
          color:#2a0610; font-family:var(--font-kufi), sans-serif; font-size:19px; font-weight:700; touch-action:manipulation;
          box-shadow:0 8px 0 rgba(120,30,0,.55), 0 14px 30px rgba(255,90,10,.75), 0 0 34px rgba(255,170,50,.7); }
        .if-tap:active { transform:translateX(-50%) scale(.94); }
        .if-note { margin:0; font-family:var(--font-kufi), sans-serif; font-size:11.5px; color:rgba(255,241,196,.62); text-align:center; }
      `}</style>
    </div>
  );
}

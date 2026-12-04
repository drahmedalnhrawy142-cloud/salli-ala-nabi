'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { toAr, useQuran } from '@/components/quran/data';
import { ayahUrl, RECITERS } from '@/components/quran/audio';

/**
 * سباق الطريق: لعبة للكبار. طريق ليلي بمنظور ثلاثي الأبعاد، تتجاوز السيارات وتجمع النجوم.
 * اسحب بإصبعك يمينًا ويسارًا للتوجيه (أو الأسهم في الكمبيوتر). ثلاث محاولات.
 * تلاوة القرآن تعمل أثناء اللعب (آية بعد آية) وتتوقف عند نهاية الرحلة؛ لا موسيقى ولا مؤثرات صوتية.
 */
const W = 360;
const H = 560;
const HY = 190; // خط الأفق
const YB = H - 30; // أرض اللاعب
const RW = 0.46 * W; // نصف عرض الطريق عند اللاعب
const D = 16; // معامل المنظور
const LANES = [-0.6, 0, 0.6];
const CAR_HALF = 0.19;
const PHRASES = ['سبحان الله', 'الحمد لله', 'لا إله إلا الله', 'الله أكبر', 'أستغفر الله', 'لا حول ولا قوة إلا بالله'];
const COLORS = ['#e8c25a', '#e9e6dc', '#26262b', '#a7adb8', '#8e1f33', '#1f7f86', '#25407a', '#b9722b'];
const BEST_KEY = 'roadrush.best';

type Traffic = { x: number; d: number; v: number; color: string; passed: boolean };
type Star = { x: number; d: number; got: boolean };
type Pop = { t: number; text: string; x: number; y: number };

const g = (z: number) => Math.sin(z * 0.011) + 0.5 * Math.sin(z * 0.0237 + 2);
const gs = (z: number) => 0.011 * Math.cos(z * 0.011) + 0.5 * 0.0237 * Math.cos(z * 0.0237 + 2);
const fOf = (d: number) => 1 / (1 + d / D);
const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * k)));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};

function drawCar(ctx: CanvasRenderingContext2D, cx: number, base: number, w: number, color: string, brake: boolean, tilt = 0) {
  const h = w * 0.78;
  ctx.save();
  ctx.translate(cx, base);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(0,0,0,.5)';
  ctx.beginPath(); ctx.ellipse(0, 0, w * 0.58, w * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#0c0c0e';
  ctx.beginPath(); ctx.roundRect(-w * 0.52, -w * 0.2, w * 0.17, w * 0.2, w * 0.03); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w * 0.35, -w * 0.2, w * 0.17, w * 0.2, w * 0.03); ctx.fill();
  const body = ctx.createLinearGradient(0, -h * 0.6, 0, -h * 0.1);
  body.addColorStop(0, shade(color, 1.15)); body.addColorStop(1, shade(color, 0.62));
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h * 0.58, w, h * 0.5, w * 0.1); ctx.fill();
  const cab = ctx.createLinearGradient(0, -h, 0, -h * 0.55);
  cab.addColorStop(0, shade(color, 1.05)); cab.addColorStop(1, shade(color, 0.8));
  ctx.fillStyle = cab;
  ctx.beginPath();
  ctx.moveTo(-w * 0.43, -h * 0.55); ctx.lineTo(-w * 0.32, -h * 0.97); ctx.lineTo(w * 0.32, -h * 0.97); ctx.lineTo(w * 0.43, -h * 0.55);
  ctx.closePath(); ctx.fill();
  const gl = ctx.createLinearGradient(0, -h * 0.93, 0, -h * 0.58);
  gl.addColorStop(0, '#3a566e'); gl.addColorStop(1, '#101a26');
  ctx.fillStyle = gl;
  ctx.beginPath();
  ctx.moveTo(-w * 0.37, -h * 0.6); ctx.lineTo(-w * 0.28, -h * 0.9); ctx.lineTo(w * 0.28, -h * 0.9); ctx.lineTo(w * 0.37, -h * 0.6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.beginPath(); ctx.moveTo(-w * 0.28, -h * 0.9); ctx.lineTo(-w * 0.05, -h * 0.9); ctx.lineTo(-w * 0.17, -h * 0.6); ctx.lineTo(-w * 0.36, -h * 0.6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#16161a';
  ctx.beginPath(); ctx.roundRect(-w * 0.48, -h * 0.2, w * 0.96, h * 0.15, w * 0.05); ctx.fill();
  ctx.fillStyle = brake ? 'rgba(255,40,40,.45)' : 'rgba(255,40,40,.22)';
  ctx.beginPath(); ctx.roundRect(-w * 0.44, -h * 0.5, w * 0.24, h * 0.17, w * 0.04); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w * 0.2, -h * 0.5, w * 0.24, h * 0.17, w * 0.04); ctx.fill();
  ctx.fillStyle = brake ? '#ff4b4b' : '#d92b2b';
  ctx.beginPath(); ctx.roundRect(-w * 0.42, -h * 0.47, w * 0.2, h * 0.1, w * 0.03); ctx.fill();
  ctx.beginPath(); ctx.roundRect(w * 0.22, -h * 0.47, w * 0.2, h * 0.1, w * 0.03); ctx.fill();
  ctx.fillStyle = '#f2ecc8';
  ctx.beginPath(); ctx.roundRect(-w * 0.11, -h * 0.35, w * 0.22, h * 0.09, w * 0.015); ctx.fill();
  ctx.restore();
}

export function RoadRush() {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'idle' | 'play' | 'over'>('idle');
  const [hud, setHud] = useState({ m: 0, o: 0, lives: 3, stars: 0 });
  const [best, setBest] = useState(0);
  const { data } = useQuran();
  const [sura, setSura] = useState(55); // 0 = بدون تلاوة
  const [rec, setRec] = useState('husary');
  const audio = useRef<HTMLAudioElement | null>(null);
  const ay = useRef(1);
  const cfg = useRef({ sura: 55, rec: 'husary', n: 78 });
  cfg.current = { sura, rec, n: data?.suras[sura - 1]?.ayas ?? 78 };
  const playAyah = useCallback(() => {
    const c = cfg.current;
    if (!c.sura) return;
    const r = RECITERS.find((x) => x.id === c.rec) ?? RECITERS[0];
    if (!audio.current) {
      audio.current = new Audio();
      audio.current.onended = () => {
        ay.current = ay.current >= cfg.current.n ? 1 : ay.current + 1;
        if (st.current.run) playAyah();
      };
    }
    const a = audio.current;
    const src = ayahUrl(r, c.sura, ay.current);
    if (a.src !== src) a.src = src;
    a.play().catch(() => {});
  }, []);
  const [last, setLast] = useState({ m: 0, o: 0, stars: 0, rec: false });
  const st = useRef({
    px: 0, tx: 0, travel: 0, speed: 0, t: 0, lives: 3, inv: 0, over: 0, overtakes: 0, stars: 0, shake: 0,
    spawn: 0.6, starT: 4, cars: [] as Traffic[], pickups: [] as Star[], pops: [] as Pop[], run: false, key: 0,
  });
  const raf = useRef(0);
  const sky = useRef<{ x: number; y: number; r: number; p: number }[]>([]);

  useEffect(() => {
    try { setBest(Number(localStorage.getItem(BEST_KEY)) || 0); } catch {}
    sky.current = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * (HY - 20), r: Math.random() * 1.2 + 0.3, p: Math.random() * 6 }));
  }, []);

  const start = useCallback(() => {
    const s = st.current;
    Object.assign(s, { px: 0, tx: 0, travel: 0, speed: 26, t: 0, lives: 3, inv: 0, over: 0, overtakes: 0, stars: 0, shake: 0, spawn: 0.6, starT: 4, cars: [], pickups: [], pops: [], run: true });
    setHud({ m: 0, o: 0, lives: 3, stars: 0 });
    setPhase('play');
    ay.current = 1;
    if (audio.current) audio.current.src = '';
    playAyah();
  }, [playAyah]);

  useEffect(() => {
    const c = cv.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = W * dpr; c.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = st.current;
    let prev = 0, hudT = 0;

    const cx = (d: number) => W / 2 + (g(s.travel + d) - g(s.travel)) * 62;

    function lane(): number {
      const free = LANES.filter((l) => !s.cars.some((k) => Math.abs(k.x - l) < 0.2 && k.d > 90));
      const arr = free.length ? free : LANES;
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function update(dt: number) {
      s.t += dt;
      const cap = 58 + Math.min(14, s.t * 0.05);
      s.speed = Math.min(cap, s.speed + (s.speed < cap ? dt * 1.6 : 0));
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt);
      if (s.inv > 0) s.inv -= dt;
      s.travel += s.speed * dt;
      s.px += (s.tx - s.px) * Math.min(1, dt * 9);
      s.px -= gs(s.travel) * s.speed * 0.5 * dt; // قوة الانعطاف
      s.px = Math.max(-0.82, Math.min(0.82, s.px));

      s.spawn -= dt;
      if (s.spawn <= 0) {
        s.cars.push({ x: lane(), d: 150, v: 13 + Math.random() * 14, color: COLORS[Math.floor(Math.random() * COLORS.length)], passed: false });
        s.spawn = Math.max(0.5, 1.5 - s.t * 0.012) * (0.7 + Math.random() * 0.7);
      }
      s.starT -= dt;
      if (s.starT <= 0) {
        s.pickups.push({ x: LANES[Math.floor(Math.random() * 3)] + (Math.random() - 0.5) * 0.15, d: 150, got: false });
        s.starT = 3 + Math.random() * 3;
      }
      for (const k of s.cars) {
        k.d -= (s.speed - k.v) * dt;
        if (!k.passed && k.d < -1.5) { k.passed = true; s.overtakes++; }
        if (s.inv <= 0 && k.d < 0.9 && k.d > -1.1 && Math.abs(k.x - s.px) < CAR_HALF * 2 - 0.05) {
          s.lives--; s.inv = 1.8; s.shake = 0.4; s.speed *= 0.55; k.d = -9; k.passed = true;
          if (navigator.vibrate) { try { navigator.vibrate(60); } catch {} }
          if (s.lives <= 0) { finish(); return; }
        }
      }
      s.cars = s.cars.filter((k) => k.d > -12);
      for (const p of s.pickups) {
        p.d -= s.speed * dt;
        if (!p.got && p.d < 1 && p.d > -1 && Math.abs(p.x - s.px) < 0.3) {
          p.got = true; s.stars++;
          s.pops.push({ t: 0, text: PHRASES[Math.floor(Math.random() * PHRASES.length)], x: W / 2, y: H - 150 });
        }
      }
      s.pickups = s.pickups.filter((p) => p.d > -5 && !p.got);
      s.pops = s.pops.filter((p) => (p.t += dt) < 1.4);
    }

    function finish() {
      s.run = false;
      audio.current?.pause();
      const m = Math.floor(s.travel / 4);
      let rec = false;
      try {
        const b = Number(localStorage.getItem(BEST_KEY)) || 0;
        if (m > b) { localStorage.setItem(BEST_KEY, String(m)); rec = true; setBest(m); }
      } catch {}
      setLast({ m, o: s.overtakes, stars: s.stars, rec });
      setHud({ m, o: s.overtakes, lives: 0, stars: s.stars });
      setPhase('over');
    }

    function draw(time: number) {
      ctx!.save();
      if (s.shake > 0) ctx!.translate((Math.random() - 0.5) * 8 * s.shake * 2.5, (Math.random() - 0.5) * 6 * s.shake * 2.5);
      // السماء
      const sg = ctx!.createLinearGradient(0, 0, 0, HY);
      sg.addColorStop(0, '#05030c'); sg.addColorStop(0.6, '#2a0b24'); sg.addColorStop(1, '#8a3a2a');
      ctx!.fillStyle = sg; ctx!.fillRect(-10, -10, W + 20, HY + 12);
      for (const t of sky.current) {
        ctx!.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(time / 900 + t.p));
        ctx!.fillStyle = '#fff6d8';
        ctx!.fillRect(t.x, t.y, t.r, t.r);
      }
      ctx!.globalAlpha = 1;
      // الهلال
      ctx!.save();
      ctx!.shadowColor = '#ffe9a8'; ctx!.shadowBlur = 26;
      ctx!.fillStyle = '#ffeab0';
      ctx!.beginPath(); ctx!.arc(290, 58, 22, 0, Math.PI * 2); ctx!.fill();
      ctx!.shadowBlur = 0;
      ctx!.restore();
      ctx!.save();
      ctx!.beginPath(); ctx!.arc(290, 58, 23, 0, Math.PI * 2); ctx!.clip();
      ctx!.fillStyle = '#1a0818';
      ctx!.beginPath(); ctx!.arc(300, 52, 19, 0, Math.PI * 2); ctx!.fill();
      ctx!.restore();
      // أفق مدينة: قباب ومآذن (تتحرك ببطء مع الانعطاف)
      const sx = -(gs(s.travel) * 900) % 360;
      ctx!.fillStyle = '#12060f';
      for (let rep = -1; rep <= 1; rep++) {
        const o = sx + rep * 360;
        ctx!.beginPath();
        ctx!.moveTo(o, HY);
        const pts: [number, number][] = [[20, 18], [50, 30], [70, 12], [95, 40], [125, 24], [150, 16], [190, 36], [215, 20], [255, 44], [290, 22], [320, 34], [345, 14]];
        for (const [px_, h_] of pts) ctx!.lineTo(o + px_, HY - h_);
        ctx!.lineTo(o + 360, HY); ctx!.closePath(); ctx!.fill();
        for (const mx of [50, 190, 290]) {
          ctx!.fillRect(o + mx - 2, HY - 62, 4, 54);
          ctx!.beginPath(); ctx!.moveTo(o + mx - 3, HY - 62); ctx!.lineTo(o + mx, HY - 72); ctx!.lineTo(o + mx + 3, HY - 62); ctx!.fill();
        }
        ctx!.beginPath(); ctx!.arc(o + 125, HY - 24, 20, Math.PI, 0); ctx!.fill();
        ctx!.beginPath(); ctx!.arc(o + 255, HY - 44, 16, Math.PI, 0); ctx!.fill();
      }
      // الأرض والطريق
      for (let y = HY; y < H + 2; y += 2) {
        const f = (y - HY) / (YB - HY);
        if (f <= 0) continue;
        const d = D * (1 / f - 1);
        const ph = Math.floor((d + s.travel) / 5) & 1;
        const hr = f * RW;
        const c0 = W / 2 + (g(s.travel + d) - g(s.travel)) * 62;
        ctx!.fillStyle = ph ? '#3b2a14' : '#33240f';
        ctx!.fillRect(-10, y, W + 20, 2.2);
        const kp = Math.floor((d + s.travel) / 3) & 1;
        ctx!.fillStyle = kp ? '#d9b24a' : '#7a1426';
        ctx!.fillRect(c0 - hr * 1.07, y, hr * 2.14, 2.2);
        ctx!.fillStyle = ph ? '#25252b' : '#2c2c33';
        ctx!.fillRect(c0 - hr, y, hr * 2, 2.2);
        if (ph) {
          ctx!.fillStyle = 'rgba(240,226,160,.85)';
          for (const lx of [-0.3, 0.3]) ctx!.fillRect(c0 + lx * hr - Math.max(0.6, hr * 0.012), y, Math.max(1.2, hr * 0.024), 2.2);
        }
      }
      // توهج الأفق
      const hg = ctx!.createLinearGradient(0, HY - 30, 0, HY + 40);
      hg.addColorStop(0, 'rgba(255,170,90,0)'); hg.addColorStop(0.45, 'rgba(255,170,90,.28)'); hg.addColorStop(1, 'rgba(255,170,90,0)');
      ctx!.fillStyle = hg; ctx!.fillRect(0, HY - 30, W, 70);

      // عناصر مرتّبة من البعيد للقريب
      type Item = { d: number; kind: 'lamp' | 'palm' | 'car' | 'star'; i?: number; side?: number };
      const items: Item[] = [];
      const first = Math.ceil(s.travel / 9) * 9;
      for (let z = first; z < s.travel + 150; z += 9) {
        const idx = Math.round(z / 9);
        items.push({ d: z - s.travel, kind: 'lamp', side: 1 });
        items.push({ d: z - s.travel, kind: 'lamp', side: -1 });
        if (idx % 2 === 0) items.push({ d: z - s.travel + 4, kind: 'palm', side: idx % 4 === 0 ? 1 : -1 });
      }
      s.cars.forEach((k, i) => { if (k.d > -1.2) items.push({ d: k.d, kind: 'car', i }); });
      s.pickups.forEach((p, i) => { if (p.d > -0.5) items.push({ d: p.d, kind: 'star', i }); });
      items.sort((a, b) => b.d - a.d);
      for (const it of items) {
        if (it.d < -1.2) continue;
        const f = fOf(Math.max(0, it.d));
        const y = HY + (YB - HY) * (1 / (1 + Math.max(it.d, -0.8) / D));
        const hr = f * RW;
        const c0 = cx(Math.max(0, it.d));
        if (f < 0.05) continue;
        ctx!.globalAlpha = Math.min(1, f * 7);
        if (it.kind === 'lamp') {
          const x = c0 + (it.side as number) * hr * 1.28;
          const ph = hr * 0.95;
          ctx!.strokeStyle = '#1b1620'; ctx!.lineWidth = Math.max(1, hr * 0.03);
          ctx!.beginPath(); ctx!.moveTo(x, y); ctx!.lineTo(x, y - ph); ctx!.lineTo(x - (it.side as number) * hr * 0.2, y - ph - hr * 0.02); ctx!.stroke();
          const lx = x - (it.side as number) * hr * 0.2, ly = y - ph - hr * 0.02;
          const rg = ctx!.createRadialGradient(lx, ly, 0, lx, ly, hr * 0.55);
          rg.addColorStop(0, 'rgba(255,225,140,.9)'); rg.addColorStop(0.25, 'rgba(255,200,100,.35)'); rg.addColorStop(1, 'rgba(255,200,100,0)');
          ctx!.fillStyle = rg; ctx!.beginPath(); ctx!.arc(lx, ly, hr * 0.55, 0, Math.PI * 2); ctx!.fill();
        } else if (it.kind === 'palm') {
          const x = c0 + (it.side as number) * hr * 2.1;
          const th = hr * 1.5;
          ctx!.strokeStyle = '#1a1208'; ctx!.lineWidth = Math.max(1.5, hr * 0.08);
          ctx!.beginPath(); ctx!.moveTo(x, y); ctx!.quadraticCurveTo(x + (it.side as number) * hr * 0.1, y - th * 0.5, x, y - th); ctx!.stroke();
          ctx!.strokeStyle = '#0d2a1a'; ctx!.lineWidth = Math.max(1, hr * 0.045);
          for (let a = 0; a < 7; a++) {
            const ang = -Math.PI * (0.1 + a / 6 * 0.8);
            ctx!.beginPath(); ctx!.moveTo(x, y - th);
            ctx!.quadraticCurveTo(x + Math.cos(ang) * hr * 0.5, y - th - Math.sin(-ang) * hr * 0.3 - hr * 0.1, x + Math.cos(ang) * hr * 0.85, y - th + hr * 0.25);
            ctx!.stroke();
          }
        } else if (it.kind === 'car') {
          const k = s.cars[it.i as number];
          drawCar(ctx!, c0 + k.x * hr, y, CAR_HALF * 2 * hr, k.color, false);
        } else {
          const p = s.pickups[it.i as number];
          const r = hr * 0.11;
          const px = c0 + p.x * hr, py = y - r * 2.2 + Math.sin(performance.now() / 260) * r * 0.2;
          const gg = ctx!.createRadialGradient(px, py, 0, px, py, r * 2.4);
          gg.addColorStop(0, 'rgba(255,230,140,.9)'); gg.addColorStop(1, 'rgba(255,200,80,0)');
          ctx!.fillStyle = gg; ctx!.beginPath(); ctx!.arc(px, py, r * 2.4, 0, Math.PI * 2); ctx!.fill();
          ctx!.fillStyle = '#ffd24a'; ctx!.beginPath();
          for (let a = 0; a < 10; a++) {
            const rr = a % 2 ? r * 0.5 : r;
            const ang = -Math.PI / 2 + (a * Math.PI) / 5;
            ctx![a ? 'lineTo' : 'moveTo'](px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
          }
          ctx!.closePath(); ctx!.fill();
        }
        ctx!.globalAlpha = 1;
      }

      // سيارة اللاعب
      const px = W / 2 + s.px * RW;
      const flick = s.inv > 0 && Math.floor(s.inv * 12) % 2 === 0;
      if (!flick) drawCar(ctx!, px, H - 26, CAR_HALF * 2 * RW, '#c9a032', s.speed < 20, (s.tx - s.px) * 0.12);

      // خطوط السرعة
      const sp = Math.max(0, (s.speed - 40) / 30);
      if (sp > 0) {
        ctx!.strokeStyle = `rgba(255,236,190,${0.18 * sp})`; ctx!.lineWidth = 1;
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2 + 0.3, r1 = 150 + ((i * 53 + time * 0.9) % 120), r2 = r1 + 40 + sp * 40;
          const ox = W / 2, oy = HY + 60;
          ctx!.beginPath(); ctx!.moveTo(ox + Math.cos(a) * r1, oy + Math.sin(a) * r1 * 0.8); ctx!.lineTo(ox + Math.cos(a) * r2, oy + Math.sin(a) * r2 * 0.8); ctx!.stroke();
        }
      }
      // عبارات الذكر عند جمع النجوم
      for (const p of s.pops) {
        const a = 1 - p.t / 1.4;
        ctx!.globalAlpha = Math.max(0, Math.min(1, a * 2));
        ctx!.font = `700 24px ${getComputedStyle(c!).getPropertyValue('--font-ruqaa') || 'serif'}, serif`;
        ctx!.textAlign = 'center';
        ctx!.fillStyle = '#ffe9a8'; ctx!.shadowColor = '#000'; ctx!.shadowBlur = 6;
        ctx!.fillText(p.text, p.x, p.y - p.t * 60);
        ctx!.shadowBlur = 0; ctx!.globalAlpha = 1;
      }
      // تعتيم الحواف
      const vg = ctx!.createRadialGradient(W / 2, H * 0.55, H * 0.35, W / 2, H * 0.55, H * 0.8);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx!.fillStyle = vg; ctx!.fillRect(-10, -10, W + 20, H + 20);
      if (s.inv > 1.4) { ctx!.fillStyle = `rgba(200,30,30,${(s.inv - 1.4) * 1.2})`; ctx!.fillRect(-10, -10, W + 20, H + 20); }
      ctx!.restore();
    }

    function frame(ts: number) {
      raf.current = requestAnimationFrame(frame);
      const dt = Math.min(0.05, prev ? (ts - prev) / 1000 : 0.016);
      prev = ts;
      if (s.run) {
        update(dt);
        hudT += dt;
        if (hudT > 0.12 && s.run) { hudT = 0; setHud({ m: Math.floor(s.travel / 4), o: s.overtakes, lives: s.lives, stars: s.stars }); }
      } else if (s.t === 0) {
        s.travel += 8 * dt; // مشهد هادئ قبل البدء
      }
      draw(ts);
    }
    raf.current = requestAnimationFrame(frame);

    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf.current); audio.current?.pause(); } else { prev = 0; cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(frame); if (s.run) audio.current?.play().catch(() => {}); } };
    document.addEventListener('visibilitychange', vis);
    const kd = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') s.tx = Math.max(-0.82, s.tx - 0.4);
      else if (e.key === 'ArrowRight') s.tx = Math.min(0.82, s.tx + 0.4);
    };
    window.addEventListener('keydown', kd);
    return () => {
      cancelAnimationFrame(raf.current);
      if (audio.current) { audio.current.pause(); audio.current.src = ''; }
      document.removeEventListener('visibilitychange', vis);
      window.removeEventListener('keydown', kd);
    };
  }, []);

  function steer(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const rel = ((e.clientX - r.left) / r.width) * 2 - 1;
    st.current.tx = Math.max(-0.82, Math.min(0.82, rel * 1.15));
  }

  return (
    <section className="content-card rr">
      <h2 className="section-title">سباق الطريق</h2>
      <div className="rr-hud" aria-live="off">
        <span>🛣️ {toAr(hud.m)} م</span>
        <span>🚗 {toAr(hud.o)}</span>
        <span>⭐ {toAr(hud.stars)}</span>
        <span className="rr-hearts">{[0, 1, 2].map((i) => (i < hud.lives ? '♥' : '♡')).join(' ')}</span>
      </div>
      <div className="rr-box">
        <canvas
          ref={cv}
          className="rr-cv"
          onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); steer(e); }}
          onPointerMove={(e) => { if (e.buttons || e.pointerType === 'touch') steer(e); }}
          aria-label="لعبة سباق الطريق"
        />
        {phase !== 'play' && (
          <div className="rr-ov">
            {phase === 'over' ? (
              <>
                <h3>انتهت الرحلة</h3>
                <p>قطعت <b>{toAr(last.m)}</b> متر وتجاوزت <b>{toAr(last.o)}</b> سيارة وجمعت <b>{toAr(last.stars)}</b> نجمة</p>
                {last.rec && <p className="rr-rec">رقم قياسي جديد 🏆</p>}
              </>
            ) : (
              <>
                <h3>سباق الطريق</h3>
                <p>اسحب بإصبعك يمينًا ويسارًا لتتجاوز السيارات، واجمع النجوم. معك ثلاث محاولات.</p>
              </>
            )}
            <div className="rr-set">
              <label>التلاوة أثناء اللعب
                <select value={sura} onChange={(e) => setSura(Number(e.target.value))}>
                  <option value={0}>بدون تلاوة</option>
                  {Array.from({ length: 114 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{data ? data.suras[n - 1].name : n}</option>)}
                </select>
              </label>
              {sura > 0 && (
                <label>القارئ
                  <select value={rec} onChange={(e) => setRec(e.target.value)}>
                    {RECITERS.filter((r) => r.riwaya === 'hafs').map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </label>
              )}
            </div>
            {best > 0 && <p className="rr-best">أفضل مسافة: {toAr(best)} م</p>}
            <button type="button" onClick={start}>{phase === 'over' ? 'العب مرة أخرى' : 'ابدأ'}</button>
          </div>
        )}
      </div>
      <style>{`
        .rr-hud { display: flex; justify-content: space-between; align-items: center; gap: 6px; padding: 8px 12px; margin-bottom: 8px; border-radius: 14px; border: 1.5px solid #c9a032; background: linear-gradient(180deg, rgba(120,24,44,.6), rgba(30,6,12,.9)); color: #ffe9a8; font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: .95rem; }
        .rr-hearts { color: #ff5a6e; letter-spacing: 2px; }
        .rr-box { position: relative; width: 100%; max-width: 420px; margin: 0 auto; aspect-ratio: ${W} / ${H}; border-radius: 18px; overflow: hidden; border: 2px solid #c9a032; box-shadow: 0 0 0 3px #2a0b14, 0 10px 30px rgba(0,0,0,.6); touch-action: none; background: #05030c; }
        .rr-cv { width: 100%; height: 100%; display: block; touch-action: none; }
        .rr-ov { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 24px; text-align: center; background: rgba(8,3,8,.72); backdrop-filter: blur(2px); color: #fff1c4; }
        .rr-ov h3 { margin: 0; font-family: var(--font-ruqaa), serif; font-size: 2rem; color: #ffe08a; }
        .rr-ov p { margin: 0; line-height: 1.9; font-family: var(--font-ruqaa), serif; font-size: 1.1rem; }
        .rr-ov b { color: #ffd24a; }
        .rr-rec { color: #ffd24a; font-weight: 700; }
        .rr-set { display: grid; gap: 8px; width: 100%; max-width: 280px; }
        .rr-set label { display: grid; gap: 4px; text-align: right; font-size: .9rem; color: #fff1c4; font-family: var(--font-kufi), sans-serif; }
        .rr-set select { width: 100%; padding: 8px 10px; border-radius: 10px; border: 1.5px solid #c9a032; background: #1a0a10; color: #ffe9a8; font-family: inherit; font-size: .95rem; }
        .rr-best { opacity: .8; font-size: .95rem !important; }
        .rr-ov button { margin-top: 6px; padding: 12px 34px; border-radius: 999px; border: 1.5px solid #ffe08a; background: linear-gradient(180deg, #a3243d, #5e1021); color: #ffe9a8; font-family: var(--font-kufi), sans-serif; font-weight: 800; font-size: 1.1rem; cursor: pointer; }
      `}</style>
    </section>
  );
}

// أصوات الجولة: كلها مولَّدة بالكود (WebAudio) بلا ملفات: ريح، همهمة بعيدة، عصافير، وخطوات على أرض مدكوكة.
// لا قراءة ولا أذان ولا مؤثرات دينية — أصوات طبيعة وحركة فقط.

export type WalkAudio = {
  resume: () => void;
  step: (run: boolean, indoor: boolean) => void;
  setIndoor: (v: boolean) => void;
  /** موضع المستمع واتجاهه (يوجّه الأصوات المكانية) */
  listen: (x: number, z: number, yaw: number) => void;
  /** مصدر همهمة ثابت في الفضاء (مثل السوق) */
  setMurmurAt: (x: number, z: number) => void;
  setMuted: (v: boolean) => void;
  dispose: () => void;
};

// مفتاح الصوت: مقفول لحد ما المستخدم يوافق على أي صوت. قاعدته «مفيش موسيقى نهائي»،
// والمؤثرات مش موسيقى بس مش حاجة وافق عليها. الرجوع سطر واحد.
export const WALK_AUDIO_ON = false;

export function createWalkAudio(opts: { birds?: boolean } = {}): WalkAudio | null {
  if (!WALK_AUDIO_ON) return null;
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  let ctx: AudioContext;
  try {
    ctx = new AC();
  } catch {
    return null;
  }
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);

  // ضجيج أبيض مكرَّر
  const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  {
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const loopNoise = () => {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.start();
    return s;
  };

  // ريح: ضجيج مرشَّح تتغيّر شدّته ببطء
  const wind = loopNoise();
  const wf = ctx.createBiquadFilter();
  wf.type = 'lowpass';
  wf.frequency.value = 520;
  const wg = ctx.createGain();
  wg.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lg = ctx.createGain();
  lg.gain.value = 0.09;
  lfo.connect(lg).connect(wg.gain);
  lfo.start();
  wind.connect(wf).connect(wg).connect(master);

  // حفيف سعف النخل: ضجيج عالٍ خفيف
  const rustle = loopNoise();
  const rf = ctx.createBiquadFilter();
  rf.type = 'bandpass';
  rf.frequency.value = 3200;
  rf.Q.value = 0.7;
  const rg = ctx.createGain();
  rg.gain.value = 0.025;
  const lfo2 = ctx.createOscillator();
  lfo2.frequency.value = 0.23;
  const lg2 = ctx.createGain();
  lg2.gain.value = 0.015;
  lfo2.connect(lg2).connect(rg.gain);
  lfo2.start();
  rustle.connect(rf).connect(rg).connect(master);

  // همهمة بعيدة لناس في الأفق (ضجيج ضيّق النطاق)
  const murmur = loopNoise();
  const mf = ctx.createBiquadFilter();
  mf.type = 'bandpass';
  mf.frequency.value = 340;
  mf.Q.value = 1.2;
  const mg = ctx.createGain();
  mg.gain.value = 0.035;
  const mp = ctx.createPanner();
  mp.panningModel = 'equalpower';
  mp.distanceModel = 'inverse';
  mp.refDistance = 10;
  mp.rolloffFactor = 1.1;
  mp.maxDistance = 400;
  murmur.connect(mf).connect(mg).connect(mp).connect(master);
  let lx = 0;
  let lz = 0;
  const L = ctx.listener;
  const pos = (n: AudioParam | undefined, v: number) => n?.setValueAtTime(v, ctx.currentTime);
  const setP = (p: PannerNode, x: number, z: number) => {
    if (p.positionX) {
      pos(p.positionX, x);
      pos(p.positionY, 1.6);
      pos(p.positionZ, z);
    } else (p as unknown as { setPosition: (a: number, b: number, c: number) => void }).setPosition(x, 1.6, z);
  };
  setP(mp, -31, -29);
  const listen = (x: number, z: number, yaw: number) => {
    lx = x;
    lz = z;
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    if (L.positionX) {
      pos(L.positionX, x);
      pos(L.positionY, 1.6);
      pos(L.positionZ, z);
      pos(L.forwardX, fx);
      pos(L.forwardY, 0);
      pos(L.forwardZ, fz);
      pos(L.upX, 0);
      pos(L.upY, 1);
      pos(L.upZ, 0);
    } else {
      const l = L as unknown as { setPosition: (a: number, b: number, c: number) => void; setOrientation: (...a: number[]) => void };
      l.setPosition(x, 1.6, z);
      l.setOrientation(fx, 0, fz, 0, 1, 0);
    }
  };

  let indoor = false;
  const setIndoor = (v: boolean) => {
    indoor = v;
    const t = ctx.currentTime;
    wg.gain.setTargetAtTime(v ? 0.05 : 0.16, t, 0.4);
    rg.gain.setTargetAtTime(v ? 0.006 : 0.025, t, 0.4);
    mg.gain.setTargetAtTime(v ? 0.012 : 0.035, t, 0.4);
  };

  // عصافير: زقزقة قصيرة عشوائية (سلّم صعودي سريع)
  let birdT = 0;
  const chirp = () => {
    if (ctx.state !== 'running') return;
    const base = 2300 + Math.random() * 1700;
    const n = 2 + Math.floor(Math.random() * 3);
    const gain = indoor ? 0.012 : 0.05;
    const bp = ctx.createPanner();
    bp.panningModel = 'equalpower';
    bp.distanceModel = 'inverse';
    bp.refDistance = 4;
    const ang = Math.random() * Math.PI * 2;
    const dist = 6 + Math.random() * 20;
    setP(bp, lx + Math.cos(ang) * dist, lz + Math.sin(ang) * dist);
    for (let i = 0; i < n; i++) {
      const t0 = ctx.currentTime + i * 0.13;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base, t0);
      o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * 0.25), t0 + 0.07);
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.1);
      o.connect(g).connect(bp).connect(master);
      o.start(t0);
      o.stop(t0 + 0.12);
    }
  };
  if (opts.birds !== false) {
    const loop = () => {
      chirp();
      birdT = window.setTimeout(loop, 1800 + Math.random() * 5200);
    };
    birdT = window.setTimeout(loop, 1500);
  }

  // رغاء جمل بعيد: نغمة منخفضة مهتزّة، نادرة، من اتجاه عشوائي بعيد
  let camelT = 0;
  const groan = () => {
    if (ctx.state !== 'running') return;
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(95 + Math.random() * 25, t0);
    o.frequency.linearRampToValueAtTime(70 + Math.random() * 15, t0 + 1.3);
    const vib = ctx.createOscillator();
    vib.frequency.value = 7;
    const vg = ctx.createGain();
    vg.gain.value = 6;
    vib.connect(vg).connect(o.frequency);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(indoor ? 0.015 : 0.07, t0 + 0.25);
    g.gain.linearRampToValueAtTime(0.0001, t0 + 1.4);
    const pn = ctx.createPanner();
    pn.panningModel = 'equalpower';
    pn.distanceModel = 'inverse';
    pn.refDistance = 6;
    const ang = Math.random() * Math.PI * 2;
    setP(pn, lx + Math.cos(ang) * 30, lz + Math.sin(ang) * 30);
    o.connect(f).connect(g).connect(pn).connect(master);
    o.start(t0);
    vib.start(t0);
    o.stop(t0 + 1.5);
    vib.stop(t0 + 1.5);
  };
  const camelLoop = () => {
    groan();
    camelT = window.setTimeout(camelLoop, 14000 + Math.random() * 22000);
  };
  camelT = window.setTimeout(camelLoop, 9000);

  // خطوة: نقرة منخفضة على أرض مدكوكة (+ حصى خفيف)، وأخفّ وأقرب إلى الصمت داخل الحجرة
  const step: WalkAudio['step'] = (run, inside) => {
    if (ctx.state !== 'running') return;
    const t0 = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = (run ? 900 : 650) * (0.85 + Math.random() * 0.3);
    const g = ctx.createGain();
    const peak = (run ? 0.42 : 0.3) * (inside ? 0.7 : 1);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + (run ? 0.11 : 0.15));
    s.connect(f).connect(g).connect(master);
    s.start(t0, Math.random());
    s.stop(t0 + 0.2);
    // فرقعة حصى خفيفة تحت القدم (أرض الأزقّة مفروشة بالحصى في المرجع)
    if (!inside) {
      const g2 = ctx.createBufferSource();
      g2.buffer = noiseBuf;
      const hf = ctx.createBiquadFilter();
      hf.type = 'highpass';
      hf.frequency.value = 2200 + Math.random() * 1500;
      const gg = ctx.createGain();
      gg.gain.setValueAtTime(0, t0 + 0.01);
      gg.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
      gg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.09);
      g2.connect(hf).connect(gg).connect(master);
      g2.start(t0 + 0.01, Math.random());
      g2.stop(t0 + 0.14);
    }
    // ثقل الخطوة
    const o = ctx.createOscillator();
    const og = ctx.createGain();
    o.frequency.setValueAtTime(95, t0);
    o.frequency.exponentialRampToValueAtTime(50, t0 + 0.09);
    og.gain.setValueAtTime(0.0001, t0);
    og.gain.linearRampToValueAtTime(peak * 0.5, t0 + 0.006);
    og.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.1);
    o.connect(og).connect(master);
    o.start(t0);
    o.stop(t0 + 0.12);
  };

  return {
    resume: () => void ctx.resume().catch(() => {}),
    step,
    setIndoor,
    listen,
    setMurmurAt: (x, z) => setP(mp, x, z),
    setMuted: (v) => master.gain.setTargetAtTime(v ? 0 : 0.9, ctx.currentTime, 0.05),
    dispose: () => {
      window.clearTimeout(birdT);
      window.clearTimeout(camelT);
      try {
        wind.stop();
        rustle.stop();
        murmur.stop();
        lfo.stop();
        lfo2.stop();
      } catch {}
      void ctx.close().catch(() => {});
    },
  };
}

// أصوات المشهد: ريح، وقع أقدام مسيرة، عدْو خيل، احتكاك سلاح وهمهمة جموع، ورمي وحجارة في الحصار.
// كلها مولَّدة بالكود (WebAudio) بلا ملفات، وتبدأ فقط بنقرة المستخدم على «شاهدها كفيلم». لا قراءة ولا أذان ولا نشيد.

export type BattleAudio = {
  set: (lv: { march?: number; gallop?: number; clash?: number; siege?: number }) => void;
  setMuted: (m: boolean) => void;
  dispose: () => void;
};

export function createBattleAudio(): BattleAudio | null {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  let ctx: AudioContext;
  try {
    ctx = new AC();
    void ctx.resume();
  } catch {
    return null;
  }
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  const nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = nb.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const loop = () => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    s.start();
    return s;
  };
  const lv = { march: 0, gallop: 0, clash: 0, siege: 0 };

  // ريح
  const w = loop();
  const wf = ctx.createBiquadFilter();
  wf.type = 'lowpass';
  wf.frequency.value = 480;
  const wg = ctx.createGain();
  wg.gain.value = 0.13;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.12;
  const lg = ctx.createGain();
  lg.gain.value = 0.07;
  lfo.connect(lg).connect(wg.gain);
  lfo.start();
  w.connect(wf).connect(wg).connect(master);

  // همهمة جموع: ضجيج بين ٢٥٠ و٩٠٠ هرتز يعلو مع الالتحام
  const c = loop();
  const cf = ctx.createBiquadFilter();
  cf.type = 'bandpass';
  cf.frequency.value = 520;
  cf.Q.value = 0.6;
  const cg = ctx.createGain();
  cg.gain.value = 0;
  const clfo = ctx.createOscillator();
  clfo.frequency.value = 0.9;
  const clg = ctx.createGain();
  clg.gain.value = 0.05;
  clfo.connect(clg).connect(cg.gain);
  clfo.start();
  c.connect(cf).connect(cg).connect(master);

  const burst = (when: number, freq: number, dur: number, vol: number, type: BiquadFilterType = 'lowpass', ring = 0) => {
    const s = ctx.createBufferSource();
    s.buffer = nb;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(vol, when + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    s.connect(f).connect(g).connect(master);
    s.start(when, Math.random() * 1.5, dur + 0.05);
    if (ring) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = ring;
      const og = ctx.createGain();
      og.gain.setValueAtTime(vol * 0.35, when);
      og.gain.exponentialRampToValueAtTime(0.0001, when + dur * 1.8);
      o.connect(og).connect(master);
      o.start(when);
      o.stop(when + dur * 2);
    }
  };

  let next = { march: 0, gallop: 0, clash: 0, siege: 0 };
  const tick = window.setInterval(() => {
    const t = ctx.currentTime;
    if (ctx.state !== 'running') return;
    cg.gain.setTargetAtTime(lv.clash * 0.22 + lv.march * 0.05, t, 0.6);
    cf.frequency.setTargetAtTime(420 + lv.clash * 400, t, 0.5);
    // مسيرة: وقع أقدام ثقيل غير منتظم ~٢٫٤ نبضة/ث
    while (lv.march > 0.05 && next.march < t + 0.25) {
      if (next.march < t) next.march = t;
      burst(next.march, 260 + Math.random() * 120, 0.09, 0.09 * lv.march + 0.02);
      next.march += 0.3 + Math.random() * 0.2;
    }
    // عدْو خيل: ثلاثية (تا-تا-تم) ~٢٫٦ مرة/ث
    while (lv.gallop > 0.05 && next.gallop < t + 0.25) {
      if (next.gallop < t) next.gallop = t;
      const v = 0.1 * lv.gallop + 0.02;
      burst(next.gallop, 190, 0.07, v);
      burst(next.gallop + 0.09, 210, 0.07, v * 0.8);
      burst(next.gallop + 0.2, 150, 0.11, v * 1.1);
      next.gallop += 0.38 + Math.random() * 0.12;
    }
    // احتكاك سلاح: نقرات معدنية عشوائية
    while (lv.clash > 0.05 && next.clash < t + 0.25) {
      if (next.clash < t) next.clash = t;
      burst(next.clash, 2600 + Math.random() * 2400, 0.05 + Math.random() * 0.08, 0.05 + 0.1 * lv.clash, 'highpass', 1500 + Math.random() * 1800);
      if (Math.random() < 0.22) burst(next.clash + 0.05, 3200, 0.2, 0.05 * lv.clash, 'bandpass');
      next.clash += (0.55 - 0.45 * lv.clash) * (0.4 + Math.random());
    }
    // حصار: ارتطام حجر بعيد وسهم يمرق أحيانًا
    while (lv.siege > 0.05 && next.siege < t + 0.25) {
      if (next.siege < t) next.siege = t;
      if (Math.random() < 0.6) burst(next.siege, 140, 0.18, 0.12 * lv.siege);
      else burst(next.siege, 3000, 0.16, 0.05 * lv.siege, 'bandpass');
      next.siege += 1.2 + Math.random() * 2.2;
    }
    if (lv.march <= 0.05) next.march = 0;
    if (lv.gallop <= 0.05) next.gallop = 0;
  }, 120);
  next = { march: 0, gallop: 0, clash: 0, siege: 0 };

  return {
    set(v) {
      lv.march = v.march ?? 0;
      lv.gallop = v.gallop ?? 0;
      lv.clash = v.clash ?? 0;
      lv.siege = v.siege ?? 0;
    },
    setMuted(m) {
      master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
    },
    dispose() {
      window.clearInterval(tick);
      try {
        void ctx.close();
      } catch {}
    },
  };
}

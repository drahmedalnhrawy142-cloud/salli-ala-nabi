'use client';

/**
 * صوت «صلى الله عليه وسلم» لكل حبّة في لعبة السبحة.
 *
 * الملف الوحيد الموجود في التطبيق هو public/audio/salli_short.mp3 (١٫٨٧ ثانية)،
 * ومحمول داخل الـAPK، فبيتقرأ من نفس الأصل المحلي في المتصفح والتطبيق.
 *
 * يُفكّ ترميزه مرة واحدة ويبقى في الذاكرة، وكل حبّة تشغّل نسخة من المخزن نفسه:
 * صوت النسخة اللي شغّالة ينزل لصفر في ٣٠ مللي ثانية وتتوقف بعدها بـ١٠ مللي،
 * فما فيش تراكم ولا طقطقة لو الإبهام مرّ بسرعة.
 * ما بنعملش new Audio() مع كل لمسة: ده بيسيب نسخ مفتوحة بتتراكم على أندرويد.
 */
const SRC = '/audio/salli_short.mp3';
const FADE = 0.03; // ثانية: نزول صوت النسخة السابقة (والتوقيف بعدها بـ١٠ مللي)

type Engine = {
  ac: AudioContext;
  buf: AudioBuffer | null;
  cur: { src: AudioBufferSourceNode; gain: GainNode } | null;
};

let eng: Engine | null = null;
let loading: Promise<void> | null = null;
let muted = false;

function Ctor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return w.AudioContext || w.webkitAudioContext || null;
}

/** يُنشئ محرّك الصوت مرة واحدة (يبقى معلَّقًا لحد أول لمسة، وده طبيعي) */
export function ensureVoice(): Engine | null {
  if (eng) return eng;
  const C = Ctor();
  if (!C) return null;
  try {
    eng = { ac: new C(), buf: null, cur: null };
    return eng;
  } catch {
    return null;
  }
}

/** تحميل الملف وفكّ ترميزه مرة واحدة */
export function preloadVoice(): void {
  const e = ensureVoice();
  if (!e || loading || e.buf) return;
  loading = (async () => {
    try {
      const res = await fetch(SRC, { cache: 'force-cache' });
      if (!res.ok) return;
      const raw = await res.arrayBuffer();
      e.buf = await e.ac.decodeAudioData(raw);
    } catch {
      /* لو فشل التحميل تفضل اللعبة شغالة بلا صوت */
    }
  })();
}

/** كتم/تشغيل؛ الكتم بيقطع الصوت الشغّال في الحال */
export function setVoiceMuted(m: boolean): void {
  muted = m;
  if (m && eng) fadeOut(eng, 0.05);
}

export function isVoiceMuted(): boolean {
  return muted;
}

function fadeOut(e: Engine, fade = FADE) {
  const c = e.cur;
  if (!c) return;
  e.cur = null;
  try {
    const t = e.ac.currentTime;
    const g = c.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0.0001, t + fade);
    c.src.stop(t + fade + 0.01);
  } catch {
    /* المصدر خلص بنفسه */
  }
}

/** صوت حبّة واحدة: ينزل صوت اللي قبله ويبدأ الجديد في نفس اللحظة */
export function playBead(): void {
  if (muted) return;
  const e = ensureVoice();
  if (!e) return;
  if (!e.buf) {
    preloadVoice();
    return;
  }
  if (e.ac.state === 'suspended') e.ac.resume().catch(() => {});
  fadeOut(e, FADE);
  try {
    const src = e.ac.createBufferSource();
    src.buffer = e.buf;
    const gain = e.ac.createGain();
    gain.gain.value = 0.9;
    src.connect(gain);
    gain.connect(e.ac.destination);
    src.start(0);
    e.cur = { src, gain };
    src.onended = () => {
      if (e.cur && e.cur.src === src) e.cur = null;
    };
  } catch {
    /* مفيش صوت: اللعبة تكمل */
  }
}

/** للاختبار في المتصفح فقط: حالة المحرّك */
export function voiceState(): { ready: boolean; state: string; muted: boolean } {
  return { ready: !!eng?.buf, state: eng?.ac.state || 'none', muted };
}

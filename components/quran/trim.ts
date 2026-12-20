'use client';

/**
 * قصّ الصمت من ملف الآية قبل تشغيلها — المسار الواحد لكل تلاوة في التطبيق.
 *
 * المشكلة التي يعالجها: ملفات everyayah تحمل صمتًا في أولها (بعض القرّاء ~١.٥ ثانية)
 * ونفسًا في آخرها بعد المدّ. لو شُغّل الملف كما هو، يُسمع صمت قبل الآية وبعدها،
 * ويبدو كأن السورة تقف عند كل آية.
 *
 * الحل: نقيس أول صوت وآخر صوت في الملف، ثم نبني ملفًا مقصوصًا (WAV في الذاكرة)
 * يبدأ من أول صوت وينتهي عند بداية النفس. المشغّل (تلاوات، مصحف، ألعاب) يستعمل
 * هذا الملف بدل الأصلي، فلا يبقى في الملف صمت يُسمع أصلًا.
 *
 * - القياس يُخزَّن في IndexedDB مرة واحدة لكل ملف، فلا يتكرر في كل جلسة.
 * - الملف المقصوص يُخزَّن في الذاكرة (آخر ١٢ ملفًا) ويُعاد بناؤه عند الحاجة.
 * - أي فشل (شبكة، فك ترميز، متصفح قديم) يرجّع null، والمشغّل يكمل بالملف الأصلي.
 */

import { ayahBytes } from './audio';

/** عتبة كشف الصمت داخل الملف: كل ما هو أهدأ من هذا يُعدّ صمتًا */
export const SILENCE_DB = -45;
/** لا نقصّ إلا صمتًا أطول من هذا، حتى لا نلمس وقفات التجويد القصيرة */
export const SILENCE_MIN_MS = 100;
/** هامش نتركه قبل أول صوت وبعد آخره حتى لا يُقصّ حرف */
export const TRIM_MARGIN_MS = 25;
/** سقف القصّ في كل طرف، حماية من ملف فيه صمت طويل جدًا */
export const TRIM_MAX_MS = 8000;
/** كم دسيبل ينزل المستوى عن أعلى نافذة حتى يُعدّ ما بعده نفسًا أو أثر غرفة لا تلاوة */
export const BREATH_DROP_DB = 10;
/** لا نمدّ الوصل على نفس أقصر من هذا */
export const BREATH_MIN_MS = 150;
/** وسقفه، حتى لا يأكل وصلٌ طويل تلاوةً مسموعة */
export const BREATH_MAX_MS = 600;

export type Edges = { lead: number; trail: number; breath: number };
export type Trimmed = Edges & { src: string; ms: number };

/** مخزن دائم لقياسات الصمت: كل ملف يُقاس مرة واحدة في عمر الجهاز */
const TRIM_DB = 'salli-trim';
const TRIM_STORE = 'edges';
const TRIM_VERSION = 3;

type SavedEdges = { v: number; lead: number; trail: number; breath: number };

function trimDb(): Promise<IDBDatabase | null> {
  return new Promise((res) => {
    try {
      if (typeof indexedDB === 'undefined') {
        res(null);
        return;
      }
      const req = indexedDB.open(TRIM_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TRIM_STORE)) db.createObjectStore(TRIM_STORE);
      };
      req.onsuccess = () => res(req.result);
      req.onerror = () => res(null);
    } catch {
      res(null);
    }
  });
}

async function idbGet(url: string): Promise<SavedEdges | null> {
  const db = await trimDb();
  if (!db) return null;
  return new Promise((res) => {
    try {
      const t = db.transaction(TRIM_STORE, 'readonly').objectStore(TRIM_STORE).get(url);
      t.onsuccess = () => res((t.result as SavedEdges) || null);
      t.onerror = () => res(null);
    } catch {
      res(null);
    }
  });
}

function idbPut(url: string, val: SavedEdges) {
  trimDb().then((db) => {
    if (!db) return;
    try {
      db.transaction(TRIM_STORE, 'readwrite').objectStore(TRIM_STORE).put(val, url);
    } catch {
      /* التخزين غير متاح (وضع خاص مثلًا): نكمل بالقياس في الذاكرة فقط */
    }
  });
}

let measureCtx: AudioContext | null = null;
function audioContext(): AudioContext | null {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!measureCtx) measureCtx = new AC();
    if (measureCtx.state === 'suspended') void measureCtx.resume().catch(() => {});
    return measureCtx;
  } catch {
    return null;
  }
}

/**
 * يقيس الصمت في أول الملف وآخره من العينات المفكوكة، ويُرجع المللي ثانية التي تُقصّ.
 * القياس على نوافذ ١٠ مللي ثانية، ثم يُطرح هامش صغير، ولا يُقصّ إلا ما زاد على الحد الأدنى.
 */
export function silenceEdges(buf: AudioBuffer): Edges {
  const win = Math.max(1, Math.round(buf.sampleRate * 0.01));
  const thresh = Math.pow(10, SILENCE_DB / 20);
  const chans = Math.min(buf.numberOfChannels, 2);
  const total = buf.length;
  const data: Float32Array[] = [];
  for (let c = 0; c < chans; c++) data.push(buf.getChannelData(c));
  // جذر متوسط المربع لكل نافذة ١٠ مللي ثانية، يُحسب مرة واحدة ويُستخدم للقياسين
  const rms: number[] = [];
  for (let i = 0; i + win <= total; i += win) {
    let sum = 0;
    let cnt = 0;
    for (let c = 0; c < data.length; c++) {
      const d = data[c];
      const stop = Math.min(i + win, total);
      for (let k = i; k < stop; k++) {
        const v = d[k];
        sum += v * v;
        cnt++;
      }
    }
    rms.push(cnt > 0 ? Math.sqrt(sum / cnt) : 0);
  }
  const toMs = (samples: number) => (samples / buf.sampleRate) * 1000;
  let firstLoud = -1;
  for (let i = 0; i < rms.length; i++) if (rms[i] > thresh) { firstLoud = i; break; }
  let lastLoud = -1;
  for (let i = rms.length - 1; i >= 0; i--) if (rms[i] > thresh) { lastLoud = i; break; }
  const lead = firstLoud > 0 ? Math.max(0, toMs(firstLoud * win) - TRIM_MARGIN_MS) : 0;
  const trail = lastLoud >= 0 ? Math.max(0, toMs(total - (lastLoud + 1) * win) - TRIM_MARGIN_MS) : 0;
  // لا نقصّ أكثر من نصف الملف في أي طرف، حتى لا يبقى ملف فيه صمت شاذ بلا صوت
  const cap = Math.min(TRIM_MAX_MS, toMs(total) / 2);
  // النفس أو أثر الغرفة في آخر الملف: كل ما نزل عن (أعلى نافذة ناقص BREATH_DROP_DB)
  let peak = 0;
  for (let i = 0; i < rms.length; i++) if (rms[i] > peak) peak = rms[i];
  const rel = peak * Math.pow(10, -BREATH_DROP_DB / 20);
  let lastBody = -1;
  for (let i = rms.length - 1; i >= 0; i--) if (rms[i] >= rel) { lastBody = i; break; }
  let breath = lastBody >= 0 ? toMs(total - (lastBody + 1) * win) - TRIM_MARGIN_MS : 0;
  breath = breath >= BREATH_MIN_MS ? Math.min(breath, BREATH_MAX_MS, toMs(total) * 0.4) : 0;
  return {
    lead: lead >= SILENCE_MIN_MS ? Math.min(lead, cap) : 0,
    trail: trail >= SILENCE_MIN_MS ? Math.min(trail, cap) : 0,
    breath,
  };
}

/** يبني WAV 16-bit من عيّنات المفكوك بين موضعين */
function pcm16(buf: AudioBuffer, from: number, to: number): ArrayBuffer {
  const chans = 1; // صوت التلاوة أحادي أصلًا؛ التحويل إلى قناة واحدة يقلّل العمل والحجم
  const n = Math.max(1, to - from);
  const out = new ArrayBuffer(44 + n * chans * 2);
  const v = new DataView(out);
  const tag = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  tag(0, 'RIFF');
  v.setUint32(4, out.byteLength - 8, true);
  tag(8, 'WAVE');
  tag(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, chans, true);
  v.setUint32(24, buf.sampleRate, true);
  v.setUint32(28, buf.sampleRate * chans * 2, true);
  v.setUint16(32, chans * 2, true);
  v.setUint16(34, 16, true);
  tag(36, 'data');
  v.setUint32(40, n * chans * 2, true);
  const ch = buf.numberOfChannels;
  const d0 = buf.getChannelData(0);
  const d1 = ch > 1 ? buf.getChannelData(1) : null;
  let o = 44;
  for (let i = 0; i < n; i++) {
    const mix = d1 ? (d0[from + i] + d1[from + i]) * 0.5 : d0[from + i];
    const s = Math.max(-1, Math.min(1, mix || 0));
    v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    o += 2;
  }
  return out;
}

const ready = new Map<string, Trimmed>();
const building = new Map<string, Promise<Trimmed | null>>();
const order: string[] = [];
const KEEP = 8;

function remember(url: string, t: Trimmed) {
  ready.set(url, t);
  order.push(url);
  while (order.length > KEEP) {
    const k = order.shift() as string;
    // لا نُلغي الرابط: قد يكون هو الملف الذي يُسمع الآن. حذفه من الذاكرة يكفي،
    // والمتصفح يحرّر الملف حين لا يبقى له مرجع.
    ready.delete(k);
  }
}

/** الملف المقصوص إن كان جاهزًا الآن، بلا انتظار */
export function trimmedNow(url: string): Trimmed | undefined {
  return ready.get(url);
}

async function build(url: string): Promise<Trimmed | null> {
  const ctx = audioContext();
  if (!ctx) return null;
  const saved = await idbGet(url);
  const bytes = await ayahBytes(url);
  const buf = await ctx.decodeAudioData(bytes.slice(0));
  const edges = saved && saved.v === TRIM_VERSION ? { lead: saved.lead, trail: saved.trail, breath: saved.breath } : silenceEdges(buf);
  if (!saved || saved.v !== TRIM_VERSION) idbPut(url, { v: TRIM_VERSION, ...edges });
  const rate = buf.sampleRate;
  const start = Math.floor((edges.lead / 1000) * rate);
  const cut = Math.floor(((edges.trail + edges.breath) / 1000) * rate);
  const end = Math.max(start + Math.floor(rate * 0.2), buf.length - cut);
  const wav = pcm16(buf, start, end);
  const src = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
  const t: Trimmed = { ...edges, src, ms: Math.round(((end - start) / rate) * 1000) };
  remember(url, t);
  return t;
}

/** يجهّز الملف المقصوص في الخلفية (يُستدعى للمقاطع القادمة قبل الحاجة إليها) */
export function primeTrim(url: string): Promise<Trimmed | null> {
  const hit = ready.get(url);
  if (hit) return Promise.resolve(hit);
  const run = building.get(url);
  if (run) return run;
  const p = build(url)
    .catch(() => null)
    .finally(() => {
      building.delete(url);
    });
  building.set(url, p);
  return p;
}

/** الملف المقصوص إن أمكن بسرعة، وإلا نكمل بالرابط الأصلي ونجهّزه للمرة القادمة */
export async function trimmedOrRaw(url: string, capMs = 0): Promise<string> {
  const hit = ready.get(url);
  if (hit) return hit.src;
  if (capMs <= 0) {
    void primeTrim(url);
    return url;
  }
  const t = await Promise.race([
    primeTrim(url),
    new Promise<null>((r) => setTimeout(() => r(null), capMs)),
  ]);
  return t?.src || ready.get(url)?.src || url;
}

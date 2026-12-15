/**
 * تشغيل متصل بين الآيات (gapless): بدل ما نستنى حدث ended ثم نحمّل ملفًا جديدًا في نفس العنصر،
 * نجهّز الآية التالية في عنصر صوت ثانٍ جاهز ومُحمَّل قبل أن تنتهي الحالية، ثم نسلّم التشغيل
 * إليه قبل نهايتها بمقدار صغير (HANDOFF). النتيجة: لا سكتة بين الآيات، ولا وقفة عند المفصل.
 *
 * - عنصران يتناوبان، فلا حاجة إلى Web Audio ولا إلى CORS.
 * - الآية المعروضة تتحرك بساعة الصوت نفسها (currentTime)، لا بمؤقت ولا بحدث ended.
 * - الإيقاف المؤقت والانتقال لآية معينة يعملان كما هما.
 */

export type Segment = { url: string; ai: number; part: number };

/** كم مللي ثانية قبل نهاية الآية نبدأ التالية: صغيرة كافك لئلا تُسمع، وكبيرة كفاية لتغطية تأخر play() */
export const HANDOFF_MS = 90;

/** عتبة كشف الصمت داخل الملف: كل ما هو أهدأ من هذا يُعدّ صمتًا */
export const SILENCE_DB = -45;
/** لا نقصّ إلا صمتًا أطول من هذا، حتى لا نلمس وقفات التجويد القصيرة */
export const SILENCE_MIN_MS = 100;
/** هامش نتركه قبل أول صوت وبعد آخره حتى لا يُقصّ حرف */
export const TRIM_MARGIN_MS = 25;
/** سقف القصّ في كل طرف، حماية من ملف فيه صمت طويل جدًا (بعض الملفات تنتهي بصمت يزيد على ثلان ثوانٍ) */
export const TRIM_MAX_MS = 8000;
/** كم دسيبل ينزل المستوى عن أعلى نافذة حتى يُعدّ ما بعده نفسًا أو أثر غرفة لا تلاوة */
export const BREATH_DROP_DB = 10;
/** لا نمدّ الوصل على نفس أقصر من هذا */
export const BREATH_MIN_MS = 150;
/** وسقفه، حتى لا يأكل وصلٌ طويل تلاوةً مسموعة */
export const BREATH_MAX_MS = 600;

/** مخزن دائم لقياسات الصمت: كل ملف يُقاس مرة واحدة في عمر الجهاز، لا مرة كل جلسة */
const TRIM_DB = 'salli-trim';
const TRIM_STORE = 'edges';
const TRIM_VERSION = 2;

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
function measureContext(): AudioContext | null {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!measureCtx) measureCtx = new AC();
    return measureCtx;
  } catch {
    return null;
  }
}

/**
 * يقيس الصمت في أول الملف وآخره من العينات المفكوكة، ويُرجع المللي ثانية التي تُقصّ.
 * القياس على نوافذ ١٠ مللي ثانية، ثم يُطرح هامش صغير، ولا يُقصّ إلا ما زاد على الحد الأدنى.
 */
export type Edges = { lead: number; trail: number; breath: number };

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

type Hooks = {
  /** تُنادى عند بداية سماع مقطع جديد فعليًا */
  onSegment?: (index: number) => void;
  /** تُنادى لو تعذّر تشغيل مقطع */
  onError?: (index: number, message: string) => void;
  /** تُنادى عند نهاية القائمة */
  onEnd?: () => void;
};

export class GaplessPlayer {
  private els: [HTMLAudioElement, HTMLAudioElement];
  private active = 0;
  private segs: Segment[] = [];
  private cur = -1;
  private playing = false;
  private raf = 0;
  private armed = -1;
  private hooks: Hooks;
  private resolve: (url: string) => string;
  /** فهرس المقطع الذي يُسمع الآن */
  index = -1;
  /** الصمت المقيس في طرفَي كل ملف، بمفتاح الرابط */
  private edges = new Map<string, Edges>();
  private measuring = new Set<string>();

  constructor(hooks: Hooks = {}, resolve: (url: string) => string = (u) => u) {
    this.hooks = hooks;
    this.resolve = resolve;
    this.els = [this.make(), this.make()];
  }

  private make(): HTMLAudioElement {
    const el = new Audio();
    el.preload = 'auto';
    (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    return el;
  }

  get currentIndex() {
    return this.index;
  }

  get isPlaying() {
    return this.playing;
  }

  get segmentIndex() {
    return this.cur;
  }

  /** الوقت الحالي داخل المقطع (ثانية) */
  position(): number {
    const el = this.els[this.active];
    return el.currentTime || 0;
  }

  duration(): number {
    const d = this.els[this.active].duration;
    return Number.isFinite(d) ? d : 0;
  }

  rate(r: number) {
    this.els.forEach((el) => (el.playbackRate = r));
  }

  load(segs: Segment[], from = 0) {
    this.hardStop();
    this.segs = segs;
    this.index = -1;
    this.cur = -1;
    if (segs.length) this.start(from);
  }

  play() {
    this.playing = true;
    if (this.cur < 0 && this.segs.length) {
      this.start(0);
      return;
    }
    const el = this.els[this.active];
    if (el.src) el.play().catch(() => this.fail(this.cur));
    this.tick();
  }

  pause() {
    this.playing = false;
    this.els[this.active].pause();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  seek(i: number) {
    if (i < 0 || i >= this.segs.length) return;
    const wasPlaying = this.playing;
    this.playing = false;
    this.hardStop();
    this.cur = -1;
    this.start(i);
    if (!wasPlaying) this.pause();
  }

  /** يوقف ويعيد المؤشر إلى أول القائمة، فيبدأ play() من البداية */
  reset() {
    this.hardStop();
    this.cur = -1;
    this.index = -1;
  }

  stop() {
    this.hardStop();
    this.segs = [];
    this.cur = -1;
    this.index = -1;
  }

  destroy() {
    this.stop();
    this.els.forEach((el) => {
      el.removeAttribute('src');
      el.load();
    });
  }

  private hardStop() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.armed = -1;
    this.els.forEach((el) => {
      el.pause();
      if (el.src.startsWith('blob:')) URL.revokeObjectURL(el.src);
    });
  }

  private start(i: number) {
    if (i < 0 || i >= this.segs.length) return;
    const el = this.els[this.active];
    this.cur = i;
    this.playing = true;
    el.src = this.resolve(this.segs[i].url);
    this.warmAhead();
    const lead = this.leadOf(i) / 1000;
    const go = () => {
      if (!this.playing || this.cur !== i) return;
      if (lead > 0) {
        try {
          el.currentTime = lead;
        } catch {
            /* المتصفح قد يرفض التقديم قبل جهوزية البيانات؛ نكمل بلا قصّ */
          }
      }
      el.play()
        .then(() => {
          this.index = i;
          this.hooks.onSegment?.(i);
        })
        .catch(() => this.fail(i));
    };
    if (el.readyState >= 2) go();
    else {
      const onReady = () => {
        el.removeEventListener('loadeddata', onReady);
        go();
      };
      el.addEventListener('loadeddata', onReady);
      el.load();
    }
    this.arm();
    this.tick();
  }

  /** يجهّز المقطع التالي في العنصر الخامل */
  private arm() {
    const n = this.cur + 1;
    if (n >= this.segs.length) return;
    const other = this.els[1 - this.active];
    const url = this.segs[n].url;
    const src = this.resolve(url);
    if (other.src !== src) {
      other.src = src;
      other.load();
    }
    this.armed = n;
    this.measure(url);
  }

  private leadOf(i: number): number {
    const seg = this.segs[i];
    return (seg && this.edges.get(seg.url)?.lead) || 0;
  }

  private trailOf(i: number): number {
    const seg = this.segs[i];
    return (seg && this.edges.get(seg.url)?.trail) || 0;
  }

  private breathOf(i: number): number {
    const seg = this.segs[i];
    return (seg && this.edges.get(seg.url)?.breath) || 0;
  }

  /**
   * يقيس صمت الطرفين مرة واحدة لكل رابط، في الخلفية. لو فشل الجلب أو فك الترميز
   * (شبكة، أو ملف غير متاح) يبقى الصمت صفرًا، والتشغيل يعمل كما هو بلا قصّ.
   */
  private measure(url: string) {
    if (this.edges.has(url) || this.measuring.has(url)) return;
    this.measuring.add(url);
    (async () => {
      const saved = await idbGet(url);
      if (saved && saved.v === TRIM_VERSION) {
        this.edges.set(url, { lead: saved.lead, trail: saved.trail, breath: saved.breath || 0 });
        this.applyTrim(url, saved);
        return;
      }
      const ctx = measureContext();
      if (!ctx) return;
      const r = await fetch(url, { mode: 'cors', credentials: 'omit' });
      if (!r.ok) throw new Error('http');
      const buf = await ctx.decodeAudioData(await r.arrayBuffer());
      const e = silenceEdges(buf);
      this.edges.set(url, e);
      idbPut(url, { v: TRIM_VERSION, lead: e.lead, trail: e.trail, breath: e.breath });
      this.applyTrim(url, e);
    })()
      .catch(() => {
        this.edges.set(url, { lead: 0, trail: 0, breath: 0 });
      })
      .finally(() => this.measuring.delete(url));
  }

  /** لو المقطع الذي قيس الآن هو الذي يُسمع وقد بدأ لتوّه، نقدّمه فوق صمته الأول */
  private applyTrim(url: string, e: { lead: number; trail: number }) {
    if (!this.playing || this.cur < 0 || this.segs[this.cur]?.url !== url) return;
    const el = this.els[this.active];
    const lead = e.lead / 1000;
    if (lead > 0 && el.currentTime < lead) {
      try {
        el.currentTime = lead;
      } catch {
        /* المتصفح قد يرفض التقديم قبل جهوزية البيانات؛ نكمل بلا قصّ */
      }
    }
  }

  /**
   * يقيس المقطع الحالي والأربعة التالية قبل الحاجة إليها، حتى يكون كل وصل بين
   * مقطعين مقيسين بالفعل، ولا يدفع جهاز بطيء ثمن قياس متأخر عند كل آية.
   */
  private warmAhead(count = 4) {
    if (this.cur < 0) return;
    const last = Math.min(this.segs.length - 1, this.cur + count);
    for (let k = this.cur; k <= last; k++) this.measure(this.segs[k].url);
  }

  private tick = () => {
    if (!this.playing) return;
    const el = this.els[this.active];
    const n = this.cur + 1;
    if (n < this.segs.length) {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0) {
        // نهاية الآية الفعلية: نبدأ التالية عند بداية النفس أو أثر الغرفة إن قيس،
        // وإلا نبدأها ٩٠ مللي قبل نهاية الملف كما كان. النفس يغطّي الوصل بلا قصّ للمدّ.
        const breathS = this.breathOf(this.cur) / 1000;
        const end = d - (breathS > 0 ? breathS : this.trailOf(this.cur) / 1000);
        const pre = breathS > 0 ? 0 : HANDOFF_MS;
        const left = (end - el.currentTime) * 1000;
        const other = this.els[1 - this.active];
        if (left <= pre && other.readyState >= 2 && this.armed === n) {
          other.playbackRate = el.playbackRate;
          this.armed = -1;
          const lead = this.leadOf(n) / 1000;
          if (lead > 0) {
            try {
              other.currentTime = lead;
            } catch {
            /* المتصفح قد يرفض التقديم قبل جهوزية البيانات؛ نكمل بلا قصّ */
          }
          }
          other
            .play()
            .then(() => {
              this.active = 1 - this.active;
              this.cur = n;
              this.index = n;
              this.hooks.onSegment?.(n);
              this.arm();
              this.warmAhead();
            })
            .catch(() => {});
        }
      }
    } else if (
      el.ended ||
      (Number.isFinite(el.duration) &&
        el.currentTime >=
          el.duration - (this.breathOf(this.cur) || this.trailOf(this.cur)) / 1000 - 0.02)
    ) {
      this.playing = false;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.hooks.onEnd?.();
      return;
    }
    this.raf = requestAnimationFrame(this.tick);
  };

  private fail(i: number) {
    this.hooks.onError?.(i, 'تعذّر تشغيل التلاوة');
    this.pause();
  }
}

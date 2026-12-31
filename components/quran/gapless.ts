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

import { trimmedNow, primeTrim, trimmedOrRaw, type Edges } from './trim';

export {
  SILENCE_DB,
  SILENCE_MIN_MS,
  TRIM_MARGIN_MS,
  TRIM_MAX_MS,
  BREATH_DROP_DB,
  BREATH_MIN_MS,
  BREATH_MAX_MS,
  silenceEdges,
  type Edges as TrimEdges,
} from './trim';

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
  private timer = 0;
  private armed = -1;
  private hooks: Hooks;
  private resolve: (url: string) => string;
  /** فهرس المقطع الذي يُسمع الآن */
  index = -1;
  /** الصمت المقيس في طرفَي كل ملف، بمفتاح الرابط */
  private edges = new Map<string, Edges>();
  private measuring = new Set<string>();
  /** المقاطع التي تشغّل ملفًا مقصوصًا بالفعل، فلا يُطبَّق عليها قصّ آخر */
  private trimmedIdx = new Set<number>();

  constructor(hooks: Hooks = {}, resolve: (url: string) => string = (u) => u) {
    this.hooks = hooks;
    this.resolve = resolve;
    this.els = [this.make(), this.make()];
  }

  private make(): HTMLAudioElement {
    const el = new Audio();
    el.preload = 'auto';
    (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    // شبكة أمان للخلفية: لو الشاشة اتقفلت وتوقّف مؤقّت الرسم، ننتقل للآية التالية عند ended
    el.addEventListener('ended', () => this.onEnded(el));
    return el;
  }

  /** يجدول نبضة المتابعة: رسم عادي في المقدمة، ومؤقّت لما الصفحة تكون مخفية (الشاشة مطفية) */
  private schedule() {
    cancelAnimationFrame(this.raf);
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      this.timer = window.setTimeout(this.tick, 250);
    } else {
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  /** الآية خلصت فعليًا (حتى لو النبضة متأخرة في الخلفية): نسلّم للآية المجهّزة */
  private onEnded(el: HTMLAudioElement) {
    if (!this.playing) return;
    if (this.els[this.active] !== el) return;
    const n = this.cur + 1;
    if (n < this.segs.length && this.armed === n) {
      const other = this.els[1 - this.active];
      this.armed = -1;
      other.playbackRate = el.playbackRate;
      const lead = this.leadOf(n) / 1000;
      if (lead > 0) {
        try {
          other.currentTime = lead;
        } catch {}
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
      return;
    }
    if (n >= this.segs.length) {
      this.playing = false;
      cancelAnimationFrame(this.raf);
      if (this.timer) {
        clearTimeout(this.timer);
        this.timer = 0;
      }
      this.hooks.onEnd?.();
    }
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
    // نجهّز ملف الآية الأولى قبل التشغيل، فأول آية تبدأ بلا صمت أيضًا
    if (segs[from]) void primeTrim(segs[from].url);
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
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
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
    this.trimmedIdx.clear();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = 0;
    }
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
    const url0 = this.segs[i].url;
    const t0 = trimmedNow(url0);
    if (t0) {
      this.trimmedIdx.add(i);
      el.src = t0.src;
    } else {
      this.trimmedIdx.delete(i);
      el.src = this.resolve(url0);
      // مهلة قصيرة: لو جهز الملف المقصوص الآن نبدأ به، فتختفي سكتة أول آية
      void trimmedOrRaw(url0, 600).then((src) => {
        if (this.cur !== i || !this.playing) return;
        if (src === url0 || el.currentTime > 0.05) return;
        const t = trimmedNow(url0);
        if (!t) return;
        this.trimmedIdx.add(i);
        el.src = t.src;
        el.load();
      });
    }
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
    this.armed = n;
    const set = (src: string, trimmed: boolean) => {
      if (this.armed !== n) return;
      if (trimmed) this.trimmedIdx.add(n);
      else this.trimmedIdx.delete(n);
      if (other.src !== src) {
        other.src = src;
        other.load();
      }
    };
    const t = trimmedNow(url);
    if (t) set(t.src, true);
    else {
      set(this.resolve(url), false);
      // لو جُهّز الملف المقصوص قبل الوصل نستبدله، فتختفي سكتته الأولى أيضًا
      void primeTrim(url).then((x) => {
        if (x) set(x.src, true);
      });
    }
    this.measure(url);
  }

  private leadOf(i: number): number {
    if (this.trimmedIdx.has(i)) return 0;
    const seg = this.segs[i];
    return (seg && this.edges.get(seg.url)?.lead) || 0;
  }

  private trailOf(i: number): number {
    if (this.trimmedIdx.has(i)) return 0;
    const seg = this.segs[i];
    return (seg && this.edges.get(seg.url)?.trail) || 0;
  }

  private breathOf(i: number): number {
    if (this.trimmedIdx.has(i)) return 0;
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
    void primeTrim(url)
      .then((t) => {
        this.edges.set(url, t ? { lead: t.lead, trail: t.trail, breath: t.breath } : { lead: 0, trail: 0, breath: 0 });
        if (t) this.applyTrim(url, t);
      })
      .catch(() => {
        this.edges.set(url, { lead: 0, trail: 0, breath: 0 });
      })
      .finally(() => this.measuring.delete(url));
  }

  /** لو المقطع الذي قيس الآن هو الذي يُسمع وقد بدأ لتوّه، نقدّمه فوق صمته الأول */
  private applyTrim(url: string, e: { lead: number; trail: number }) {
    if (!this.playing || this.cur < 0 || this.segs[this.cur]?.url !== url) return;
    if (this.trimmedIdx.has(this.cur)) return; // الملف مقصوص أصلًا، لا نقصّ فوقه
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
        const pre = this.trimmedIdx.has(this.cur) ? 40 : breathS > 0 ? 0 : HANDOFF_MS;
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
    this.schedule();
  };

  private fail(i: number) {
    this.hooks.onError?.(i, 'تعذّر تشغيل التلاوة');
    this.pause();
  }
}

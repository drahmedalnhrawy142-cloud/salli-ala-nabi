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
    const go = () => {
      if (!this.playing || this.cur !== i) return;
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
    const src = this.resolve(this.segs[n].url);
    if (other.src !== src) {
      other.src = src;
      other.load();
    }
    this.armed = n;
  }

  private tick = () => {
    if (!this.playing) return;
    const el = this.els[this.active];
    const n = this.cur + 1;
    if (n < this.segs.length) {
      const d = el.duration;
      if (Number.isFinite(d) && d > 0) {
        const left = (d - el.currentTime) * 1000;
        const other = this.els[1 - this.active];
        if (left <= HANDOFF_MS && other.readyState >= 2 && this.armed === n) {
          other.playbackRate = el.playbackRate;
          this.armed = -1;
          other
            .play()
            .then(() => {
              this.active = 1 - this.active;
              this.cur = n;
              this.index = n;
              this.hooks.onSegment?.(n);
              this.arm();
            })
            .catch(() => {});
        }
      }
    } else if (el.ended || (Number.isFinite(el.duration) && el.currentTime >= el.duration - 0.02)) {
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

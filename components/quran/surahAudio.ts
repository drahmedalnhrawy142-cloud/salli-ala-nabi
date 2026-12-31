/**
 * تشغيل السورة كاملة من ملف واحد، مع استمرار الصوت والشاشة مطفية.
 *
 * ليه ملف واحد؟ لأن التشغيل في الخلفية على أندرويد وiOS بيقوم على عنصر صوت واحد شغّال طول الوقت.
 * لو السورة مقسّمة آية-بآية لازم جافاسكريبت يفضل صاحي يوصل بين الملفات، وأندرويد بيوقف
 * الجافاسكريبت لما الشاشة تقفل فيقف الصوت عند آخر آية. مع ملف واحد المتصفح نفسه هو اللي
 * بيشغّل الصوت ويكمّل لحد آخر السورة، وMedia Session بتظهر التحكم على شاشة القفل.
 *
 * الملفات من cdn.mp3quran.net (سورة = ملف mp3 واحد) وحقوقها لأصحابها.
 */

export type FullReciter = { id: string; name: string; server: string };

/** نفس معرّفات القرّاء في audio.ts قدر الإمكان، حتى لو بدّل القارئ في وضع الآية-بآية يفضل هو. */
export const FULL_RECITERS: FullReciter[] = [
  { id: 'husary', name: 'محمود خليل الحصري (مرتل)', server: 'https://cdn.mp3quran.net/audio/mahmoud-husary/r1/' },
  { id: 'minshawy', name: 'محمد صديق المنشاوي (مرتل)', server: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1/' },
  { id: 'basit', name: 'عبد الباسط عبد الصمد (مرتل)', server: 'https://cdn.mp3quran.net/audio/abdulbasit-abdulsamad/r3/' },
  { id: 'maher', name: 'ماهر المعيقلي', server: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1/' },
  { id: 'sudais', name: 'عبد الرحمن السديس', server: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1/' },
  { id: 'shuraim', name: 'سعود الشريم', server: 'https://cdn.mp3quran.net/audio/saud-shuraim/r1/' },
  { id: 'ghamdi', name: 'سعد الغامدي', server: 'https://cdn.mp3quran.net/audio/saad-ghamdi/r1/' },
  { id: 'ajamy', name: 'أحمد بن علي العجمي', server: 'https://cdn.mp3quran.net/audio/ahmad-ajmi/r1/' },
  { id: 'hudhaify', name: 'علي الحذيفي', server: 'https://cdn.mp3quran.net/audio/ali-hudhaifi/r1/' },
  { id: 'budair', name: 'صلاح البدير', server: 'https://cdn.mp3quran.net/audio/salah-budair/r1/' },
  { id: 'dussary', name: 'ياسر الدوسري', server: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1/' },
  { id: 'ayyoub', name: 'محمد أيوب', server: 'https://cdn.mp3quran.net/audio/muhammad-ayyub/r1/' },
  { id: 'jibreel', name: 'محمد جبريل', server: 'https://cdn.mp3quran.net/audio/muhammad-jibreel/r1/' },
  { id: 'rifai', name: 'هاني الرفاعي', server: 'https://cdn.mp3quran.net/audio/hani-rifai/r1/' },
  { id: 'fares', name: 'فارس عباد', server: 'https://cdn.mp3quran.net/audio/fares-abbad/r1/' },
  { id: 'basfar', name: 'عبد الله بصفر', server: 'https://cdn.mp3quran.net/audio/abdullah-basfar/r1/' },
  { id: 'tablawy', name: 'محمد الطبلاوي', server: 'https://cdn.mp3quran.net/audio/muhammad-tablawi/r1/' },
  { id: 'banna', name: 'محمود علي البنا', server: 'https://cdn.mp3quran.net/audio/mahmoud-banna/r1/' },
  { id: 'shatri', name: 'أبو بكر الشاطري', server: 'https://cdn.mp3quran.net/audio/abubakr-shatri/r1/' },
  { id: 'ismail', name: 'مصطفى إسماعيل', server: 'https://cdn.mp3quran.net/audio/mustafa-ismail/r1/' },
  { id: 'salamah', name: 'ياسر سلامة', server: 'https://cdn.mp3quran.net/audio/yasser-salama/r1/' },
  { id: 'alaqimy', name: 'أكرم العلاقمي', server: 'https://cdn.mp3quran.net/audio/akram-alaqmi/r1/' },
  { id: 'neana', name: 'أحمد نعينع', server: 'https://cdn.mp3quran.net/audio/ahmad-naina/r1/' },
  { id: 'suesy', name: 'علي حجاج السويسي', server: 'https://cdn.mp3quran.net/audio/ali-souissi/r1/' },
  { id: 'akhdar', name: 'إبراهيم الأخضر', server: 'https://cdn.mp3quran.net/audio/ibrahim-akhdar/r1/' },
  { id: 'qatami', name: 'ناصر القطامي', server: 'https://cdn.mp3quran.net/audio/nasser-qatami/r1/' },
  { id: 'jaber', name: 'علي جابر', server: 'https://cdn.mp3quran.net/audio/ali-jaber/r1/' },
];

export const SURA_COUNT = 114;

export function fullReciter(id: string): FullReciter {
  return FULL_RECITERS.find((r) => r.id === id) || FULL_RECITERS[0];
}

/** رابط السورة كاملة: ملف mp3 واحد لكل سورة (001.mp3 … 114.mp3) */
export function surahFileUrl(rid: string, sura: number): string {
  const n = Math.min(SURA_COUNT, Math.max(1, Math.round(sura)));
  return `${fullReciter(rid).server}${String(n).padStart(3, '0')}.mp3`;
}

export type SurahAudioState = {
  sura: number;
  rid: string;
  playing: boolean;
  loading: boolean;
  time: number;
  duration: number;
  rate: number;
  cont: boolean;
  error: string;
};

type MediaSessionLike = {
  metadata: unknown;
  playbackState: 'none' | 'paused' | 'playing';
  setActionHandler: (action: string, handler: ((d: MediaActionDetails | null) => void) | null) => void;
  setPositionState?: (s: { duration: number; playbackRate: number; position: number }) => void;
};
type MediaActionDetails = { action?: string; seekOffset?: number; seekTime?: number; fastSeek?: boolean };

const LS_RID = 'quran_full_reciter';
const LS_CONT = 'quran_full_cont';
const LS_POS = 'quran_full_pos';

function lsGet(k: string, d: string): string {
  try {
    return localStorage.getItem(k) || d;
  } catch {
    return d;
  }
}
function lsSet(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {}
}
function posAll(): Record<string, number> {
  try {
    const v = JSON.parse(lsGet(LS_POS, '{}'));
    return v && typeof v === 'object' ? (v as Record<string, number>) : {};
  } catch {
    return {};
  }
}
function posSave(key: string, t: number) {
  const p = posAll();
  p[key] = Math.max(0, Math.floor(t));
  lsSet(LS_POS, JSON.stringify(p));
}

/**
 * محرّك واحد للتطبيق كله: عنصر الصوت يعيش خارج الشجرة، فالصوت يكمّل لو المستخدم قفل المشغّل
 * أو راح لقسم تاني أو قفل التطبيق، وMedia Session تفضل شغالة.
 */
class SurahAudio {
  private el: HTMLAudioElement | null = null;
  private ms: MediaSessionLike | null = null;
  private subs = new Set<(s: SurahAudioState) => void>();
  private names: (n: number) => string = (n) => `سورة ${n}`;
  private lastSave = 0;

  state: SurahAudioState = {
    sura: 1,
    rid: savedFullReciter(),
    playing: false,
    loading: false,
    time: 0,
    duration: 0,
    rate: 1,
    cont: lsGet(LS_CONT, '1') === '1',
    error: '',
  };

  /** أسماء السور من بيانات المصحف المحمّلة */
  setNames(fn: (n: number) => string) {
    this.names = fn;
    if (this.el) this.updateMeta();
  }

  subscribe(fn: (s: SurahAudioState) => void): () => void {
    this.subs.add(fn);
    fn(this.state);
    return () => {
      this.subs.delete(fn);
    };
  }

  private emit() {
    for (const fn of this.subs) fn(this.state);
  }

  private patch(p: Partial<SurahAudioState>) {
    this.state = { ...this.state, ...p };
    this.emit();
  }

  private ensure(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (this.el) return this.el;
    const el = new Audio();
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    // عنصر مخفي في الصفحة نفسها: بعض المتصفحات بتتعامل مع العنصر المتصل بالصفحة أحسن في الخلفية
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    el.style.width = '1px';
    el.style.height = '1px';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    document.body.appendChild(el);

    el.addEventListener('loadedmetadata', () => {
      this.patch({ duration: Number.isFinite(el.duration) ? el.duration : 0, loading: false });
      this.restorePos();
    });
    el.addEventListener('durationchange', () => {
      this.patch({ duration: Number.isFinite(el.duration) ? el.duration : 0 });
    });
    el.addEventListener('timeupdate', () => {
      const t = el.currentTime || 0;
      this.patch({ time: t, duration: Number.isFinite(el.duration) ? el.duration : this.state.duration });
      this.positionState();
      if (t - this.lastSave > 5) {
        this.lastSave = t;
        posSave(this.key(), t);
      }
    });
    el.addEventListener('play', () => {
      this.patch({ playing: true, error: '' });
      this.setMsState('playing');
    });
    el.addEventListener('pause', () => {
      this.patch({ playing: false });
      this.setMsState('paused');
    });
    el.addEventListener('waiting', () => this.patch({ loading: true }));
    el.addEventListener('playing', () => this.patch({ loading: false }));
    el.addEventListener('canplay', () => this.patch({ loading: false }));
    el.addEventListener('ended', () => this.onEnded());
    el.addEventListener('error', () => {
      this.patch({ playing: false, loading: false, error: 'تعذّر تحميل السورة. تأكد من الاتصال وحاول مرة أخرى.' });
    });

    this.el = el;
    this.setupMediaSession();
    return el;
  }

  private key() {
    return `${this.state.rid}:${this.state.sura}`;
  }

  private pendingSeek: number | null = null;

  private restorePos() {
    const el = this.el;
    if (!el || this.pendingSeek == null) return;
    const t = this.pendingSeek;
    this.pendingSeek = null;
    try {
      if (Number.isFinite(el.duration) && t > 0 && t < el.duration - 3) el.currentTime = t;
    } catch {}
  }

  /** يختار سورة/قارئ من غير ما يشغّل (للعرض في الواجهة) */
  select(sura: number, rid?: string) {
    const r = rid || this.state.rid;
    const s = Math.min(SURA_COUNT, Math.max(1, Math.round(sura)));
    if (s === this.state.sura && r === this.state.rid) return;
    if (this.state.playing) {
      // فيه تلاوة شغالة: التغيير يبدأ السورة الجديدة على طول
      this.play(s, r);
      return;
    }
    this.patch({ sura: s, rid: r, time: 0, duration: 0, error: '' });
    this.updateMeta();
  }

  play(sura?: number, rid?: string) {
    const el = this.ensure();
    if (!el) return;
    const s = Math.min(SURA_COUNT, Math.max(1, Math.round(sura ?? this.state.sura)));
    const r = rid ?? this.state.rid;
    const key = `${r}:${s}`;
    if (el.dataset.key !== key) {
      posSave(this.key(), el.currentTime || 0);
      el.dataset.key = key;
      el.src = surahFileUrl(r, s);
      const saved = posAll()[key] || 0;
      this.pendingSeek = saved > 5 ? saved : null;
      this.patch({ sura: s, rid: r, time: 0, duration: 0, loading: true, error: '' });
      this.updateMeta();
      try {
        el.load();
      } catch {}
    }
    el.playbackRate = this.state.rate;
    this.lastSave = el.currentTime || 0;
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        this.patch({ playing: false, loading: false, error: 'تعذّر التشغيل. جرّب تاني، أو تأكد من الاتصال.' });
      });
    }
  }

  pause() {
    this.el?.pause();
  }

  toggle(sura?: number, rid?: string) {
    if (this.state.playing) this.pause();
    else this.play(sura, rid);
  }

  /** إيقاف كامل: يوقف ويرجّع السورة من أولها */
  stop() {
    const el = this.el;
    if (!el) return;
    el.pause();
    try {
      el.currentTime = 0;
    } catch {}
    posSave(this.key(), 0);
    this.patch({ playing: false, time: 0 });
    this.setMsState('none');
  }

  seek(t: number) {
    const el = this.el;
    if (!el) return;
    const d = Number.isFinite(el.duration) ? el.duration : 0;
    const to = Math.max(0, Math.min(d > 0 ? d - 0.5 : t, t));
    try {
      el.currentTime = to;
      this.patch({ time: to });
      this.positionState();
    } catch {}
  }

  skip(sec: number) {
    const el = this.el;
    if (!el) return;
    this.seek((el.currentTime || 0) + sec);
  }

  next() {
    const s = this.state.sura;
    if (s >= SURA_COUNT) {
      this.pause();
      return;
    }
    this.play(s + 1);
  }

  prev() {
    const s = this.state.sura;
    this.play(Math.max(1, s - 1));
  }

  setRate(r: number) {
    const el = this.el;
    this.patch({ rate: r });
    if (el) el.playbackRate = r;
    this.positionState();
  }

  setCont(v: boolean) {
    this.patch({ cont: v });
    lsSet(LS_CONT, v ? '1' : '0');
  }

  setReciter(rid: string) {
    lsSet(LS_RID, rid);
    this.play(this.state.sura, rid);
  }

  get element(): HTMLAudioElement | null {
    return this.el;
  }

  private onEnded() {
    posSave(this.key(), 0);
    if (this.state.cont && this.state.sura < SURA_COUNT) {
      this.play(this.state.sura + 1);
      return;
    }
    this.patch({ playing: false, time: this.state.duration });
    this.setMsState('paused');
  }

  private setupMediaSession() {
    if (typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & { mediaSession?: MediaSessionLike };
    const ms = nav.mediaSession;
    if (!ms) return;
    this.ms = ms;
    const on = (action: string, fn: ((d: MediaActionDetails | null) => void) | null) => {
      try {
        ms.setActionHandler(action, fn);
      } catch {}
    };
    on('play', () => this.play());
    on('pause', () => this.pause());
    on('stop', () => this.stop());
    on('nexttrack', () => this.next());
    on('previoustrack', () => this.prev());
    on('seekbackward', (d) => this.skip(-(d?.seekOffset || 10)));
    on('seekforward', (d) => this.skip(d?.seekOffset || 10));
    on('seekto', (d) => {
      if (d && typeof d.seekTime === 'number') this.seek(d.seekTime);
    });
  }

  private setMsState(s: 'none' | 'paused' | 'playing') {
    try {
      if (this.ms) this.ms.playbackState = s;
    } catch {}
  }

  private positionState() {
    const el = this.el;
    const ms = this.ms;
    if (!el || !ms || typeof ms.setPositionState !== 'function') return;
    const d = el.duration;
    if (!Number.isFinite(d) || d <= 0) return;
    try {
      ms.setPositionState({
        duration: d,
        playbackRate: el.playbackRate || 1,
        position: Math.min(Math.max(0, el.currentTime || 0), d),
      });
    } catch {}
  }

  private updateMeta() {
    const ms = this.ms;
    if (!ms || typeof window === 'undefined') return;
    const o = window.location.origin;
    const data = {
      title: this.names(this.state.sura),
      artist: fullReciter(this.state.rid).name,
      album: 'القرآن الكريم — صلي على النبي',
      artwork: [
        { src: `${o}/icons/icon-192.png`, sizes: '192x192', type: 'image/png' },
        { src: `${o}/icons/icon-512.png`, sizes: '512x512', type: 'image/png' },
      ],
    };
    // لازم MediaMetadata: تعيين كائن عادي بيرمي TypeError في كروم وبيسيب شاشة القفل فاضية
    const MM = (window as unknown as { MediaMetadata?: new (i: typeof data) => unknown }).MediaMetadata;
    try {
      ms.metadata = MM ? new MM(data) : data;
    } catch {
      try {
        ms.metadata = data;
      } catch {}
    }
  }
}

export const surahAudio = new SurahAudio();

/** قارئ السورة المحفوظ من آخر مرة */
export function savedFullReciter(): string {
  const r = lsGet(LS_RID, FULL_RECITERS[0].id);
  return FULL_RECITERS.some((x) => x.id === r) ? r : FULL_RECITERS[0].id;
}

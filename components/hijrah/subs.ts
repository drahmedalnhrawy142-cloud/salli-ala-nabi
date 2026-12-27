// ترجمة الفيلم: مسارات بنكتبها بنفسنا، وكل مسار قائمة توقيتات (ثانية البداية، ثانية النهاية، النص).
// التوقيت بيتقاس على مشغّل يوتيوب نفسه (getCurrentTime)، مش على تخمين.
// ملاحظة: المسارات دي بداية (افتتاحية الفيلم). باقي الـ٥٨ دقيقة محتاج تفريغ وترجمة على مراحل.

export type Cue = { s: number; e: number; t: string };

export type Track = {
  id: string;
  label: string;
  /** اتجاه النص: العربي من اليمين، الإنجليزي من الشمال */
  dir: 'rtl' | 'ltr';
  cues: Cue[];
};

export const TRACKS: Track[] = [
  {
    id: 'ar',
    label: 'العربية',
    dir: 'rtl',
    // لحد ما تفريغ أول ١٥ دقيقة يخلص: فاضي، فقائمة اللغة والطبقة ما بيظهروش خالص
    cues: [],
  },
  {
    id: 'en',
    label: 'English',
    dir: 'ltr',
    cues: [],
  },
];

/** فيه ترجمة حقيقية؟ (لو مفيش، الصفحة تبقى فيلم بس: مفيش قائمة لغة ولا طبقة فاضية) */
export const HAS_SUBS = TRACKS.some((t) => t.cues.length > 0);

export function cueAt(track: Track | undefined, t: number): string {
  if (!track) return '';
  const cues = track.cues;
  if (!cues.length) return '';
  let lo = 0;
  let hi = cues.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const c = cues[mid];
    if (t < c.s) hi = mid - 1;
    else if (t >= c.e) lo = mid + 1;
    else return c.t;
  }
  return '';
}

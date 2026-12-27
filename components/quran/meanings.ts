/**
 * معاني كلمات سورة البقرة، كلمة بكلمة، مع سند لكل معنى.
 * البيانات: public/quran/baqarah-meanings.json
 *   { surah: 2, words: { "<ayah>": { "<wordNo>": { m, s, src, q } } } }
 * رقم الكلمة يبدأ من ١ ويوافق تقسيم المصحف في التطبيق (ayas[a][4].split(' ')).
 * s = 'مصدر' معنى مسند، وأي قيمة أخرى (مثل 'مراجعة') معنى لسه بيتشاف.
 */

export type MeaningRow = { meaning: string; flagged: boolean; status: string; source: string; quote: string };
type Raw = { m?: string; s?: string; src?: string; q?: string };
export type SurahMeanings = { surah: number; name?: string; count?: number; words: Record<string, Record<string, Raw>> };

/**
 * المشروع موقوف مؤقتًا بقرار المستخدم («الغي مشروع المعاني موقتا»).
 * الكود والبيانات مكانهم — الرجوع بمفتاح واحد: MEANINGS_ON = true.
 * ولحد ما يرجع، الكلمة اللي مش في «غريب القرآن» بترجع للرسالة القديمة زي الأول.
 */
export const MEANINGS_ON = false;

const DATA_URL = '/quran/baqarah-meanings.json';
let cache: SurahMeanings | null = null;
let pending: Promise<SurahMeanings> | null = null;

export function loadSurah(surah = 2): Promise<SurahMeanings> {
  if (cache && cache.surah === surah) return Promise.resolve(cache);
  if (!pending) {
    pending = fetch(DATA_URL, { cache: 'force-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`meanings: ${r.status}`);
        return r.json() as Promise<SurahMeanings>;
      })
      .then((d) => {
        cache = d;
        pending = null;
        return d;
      })
      .catch((e) => {
        pending = null;
        throw e;
      });
  }
  return pending;
}

export function getMeaning(data: SurahMeanings | null, ayah: number, wordNo: number): MeaningRow | null {
  const row = data?.words?.[String(ayah)]?.[String(wordNo)];
  if (!row) return null;
  return {
    meaning: row.m || '',
    flagged: row.s !== 'مصدر',
    status: row.s || '',
    source: row.src || '',
    quote: row.q || '',
  };
}

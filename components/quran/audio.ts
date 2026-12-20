/**
 * التلاوة الصوتية آية بآية. الملفات تُجلب من everyayah.com (تلاوات مجانية للاستماع) ولا تُضمَّن في التطبيق.
 * للاستماع بلا نت: يحمّل المستخدم السورة فتُخزَّن في مخزن المتصفح (Cache Storage) على جهازه.
 * حقوق التلاوات لأصحابها؛ التطبيق مجاني بلا إعلانات.
 */
export type Reciter = { id: string; name: string; folder: string; riwaya: 'hafs' | 'warsh'; note?: string };

/** أسماء المجلدات مطابقة لقائمة everyayah.com (recitations_ayat). ملفات عبد الباسط ورش فيها نقص فلم تُضف. */
export const RECITERS: Reciter[] = [
  { id: 'husary', name: 'محمود خليل الحصري (مرتل)', folder: 'Husary_128kbps', riwaya: 'hafs' },
  { id: 'husary-muallim', name: 'الحصري (المعلّم — للحفظ والتعليم)', folder: 'Husary_Muallim_128kbps', riwaya: 'hafs' },
  { id: 'minshawy', name: 'محمد صديق المنشاوي (مرتل)', folder: 'Minshawy_Murattal_128kbps', riwaya: 'hafs' },
  { id: 'basit', name: 'عبد الباسط عبد الصمد (مرتل)', folder: 'Abdul_Basit_Murattal_64kbps', riwaya: 'hafs' },
  { id: 'banna', name: 'محمود علي البنا', folder: 'mahmoud_ali_al_banna_32kbps', riwaya: 'hafs' },
  { id: 'tablawy', name: 'محمد الطبلاوي', folder: 'Mohammad_al_Tablaway_128kbps', riwaya: 'hafs' },
  { id: 'maher', name: 'ماهر المعيقلي', folder: 'Maher_AlMuaiqly_64kbps', riwaya: 'hafs' },
  { id: 'shuraim', name: 'سعود الشريم', folder: 'Saood_ash-Shuraym_128kbps', riwaya: 'hafs' },
  { id: 'shatri', name: 'أبو بكر الشاطري', folder: 'Abu_Bakr_Ash-Shaatree_128kbps', riwaya: 'hafs' },
  { id: 'ghamdi', name: 'سعد الغامدي', folder: 'Ghamadi_40kbps', riwaya: 'hafs' },
  { id: 'hudhaify', name: 'علي الحذيفي', folder: 'Hudhaify_64kbps', riwaya: 'hafs' },
  { id: 'budair', name: 'صلاح البدير', folder: 'Salah_Al_Budair_128kbps', riwaya: 'hafs' },
  { id: 'dussary', name: 'ياسر الدوسري', folder: 'Yasser_Ad-Dussary_128kbps', riwaya: 'hafs' },
  { id: 'ayman', name: 'أيمن سويد (تجويد)', folder: 'Ayman_Sowaid_64kbps', riwaya: 'hafs' },
  { id: 'ayyoub', name: 'محمد أيوب', folder: 'Muhammad_Ayyoub_64kbps', riwaya: 'hafs' },
  { id: 'jibreel', name: 'محمد جبريل', folder: 'Muhammad_Jibreel_64kbps', riwaya: 'hafs' },
  { id: 'rifai', name: 'هاني الرفاعي', folder: 'Hani_Rifai_64kbps', riwaya: 'hafs' },
  { id: 'ajamy', name: 'أحمد بن علي العجمي', folder: 'ahmed_ibn_ali_al_ajamy_128kbps', riwaya: 'hafs' },
  { id: 'fares', name: 'فارس عباد', folder: 'Fares_Abbad_64kbps', riwaya: 'hafs' },
  { id: 'basfar', name: 'عبد الله بصفر', folder: 'Abdullah_Basfar_64kbps', riwaya: 'hafs' },
  { id: 'dosary-w', name: 'إبراهيم الدوسري — رواية ورش', folder: 'warsh/warsh_ibrahim_aldosary_128kbps', riwaya: 'warsh' },
  { id: 'jazaery-w', name: 'ياسين الجزائري — رواية ورش', folder: 'warsh/warsh_yassin_al_jazaery_64kbps', riwaya: 'warsh' },
  { id: 'sudais', name: 'عبد الرحمن السديس', folder: 'Abdurrahmaan_As-Sudais_192kbps', riwaya: 'hafs' },
  { id: 'basit-mujawwad', name: 'عبد الباسط عبد الصمد (مجوّد)', folder: 'Abdul_Basit_Mujawwad_128kbps', riwaya: 'hafs' },
  { id: 'minshawy-mujawwad', name: 'محمد صديق المنشاوي (مجوّد)', folder: 'Minshawy_Mujawwad_192kbps', riwaya: 'hafs' },
  { id: 'jaber', name: 'علي جابر', folder: 'Ali_Jaber_64kbps', riwaya: 'hafs' },
  { id: 'qatami', name: 'ناصر القطامي', folder: 'Nasser_Alqatami_128kbps', riwaya: 'hafs' },
  { id: 'akhdar', name: 'إبراهيم الأخضر', folder: 'Ibrahim_Akhdar_32kbps', riwaya: 'hafs' },
  { id: 'ismail', name: 'مصطفى إسماعيل', folder: 'Mustafa_Ismail_48kbps', riwaya: 'hafs' },
  { id: 'abdulkareem', name: 'محمد عبد الكريم', folder: 'Muhammad_AbdulKareem_128kbps', riwaya: 'hafs' },
  { id: 'salamah', name: 'ياسر سلامة', folder: 'Yaser_Salamah_128kbps', riwaya: 'hafs' },
  { id: 'alaqimy', name: 'أكرم العلاقمي', folder: 'Akram_AlAlaqimy_128kbps', riwaya: 'hafs' },
  { id: 'alili', name: 'عزيز عليلي', folder: 'Aziz_Alili_128kbps', riwaya: 'hafs' },
  { id: 'neana', name: 'أحمد نعينع', folder: 'Ahmed_Neana_128kbps', riwaya: 'hafs' },
  { id: 'suesy', name: 'علي حجاج السويسي', folder: 'Ali_Hajjaj_AlSuesy_128kbps', riwaya: 'hafs' },
  /* القرّاء دول مالهمش مجلد آية-بآية على everyayah، فتلاواتهم ملف واحد كامل من archive.org (folder فاضي). */
  { id: 'bahtimi', name: 'كامل يوسف البهتيمي', folder: '', riwaya: 'hafs' },
  { id: 'shaashai', name: 'إبراهيم الشعشاعي', folder: '', riwaya: 'hafs' },
  { id: 'faraj', name: 'عبد العزيز علي فرج', folder: '', riwaya: 'hafs' },
  { id: 'rifat', name: 'محمد رفعت', folder: '', riwaya: 'hafs' },
  { id: 'shaisha', name: 'أبو العينين شعيشع', folder: '', riwaya: 'hafs' },
  { id: 'fashni', name: 'طه الفشني', folder: '', riwaya: 'hafs' },
  { id: 'zaher', name: 'عبد العظيم زاهر', folder: '', riwaya: 'hafs' },
  { id: 'shaashai-fath', name: 'عبد الفتاح الشعشاعي', folder: '', riwaya: 'hafs' },
  { id: 'omran', name: 'محمد عمران', folder: '', riwaya: 'hafs' },
  { id: 'mahmoud-ramadan', name: 'محمود محمد رمضان', folder: '', riwaya: 'hafs' },
  { id: 'shabib', name: 'محمد أحمد شبيب', folder: '', riwaya: 'hafs' },
  { id: 'shehat', name: 'الشحات محمد أنور', folder: '', riwaya: 'hafs' },
  { id: 'mahmoud-shehat', name: 'محمود الشحات أنور', folder: '', riwaya: 'hafs' },
  { id: 'tantawy', name: 'محمد عبد الوهاب الطنطاوي', folder: '', riwaya: 'hafs' },
  { id: 'said', name: 'شعبان الصياد', folder: '', riwaya: 'hafs' },
  { id: 'laithi', name: 'محمد الليثي', folder: '', riwaya: 'hafs' },
  { id: 'toukhy', name: 'عبد المنعم الطوخي', folder: '', riwaya: 'hafs' },
  { id: 'deif', name: 'محمد السيد ضيف', folder: '', riwaya: 'hafs' },
  { id: 'metwaly', name: 'السيد متولي عبد العال', folder: '', riwaya: 'hafs' },
  { id: 'hosam', name: 'أحمد حسام الدين', folder: '', riwaya: 'hafs' },
  { id: 'rais', name: 'نور الريس', folder: '', riwaya: 'hafs' },
  { id: 'saeed', name: 'السيد سعيد', folder: '', riwaya: 'hafs' },
  { id: 'qazzaz', name: 'محمود القزاز', folder: '', riwaya: 'hafs' },
];

const pad = (n: number, w = 3) => String(n).padStart(w, '0');
export const ayahUrl = (r: Reciter, s: number, a: number) => `https://everyayah.com/data/${r.folder}/${pad(s)}${pad(a)}.mp3`;

const CACHE = 'salli-audio-v1';

async function cacheOpen(): Promise<Cache | null> {
  try {
    return typeof caches !== 'undefined' ? await caches.open(CACHE) : null;
  } catch {
    return null;
  }
}

type CapHttp = { get?: (o: { url: string; responseType: string }) => Promise<{ status: number; data: string }> };
function capHttp(): CapHttp | null {
  try {
    const w = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; Plugins?: { CapacitorHttp?: CapHttp } } };
    return w.Capacitor?.isNativePlatform?.() ? w.Capacitor.Plugins?.CapacitorHttp ?? null : null;
  } catch {
    return null;
  }
}

/** يجلب الملف: على الأندرويد عبر CapacitorHttp (يتجاوز قيود CORS)، وإلا fetch عادي */
async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const h = capHttp();
  if (h?.get) {
    const r = await h.get({ url, responseType: 'blob' });
    if (r.status !== 200) throw new Error('http ' + r.status);
    const bin = atob(r.data);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u.buffer;
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('http ' + r.status);
  return r.arrayBuffer();
}

/** بايتات ملف الآية: من الملف المحمَّل على الجهاز إن وُجد، وإلا من الشبكة (للفيديو) */
export async function ayahBytes(url: string): Promise<ArrayBuffer> {
  const c = await cacheOpen();
  if (c) {
    const m = await c.match(url);
    if (m) return m.arrayBuffer();
  }
  return fetchBytes(url);
}

/** آيات تُجلب مسبقًا إلى الذاكرة أثناء تشغيل الآية الحالية، لتبدأ التالية فورًا بلا سكتة بين الآيات */
const pre = new Map<string, string>();
export async function prefetchAyah(url: string): Promise<void> {
  if (pre.has(url)) return;
  pre.set(url, '');
  try {
    const c = await cacheOpen();
    if (c && (await c.match(url))) {
      pre.delete(url); // محمَّلة على الجهاز وتبدأ فورًا
      return;
    }
    const buf = await fetchBytes(url);
    pre.set(url, URL.createObjectURL(new Blob([buf], { type: 'audio/mpeg' })));
    while (pre.size > 4) {
      const k = pre.keys().next().value as string;
      const v = pre.get(k);
      if (v) URL.revokeObjectURL(v);
      pre.delete(k);
    }
  } catch {
    pre.delete(url);
  }
}

/** مصدر التشغيل: الملف المحمَّل إن وُجد (بلا نت)، ثم المجلوب مسبقًا، وإلا الرابط المباشر */
export async function audioSrc(url: string): Promise<{ src: string; local: boolean }> {
  const c = await cacheOpen();
  if (c) {
    const m = await c.match(url);
    if (m) return { src: URL.createObjectURL(await m.blob()), local: true };
  }
  const p = pre.get(url);
  if (p) {
    pre.delete(url);
    return { src: p, local: false };
  }
  return { src: url, local: false };
}

export async function surahDownloaded(r: Reciter, s: number, n: number): Promise<boolean> {
  const c = await cacheOpen();
  if (!c) return false;
  // نتحقق من الآية الأولى والأخيرة فقط (سريع)، والتحميل نفسه يكمل أي نقص
  return !!(await c.match(ayahUrl(r, s, 1))) && !!(await c.match(ayahUrl(r, s, n)));
}

export async function downloadSurah(
  r: Reciter,
  s: number,
  n: number,
  onProgress: (done: number) => void,
  stop: { v: boolean },
): Promise<'ok' | 'stopped' | 'fail'> {
  const c = await cacheOpen();
  if (!c) return 'fail';
  let done = 0;
  for (let a = 1; a <= n; a++) {
    if (stop.v) return 'stopped';
    const url = ayahUrl(r, s, a);
    try {
      if (!(await c.match(url))) {
        const buf = await fetchBytes(url);
        await c.put(url, new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } }));
      }
      onProgress(++done);
    } catch {
      return 'fail';
    }
  }
  return 'ok';
}

export async function deleteSurah(r: Reciter, s: number, n: number) {
  const c = await cacheOpen();
  if (!c) return;
  for (let a = 1; a <= n; a++) await c.delete(ayahUrl(r, s, a));
}

/* ===== تحميل مقطع (من آية إلى آية) للاستماع بلا نت ===== */
export async function rangeDownloaded(r: Reciter, s: number, from: number, to: number): Promise<boolean> {
  const c = await cacheOpen();
  if (!c) return false;
  for (let a = from; a <= to; a++) if (!(await c.match(ayahUrl(r, s, a)))) return false;
  return true;
}

export async function downloadRange(
  r: Reciter,
  s: number,
  from: number,
  to: number,
  onProgress: (done: number) => void,
  stop: { v: boolean },
): Promise<'ok' | 'stopped' | 'fail'> {
  const c = await cacheOpen();
  if (!c) return 'fail';
  let done = 0;
  for (let a = from; a <= to; a++) {
    if (stop.v) return 'stopped';
    const url = ayahUrl(r, s, a);
    try {
      if (!(await c.match(url))) {
        const buf = await fetchBytes(url);
        await c.put(url, new Response(buf, { headers: { 'Content-Type': 'audio/mpeg' } }));
      }
      onProgress(++done);
    } catch {
      return 'fail';
    }
  }
  return 'ok';
}

export async function deleteRange(r: Reciter, s: number, from: number, to: number) {
  const c = await cacheOpen();
  if (!c) return;
  for (let a = from; a <= to; a++) await c.delete(ayahUrl(r, s, a));
}

/* ===== مقاطع الملف الواحد (archive.org): مقطع كامل في ملف mp3 واحد بدل آية-بآية ===== */

export async function clipDownloaded(url: string): Promise<boolean> {
  const c = await cacheOpen();
  if (!c) return false;
  return !!(await c.match(url));
}

export async function downloadClip(
  url: string,
  onProgress: (pct: number) => void,
  stop: { v: boolean },
): Promise<'ok' | 'stopped' | 'fail'> {
  const c = await cacheOpen();
  if (!c) return 'fail';
  try {
    if (await c.match(url)) {
      onProgress(100);
      return 'ok';
    }
    const res = await fetch(url);
    if (!res.ok || !res.body) return 'fail';
    const total = Number(res.headers.get('content-length') || 0);
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let got = 0;
    for (;;) {
      if (stop.v) {
        try { await reader.cancel(); } catch {}
        return 'stopped';
      }
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        got += value.length;
        if (total > 0) onProgress(Math.min(99, Math.round((got / total) * 100)));
      }
    }
    const blob = new Blob(chunks as BlobPart[], { type: 'audio/mpeg' });
    await c.put(url, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
    onProgress(100);
    return 'ok';
  } catch {
    return 'fail';
  }
}

export async function deleteClip(url: string) {
  const c = await cacheOpen();
  if (!c) return;
  await c.delete(url);
}

/* ===== مقتطف من ملف طويل: بنجيب أول N ثانية بـ Range ونخزّنها لوحدها ===== */

export function clipSliceKey(url: string, secs: number) {
  return `${url}#t0-${secs}`;
}

export async function sliceDownloaded(url: string, secs: number): Promise<boolean> {
  const c = await cacheOpen();
  if (!c) return false;
  return !!(await c.match(clipSliceKey(url, secs)));
}

export async function clipSlice(url: string, secs: number, bps: number): Promise<{ src: string; local: boolean }> {
  const c = await cacheOpen();
  const key = clipSliceKey(url, secs);
  if (c) {
    const m = await c.match(key);
    if (m) return { src: URL.createObjectURL(await m.blob()), local: true };
  }
  const bytes = Math.max(1024, Math.floor((bps / 8) * secs));
  const res = await fetch(url, { headers: { Range: `bytes=0-${bytes - 1}` } });
  if (!res.ok && res.status !== 206) throw new Error('http ' + res.status);
  const blob = await res.blob();
  return { src: URL.createObjectURL(blob), local: false };
}

export async function downloadClipSlice(
  url: string,
  secs: number,
  bps: number,
  onProgress: (pct: number) => void,
  stop: { v: boolean },
): Promise<'ok' | 'stopped' | 'fail'> {
  const c = await cacheOpen();
  if (!c) return 'fail';
  const key = clipSliceKey(url, secs);
  try {
    if (await c.match(key)) {
      onProgress(100);
      return 'ok';
    }
    if (stop.v) return 'stopped';
    const bytes = Math.max(1024, Math.floor((bps / 8) * secs));
    const res = await fetch(url, { headers: { Range: `bytes=0-${bytes - 1}` } });
    if (!res.ok && res.status !== 206) return 'fail';
    const blob = await res.blob();
    if (stop.v) return 'stopped';
    await c.put(key, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } }));
    onProgress(100);
    return 'ok';
  } catch {
    return 'fail';
  }
}

export async function deleteClipSlice(url: string, secs: number) {
  const c = await cacheOpen();
  if (!c) return;
  await c.delete(clipSliceKey(url, secs));
}

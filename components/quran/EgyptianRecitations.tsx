'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  RECITERS,
  ayahUrl,
  audioSrc,
  rangeDownloaded,
  downloadRange,
  deleteRange,
  clipDownloaded,
  downloadClip,
  deleteClip,
  sliceDownloaded,
  clipSlice,
  downloadClipSlice,
  deleteClipSlice,
} from './audio';
import { GaplessPlayer, type Segment } from './gapless';
import { lsGet, lsSet, toAr, type QData } from './data';

/**
 * «تلاوات مختارة»: المقاطع المشهورة بأصوات قرّاء المدرسة المصرية — لكل قارئ المقطع اللي اتشهر بيه.
 * كل مقطع قابل للتحميل على الجهاز (Cache Storage) فيشتغل بلا نت. الصوت من everyayah.com.
 * النص المعروض من نص المصحف داخل التطبيق.
 */

type Passage = { id: string; t: string; s: number; from: number; to: number; note: string; file?: string; mins?: number; secs?: number; bps?: number };

/** المقاطع المشهورة لكل قارئ — المقطع اللي الناس بتعرفه بيه، مش السورة كاملة على العموم. */
const LANDMARKS: Record<string, Passage[]> = {
  'basit-mujawwad': [
    { id: '89-1', t: 'الفجر', s: 89, from: 1, to: 30, note: 'يا أيتها النفس المطمئنة' },
    { id: '75-1', t: 'القيامة ١–٢٥', s: 75, from: 1, to: 25, note: 'لا أقسم بيوم القيامة' },
  ],
  'minshawy-mujawwad': [
    {
      id: 'muminun117-clip',
      t: 'المؤمنون ١١٧',
      s: 23,
      from: 117,
      to: 117,
      mins: 1,
      note: '٠:٣٥',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/minshawy_muminun117.mp3',
    },
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
    { id: '59-21', t: 'خواتيم الحشر', s: 59, from: 21, to: 24, note: 'لو أنزلنا هذا القرآن' },
  ],
  husary: [
    {
      id: 'yusuf110-clip',
      t: 'يوسف ١١٠',
      s: 12,
      from: 110,
      to: 110,
      mins: 1,
      note: '٠:٤٦',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/husary_yusuf110.mp3',
    },
    { id: '18-1', t: 'الكهف ١–١٠', s: 18, from: 1, to: 10, note: 'الحمد لله الذي أنزل على عبده الكتاب' },
    { id: '59-22', t: 'خواتيم الحشر', s: 59, from: 22, to: 24, note: 'هو الله الذي لا إله إلا هو' },
  ],
  tablawy: [
    { id: '67-1', t: 'الملك', s: 67, from: 1, to: 30, note: 'تبارك الذي بيده الملك' },
  ],
  abdulkareem: [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
  ],
  neana: [
    { id: '55-1', t: 'الرحمن ١–١٣', s: 55, from: 1, to: 13, note: 'الرحمن علم القرآن' },
  ],
  suesy: [
    { id: '55-1', t: 'الرحمن ١–١٣', s: 55, from: 1, to: 13, note: 'الرحمن علم القرآن' },
  ],
  shaashai: [
    {
      id: 'shems-clip',
      t: 'الشمس ١–١٥',
      s: 91,
      from: 1,
      to: 15,
      mins: 4,
      note: '٤:١٣ · بدون صدى',
      file: 'https://archive.org/download/Rare-recitations-by-Sheikh-Ibrahim-Al-Shaashai/Sems%201-15%20%20%D8%A8%D8%AF%D9%88%D9%86%20%D8%B5%D8%AF%D9%89.mp3',
    },
  ],
  fashni: [
    {
      id: 'yunus-clip',
      t: 'يونس ١١–١٤',
      s: 10,
      from: 11,
      to: 14,
      mins: 5,
      note: '٤:٣٨ · ١٩٢k',
      file: 'https://archive.org/download/Tilawat-Sheikh-Taha-Al-Fashni-From-Egypt-Radio-Studio-Part3/%D9%8A%D9%88%D9%86%D8%B3%2011-14.mp3',
    },
  ],
  zaher: [
    {
      id: 'naml-clip',
      t: 'النمل ٢٧–٣٤',
      s: 27,
      from: 27,
      to: 34,
      mins: 6,
      note: '٥:٣٥ · ١٩٢k',
      file: 'https://archive.org/download/Tilawat-Sheikh-Abdul-Azim-Zaher-From-Egypt-Radio-Studio-Part2/%D8%A7%D9%84%D9%86%D9%85%D9%84%2027-34.mp3',
    },
  ],
  shaisha: [
    {
      id: 'isra-clip',
      t: 'الإسراء ٩',
      s: 17,
      from: 9,
      to: 9,
      mins: 5,
      note: '٤:٥٨ · ١٩٢k',
      file: 'https://archive.org/download/Tilawat-Sheikh-Abu-Al-Anin-Shaisha-From--Egypt-Radio-Studio-Part3/%D8%A7%D9%84%D8%A5%D8%B3%D8%B1%D8%A7%D8%A1%209%205%D8%AF.mp3',
    },
  ],
  bahtimi: [
    {
      id: 'sulayman-clip',
      t: 'النمل — إنه من سليمان',
      s: 27,
      from: 30,
      to: 30,
      mins: 3,
      note: '٢:٤٩ · الصوت من الفيديو اللي بعته · تيك توك',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/bahtimi_tiktok.mp3',
    },
  ],
  omran: [
    {
      id: 'ghafir17-clip',
      t: 'غافر ١٧',
      s: 40,
      from: 17,
      to: 17,
      mins: 1,
      note: '٠:٣٠',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_ghafir17.mp3',
    },
    {
      id: 'alimran200-clip',
      t: 'آل عمران ٢٠٠',
      s: 3,
      from: 200,
      to: 200,
      mins: 1,
      note: '٠:٣٤',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_alimran200.mp3',
    },
    {
      id: 'yasin81_82-clip',
      t: 'يس ٨١–٨٢',
      s: 36,
      from: 81,
      to: 82,
      mins: 1,
      note: '٠:٣٧',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_yasin81_82.mp3',
    },
    {
      id: 'nur4-clip',
      t: 'النور ٤',
      s: 24,
      from: 4,
      to: 4,
      mins: 1,
      note: '٠:٣٩',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_nur4.mp3',
    },
    {
      id: 'yasin55_56-clip',
      t: 'يس ٥٥–٥٦',
      s: 36,
      from: 55,
      to: 56,
      mins: 1,
      note: '٠:٢٦',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_yasin55_56.mp3',
    },
    {
      id: 'tahrim6-clip',
      t: 'التحريم ٦',
      s: 66,
      from: 6,
      to: 6,
      mins: 2,
      note: '١:٠٥',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_tahrim6.mp3',
    },
    {
      id: 'yasin51_52-clip',
      t: 'يس ٥١–٥٢',
      s: 36,
      from: 51,
      to: 52,
      mins: 1,
      note: '٠:٤٤',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_yasin51_52.mp3',
    },
    {
      id: 'ghafir3-clip',
      t: 'غافر ٣',
      s: 40,
      from: 3,
      to: 3,
      mins: 1,
      note: '٠:٢٧ · الصوت من الفيديو اللي بعته · تيك توك',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_ghafir3.mp3',
    },
    {
      id: 'ghafir16-clip',
      t: 'غافر ١٦',
      s: 40,
      from: 16,
      to: 16,
      mins: 1,
      note: '٠:٤٤ · الصوت من الفيديو اللي بعته · تيك توك',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/omran_ghafir16.mp3',
    },
  ],
  rifat: [
    {
      id: 'rahman-clip',
      t: 'الرحمن والضحى',
      s: 55,
      from: 1,
      to: 78,
      mins: 5,
      secs: 300,
      bps: 152000,
      note: 'أول ٥ دقايق (الرحمن) · تسجيل إذاعي تاريخي',
      file: 'https://archive.org/download/Muhammad.Rifat.Tilawat/005.%D9%85%D8%AD%D9%85%D8%AF%20%D8%B1%D9%81%D8%B9%D8%AA%20-%20%D8%A7%D9%84%D8%B1%D8%AD%D9%85%D9%86%20%D9%88%D9%85%D8%A7%20%D8%AA%D9%8A%D8%B3%D8%B1%20%D9%85%D9%86%20%D8%A7%D9%84%D8%B6%D8%AD%D9%89.mp3',
    },
  ],
  'shehat': [
    {
      id: 'hujurat13-clip',
      t: 'الحجرات ١٣',
      s: 49,
      from: 13,
      to: 13,
      mins: 1,
      note: '٠:٢٤',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shehat_hujurat13.mp3',
    },
    {
      id: 'kahf109-clip',
      t: 'الكهف ١٠٩',
      s: 18,
      from: 109,
      to: 109,
      mins: 1,
      note: '٠:٤٧',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shehat_kahf109.mp3',
    },
    {
      id: 'taha48-clip',
      t: 'طه ٤٨',
      s: 20,
      from: 48,
      to: 48,
      mins: 1,
      note: '٠:٢٢',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shehat_taha48.mp3',
    },
    {
      id: 'furqan67-clip',
      t: 'الفرقان ٦٧',
      s: 25,
      from: 67,
      to: 67,
      mins: 1,
      note: '٠:٢٥',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shehat_furqan67.mp3',
    },
  ],
  'tantawy': [
    {
      id: 'muminun86_87-clip',
      t: 'المؤمنون ٨٦–٨٧',
      s: 23,
      from: 86,
      to: 87,
      mins: 1,
      note: '٠:٢٤',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/tantawy_muminun86_87.mp3',
    },
  ],
  'shabib': [
    {
      id: 'furqan15-clip',
      t: 'الفرقان ١٥',
      s: 25,
      from: 15,
      to: 15,
      mins: 1,
      note: '٠:٣١',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shabib_furqan15.mp3',
    },
    {
      id: 'yusuf87-clip',
      t: 'يوسف ٨٧',
      s: 12,
      from: 87,
      to: 87,
      mins: 1,
      note: '٠:٢٦',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/shabib_yusuf87.mp3',
    },
  ],
  'mahmoud-shehat': [
    {
      id: 'alimran29-clip',
      t: 'آل عمران ٢٩',
      s: 3,
      from: 29,
      to: 29,
      mins: 1,
      note: '٠:٢٣',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/mahmoudshehat_alimran29.mp3',
    },
  ],
  'said': [
    {
      id: 'yusuf86-clip',
      t: 'يوسف ٨٦',
      s: 12,
      from: 86,
      to: 86,
      mins: 1,
      note: '٠:٣٤',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/said_yusuf86.mp3',
    },
  ],
  'ismail': [
    {
      id: 'rad3-clip',
      t: 'الرعد ٣',
      s: 13,
      from: 3,
      to: 3,
      mins: 1,
      note: '٠:١٦',
      file: 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/ismail_rad3.mp3',
    },
  ],
};

/** القرّاء اللي ليهم مقاطع مشهورة في القسم، بترتيب العرض */
const EG = [
  'omran',
  'shehat',
  'tantawy',
  'shabib',
  'mahmoud-shehat',
  'minshawy-mujawwad',
  'husary',
  'ismail',
  'said',
  'basit-mujawwad',
  'bahtimi',
  'rifat',
  'shaashai',
  'tablawy',
  'fashni',
  'abdulkareem',
  'shaisha',
  'zaher',
  'neana',
  'suesy',
]
  .filter((id) => (LANDMARKS[id]?.length ?? 0) > 0)
  .map((id) => RECITERS.find((r) => r.id === id))
  .filter((r): r is NonNullable<typeof r> => !!r);

export function EgyptianRecitations({ data }: { data: QData | null }) {
  const [rid, setRid] = useState<string>(() => lsGet('egrec_rec', EG[0]?.id ?? 'basit-mujawwad'));
  const rec = EG.find((r) => r.id === rid) ?? EG[0];
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [prog, setProg] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState('');
  const [now, setNow] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [curAyah, setCurAyah] = useState(0);
  const stops = useRef<Record<string, { v: boolean }>>({});
  const gp = useRef<GaplessPlayer | null>(null);
  const blobs = useRef<string[]>([]);

  const items = LANDMARKS[rec.id] ?? [];
  const refresh = useCallback(async () => {
    const m: Record<string, boolean> = {};
    for (const p of LANDMARKS[rec.id] ?? [])
      m[p.id] = p.file
        ? p.secs
          ? await sliceDownloaded(p.file, p.secs)
          : await clipDownloaded(p.file)
        : await rangeDownloaded(rec, p.s, p.from, p.to);
    setHave(m);
  }, [rec]);
  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const p = new GaplessPlayer({
      onSegment: (i) => setCurAyah(i),
      onEnd: () => { setPlaying(false); },
    });
    gp.current = p;
    return () => {
      p.destroy();
      blobs.current.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const pick = (id: string) => { setRid(id); lsSet('egrec_rec', id); stopAll(); };

  function stopAll() {
    gp.current?.reset();
    gp.current?.pause();
    setPlaying(false);
    setNow(null);
  }

  async function play(p: Passage) {
    if (now === p.id) {
      if (playing) { gp.current?.pause(); setPlaying(false); } else { gp.current?.play(); setPlaying(true); }
      return;
    }
    setMsg('');
    blobs.current.forEach((u) => URL.revokeObjectURL(u));
    blobs.current = [];
    const segs: Segment[] = [];
    if (p.file) {
      const r = p.secs && p.bps ? await clipSlice(p.file, p.secs, p.bps) : await audioSrc(p.file);
      if (r.local) blobs.current.push(r.src);
      segs.push({ url: r.src, ai: p.from, part: 0 });
    } else {
      for (let a = p.from; a <= p.to; a++) {
        const r = await audioSrc(ayahUrl(rec, p.s, a));
        if (r.local) blobs.current.push(r.src);
        segs.push({ url: r.src, ai: a, part: 0 });
      }
    }
    setNow(p.id);
    setCurAyah(0);
    gp.current?.load(segs, 0);
    gp.current?.play();
    setPlaying(true);
  }

  async function download(p: Passage) {
    const key = p.id;
    const stop = { v: false };
    stops.current[key] = stop;
    setProg((x) => ({ ...x, [key]: 0 }));
    setMsg('');
    const res = p.file
      ? p.secs && p.bps
        ? await downloadClipSlice(p.file, p.secs, p.bps, (pct) => setProg((x) => ({ ...x, [key]: pct })), stop)
        : await downloadClip(p.file, (pct) => setProg((x) => ({ ...x, [key]: pct })), stop)
      : await downloadRange(rec, p.s, p.from, p.to, (d) => setProg((x) => ({ ...x, [key]: d })), stop);
    setProg((x) => { const n = { ...x }; delete n[key]; return n; });
    if (res === 'fail') setMsg('تعذّر التحميل، تأكد من النت وجرّب تاني.');
    refresh();
  }

  async function downloadAll() {
    for (const p of items) {
      if (have[p.id]) continue;
      await download(p);
      if (stops.current[p.id]?.v) break;
    }
  }

  async function remove(p: Passage) {
    if (p.file && p.secs) await deleteClipSlice(p.file, p.secs);
    else if (p.file) await deleteClip(p.file);
    else await deleteRange(rec, p.s, p.from, p.to);
    if (now === p.id) stopAll();
    refresh();
  }

  const doneCount = items.filter((p) => have[p.id]).length;
  const cur = items.find((p) => p.id === now);
  const curAyat: [number, string][] = (() => {
    const p = cur;
    if (!p || !data) return [];
    const out: [number, string][] = [];
    for (let a = p.from; a <= p.to; a++) {
      const t = data.ayas.find((x) => x[0] === p.s && x[1] === a)?.[4];
      if (t) out.push([a, t]);
    }
    return out;
  })();
  const passageRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!cur || cur.file || !passageRef.current) return;
    const n = cur.from + curAyah;
    const el = passageRef.current.querySelector<HTMLElement>(`[data-aya="${n}"]`);
    if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [cur, curAyah]);
  const curText = (() => {
    if (!cur || !data) return '';
    const n = cur.from + curAyah;
    return data.ayas.find((a) => a[0] === cur.s && a[1] === n)?.[4] ?? '';
  })();

  return (
    <div className="egr">
      <p className="egr-lead">
        المقاطع المشهورة بأصوات قرّاء المدرسة المصرية — لكل قارئ المقطع اللي اتشهر بيه. حمّل أي مقطع مرة واحدة وهيشتغل بلا نت.
      </p>
      <div className="egr-chips">
        {EG.map((r) => (
          <button key={r.id} type="button" className={r.id === rec.id ? 'on' : ''} onClick={() => pick(r.id)}>
            {r.name.replace(/\s*\(.*?\)/g, '')}
          </button>
        ))}
      </div>
      <div className="egr-bar">
        <span>تم التنزيل: {toAr(doneCount)} من {toAr(items.length)}</span>
        <button type="button" onClick={downloadAll} disabled={Object.keys(prog).length > 0 || doneCount === items.length}>
          ⬇ حمّل الكل لهذا القارئ
        </button>
      </div>
      {msg && <p className="egr-msg">{msg}</p>}

      {cur && (
        <div className="egr-now">
          <b>{cur.t}</b>
          <span>{rec.name}</span>
          {curAyat.length > 0 && (
            <div className={`egr-passage${cur.file ? ' quiet' : ''}`} ref={passageRef}>
              {curAyat.map(([n, txt]) => (
                <p
                  key={n}
                  className={`egr-ayah${!cur.file && n === cur.from + curAyah ? ' on' : ''}`}
                  data-aya={n}
                >
                  {txt} <i>﴿{toAr(n)}﴾</i>
                </p>
              ))}
            </div>
          )}
          {cur.file && <p className="egr-sync">المقطع ملف واحد مش آية بآية — النص معروض بلا تظليل للآية.</p>}
          <div className="egr-ctl">
            <button type="button" onClick={() => play(cur)}>{playing ? '⏸ إيقاف مؤقت' : '▶ كمّل'}</button>
            <button type="button" onClick={stopAll}>⏹ إيقاف</button>
          </div>
        </div>
      )}

      <ul className="egr-list">
        {items.map((p) => {
          const busy = prog[p.id] !== undefined;
          const n = p.to - p.from + 1;
          return (
            <li key={p.id} className={now === p.id ? 'act' : ''}>
              <button type="button" className="egr-play" onClick={() => play(p)} aria-label={`استمع ${p.t}`}>
                {now === p.id && playing ? '⏸' : '▶'}
              </button>
              <div className="egr-info">
                <b>{p.t}</b>
                <span>
                  {p.note} · {p.mins ? `${toAr(p.mins)} دقيقة` : `${toAr(n)} ${n === 1 ? 'آية' : 'آيات'}`}
                </span>
              </div>
              {busy ? (
                <button type="button" className="egr-dl" onClick={() => { stops.current[p.id].v = true; }}>
                  {p.file ? `${toAr(prog[p.id])}٪` : `${toAr(prog[p.id])}/${toAr(n)}`} ✕
                </button>
              ) : have[p.id] ? (
                <button type="button" className="egr-dl ok" onClick={() => remove(p)} title="احذف من الجهاز">✅ جاهز</button>
              ) : (
                <button type="button" className="egr-dl" onClick={() => download(p)}>⬇ تحميل</button>
              )}
            </li>
          );
        })}
      </ul>
      <style>{`
        .egr { display: grid; gap: 10px; }
        .egr-lead { margin: 0; font-size: 13.5px; line-height: 1.95; color: #f7ebc1; background: rgba(232,194,90,.07); border: 1px solid rgba(232,194,90,.22); border-radius: 14px; padding: 10px 13px; }
        .egr-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .egr-chips button { padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: inherit; font-size: 12.5px; }
        .egr-chips button.on { background: #e8c25a; color: #1d050c; font-weight: 700; }
        .egr-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; opacity: .9; }
        .egr-bar button, .egr-ctl button { padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.5); background: rgba(232,194,90,.14); color: #f1d77a; font-family: inherit; font-size: 12.5px; }
        .egr-bar button:disabled { opacity: .45; }
        .egr-msg { margin: 0; color: #ffb3b3; font-size: 12.5px; }
        .egr-now { display: grid; gap: 4px; padding: 12px; border-radius: 16px; border: 1.5px solid rgba(232,194,90,.55); background: linear-gradient(180deg, rgba(74,14,30,.7), rgba(36,6,16,.8)); position: sticky; top: 4px; z-index: 3; }
        .egr-now > b { color: #f1d77a; font-size: 16px; }
        .egr-now > span { font-size: 12px; opacity: .75; }
        .egr-passage { max-height: 34vh; overflow-y: auto; padding: 6px 2px; display: grid; gap: 6px; scroll-behavior: smooth; }
        .egr-ayah { margin: 0; padding: 6px 8px; border-radius: 10px; font-family: var(--font-quran, 'Amiri', serif); font-size: 19px; line-height: 2; text-align: center; color: #f4e8c8; opacity: .62; transition: background .25s, opacity .25s; }
        .egr-ayah.on { opacity: 1; color: #fff8e2; background: rgba(232,194,90,.16); box-shadow: inset 0 0 0 1px rgba(232,194,90,.45); }
        .egr-ayah i { font-style: normal; color: #e8c25a; font-size: 14px; }
        .egr-passage.quiet .egr-ayah { font-size: 16.5px; opacity: .5; color: #e6dcc0; }
        .egr-sync { margin: 2px 0 0; font-size: 11px; opacity: .6; }
        .egr-ctl { display: flex; gap: 8px; }
        .egr-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
        .egr-list li { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 14px; background: rgba(0,0,0,.22); border: 1px solid rgba(232,194,90,.18); }
        .egr-list li.act { border-color: #e8c25a; background: rgba(232,194,90,.1); }
        .egr-play { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 2px solid #d9ae3c; background: linear-gradient(180deg, #4a0e1e, #240610); color: #f3d77a; font-size: 17px; }
        .egr-info { flex: 1; display: grid; gap: 1px; min-width: 0; }
        .egr-info b { color: #f1d77a; font-size: 14.5px; }
        .egr-info span { font-size: 11.5px; opacity: .7; }
        .egr-dl { flex: none; padding: 7px 10px; border-radius: 10px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: inherit; font-size: 12px; }
        .egr-dl.ok { border-color: rgba(140,230,160,.5); color: #c2f0cd; }
      `}</style>
    </div>
  );
}

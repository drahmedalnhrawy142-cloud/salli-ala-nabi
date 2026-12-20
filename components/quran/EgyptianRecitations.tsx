'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RECITERS, ayahUrl, audioSrc, rangeDownloaded, downloadRange, deleteRange } from './audio';
import { GaplessPlayer, type Segment } from './gapless';
import { lsGet, lsSet, toAr, type QData } from './data';

/**
 * «تلاوات مختارة»: المقاطع المشهورة بأصوات قرّاء المدرسة المصرية — لكل قارئ المقطع اللي اتشهر بيه.
 * كل مقطع قابل للتحميل على الجهاز (Cache Storage) فيشتغل بلا نت. الصوت من everyayah.com.
 * النص المعروض من نص المصحف داخل التطبيق.
 */

type Passage = { id: string; t: string; s: number; from: number; to: number; note: string };

/** المقاطع المشهورة لكل قارئ — المقطع اللي الناس بتعرفه بيه، مش السورة كاملة على العموم. */
const LANDMARKS: Record<string, Passage[]> = {
  'basit-mujawwad': [
    { id: '12-1', t: 'يوسف ١–٢٠', s: 12, from: 1, to: 20, note: 'أشهر ما يُطلب لعبد الباسط' },
    { id: '75-1', t: 'القيامة', s: 75, from: 1, to: 40, note: 'تلاوة مرجعية' },
    { id: '69-1', t: 'الحاقة', s: 69, from: 1, to: 52, note: 'ما الحاقة' },
    { id: '89-1', t: 'الفجر', s: 89, from: 1, to: 30, note: 'يا أيتها النفس المطمئنة' },
  ],
  'minshawy-mujawwad': [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
    { id: '19-1', t: 'مريم ١–١٥', s: 19, from: 1, to: 15, note: 'ذكر رحمة ربك' },
    { id: '75-1', t: 'القيامة', s: 75, from: 1, to: 40, note: 'لا أقسم بيوم القيامة' },
    { id: '59-21', t: 'خواتيم الحشر', s: 59, from: 21, to: 24, note: 'لو أنزلنا هذا القرآن' },
  ],
  husary: [
    { id: '18-1', t: 'الكهف ١–١٠', s: 18, from: 1, to: 10, note: 'الحمد لله الذي أنزل على عبده الكتاب' },
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'الرحمن علم القرآن' },
    { id: '67-1', t: 'الملك', s: 67, from: 1, to: 30, note: 'تبارك الذي بيده الملك' },
    { id: '59-22', t: 'خواتيم الحشر', s: 59, from: 22, to: 24, note: 'هو الله الذي لا إله إلا هو' },
  ],
  ismail: [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'من مشاهير تسجيلاته' },
    { id: '59-21', t: 'خواتيم الحشر', s: 59, from: 21, to: 24, note: 'لو أنزلنا هذا القرآن' },
    { id: '52-1', t: 'الطور', s: 52, from: 1, to: 49, note: 'والطور وكتاب مسطور' },
  ],
  banna: [
    { id: '12-1', t: 'يوسف ١–٢٠', s: 12, from: 1, to: 20, note: 'المقطع اللي اتشهر بيه البنا' },
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
    { id: '75-1', t: 'القيامة', s: 75, from: 1, to: 40, note: 'لا أقسم بيوم القيامة' },
  ],
  tablawy: [
    { id: '12-1', t: 'يوسف ١–٢٠', s: 12, from: 1, to: 20, note: 'الرؤيا وتأويلها' },
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
  ],
  abdulkareem: [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
    { id: '36-1', t: 'يس', s: 36, from: 1, to: 83, note: 'يس والقرآن الحكيم' },
  ],
  neana: [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
  ],
  suesy: [
    { id: '55-1', t: 'الرحمن ١–٣٠', s: 55, from: 1, to: 30, note: 'فبأي آلاء ربكما تكذبان' },
  ],
};

/** القرّاء اللي ليهم مقاطع مشهورة في القسم، بترتيب العرض */
const EG = ['basit-mujawwad', 'minshawy-mujawwad', 'husary', 'ismail', 'banna', 'tablawy', 'abdulkareem', 'neana', 'suesy']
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
    for (const p of LANDMARKS[rec.id] ?? []) m[p.id] = await rangeDownloaded(rec, p.s, p.from, p.to);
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
    for (let a = p.from; a <= p.to; a++) {
      const r = await audioSrc(ayahUrl(rec, p.s, a));
      if (r.local) blobs.current.push(r.src);
      segs.push({ url: r.src, ai: a, part: 0 });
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
    const res = await downloadRange(rec, p.s, p.from, p.to, (d) => setProg((x) => ({ ...x, [key]: d })), stop);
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
    await deleteRange(rec, p.s, p.from, p.to);
    if (now === p.id) stopAll();
    refresh();
  }

  const doneCount = items.filter((p) => have[p.id]).length;
  const cur = items.find((p) => p.id === now);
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
        <span>محمَّل: {toAr(doneCount)} من {toAr(items.length)}</span>
        <button type="button" onClick={downloadAll} disabled={Object.keys(prog).length > 0 || doneCount === items.length}>
          ⬇ حمّل الكل لهذا القارئ
        </button>
      </div>
      {msg && <p className="egr-msg">{msg}</p>}

      {cur && (
        <div className="egr-now">
          <b>{cur.t}</b>
          <span>{rec.name}</span>
          {curText && <p className="egr-ayah">{curText} <i>﴿{toAr(cur.from + curAyah)}﴾</i></p>}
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
                <span>{p.note} · {toAr(n)} {n === 1 ? 'آية' : 'آيات'}</span>
              </div>
              {busy ? (
                <button type="button" className="egr-dl" onClick={() => { stops.current[p.id].v = true; }}>
                  {toAr(prog[p.id])}/{toAr(n)} ✕
                </button>
              ) : have[p.id] ? (
                <button type="button" className="egr-dl ok" onClick={() => remove(p)} title="احذف من الجهاز">✅ محمَّل</button>
              ) : (
                <button type="button" className="egr-dl" onClick={() => download(p)}>⬇ تحميل</button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="egr-note">الصوت من موقع everyayah.com، وحقوق التلاوات لأصحابها. التطبيق مجاني بلا إعلانات.</p>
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
        .egr-ayah { margin: 4px 0; font-family: var(--font-quran, 'Amiri', serif); font-size: 21px; line-height: 2.1; text-align: center; color: #fff3cf; }
        .egr-ayah i { font-style: normal; color: #e8c25a; font-size: 15px; }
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
        .egr-note { margin: 0; font-size: 11.5px; opacity: .65; line-height: 1.8; }
      `}</style>
    </div>
  );
}

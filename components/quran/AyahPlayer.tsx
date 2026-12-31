'use client';

import { useEffect, useRef, useState } from 'react';
import { RECITERS, ayahUrl, audioSrc, prefetchAyah, deleteSurah, downloadSurah, surahDownloaded } from './audio';
import { GaplessPlayer, type Segment } from './gapless';
import { SurahPlayer } from './SurahPlayer';
import { surahAudio } from './surahAudio';
import { toAr, type QData } from './data';

const REPEATS = [1, 3, 5, 10, 0]; // 0 = بلا حد
const SPEEDS = [0.75, 1, 1.25, 1.5];
const SLEEPS = [0, 10, 20, 30, 60]; // دقائق، 0 = بلا مؤقت

function lsGet(k: string, d: string) {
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

/** مشغّل التلاوة: آية بآية مع التكرار للحفظ والانتقال التلقائي، وتحميل السورة للاستماع بلا نت */
export function AyahPlayer({
  data,
  amap,
  hsuras,
  rwName,
  idx,
  setIdx,
  goPage,
  onClose,
}: {
  data: QData;
  amap: Record<string, [number, number]> | null;
  hsuras: QData['suras'];
  rwName: string;
  idx: number;
  setIdx: (i: number | null) => void;
  goPage: (p: number) => void;
  onClose: () => void;
}) {
  const pl = useRef<GaplessPlayer | null>(null);
  const qRef = useRef<Segment[]>([]);
  const srcCache = useRef(new Map<string, string>());
  const auto = useRef(-1);
  const [rid, setRid] = useState(() => lsGet('quran_reciter', 'husary'));
  const [rep, setRep] = useState(() => Number(lsGet('quran_repeat', '1')));
  const [cont, setCont] = useState(() => lsGet('quran_cont', '1') === '1');
  const [speed, setSpeed] = useState(() => Number(lsGet('quran_speed', '1')) || 1);
  const [sleep, setSleep] = useState(0);
  // مصغّر افتراضيًا حتى لا يغطي المصحف، وزر ▾/▴ يغيّر الحجم دون إيقاف التلاوة
  const [mini, setMini] = useState<boolean>(() => lsGet('quran_ap_mini', '1') !== '0');
  // وضع التشغيل: آية بآية (للحفظ) أو السورة كاملة من ملف واحد (يكمل والشاشة مطفية)
  const [mode, setMode] = useState<'ayah' | 'sura'>(() => (lsGet('quran_play_mode', 'ayah') === 'sura' ? 'sura' : 'ayah'));
  useEffect(() => {
    lsSet('quran_ap_mini', mini ? '1' : '0');
  }, [mini]);
  const speedRef = useRef(speed);
  speedRef.current = speed;
  const [playing, setPlaying] = useState(false);
  const [round, setRound] = useState(1);
  const [msg, setMsg] = useState('');
  const [dl, setDl] = useState<{ done: number; total: number } | null>(null);
  const [have, setHave] = useState(false);
  const stop = useRef({ v: false });
  const rec = RECITERS.find((r) => r.id === rid) || RECITERS[0];
  const a = data.ayas[idx];
  const sura = data.suras[a[0] - 1];
  const hcount = hsuras[a[0] - 1].ayas;
  const rng = (amap && amap[`${a[0]}:${a[1]}`]) || [a[1], a[1]];
  const [part, setPart] = useState(0);
  const hv = rng[0] + Math.min(part, rng[1] - rng[0]);
  const st = useRef({ rep, cont, round, idx, part: 0, last: 0 });
  st.current = { rep, cont, round, idx, part, last: rng[1] - rng[0] };

  // إعداد المشغّل المتصل مرة واحدة
  useEffect(() => {
    const p = new GaplessPlayer(
      {
        onSegment: (i) => {
          const seg = qRef.current[i];
          const c = cfg.current;
          if (!seg) return;
          setPlaying(true);
          setPart(seg.part);
          if (seg.ai !== c.idx) {
            auto.current = seg.ai;
            setIdx(seg.ai);
            if (c.data.ayas[seg.ai][2] !== c.data.ayas[c.idx][2]) goPage(c.data.ayas[seg.ai][2]);
          }
          // عدّاد التكرار: كم مرة سمعنا هذه الآية حتى هذه اللحظة
          let seen = 0;
          let per = 1;
          for (let k = 0; k < i; k++) if (qRef.current[k].ai === seg.ai) seen++;
          if (seen) {
            per = 0;
            for (let k = 0; k < qRef.current.length; k++) if (qRef.current[k].ai === seg.ai) per++;
            if (per) setRound(1 + Math.floor(seen / per));
          }
          warm(i + 1);
        },
        onError: () => {
          setPlaying(false);
          setMsg('تعذّر التشغيل. تأكد من الاتصال، أو حمّل السورة للاستماع بلا نت.');
        },
        onEnd: () => {
          const c = cfg.current;
          if (c.rep === 0) {
            // تكرار مستمر: نعيد الآية نفسها بلا توقف
            const from = qRef.current.findIndex((x) => x.ai === c.idx);
            if (from >= 0) pl.current?.load(qRef.current.slice(from), 0);
            return;
          }
          // نرجع المؤشر لأول القائمة حتى يعمل زر التشغيل مرة أخرى من البداية
          pl.current?.reset();
          setPlaying(false);
          setRound(1);
          setPart(0);
        },
      },
      (u) => srcCache.current.get(u) || u,
    );
    pl.current = p;
    return () => {
      p.destroy();
      pl.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // قائمة التشغيل: آيات السورة من الآية الحالية، وكل آية تتكرر حسب اختيار الحفظ
  function buildQueue(startIdx: number): Segment[] {
    const q: Segment[] = [];
    const last = cont ? data.ayas.length : Math.min(startIdx + 1, data.ayas.length);
    const reps = rep === 0 ? 1 : rep;
    for (let i = startIdx; i < last; i++) {
      const ay = data.ayas[i];
      const r2 = (amap && amap[`${ay[0]}:${ay[1]}`]) || [ay[1], ay[1]];
      for (let k = 0; k < reps; k++)
        for (let pp = r2[0]; pp <= r2[1]; pp++) q.push({ url: ayahUrl(rec, ay[0], pp), ai: i, part: pp - r2[0] });
    }
    return q;
  }

  // نجلب المقاطع القادمة إلى الذاكرة قبل الحاجة إليها، فلا ينتظر المفصل الشبكة
  function warm(from: number) {
    const q = qRef.current;
    for (let k = 0; k < 4; k++) {
      const seg = q[from + k];
      if (!seg) break;
      if (srcCache.current.has(seg.url)) continue;
      void prefetchAyah(seg.url);
      void audioSrc(seg.url).then(({ src }) => {
        if (src && src !== seg.url) srcCache.current.set(seg.url, src);
      });
    }
  }

  // كل ما تحتاجه ردود المشغّل من حالة حديثة، بلا إعادة إنشائه
  const cfg = useRef({ data, amap, rep, cont, rec, idx, speed });
  cfg.current = { data, amap, rep, cont, rec, idx, speed };

  // تحميل القائمة عند تغيير الآية أو القارئ أو التكرار (لا عند تقدّم المشغّل بنفسه)
  useEffect(() => {
    if (!pl.current) return;
    if (idx === auto.current) return; // التغيير جاء من المشغّل نفسه
    auto.current = -1;
    qRef.current = buildQueue(idx);
    warm(0);
    setPart(0);
    setRound(1);
    setMsg('');
    pl.current.rate(speedRef.current);
    pl.current.load(qRef.current, 0);
  }, [idx, rid, rep, cont]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    pl.current?.rate(speed);
  }, [speed]);

  // مؤقت النوم: يوقف التلاوة بعد المدة المختارة
  useEffect(() => {
    if (!sleep) return;
    const t = setTimeout(() => {
      pl.current?.pause();
      setPlaying(false);
      setSleep(0);
      setMsg('انتهى مؤقت النوم وأُوقفت التلاوة');
    }, sleep * 60000);
    return () => clearTimeout(t);
  }, [sleep]);

  useEffect(() => {
    surahDownloaded(rec, a[0], hcount).then(setHave);
  }, [rec, a, hcount, dl]);

  useEffect(
    () => () => {
      stop.current.v = true;
    },
    []
  );

  function toggle() {
    const p = pl.current;
    if (!p) return;
    if (p.isPlaying) {
      p.pause();
      setPlaying(false);
    } else {
      p.play();
      setPlaying(true);
    }
  }
  function step(d: number) {
    const n = idx + d;
    if (n < 0 || n >= data.ayas.length) return;
    auto.current = -1;
    setRound(1);
    setPart(0);
    setIdx(n);
    if (data.ayas[n][2] !== a[2]) goPage(data.ayas[n][2]);
  }

  async function download() {
    stop.current = { v: false };
    setDl({ done: 0, total: hcount });
    const r = await downloadSurah(rec, a[0], hcount, (d) => setDl({ done: d, total: hcount }), stop.current);
    setDl(null);
    setMsg(r === 'ok' ? 'تم تحميل السورة، تعمل الآن بلا نت' : r === 'stopped' ? 'أُوقف التحميل' : 'تعذّر التحميل. تأكد من الاتصال وحاول مرة أخرى.');
  }
  async function remove() {
    await deleteSurah(rec, a[0], hcount);
    setHave(false);
    setMsg('حُذفت السورة من جهازك');
  }

  function toSura() {
    pl.current?.pause();
    setPlaying(false);
    lsSet('quran_play_mode', 'sura');
    setMode('sura');
  }

  // السورة كاملة: ملف واحد لكل سورة + Media Session، فيكمل الصوت والشاشة مطفية
  if (mode === 'sura') {
    return (
      <SurahPlayer
        data={data}
        sura={a[0]}
        variant="fixed"
        showList
        onSura={(n) => {
          const i = data.ayas.findIndex((x) => x[0] === n);
          if (i >= 0) {
            auto.current = -1;
            setIdx(i);
            goPage(data.ayas[i][2]);
          }
        }}
        onClose={() => {
          surahAudio.pause();
          onClose();
        }}
        onAyahMode={() => {
          surahAudio.pause();
          lsSet('quran_play_mode', 'ayah');
          setMode('ayah');
        }}
      />
    );
  }

  return (
    <div className={'ap' + (mini ? ' ap-mini' : '')} role="region" aria-label="التلاوة">

      <div className="ap-top">
        <b>
          {sura.name} • آية {toAr(a[1])}
          {rep !== 1 && <em> ({rep === 0 ? '∞' : `${toAr(round)}/${toAr(rep)}`})</em>}
        </b>
        {mini && (
          <span className="ap-mc">
            <button type="button" onClick={() => step(-1)} aria-label="الآية السابقة">⏭</button>
            <button type="button" className="ap-mp" onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>{playing ? '⏸' : '▶'}</button>
            <button type="button" onClick={() => step(1)} aria-label="الآية التالية">⏮</button>
          </span>
        )}
        <span className="ap-tb">
          <button type="button" className="ap-x ap-full" onClick={toSura} aria-label="تشغيل السورة كاملة من ملف واحد">🎵 كاملة</button>
          <button type="button" className="ap-x" onClick={() => setMini(!mini)} aria-label={mini ? 'تكبير المشغّل' : 'تصغير المشغّل مع استمرار التلاوة'}>
            {mini ? '▴' : '▾'}
          </button>
          {mini && (
            <button type="button" className="ap-x ap-stop" onClick={onClose} aria-label="إيقاف التلاوة وإغلاق المشغّل">⏹</button>
          )}
        </span>
      </div>
      {!mini && (<>
      <div className="ap-ctl">
        <button type="button" onClick={() => step(-1)} aria-label="الآية السابقة">⏭</button>
        <button type="button" className="ap-play" onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          {playing ? '⏸' : '▶'}
        </button>
        <button type="button" onClick={() => step(1)} aria-label="الآية التالية">⏮</button>
      </div>
      <div className="ap-row">
        <div className="ap-reciters" role="radiogroup" aria-label="القارئ">
          <b className="ap-reciters-h">القارئ ({toAr(RECITERS.length)})</b>
          <div className="ap-reciters-scroll">
            {RECITERS.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={r.id === rid}
                className={'ap-rec' + (r.id === rid ? ' ap-rec-on' : '')}
                onClick={() => {
                  setRid(r.id);
                  lsSet('quran_reciter', r.id);
                }}
              >
                {r.name}
                {r.id === rid ? <em>✓</em> : null}
              </button>
            ))}
          </div>
        </div>
        <select
          value={rep}
          onChange={(e) => (setRep(Number(e.target.value)), setRound(1), lsSet('quran_repeat', e.target.value))}
          aria-label="تكرار الآية للحفظ"
        >
          {REPEATS.map((n) => (
            <option key={n} value={n}>
              {n === 1 ? 'بلا تكرار' : n === 0 ? 'تكرار مستمر' : `كرّر ${toAr(n)} مرات`}
            </option>
          ))}
        </select>
      </div>
      <div className="ap-row">
        <select
          value={speed}
          onChange={(e) => (setSpeed(Number(e.target.value)), lsSet('quran_speed', e.target.value))}
          aria-label="سرعة التلاوة"
        >
          {SPEEDS.map((n) => (
            <option key={n} value={n}>
              {n === 1 ? 'سرعة عادية' : `سرعة ${toAr(n)}×`}
            </option>
          ))}
        </select>
        <select value={sleep} onChange={(e) => setSleep(Number(e.target.value))} aria-label="مؤقت النوم">
          {SLEEPS.map((n) => (
            <option key={n} value={n}>
              {n === 0 ? 'بلا مؤقت نوم' : `أوقف بعد ${toAr(n)} دقيقة`}
            </option>
          ))}
        </select>
      </div>
      <div className="ap-row">
        <label className="ap-ck">
          <input type="checkbox" checked={cont} onChange={(e) => (setCont(e.target.checked), lsSet('quran_cont', e.target.checked ? '1' : '0'))} />
          أكمل للآية التالية
        </label>
        {dl ? (
          <button type="button" onClick={() => (stop.current.v = true)}>
            إيقاف التحميل ({toAr(dl.done)}/{toAr(dl.total)})
          </button>
        ) : have ? (
          <button type="button" onClick={remove}>✓ محمّلة — حذف</button>
        ) : (
          <button type="button" onClick={download}>⬇ حمّل السورة للاستماع بلا نت</button>
        )}
      </div>
      {(rwName === 'warsh' ? rec.riwaya !== 'warsh' : rwName === 'hafs' ? rec.riwaya !== 'hafs' : true) && (
        <div className="ap-msg">
          {rwName === 'hafs'
            ? 'رواية ورش: النص المعروض بحفص، فقد تختلف بعض الكلمات عمّا تسمعه.'
            : 'التلاوة المتاحة بروايتَي حفص وورش فقط، فقد تختلف بعض الكلمات عن النص المعروض.'}
        </div>
      )}
      {rng[1] > rng[0] && <div className="ap-msg">هذه الآية في هذه الرواية تقابل آيتين أو أكثر في ترقيم التلاوة، وتُقرأ متتابعة.</div>}
      {msg && <div className="ap-msg">{msg}</div>}
      <div className="ap-row">
        <button type="button" onClick={onClose}>⏹ إيقاف التلاوة وإغلاق المشغّل</button>
      </div>
      <div className="ap-n">التلاوات من everyayah.com — حقوقها لأصحابها.</div>
      </>)}
      <style>{`
        .ap { position: fixed; left: 8px; right: 8px; bottom: 76px; z-index: 28; padding: 10px 12px; border-radius: 18px; border: 1px solid rgba(232,194,90,.5); background: rgba(42,9,21,.97); box-shadow: 0 8px 30px rgba(0,0,0,.6); font-family: var(--font-kufi), sans-serif; color: #f7ebc1; }
        .ap-top { display: flex; justify-content: space-between; align-items: center; font-size: 14px; color: #f1d77a; }
        .ap-top em { font-style: normal; color: #7fe0c0; }
        .ap-mini { padding: 6px 10px; bottom: 70px; }
        .ap-mini .ap-top { gap: 8px; font-size: 13px; }
        .ap-mini .ap-top b { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .ap-mc { display: flex; gap: 6px; }
        .ap-mc button { width: 34px; height: 34px; border-radius: 50%; border: 1px solid rgba(232,194,90,.45); background: rgba(232,194,90,.1); color: #f1d77a; font-size: 14px; padding: 0; }
        .ap-mc .ap-mp { background: rgba(232,194,90,.28); }
        .ap-tb { display: flex; }
        .ap-stop { color: #ffb4a0; }
        .ap-x { background: none; border: 0; color: #f1d77a; font-size: 16px; padding: 4px 8px; }
        .ap-full { font-size: 12px; border: 1px solid rgba(232,194,90,.45); border-radius: 10px; background: rgba(232,194,90,.12); white-space: nowrap; }
        .ap-ctl { display: flex; justify-content: center; gap: 18px; margin: 6px 0; }
        .ap-ctl button { width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(232,194,90,.45); background: rgba(232,194,90,.08); color: #f1d77a; font-size: 18px; }
        .ap-ctl .ap-play { width: 54px; height: 54px; background: rgba(232,194,90,.25); font-size: 22px; }
        .ap-row { display: flex; gap: 8px; align-items: center; margin-top: 6px; }
        .ap-row select, .ap-row button { flex: 1; min-width: 0; padding: 8px; border-radius: 12px; border: 1px solid rgba(232,194,90,.35); background: #1a1409; color: #f7ebc1; font-family: inherit; font-size: 12.5px; }
        .ap-ck { flex: 1; display: flex; gap: 6px; align-items: center; font-size: 12.5px; }
        .ap-reciters { flex: 1; min-width: 0; }
        .ap-reciters-h { display: block; font-size: 12px; color: #f1d77a; margin-bottom: 4px; font-family: var(--font-kufi), sans-serif; }
        .ap-reciters-scroll { max-height: 168px; overflow-y: auto; display: grid; gap: 5px; padding: 4px; border-radius: 12px; border: 1px solid rgba(232,194,90,.28); background: rgba(0,0,0,.25); }
        .ap-rec { display: flex; align-items: center; gap: 8px; width: 100%; text-align: right; padding: 8px 10px; border-radius: 10px; border: 1px solid transparent; background: rgba(255,255,255,.03); color: #f7ebc1; font-family: inherit; font-size: 12px; cursor: pointer; }
        .ap-rec em { margin-inline-start: auto; color: #e8c25a; font-style: normal; }
        .ap-rec-on { background: rgba(232,194,90,.18); border-color: rgba(232,194,90,.7); }
        .ap-msg { margin-top: 6px; font-size: 12.5px; color: #ffd9a0; text-align: center; }
        .ap-n { margin-top: 4px; text-align: center; font-size: 10.5px; color: rgba(255,241,196,.4); }
      `}</style>
    </div>
  );
}

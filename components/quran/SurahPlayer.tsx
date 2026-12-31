'use client';

import { useEffect, useMemo, useState } from 'react';
import { FULL_RECITERS, SURA_COUNT, fullReciter, savedFullReciter, surahAudio, type SurahAudioState } from './surahAudio';
import { norm, toAr, type QData } from './data';

const SPEEDS = [0.75, 1, 1.25, 1.5];

function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`.replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
}

/**
 * مشغّل السورة كاملة: ملف واحد لكل سورة، وMedia Session، والصوت يكمّل والشاشة مطفية.
 * الأزرار بتتحكم في محرّك واحد مشترك، فالصوت ما بيقفش لو المشغّل اتقفل أو المستخدم راح لقسم تاني.
 */
export function SurahPlayer({
  data,
  sura,
  onSura,
  onClose,
  onAyahMode,
  variant = 'inline',
  showList = false,
}: {
  data: QData;
  sura: number;
  onSura?: (n: number) => void;
  onClose?: () => void;
  onAyahMode?: () => void;
  variant?: 'inline' | 'fixed';
  showList?: boolean;
}) {
  const [st, setSt] = useState<SurahAudioState>(surahAudio.state);
  const [q, setQ] = useState('');
  const [list, setList] = useState(showList);

  useEffect(() => surahAudio.subscribe(setSt), []);

  useEffect(() => {
    surahAudio.setNames((n) => `سورة ${data.suras[n - 1]?.name ?? n}`);
  }, [data]);

  // اختيار السورة من برّه (فهرس/المصحف) — من غير ما نقطع سورة شغالة
  useEffect(() => {
    if (!st.playing && st.sura !== sura) surahAudio.select(sura);
  }, [sura]); // eslint-disable-line react-hooks/exhaustive-deps

  const suras = useMemo(() => {
    const nq = norm(q);
    const all = data.suras;
    if (!nq) return all;
    return all.filter((s) => norm(s.name).includes(nq) || String(s.n) === nq);
  }, [data, q]);

  const rid = st.rid;
  const name = data.suras[st.sura - 1]?.name ?? String(st.sura);
  const dur = st.duration || 0;

  function pick(n: number) {
    surahAudio.select(n);
    onSura?.(n);
    if (!st.playing) surahAudio.play(n);
  }

  return (
    <div className={'sp' + (variant === 'fixed' ? ' sp-fixed' : '')} role="region" aria-label="السورة كاملة">
      <div className="sp-top">
        <b>
          سورة {name} <em>• كاملة</em>
        </b>
        <span className="sp-tb">
          {onAyahMode && (
            <button type="button" className="sp-tog" onClick={onAyahMode} aria-label="التشغيل آية بآية">
              آية بآية
            </button>
          )}
          {showList && (
            <button type="button" className="sp-x" onClick={() => setList((v) => !v)} aria-label={list ? 'إخفاء قائمة السور' : 'اختيار سورة'}>
              {list ? '▴' : '☰'}
            </button>
          )}
          {onClose && (
            <button type="button" className="sp-x" onClick={onClose} aria-label="إغلاق المشغّل">
              ✕
            </button>
          )}
        </span>
      </div>

      <div className="sp-rec">{fullReciter(rid).name}</div>

      <div className="sp-bar">
        <input
          type="range"
          min={0}
          max={dur > 0 ? dur : 1}
          step={1}
          value={Math.min(st.time, dur || 1)}
          onChange={(e) => surahAudio.seek(Number(e.target.value))}
          aria-label="موضع التلاوة"
        />
        <span className="sp-time">
          {clock(st.time)} / {clock(dur)}
        </span>
      </div>

      <div className="sp-ctl">
        <button type="button" onClick={() => surahAudio.prev()} aria-label="السورة السابقة">⏮</button>
        <button type="button" onClick={() => surahAudio.skip(-10)} aria-label="رجوع عشر ثوان">↺١٠</button>
        <button
          type="button"
          className="sp-play"
          onClick={() => surahAudio.toggle(st.sura, rid)}
          aria-label={st.playing ? 'إيقاف مؤقت' : 'تشغيل السورة كاملة'}
        >
          {st.loading ? '…' : st.playing ? '⏸' : '▶'}
        </button>
        <button type="button" onClick={() => surahAudio.skip(10)} aria-label="تقدّم عشر ثوان">١٠↻</button>
        <button type="button" onClick={() => surahAudio.next()} aria-label="السورة التالية">⏭</button>
      </div>

      <div className="sp-row">
        <select
          value={rid}
          onChange={(e) => surahAudio.setReciter(e.target.value)}
          aria-label="القارئ"
        >
          {FULL_RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select value={st.rate} onChange={(e) => surahAudio.setRate(Number(e.target.value))} aria-label="سرعة التلاوة">
          {SPEEDS.map((n) => (
            <option key={n} value={n}>
              {n === 1 ? 'سرعة عادية' : `سرعة ${toAr(n)}×`}
            </option>
          ))}
        </select>
      </div>

      <label className="sp-ck">
        <input type="checkbox" checked={st.cont} onChange={(e) => surahAudio.setCont(e.target.checked)} />
        أكمل للسورة اللي بعدها لما تخلص
      </label>

      {st.error && <div className="sp-msg">{st.error}</div>}

      {list && (
        <div className="sp-list">
          <input className="sp-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث باسم السورة أو رقمها" />
          <div className="sp-rows">
            {suras.map((s) => (
              <button
                key={s.n}
                type="button"
                className={'sp-row-b' + (s.n === st.sura ? ' on' : '')}
                onClick={() => pick(s.n)}
              >
                <span className="sp-n">{toAr(s.n)}</span>
                <span className="sp-nm">سورة {s.name}</span>
                <span className="sp-mt">{toAr(s.ayas)} آية</span>
              </button>
            ))}
            {suras.length === 0 && <p className="sp-msg">لا توجد نتائج</p>}
          </div>
        </div>
      )}

      <div className="sp-note">
        السورة بتشتغل من أولها لآخرها كملف واحد، والصوت يكمّل لو الشاشة اتقفلت أو فتحت تطبيق تاني. التلاوات من
        mp3quran.net — حقوقها لأصحابها.
      </div>

      <style>{`
        .sp { padding: 12px; border-radius: 18px; border: 1px solid rgba(232,194,90,.45); background: rgba(42,9,21,.92); font-family: var(--font-kufi), sans-serif; color: #f7ebc1; }
        .sp-fixed { position: fixed; left: 8px; right: 8px; bottom: 76px; z-index: 28; box-shadow: 0 8px 30px rgba(0,0,0,.6); }
        .sp-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 14px; color: #f1d77a; }
        .sp-top b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .sp-top em { font-style: normal; color: #7fe0c0; font-size: 12px; }
        .sp-tb { display: flex; gap: 6px; align-items: center; }
        .sp-x, .sp-tog { background: none; border: 1px solid rgba(232,194,90,.4); color: #f1d77a; border-radius: 10px; padding: 4px 8px; font-family: inherit; font-size: 12px; }
        .sp-tog { background: rgba(232,194,90,.14); }
        .sp-rec { margin-top: 2px; font-size: 12px; color: rgba(255,241,196,.7); }
        .sp-bar { display: flex; align-items: center; gap: 8px; margin-top: 8px; }
        .sp-bar input[type=range] { flex: 1; min-width: 0; accent-color: #e8c25a; height: 22px; }
        .sp-time { font-size: 11.5px; color: rgba(255,241,196,.75); font-variant-numeric: tabular-nums; }
        .sp-ctl { display: flex; justify-content: center; align-items: center; gap: 10px; margin-top: 6px; }
        .sp-ctl button { min-width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(232,194,90,.45); background: rgba(232,194,90,.08); color: #f1d77a; font-size: 15px; font-family: inherit; }
        .sp-ctl .sp-play { width: 56px; height: 56px; background: rgba(232,194,90,.28); font-size: 22px; }
        .sp-row { display: flex; gap: 8px; margin-top: 8px; }
        .sp-row select { flex: 1; min-width: 0; padding: 8px; border-radius: 12px; border: 1px solid rgba(232,194,90,.35); background: #1a1409; color: #f7ebc1; font-family: inherit; font-size: 12.5px; }
        .sp-ck { display: flex; gap: 6px; align-items: center; margin-top: 8px; font-size: 12.5px; color: rgba(255,241,196,.85); }
        .sp-msg { margin-top: 6px; font-size: 12.5px; color: #ffd9a0; text-align: center; }
        .sp-list { margin-top: 8px; }
        .sp-search { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.3); background: rgba(0,0,0,.45); color: #fff1c4; font-family: var(--font-ruqaa), serif; font-size: 15px; }
        .sp-rows { max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; margin-top: 8px; }
        .sp-row-b { display: flex; align-items: center; gap: 10px; padding: 9px 10px; border-radius: 12px; border: 1px solid rgba(232,194,90,.22); background: rgba(0,0,0,.25); color: #f1d77a; text-align: right; font-family: inherit; }
        .sp-row-b.on { background: rgba(232,194,90,.2); border-color: rgba(232,194,90,.7); }
        .sp-n { flex: none; display: grid; place-items: center; width: 32px; height: 32px; border-radius: 10px; background: rgba(232,194,90,.14); border: 1px solid rgba(232,194,90,.3); font-size: 13px; }
        .sp-nm { flex: 1; font-size: 14.5px; font-weight: 700; }
        .sp-mt { font-size: 12px; color: rgba(255,241,196,.6); }
        .sp-note { margin-top: 8px; font-size: 10.5px; line-height: 1.7; color: rgba(255,241,196,.45); text-align: center; }
      `}</style>
    </div>
  );
}

/** قسم «السور كاملة» جوه قسم القرآن: قائمة السور + المشغّل */
export function SurahSection({ data }: { data: QData }) {
  const [sura, setSura] = useState<number>(() => surahAudio.state.sura || 1);
  return (
    <div className="sps">
      <SurahPlayer data={data} sura={sura} onSura={setSura} showList />
      <style>{`
        .sps { display: flex; flex-direction: column; gap: 10px; }
      `}</style>
    </div>
  );
}

export { SURA_COUNT, savedFullReciter };

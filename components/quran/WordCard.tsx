'use client';

import { useEffect, useState } from 'react';
import { loadGharib } from './data';
import { MEANINGS_ON, getMeaning, loadSurah, type SurahMeanings } from './meanings';

/**
 * بطاقة الكلمة: المس كلمة في المصحف فتظهر معناها (من غريب القرآن) وإعرابها وتصريفها.
 * الإعراب: «إعراب القرآن الكريم (على مستوى الكلمة)» — مركز تفسير للدراسات القرآنية (tafsir.net)، CC BY 4.0.
 * التصريف: Quranic Arabic Corpus (Kais Dukes)، GPL-3.0، معدَّل ومضغوط (tools/quran/build_words.py).
 */

type Seg = [string, string, string, string]; // جزء، وصفه، الجذر، الأصل
type WRow = [[string, string][], Seg[]];
const cache = new Map<number, Promise<Record<string, WRow[]>>>();
function loadWords(s: number) {
  let p = cache.get(s);
  if (!p) {
    p = fetch(`/quran/w/${String(s).padStart(3, '0')}.json`).then((r) => {
      if (!r.ok) throw new Error('w');
      return r.json();
    });
    p.catch(() => cache.delete(s));
    cache.set(s, p);
  }
  return p;
}

const TASH = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
const base = (s: string) =>
  s.replace(TASH, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, (c) => (c === 'ؤ' ? 'و' : 'ي'));

export function hasWordData(): boolean {
  return true;
}

export function WordCard({ sura, ayah, words, wi, onPick }: { sura: number; ayah: number; words: string[]; wi: number | null; onPick: (i: number) => void }) {
  const [sub, setSub] = useState<'m' | 'i' | 't'>('m');
  const [rows, setRows] = useState<WRow[] | null | undefined>(undefined);
  const [gh, setGh] = useState<string[] | null>(null);
  const [mData, setMData] = useState<SurahMeanings | null>(null);
  const [showSrc, setShowSrc] = useState(false);

  useEffect(() => {
    let live = true;
    setRows(undefined);
    loadWords(sura)
      .then((d) => live && setRows(d[String(ayah)] ?? null))
      .catch(() => live && setRows(null));
    loadGharib(sura)
      .then((d) => live && setGh(d[String(ayah)] || []))
      .catch(() => live && setGh([]));
    return () => {
      live = false;
    };
  }, [sura, ayah]);

  useEffect(() => {
    if (!MEANINGS_ON || sura !== 2) {
      setMData(null);
      return;
    }
    let live = true;
    loadSurah(2)
      .then((d) => live && setMData(d))
      .catch(() => live && setMData(null));
    return () => {
      live = false;
    };
  }, [sura]);

  // معنى الكلمة من جدول البقرة المسند (كلمة برقمها في الآية)
  const mRow = MEANINGS_ON && sura === 2 && mData && wi != null ? getMeaning(mData, ayah, wi + 1) : null;
  useEffect(() => setShowSrc(false), [wi, ayah]);

  const w = wi != null ? words[wi] : null;
  const row = wi != null && rows ? rows[wi] : null;

  // معنى الكلمة: فقرات غريب القرآن اللي بتذكر الكلمة نفسها بين ﴿ ﴾ أو ( )
  const meaning = (() => {
    if (!w || !gh) return [];
    const key = base(w).replace(/^(ال|وال|بال|فال|لل|و|ف|ب|ل|ك)(?=.{3,})/, '');
    if (key.length < 2) return [];
    return gh.filter((t) => {
      const parts = t.match(/[﴿(][^﴾)]+[﴾)]/g) || [];
      return parts.some((p) => {
        const b = base(p);
        return b.includes(key);
      });
    });
  })();

  return (
    <div className="wc">
      <div className="wc-words" role="listbox" aria-label="كلمات الآية">
        {words.map((x, i) => (
          <button key={i} type="button" className={i === wi ? 'on' : ''} onClick={() => onPick(i)}>
            {x}
          </button>
        ))}
      </div>
      {w == null ? (
        <p className="wc-hint">المس كلمة من الآية لتظهر معناها وإعرابها وتصريفها.</p>
      ) : (
        <>
          <div className="wc-big">{w}</div>
          <div className="wc-tabs">
            <button type="button" className={sub === 'm' ? 'on' : ''} onClick={() => setSub('m')}>المعنى</button>
            <button type="button" className={sub === 't' ? 'on' : ''} onClick={() => setSub('t')}>التصريف</button>
            <button type="button" className={sub === 'i' ? 'on' : ''} onClick={() => setSub('i')}>الإعراب</button>
          </div>
          <div className="wc-body">
            {sub === 'm' &&
              (mRow && mRow.meaning ? (
                <>
                  <p>{mRow.meaning}</p>
                  <div className="wc-mrow">
                    {mRow.flagged ? <span className="wc-rev">للمراجعة</span> : null}
                    {mRow.quote || mRow.source ? (
                      <button type="button" className="wc-srcbtn" onClick={() => setShowSrc((v) => !v)}>
                        {showSrc ? 'إخفاء السند' : 'السند'}
                      </button>
                    ) : null}
                  </div>
                  {showSrc && (mRow.quote || mRow.source) ? (
                    <div className="wc-quote">
                      {mRow.quote ? <p>«{mRow.quote}»</p> : null}
                      {mRow.source ? <span className="wc-mut">{mRow.source}</span> : null}
                    </div>
                  ) : null}
                </>
              ) : gh == null ? (
                <span className="wc-mut">جارٍ التحميل…</span>
              ) : meaning.length ? (
                meaning.map((t, i) => <p key={i}>{t}</p>)
              ) : (
                <span className="wc-mut">مفيش معنى مسجّل لهذه الكلمة بعينها في «غريب القرآن». شوف تبويب «التفسير» لمعنى الآية كلها.</span>
              ))}
            {sub === 'i' &&
              (rows === undefined ? (
                <span className="wc-mut">جارٍ التحميل…</span>
              ) : !row ? (
                <span className="wc-mut">مفيش إعراب مسجّل لهذه الكلمة.</span>
              ) : row[0].length ? (
                row[0].map(([k, t], i) => (
                  <p key={i}>
                    <b>{k}:</b> {t}
                  </p>
                ))
              ) : (
                <span className="wc-mut">مفيش إعراب مسجّل لهذه الكلمة.</span>
              ))}
            {sub === 't' &&
              (rows === undefined ? (
                <span className="wc-mut">جارٍ التحميل…</span>
              ) : !row || !row[1].length ? (
                <span className="wc-mut">مفيش تصريف مسجّل لهذه الكلمة.</span>
              ) : (
                row[1].map(([seg, d, root, lemma], i) => (
                  <p key={i}>
                    <b>{seg}</b> — {d}
                    {root ? <> · الجذر: <b>{root}</b></> : null}
                    {lemma ? <> · الأصل: <b>{lemma}</b></> : null}
                  </p>
                ))
              ))}
          </div>
          <div className="wc-src">
            {sub === 'i'
              ? 'المصدر: مركز تفسير للدراسات القرآنية (CC BY 4.0)'
              : sub === 't'
                ? 'المصدر: Quranic Arabic Corpus (GPL-3.0)'
                : mRow && mRow.source
                  ? `المصدر: ${mRow.source}`
                  : 'المصدر: غريب القرآن'}
          </div>
        </>
      )}
      <style>{`
        .wc { display: grid; gap: 8px; }
        .wc-words { display: flex; flex-wrap: wrap; gap: 6px; direction: rtl; max-height: 96px; overflow-y: auto; }
        .wc-words button { padding: 4px 9px; border-radius: 10px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.06); color: #f6e7b8; font-family: var(--font-quran, 'Amiri', serif); font-size: 18px; }
        .wc-words button.on { background: rgba(232,194,90,.32); border-color: #f1d77a; color: #fff; }
        .wc-big { text-align: center; font-family: var(--font-quran, 'Amiri', serif); font-size: 30px; line-height: 1.9; color: #7cc4ff; background: #000; border-radius: 14px; padding: 6px 10px; }
        .wc-tabs { display: flex; gap: 6px; justify-content: center; }
        .wc-tabs button { flex: 1; padding: 7px 4px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 13px; }
        .wc-tabs button.on { background: #e8c25a; color: #1d050c; font-weight: 700; }
        .wc-body { padding: 8px 10px; border-radius: 12px; background: rgba(0,0,0,.35); border: 1px solid rgba(232,194,90,.2); font-size: 14.5px; line-height: 2; color: #f6ecd0; text-align: right; }
        .wc-body p { margin: 0 0 6px; }
        .wc-body b { color: #f1d77a; }
        .wc-mut, .wc-hint { opacity: .7; font-size: 13px; }
        .wc-hint { text-align: center; margin: 4px 0; }
        .wc-src { text-align: center; font-size: 11px; opacity: .55; }
        .wc-mrow { display: flex; align-items: center; gap: 8px; margin: 2px 0 4px; }
        .wc-rev { font-size: 11px; padding: 1px 7px; border-radius: 8px; border: 1px solid rgba(241,215,122,.45); color: #f1d77a; opacity: .8; }
        .wc-srcbtn { margin-inline-start: auto; font-size: 11.5px; padding: 2px 9px; border-radius: 8px; border: 1px solid rgba(232,194,90,.35); background: transparent; color: #f1d77a; }
        .wc-quote { margin: 0 0 6px; padding: 6px 8px; border-inline-start: 2px solid rgba(232,194,90,.45); background: rgba(232,194,90,.06); border-radius: 6px; }
        .wc-quote p { margin: 0 0 2px; font-size: 13.5px; }
      `}</style>
    </div>
  );
}

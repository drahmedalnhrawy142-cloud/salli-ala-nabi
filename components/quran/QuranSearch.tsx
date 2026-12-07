'use client';

import { useEffect, useMemo, useState } from 'react';
import { loadSimple, norm, toAr, type QData } from './data';

/** تطبيع إضافي للبحث: الهمزات على واو/ياء، والألف الخنجرية تُحذف بالتشكيل أصلًا */
const nn = (s: string) =>
  norm(s)
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/ء/g, '')
    .split(' ')
    .map((w) => (w ? w[0] + w.slice(1).replace(/ا/g, '') : w)) // يُحذف الألف غير الأول: السماوات = السموات، الرحمان = الرحمن، ياموسى = يا موسى
    .join(' ');
/** سوابق شائعة تسبق الكلمة (و، ف، ب، ل، ك، ال، س…) فلا تمنع المطابقة */
const PRE = ['', 'و', 'ف', 'ب', 'ل', 'ك', 'س', 'ال', 'وال', 'فال', 'بال', 'لل', 'ولل', 'وب', 'ول', 'فب', 'فل', 'وس', 'فس', 'وك', 'ا', 'وا'];
const tokMatch = (tok: string, w: string) => tok === w || (tok.endsWith(w) && PRE.includes(tok.slice(0, tok.length - w.length)));

/** هل الكلمات تتتابع في الآية (تُدمج الكلمات المتجاورة: «يا موسى» = «ياموسى») */
const noA = (x: string) => x.replace(/ا/g, '');
function tokPhrase(tok: string[], words: string[]) {
  const qs = noA(words.join(''));
  for (let st = 0; st < tok.length; st++) {
    let acc = '';
    for (let e = st; e < tok.length && acc.length < qs.length + 4; e++) {
      acc += noA(tok[e]);
      if (acc.includes(qs)) return true;
    }
  }
  return false;
}
function inOrder(tok: string[], words: string[]) {
  let k = 0;
  for (const w of words) {
    let f = false;
    for (; k < tok.length; k++) {
      if (tokMatch(tok[k], w)) {
        f = true;
        k++;
        break;
      }
    }
    if (!f) return false;
  }
  return true;
}

type Row = { i: number; score: number };
const PAGE = 40;

export function QuranSearch({
  data,
  onGo,
}: {
  data: QData;
  onGo: (page: number, ayaIdx: number) => void;
}) {
  const [q, setQ] = useState('');
  const [raw, setRaw] = useState<string[] | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [mode, setMode] = useState<'exact' | 'near'>('exact');
  const [shown, setShown] = useState(PAGE);

  useEffect(() => {
    let live = true;
    loadSimple()
      .then((s) => live && setRaw(s))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  // فهرس مُجهَّز مرة واحدة: النص المطبَّع، والنص بلا مسافات (ياموسى = يا موسى)، والكلمات
  const idx = useMemo(() => {
    if (!raw) return null;
    const T = raw.map((x) => nn(x));
    return { T, TS: T.map((x) => noA(x.replace(/ /g, ''))), TOK: T.map((x) => x.split(' ')) };
  }, [raw]);

  useEffect(() => {
    if (!idx) return;
    const t = setTimeout(() => {
      setShown(PAGE);
      const qn = nn(q);
      const words = qn.split(' ').filter(Boolean);
      // رقم سورة:آية
      const m = q.trim().match(/^(\d{1,3})\s*[:/\-.]\s*(\d{1,3})$/);
      if (m) {
        const k = data.ayas.findIndex((a) => a[0] === +m[1] && a[1] === +m[2]);
        setRows(k >= 0 ? [{ i: k, score: 999 }] : []);
        setMode('exact');
        return;
      }
      if (!words.length || norm(q).replace(/ /g, '').length < 2) {
        setRows([]);
        return;
      }
      const qs = noA(words.join(''));
      const out: Row[] = [];
      const near: Row[] = [];
      for (let i = 0; i < idx.T.length; i++) {
        const T = idx.T[i];
        const tok = idx.TOK[i];
        let score = 0;
        if (words.length > 1 && (T === qn || (' ' + T + ' ').includes(' ' + qn + ' '))) score = 100; // العبارة كلمات كاملة متتالية
        else if (qs.length >= 3 && idx.TS[i].includes(qs) && words.length > 1) score = tokPhrase(tok, words) ? 95 : 85; // العبارة متتالية (مع اختلاف تقطيع الكلمات أو لاصقة)
        else {
          // كل الكلمات موجودة ككلمات كاملة (مع السوابق)
          const full = words.every((w) => tok.some((x) => tokMatch(x, w)));
          if (full) score = 70 + (inOrder(tok, words) ? 10 : 0);
          else if (words.every((w) => (w.length >= 3 ? T.includes(w) : tok.some((x) => tokMatch(x, w))))) score = 40;
          else if (words.length > 1) {
            const hit = words.filter((w) => tok.some((x) => tokMatch(x, w)) || (w.length >= 4 && T.includes(w))).length;
            if (hit >= Math.max(1, words.length - 1) && hit >= 2) near.push({ i, score: 10 + hit });
          }
        }
        if (score) out.push({ i, score });
      }
      if (out.length) {
        out.sort((a, b) => b.score - a.score || a.i - b.i);
        setRows(out);
        setMode('exact');
      } else {
        near.sort((a, b) => b.score - a.score || a.i - b.i);
        setRows(near);
        setMode('near');
      }
    }, 200);
    return () => clearTimeout(t);
  }, [q, idx, data.ayas]);

  const words = nn(q).split(' ').filter(Boolean);
  const active = norm(q).replace(/ /g, '').length >= 2 || /^\d/.test(q.trim());

  /** عرض نص المصحف مع تظليل الكلمات المطابقة (إن تطابق عدد الكلمات في النصّين) */
  function Hl({ i }: { i: number }) {
    const u = data.ayas[i][4].split(' ');
    const sTok = raw ? raw[i].split(' ') : [];
    if (u.length !== sTok.length) return <>{data.ayas[i][4]}</>;
    const qs = noA(words.join(''));
    return (
      <>
        {u.map((w, j) => {
          const n = nn(sTok[j]);
          const hit = words.some((x) => tokMatch(n, x) || (x.length >= 3 && n.includes(x)) || (n.length >= 2 && words.length > 1 && qs.length >= 3 && qs.includes(noA(n)) && noA(n).length >= 2));
          return (
            <span key={j}>
              {hit ? <mark className="qs-hl">{w}</mark> : w}
              {j < u.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </>
    );
  }

  return (
    <div className="qs">
      <div className="qs-box">
        <input
          className="qs-input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="اكتب كلمة أو جملة من الآية، أو رقم سورة:آية…"
          autoFocus
        />
        {q && (
          <button type="button" className="qs-x" aria-label="مسح" onClick={() => setQ('')}>
            ✕
          </button>
        )}
      </div>
      {!idx && <p className="qs-note">جارٍ تجهيز البحث…</p>}
      {idx && active && (
        <p className="qs-note">
          {rows.length === 0
            ? 'لا توجد نتائج. جرّب كلمات أقل أو بدون همزات.'
            : mode === 'near'
              ? `لا توجد آية فيها كل الكلمات؛ أقرب ${toAr(rows.length)} آية`
              : `${toAr(rows.length)} آية`}
        </p>
      )}
      <div className="qs-list">
        {rows.slice(0, shown).map(({ i }) => {
          const a = data.ayas[i];
          return (
            <button key={i} type="button" className="qs-row" onClick={() => onGo(a[2], i)}>
              <span className="qs-text">
                <Hl i={i} />
              </span>
              <span className="qs-ref">
                {data.suras[a[0] - 1].name} • {toAr(a[1])} • ص {toAr(a[2])}
              </span>
            </button>
          );
        })}
      </div>
      {rows.length > shown && (
        <button type="button" className="qs-more" onClick={() => setShown((n) => n + PAGE)}>
          عرض المزيد ({toAr(rows.length - shown)})
        </button>
      )}
      <style>{`
        .qs-box { position: relative; }
        .qs-x { position: absolute; left: 10px; top: 9px; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(232,194,90,.18); color: #f1d77a; }
        .qs-hl { background: rgba(232,194,90,.35); color: #ffe08a; border-radius: 6px; padding: 0 2px; }
        .qs-more { display: block; margin: 12px auto 0; padding: 10px 22px; border-radius: 999px; border: 1.5px solid #c9a032; background: rgba(20,6,10,.92); color: #f3d77a; font-family: var(--font-kufi), sans-serif; font-weight: 700; }
        .qs-input {
          width: 100%; box-sizing: border-box; padding: 13px 14px; margin: 0 0 10px; border-radius: 14px;
          border: 1px solid rgba(232,194,90,.4); background: rgba(0,0,0,.45); color: #fff1c4;
          font-family: var(--font-ruqaa), serif; font-size: 18px;
        }
        .qs-note { text-align: center; margin: 4px 0 10px; color: rgba(255,241,196,.65); font-family: var(--font-ruqaa), serif; }
        .qs-list { display: flex; flex-direction: column; gap: 8px; }
        .qs-row {
          display: flex; flex-direction: column; gap: 6px; padding: 12px; border-radius: 16px; text-align: right;
          border: 1px solid rgba(232,194,90,.22); background: rgba(42,9,21,.78);
        }
        .qs-text { font-family: 'KFGQPC Hafs', serif; font-size: 21px; line-height: 2; color: #f7ebc1; direction: rtl; }
        .qs-ref { font-family: var(--font-kufi), sans-serif; font-size: 12.5px; color: #e8c25a; }
      `}</style>
    </div>
  );
}

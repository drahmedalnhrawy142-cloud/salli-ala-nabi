'use client';

import { useEffect, useState } from 'react';

/**
 * الدليل: نقتبس من نصوص الأحاديث الموجودة في التطبيق نفسه (public/hadith)، لا من الذاكرة.
 * نبحث عن عبارة داخل الحديث (بإهمال التشكيل) ونعرض مقطعًا حولها مع رقم الحديث.
 */
const DIA = new RegExp('[' + ['\\u064b-\\u065f', '\\u0670', '\\u0640', '\\u060c', '"', "'", '\\u00ab', '\\u00bb', '.', ',', ':', '\\u061b', '\\-', '\\u2013', '\\u2014', '\\(', '\\)'].join('') + ']');
const NORM: Record<string, string> = { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا', 'ى': 'ي', 'ة': 'ه' };

function normMap(s: string) {
  let out = '';
  const idx: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (DIA.test(ch)) continue;
    if (/\s/.test(ch) && (out === '' || out.endsWith(' '))) continue;
    out += /\s/.test(ch) ? ' ' : NORM[ch] || ch;
    idx.push(i);
  }
  return { out, idx };
}

const QUOTES = /["\u201c\u201d\u00ab\u00bb]/;

/** يوسّع المقطع إلى جملة كاملة (من بداية الجملة إلى نهايتها)، ولا يترك علامة الحذف إلا عند الاقتطاع الطويل جدًا. */
export function excerpt(text: string, phrase: string, len = 170) {
  const a = normMap(text);
  const p = normMap(phrase).out;
  const at = a.out.indexOf(p);
  if (at < 0) return null;
  const s0 = a.idx[at];
  const e0 = a.idx[Math.min(a.idx.length - 1, at + p.length - 1)] + 1;
  // بداية الجملة: بعد آخر نقطة أو علامة اقتباس قبل العبارة
  let start = s0;
  for (let i = s0 - 1; i >= 0; i--) {
    if (text[i] === '.' || QUOTES.test(text[i])) { start = i + 1; break; }
  }
  // إن كانت الجملة تبدأ بسند طويل قبل العبارة فنبدأ من العبارة نفسها
  if (s0 - start > 160) start = s0;
  // نهاية الجملة: أول نقطة أو إغلاق اقتباس بعد العبارة
  let end = text.length;
  for (let i = e0; i < text.length; i++) {
    if (text[i] === '.' || QUOTES.test(text[i])) { end = text[i] === '.' ? i + 1 : i; break; }
  }
  // لا نترك مقطعًا أقصر من المطلوب: نمدّه إلى الجملة التي تليه
  const min = Math.max(80, Math.min(len, 170));
  while (end - start < min && end < text.length) {
    let nx = text.length;
    for (let i = end + 1; i < text.length; i++) {
      if (text[i] === '.' || QUOTES.test(text[i])) { nx = text[i] === '.' ? i + 1 : i; break; }
    }
    end = nx;
  }
  const CAP = 620;
  let cut = false;
  if (end - start > CAP) {
    let e = start + CAP;
    while (e < end && !/\s/.test(text[e])) e++;
    end = e;
    cut = true;
  }
  const body = text.slice(start, end).replace(QUOTES, '').replace(/\s+/g, ' ').trim();
  return body + (cut ? ' …' : '');
}

/** متن الحديث كاملًا (بلا السند): من أول علامة اقتباس، وإلا فمن موضع العبارة */
export function fullMatn(text: string, phrase: string) {
  const q = text.search(QUOTES);
  const a = normMap(text);
  const at = a.out.indexOf(normMap(phrase).out);
  const from = q >= 0 && (at < 0 || q <= a.idx[at]) ? q : at >= 0 ? a.idx[at] : 0;
  return text.slice(from).replace(QUOTES, '').replace(/\s+/g, ' ').trim();
}

const cache: Record<string, Promise<[string, string][]>> = {};
function load(coll: string, file: number) {
  const k = coll + '/' + file;
  if (!cache[k]) {
    cache[k] = fetch(`/hadith/${coll}/${file}.json`).then((r) => r.json());
  }
  return cache[k];
}

const EV_CSS = `
        .ev { margin: 8px 0 0; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.28); border-right: 3px solid #e8c25a; background: rgba(232,194,90,.07); }
        .ev-t { font-family: var(--f-amiri), var(--font-ruqaa), serif; font-size: 1.12rem; line-height: 2; color: #fff1c4; }
        .ev-more { margin-top: 4px; padding: 4px 12px; border-radius: 999px; border: 1px solid rgba(232,194,90,.4); background: transparent; color: #e8c25a; font-family: var(--font-kufi), sans-serif; font-size: .78rem; }
        .ev cite { display: block; margin-top: 4px; font-family: var(--font-kufi), sans-serif; font-style: normal; font-size: .78rem; color: #c9a24a; }
`;

export type Ev = { coll: 'bukhari' | 'muslim'; file: number; num: string; phrase: string; len?: number };

export function Evidence({ ev }: { ev: Ev }) {
  const [t, setT] = useState<string | null>(null);
  const [full, setFull] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    load(ev.coll, ev.file)
      .then((d) => {
        const h = d.find((x) => String(x[0]) === ev.num);
        const ex = h ? excerpt(h[1], ev.phrase, ev.len) : null;
        if (live) {
          if (ex) { setT(ex); if (h) setFull(fullMatn(h[1], ev.phrase)); } else setErr(true);
        }
      })
      .catch(() => live && setErr(true));
    return () => { live = false; };
  }, [ev]);
  if (err) return null;
  return (
    <blockquote className="ev">
      <div className="ev-t">{all && full ? full : t ?? '…'}</div>
      {full && t && full.length > t.length + 12 && (
        <button type="button" className="ev-more" onClick={() => setAll((v) => !v)}>{all ? 'إخفاء' : 'عرض الحديث كاملًا'}</button>
      )}
      <cite>{ev.coll === 'bukhari' ? 'صحيح البخاري' : 'صحيح مسلم'} — حديث رقم {ev.num}</cite>
      <style>{EV_CSS}</style>
    </blockquote>
  );
}

/* ———— آية من المصحف الموجود في التطبيق (رسم حفص) ———— */
let qCache: Promise<Map<string, string>> | null = null;
function loadQ() {
  if (!qCache) {
    qCache = fetch('/quran/hafs.json').then((r) => r.json()).then((h) => {
      const m = new Map<string, string>();
      for (const a of h.ayas) m.set(a[0] + ':' + a[1], a[4]);
      return m;
    });
  }
  return qCache;
}

export function QEvidence({ sura, from, to, name }: { sura: number; from: number; to?: number; name: string }) {
  const [t, setT] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    loadQ().then((m) => {
      const out: string[] = [];
      for (let i = from; i <= (to || from); i++) { const v = m.get(sura + ':' + i); if (v) out.push(v); }
      if (live && out.length) setT(out.join(' ﴾ ﴿ '));
    }).catch(() => {});
    return () => { live = false; };
  }, [sura, from, to]);
  if (!t) return null;
  return (
    <blockquote className="ev">
      <div className="ev-t">﴿ {t} ﴾</div>
      <style>{EV_CSS}</style>
      <cite>سورة {name} — الآية {to && to !== from ? `${from}–${to}` : from}</cite>
    </blockquote>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { toAr } from '@/components/quran/data';

/** أدعية القرآن الكريم: مختارة آيةً آيةً (الدعاء الصريح المنسوب في الآية إلى نبي أو مؤمنين أو ملائكة)، بنص المصحف حرفيًّا. البيانات: tools/duas/build_quran_duas.py */
type Item = { s: number; n: string; a: number; b: number; w: string; t: string };
type Data = { groups: { t: string; items: Item[] }[]; total: number };

const DIA = /[ً-ٰٟۖ-ۭـۣ]/g;
const nrm = (s: string) => s.replace(DIA, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export function QuranDuas() {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState(false);
  const [g, setG] = useState(0);
  const [q, setQ] = useState('');
  useEffect(() => { fetch('/quran/duas.json').then((r) => r.json()).then(setD).catch(() => setErr(true)); }, []);
  const k = nrm(q);
  const shown = useMemo(() => {
    if (!d) return [];
    const all = k ? d.groups.flatMap((x) => x.items) : d.groups[g]?.items ?? [];
    if (!k) return all;
    const ws = k.split(' ');
    return all.filter((it) => { const n = nrm(it.t + ' ' + it.w + ' ' + it.n); return ws.every((w) => n.includes(w)); });
  }, [d, g, k]);

  const css = (
    <style>{`
      .qd-intro { text-align: center; line-height: 1.9; color: #fff1c4; font-family: var(--font-ruqaa), serif; margin: 4px 0 12px; }
      .qd-note { font-size: .85rem; opacity: .75; line-height: 1.8; text-align: center; margin: 10px 0 0; color: #fff1c4; }
      .qd-tabs { display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; margin-bottom: 10px; }
      .qd-tabs button { cursor: pointer; padding: 8px 16px; border-radius: 999px; border: 1.5px solid #c9a032; color: #f3d77a; background: rgba(20,6,10,.92); font-family: var(--font-kufi), sans-serif; font-weight: 700; }
      .qd-tabs button.on { background: linear-gradient(180deg,#a3243d,#5e1021); color: #ffe9a8; }
      .qd-search { width: 100%; padding: 10px 14px; border-radius: 12px; border: 1.5px solid #c9a032; background: #1a0a10; color: #ffe9a8; font-size: 1rem; margin-bottom: 10px; }
      .qd-card { padding: 14px; margin-bottom: 12px; border-radius: 16px; border: 1.5px solid rgba(201,160,50,.7); background: linear-gradient(180deg, rgba(110,22,40,.35), rgba(18,6,10,.92)); }
      .qd-w { display: inline-block; font-size: .78rem; padding: 2px 10px; border-radius: 999px; background: #7a1426; color: #ffe9a8; border: 1px solid #c9a032; margin-bottom: 8px; }
      .qd-t { margin: 0 0 8px; line-height: 2.3; font-size: 1.3rem; color: #fff6dc; font-family: var(--font-quran, var(--font-ruqaa)), serif; text-align: center; }
      .qd-s { margin: 0; text-align: center; font-size: .88rem; color: #f3d77a; }
    `}</style>
  );
  if (err) return <section className="content-card">{css}<p className="qd-intro">تعذّر تحميل الأدعية. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.</p></section>;
  if (!d) return <section className="content-card">{css}<p className="qd-intro">جارٍ التحميل…</p></section>;
  return (
    <section className="content-card">
      {css}
      <h2 className="section-title">أدعية القرآن الكريم</h2>
      <p className="qd-intro">{toAr(d.total)} دعاءً صريحًا من القرآن، بنص المصحف، مع قائله وموضعه.</p>
      <input className="qd-search" type="search" placeholder="ابحث في الأدعية…" value={q} onChange={(e) => setQ(e.target.value)} />
      {!k && (
        <div className="qd-tabs">
          {d.groups.map((x, i) => (
            <button key={x.t} type="button" className={i === g ? 'on' : ''} onClick={() => setG(i)}>{x.t} ({toAr(x.items.length)})</button>
          ))}
        </div>
      )}
      {shown.map((it) => (
        <article key={`${it.s}:${it.a}`} className="qd-card">
          <span className="qd-w">{it.w}</span>
          <p className="qd-t">{it.t}</p>
          <p className="qd-s">﴿ سورة {it.n}، الآية {toAr(it.a)}{it.b > it.a ? `–${toAr(it.b)}` : ''} ﴾</p>
        </article>
      ))}
      {shown.length === 0 && <p className="qd-intro">لا نتائج.</p>}
      <p className="qd-note">اقتُصر على الدعاء الصريح (طلبٌ من الله) المنسوب في الآية إلى نبي أو مؤمنين أو ملائكة. وقد تحوي الآية معه سياقًا، فتُقرأ بتمامها. أدعية الكافرين في الآخرة لم تُدرج.</p>
    </section>
  );
}

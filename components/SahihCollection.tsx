'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toAr } from '@/components/quran/data';

/**
 * موسوعة الأحاديث الصحيحة: البخاري ومسلم، وما صحّ إسناده في أبي داود والترمذي والنسائي وابن ماجه والموطأ،
 * مجموعةً بلا تكرار، وتحت كل حديث مصادره والفروق بين رواياته (إسنادًا وزيادةً).
 * البيانات تُبنى بالسكربت tools/build_sahih.py من مجموعة hadith-api (مجال عام)، وفلترة الأحكام في الملف نفسه.
 */
type Other = { s: string; n: number; c?: string; a?: string[]; g?: string };
type Extra = { s: string; n: number; c: string };
type H = { i: number; t: string; ch?: string; r: [string, number]; k: string; m?: number; g?: string; o?: Other[]; e?: Extra[] };
type Idx = { topics: { id: number; t: string; n: number }[]; src: Record<string, string>; total: number };

const DIA = /[ً-ٰٟۖ-ۭـ]/g;
const nrm = (s: string) =>
  s.replace(DIA, '').replace(/[ٱأإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[^ء-ي0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

const PAGE = 30;

function Card({ h, src }: { h: H; src: Record<string, string> }) {
  const names: string[] = [`${src[h.r[0]]} (${toAr(h.r[1])})`];
  (h.o ?? []).forEach((x) => names.push(`${src[x.s]} (${toAr(x.n)})`));
  const has = !!h.ch || (h.o && h.o.length > 0) || (h.e && h.e.length > 0);
  return (
    <article className="sc-card">
      <div className="sc-tags">
        {h.k && <span className="sc-tag sc-tag-a">{h.k}</span>}
        {h.m ? <span className="sc-tag">مذكور في عمدة الأحكام</span> : null}
      </div>
      <p className="sc-text">{h.t}</p>
      <p className="sc-src">رواه: {names.slice(0, 6).join('، ')}{names.length > 6 ? `، وغيرهم (${toAr(names.length - 6)})` : ''}</p>
      {h.g && <p className="sc-gr">الحكم: {h.g}</p>}
      {has && (
        <details className="sc-more">
          <summary>الأسانيد والفروق بين الروايات</summary>
          {h.ch && <div className="sc-o"><b>إسناد الرواية الأولى ({src[h.r[0]]})</b><p>{h.ch}</p></div>}
          {(h.o ?? []).map((x, k) => (
            <div key={k} className="sc-o">
              <b>{src[x.s]} ({toAr(x.n)})</b>
              {x.c && <p>الإسناد: {x.c}</p>}
              {x.a?.map((a, j) => <p key={j} className="sc-add">زيادة في هذه الرواية: «{a}»</p>)}
              {x.g && <p className="sc-gr">الحكم: {x.g}</p>}
            </div>
          ))}
          {(h.e ?? []).length > 0 && <p className="sc-hd">طرق أخرى للحديث (في الكتاب نفسه):</p>}
          {(h.e ?? []).map((x, k) => (
            <div key={`e${k}`} className="sc-o">
              <b>{src[x.s]} ({toAr(x.n)})</b>
              <p>{x.c}</p>
            </div>
          ))}
        </details>
      )}
    </article>
  );
}

export type Cfg = { idx: string; pre: string; head: string; intro: (n: string) => string; note?: string };
const MAIN: Cfg = { idx: 'index', pre: 't', head: 'الأحاديث الصحيحة', intro: (n) => `${n} حديثًا بلا تكرار، من الصحيحين ومما صحّ إسناده في السنن الأربع والموطأ، مرتبة بحسب المواضيع.` };
export const DUA_CFG: Cfg = { idx: 'dua_index', pre: 'dua', head: 'أدعية النبي ﷺ الصحيحة', intro: (n) => `${n} حديثًا فيها دعاؤه ﷺ، من المجموعة الصحيحة نفسها، مرتبة بحسب الموضع.`, note: 'هذه الأحاديث مأخوذة من مجموعة «الأحاديث الصحيحة» ذاتها (فلها ضابطها)، والتصنيف بحسب الموضع آليٌّ بالكلمات المفتاحية، فقد يقع حديث في غير بابه الأدق. اقرأ الحديث كاملًا للوقوف على سياق الدعاء، واقرأ عن شروط الدعاء وآدابه في الكتب المعتمدة.' };
export const HADY_CFG: Cfg = { idx: 'hady_index', pre: 'hady', head: 'هدي النبي ﷺ وشمائله', intro: (n) => `${n} حديثًا في وصف حاله ﷺ وفعله، من المجموعة الصحيحة نفسها، مرتبة بحسب الأبواب.`, note: 'هذه الأحاديث مأخوذة من مجموعة «الأحاديث الصحيحة» ذاتها، وتُجمع آليًّا بصيغ مثل «كان رسول الله ﷺ …» و«ما رأيت …». التصنيف آليٌّ بالكلمات المفتاحية، وقد يكون بعضها فعلًا خاصًّا به ﷺ لا سنّة عامة؛ فلا تستنبط حكمًا إلا بالرجوع إلى أهل العلم.' };

export function SahihCollection({ cfg = MAIN }: { cfg?: Cfg } = {}) {
  const [idx, setIdx] = useState<Idx | null>(null);
  const [topic, setTopic] = useState<number | null>(null);
  const [list, setList] = useState<H[] | null>(null);
  const [err, setErr] = useState(false);
  const [q, setQ] = useState('');
  const [shown, setShown] = useState(PAGE);
  const top = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch(`/sahih/${cfg.idx}.json`).then((r) => r.json()).then(setIdx).catch(() => setErr(true));
  }, [cfg.idx]);
  useEffect(() => {
    if (topic === null) return;
    setList(null); setQ(''); setShown(PAGE);
    fetch(`/sahih/${cfg.pre}${topic}.json`).then((r) => r.json()).then(setList).catch(() => setErr(true));
  }, [topic, cfg.pre]);

  const norms = useMemo(() => (list ? list.map((h) => nrm(h.t)) : []), [list]);
  const found = useMemo(() => {
    if (!list) return [];
    const k = nrm(q);
    if (!k) return list;
    const ws = k.split(' ');
    return list.filter((_, i) => ws.every((w) => norms[i].includes(w)));
  }, [list, norms, q]);

  const css = (
    <style>{`
      .sc-intro { text-align: center; line-height: 1.9; color: #fff1c4; font-family: var(--font-ruqaa), serif; margin: 4px 0 12px; }
      .sc-note { font-size: .85rem; opacity: .75; line-height: 1.8; text-align: center; margin: 6px 0 12px; color: #fff1c4; }
      .sc-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
      .sc-grid button, .sc-back, .sc-moreb { cursor: pointer; border: 1.5px solid #c9a032; color: #f3d77a; font-family: var(--font-kufi), sans-serif; background: radial-gradient(120% 90% at 50% 0%, rgba(150,38,58,.5), transparent 70%), rgba(20,6,10,.92); }
      .sc-grid button { padding: 16px 8px; border-radius: 16px; display: flex; flex-direction: column; gap: 4px; align-items: center; font-weight: 700; font-size: 1rem; }
      .sc-grid small { color: #fff1c4; opacity: .7; font-weight: 400; }
      .sc-back, .sc-moreb { padding: 8px 16px; border-radius: 999px; font-weight: 700; margin-bottom: 10px; }
      .sc-moreb { display: block; margin: 12px auto 0; }
      .sc-search { width: 100%; padding: 10px 14px; border-radius: 12px; border: 1.5px solid #c9a032; background: #1a0a10; color: #ffe9a8; font-size: 1rem; margin-bottom: 10px; }
      .sc-card { padding: 14px; margin-bottom: 12px; border-radius: 16px; border: 1.5px solid rgba(201,160,50,.7); background: linear-gradient(180deg, rgba(110,22,40,.35), rgba(18,6,10,.92)); }
      .sc-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px; }
      .sc-tag { font-size: .75rem; padding: 2px 10px; border-radius: 999px; border: 1px solid #c9a032; color: #f3d77a; }
      .sc-tag-a { background: #7a1426; color: #ffe9a8; }
      .sc-text { margin: 0 0 8px; line-height: 2.1; font-size: 1.12rem; color: #fff6dc; font-family: var(--font-ruqaa), serif; }
      .sc-src { margin: 0 0 4px; font-size: .88rem; color: #f3d77a; line-height: 1.8; }
      .sc-gr { margin: 0 0 4px; font-size: .82rem; color: #d7c99a; line-height: 1.8; }
      .sc-more summary { cursor: pointer; color: #ffd24a; font-weight: 700; margin-top: 6px; }
      .sc-o { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(0,0,0,.28); border-right: 3px solid #c9a032; }
      .sc-o p { margin: 4px 0 0; font-size: .88rem; line-height: 1.9; color: #f1e6c4; }
      .sc-add { color: #ffe08a !important; }
      .sc-hd { margin: 10px 0 0; color: #f3d77a; font-weight: 700; }
    `}</style>
  );

  if (err)
    return (
      <section className="content-card">
        {css}
        <p className="sc-intro">تعذّر تحميل المجموعة. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.</p>
      </section>
    );
  if (!idx) return <section className="content-card">{css}<p className="sc-intro">جارٍ التحميل…</p></section>;

  if (topic === null)
    return (
      <section className="content-card">
        {css}
        <h2 className="section-title">{cfg.head}</h2>
        <p className="sc-intro">{cfg.intro(toAr(idx.total))}</p>
        <div className="sc-grid">
          {idx.topics.map((t) => (
            <button key={t.id} type="button" onClick={() => setTopic(t.id)}>
              {t.t}
              <small>{toAr(t.n)} حديثًا</small>
            </button>
          ))}
        </div>
        <p className="sc-note">
          {cfg.note ?? `الضابط: كل ما في الصحيحين؛ وما في السنن والموطأ فلا يُدرَج إلا إذا حكم عليه بالصحة جميع من حكم عليه من المصحّحين المذكورين في المصدر (الألباني وغيره) ولم يخالف أحدهم، وبالإسناد المرفوع إلى النبي ﷺ. وجمع الروايات المتقاربة في حديث واحد آليٌّ بمطابقة النص، فقد يبقى حديث واحد مكررًا لاختلاف ألفاظ رواياته، وقد يُجمع حديثان متقاربان؛ فارجع إلى الروايات المبيّنة تحت كل حديث. وعلامة «متفق عليه» لما وُجد في البخاري ومسلم معًا أو ذكره عبد الغني المقدسي في «عمدة الأحكام».`}
        </p>
      </section>
    );

  const cur = idx.topics.find((t) => t.id === topic);
  return (
    <section className="content-card" ref={top}>
      {css}
      <button type="button" className="sc-back" onClick={() => { setTopic(null); setList(null); }}>← المواضيع</button>
      <h2 className="section-title">{cur?.t}</h2>
      {!list ? (
        <p className="sc-intro">جارٍ التحميل…</p>
      ) : (
        <>
          <input className="sc-search" type="search" placeholder="ابحث في هذا الموضوع…" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />
          <p className="sc-note">{toAr(found.length)} حديثًا</p>
          {found.slice(0, shown).map((h) => <Card key={h.i} h={h} src={idx.src} />)}
          {shown < found.length && (
            <button type="button" className="sc-moreb" onClick={() => setShown((s) => s + PAGE)}>عرض المزيد</button>
          )}
        </>
      )}
    </section>
  );
}

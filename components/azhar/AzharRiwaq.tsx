'use client';

import { Fragment, useEffect, useState } from 'react';
import { BookReader } from '@/components/BookReader';
import { SectionGrid } from '@/components/SectionGrid';
import { lsGet, lsSet } from '@/components/quran/data';
import { PdfBook } from './PdfBook';
import { useRiwaqPages, type NbMap } from '@/components/riwaq/useRiwaq';
import { Paragraf } from './Paragraf';
import { Ic } from './Icons';
import { BOOKLET, BOOKLET_GROUPS, CURR, EXAMS, EXAM_GROUPS, GRADES, MISSING, OFFICIAL, PORTAL, type Book, type ExamSubject, type Grade, type Stage } from './data';

// نسختنا من كتب الصفوف: manifest يسجّل ملف كل كتاب رسمي بعد تنزيله إلى التطبيق
type BookFiles = { base: string; files: Record<string, string> };
function useBookFiles(): BookFiles {
  const [m, setM] = useState<BookFiles>({ base: '', files: {} });
  useEffect(() => {
    fetch('/azhar/books/manifest.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setM({ base: j.base || '', files: j.files || {} }))
      .catch(() => setM({ base: '', files: {} }));
  }, []);
  return m;
}

const STAGES: { id: Stage; label: string; icon: React.ReactNode; hint: string }[] = [
  { id: 'تمهيدي', label: 'رياض الأطفال', icon: <Ic n="kids" />, hint: 'مستويان' },
  { id: 'ابتدائي', label: 'المرحلة الابتدائية', icon: <Ic n="sprout" />, hint: 'ستة صفوف' },
  { id: 'إعدادي', label: 'المرحلة الإعدادية', icon: <Ic n="book" />, hint: 'ثلاثة صفوف' },
  { id: 'ثانوي', label: 'المرحلة الثانوية', icon: <Ic n="cap" />, hint: 'ثلاثة صفوف' },
];
const NUM = ['١', '٢', '٣', '٤', '٥', '٦'];

function Portal() {
  return (
    <a className="az-portal" href={PORTAL} target="_blank" rel="noopener noreferrer">
      <Ic n="download" /> تحميل الكتب الرسمية (PDF) من بوابة الأزهر
    </a>
  );
}

function Official() {
  return (
    <div className="az-off">
      <b>صفحات رسمية على موقع الأزهر</b>
      {OFFICIAL.map((o) => (
        <a key={o.u} href={o.u} target="_blank" rel="noopener noreferrer">
          {o.t}
        </a>
      ))}
    </div>
  );
}

type LB = { id: string; title: string; author: string; sub: string };

// كتب في مكتبة التطبيق قريبة من مواد الصف (ليست نفس الكتاب المقرر)
function relatedIds(g: Grade): string[] {
  const names = g.subjects.map((s) => s.n).join('|');
  const sec = g.stage === 'ثانوي';
  const adv = sec || g.stage === 'إعدادي';
  const ids: string[] = [];
  // التجويد: متن مبسّط لكل مرحلة، والمتون المتقدمة للإعدادي فما فوق
  if (g.stage !== 'تمهيدي' && (names.includes('التجويد') || names.includes('القرآن'))) ids.push('tuhfatatfal');
  if (adv && (names.includes('التجويد') || names.includes('القرآن'))) ids.push('jazariyya', 'tamhid');
  // النحو: قطر الندى لمن بدأ، والألفية وشروحها للثانوي
  if (g.stage === 'إعدادي' && names.includes('اللغة العربية')) ids.push('qatr', 'sharhqatr');
  if (sec && (names.includes('ابن عقيل') || names.includes('النحو'))) ids.push('alfiyya', 'awdah', 'sharhqatr', 'sharhshudhur');
  // الفقه الشافعي والتفسير: كتب المستوى المتقدم للثانوي فقط
  if (sec && (names.includes('الشافعي') || names.includes('الإقناع') || names.includes('الاقناع'))) ids.push('minhajtalibin');
  if (sec && names.includes('تفسير')) ids.push('usultafsir');
  // الحديث: الأربعون للإعدادي فما فوق، وعمدة الأحكام ومقدمة ابن الصلاح للثانوي
  if (adv && names.includes('الحديث')) ids.push('arbacun');
  if (sec && names.includes('الحديث')) ids.push('umdat', 'muqaddima');
  return ids;
}

function Related({ g }: { g: Grade }) {
  const [all, setAll] = useState<LB[] | null>(null);
  const [open, setOpen] = useState<LB | null>(null);
  useEffect(() => {
    fetch('/library/index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setAll)
      .catch(() => setAll([]));
  }, []);
  const ids = relatedIds(g);
  const list = (all || []).filter((b) => ids.includes(b.id));
  if (open)
    return (
      <BookReader dir={`/library/${open.id}/`} title={open.title} author={open.author} sub={open.sub} backLabel="← الصف" onBack={() => setOpen(null)} />
    );
  if (!list.length) return null;
  return (
    <div className="az-off">
      <b>كتب قريبة من مواد الصف في مكتبة التطبيق</b>
      <p className="az-note">ليست نفس الكتاب المقرر، لكنها في الموضوع نفسه وتُقرأ داخل التطبيق.</p>
      {list.map((b) => (
        <button key={b.id} type="button" className="az-rel" onClick={() => setOpen(b)}>
          <Ic n="books" /> {b.title} <span>— {b.author}</span>
        </button>
      ))}
    </div>
  );
}

function dayKey(back: number): string {
  const t = new Date(Date.now() - back * 86400000);
  return `${t.getFullYear()}-${t.getMonth() + 1}-${t.getDate()}`;
}

// عدد الأيام المتتالية التي أنهى فيها الطالب مادة (يُحسب من اليوم أو من أمس)
function streakOf(days: string[]): number {
  let b = days.includes(dayKey(0)) ? 0 : days.includes(dayKey(1)) ? 1 : -1;
  if (b < 0) return 0;
  let n = 0;
  while (days.includes(dayKey(b))) {
    n++;
    b++;
  }
  return n;
}

// متابعة التقدم: المواد التي أنهاها الطالب، تُحفظ في جهازه فقط
function useDone(gid: string): [string[], (n: string) => void] {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => {
    const all = lsGet<Record<string, string[]>>('az.done', {});
    setDone(all[gid] || []);
  }, [gid]);
  const toggle = (n: string) => {
    setDone((d) => {
      const nd = d.includes(n) ? d.filter((x) => x !== n) : [...d, n];
      const all = lsGet<Record<string, string[]>>('az.done', {});
      all[gid] = nd;
      lsSet('az.done', all);
      if (!d.includes(n)) {
        const today = dayKey(0);
        const days = lsGet<string[]>('az.days', []);
        if (!days.includes(today)) lsSet('az.days', [...days, today].slice(-400));
      }
      return nd;
    });
  };
  return [done, toggle];
}

function Subjects({ g, done, toggle, files, onOpen, nbs }: { g: Grade; done: string[]; toggle: (n: string) => void; files: Record<string, string>; onOpen: (b: Book) => void; nbs: NbMap }) {
  let last: string | undefined;
  return (
    <ul className="az-list">
      {g.subjects.map((s, i) => {
        const head = s.g && s.g !== last ? s.g : null;
        last = s.g;
        return (
          <Fragment key={`${s.n}-${i}`}>
            {head && <li className="az-grp">{head}</li>}
            <li className={done.includes(s.n) ? 'az-done' : ''}>
              <b>{s.n}</b>
              <button type="button" className="az-ck" onClick={() => toggle(s.n)} aria-pressed={done.includes(s.n)}>
                {done.includes(s.n) ? <><Ic n="check" /> أنهيتها</> : <><Ic n="box" /> علّمها كمنتهية</>}
              </button>
              {s.h && <span className="az-h">{s.h}</span>}
              {s.b && s.b.length > 0 ? (
                s.b.map((bk) =>
                  !bk.u ? (
                    <span key={bk.t} className="az-miss">
                      {bk.k === 'general'
                        ? 'الكتاب موجود بنفس الاسم ككتاب تعليم عام، ومفيش نسخة منشورة على بوابة الأزهر.'
                        : 'بوابة الأزهر مش بتنشر نسخة من كتاب المادة دي.'}
                      {' '}
                      <button type="button" className="az-pdf" onClick={() => window.open('https://www.google.com/search?q=' + encodeURIComponent(bk.t + ' شرح'), '_blank', 'noopener')}>ابحث عن الشرح</button>
                    </span>
                  ) : files[bk.u] ? (
                    <button key={bk.u} type="button" className="az-pdf az-open" onClick={() => onOpen(bk)}>
                      <Ic n="book" /> {bk.t === s.n ? 'افتح الكتاب داخل التطبيق' : bk.t}
                    </button>
                  ) : (
                    <a key={bk.u} className="az-pdf" href={bk.u} target="_blank" rel="noopener noreferrer">
                      <Ic n="file" /> {bk.t === s.n ? 'افتح الكتاب (PDF رسمي)' : bk.t}
                    </a>
                  ),
                )
              ) : (
                <span className="az-miss">{MISSING}</span>
              )}
              {(nbs[`${g.id}|${s.n}`] || []).map((p) => (
                <a key={p.f} className="az-pdf az-open" href={'/riwaq/' + p.f} target="_blank" rel="noopener noreferrer">
                  <Ic n="notebook" /> {p.t}
                  {p.p ? ` · ${p.p}` : ''}
                </a>
              ))}
            </li>
          </Fragment>
        );
      })}
    </ul>
  );
}

function GradeView({ g }: { g: Grade }) {
  const books = g.subjects.reduce((n, s) => n + (s.b ? s.b.length : 0), 0);
  const without = g.subjects.filter((s) => !s.b || s.b.length === 0).length;
  const [done, toggle] = useDone(g.id);
  const [openBk, setOpenBk] = useState<Book | null>(null);
  const nbs = useRiwaqPages();
  const [par, setPar] = useState(false);
  const bookFiles = useBookFiles();
  const pct = g.subjects.length ? Math.round((done.filter((n) => g.subjects.some((s) => s.n === n)).length / g.subjects.length) * 100) : 0;
  if (par) {
    return (
      <section className="content-card az-card">
        <Paragraf stage={g.stage} onBack={() => setPar(false)} />
      </section>
    );
  }
  if (openBk && bookFiles.files[openBk.u]) {
    return (
      <section className="content-card az-card">
        <PdfBook src={bookFiles.base + bookFiles.files[openBk.u]} title={openBk.t} onBack={() => setOpenBk(null)} backLabel="← الصف" />
      </section>
    );
  }
  return (
    <section className="content-card az-card">
      <h2 className="section-title">{g.name}</h2>
      <p className="az-sum">
        {g.subjects.length.toLocaleString('ar-EG')} مادة · {books.toLocaleString('ar-EG')} كتابًا رسميًا
        {without > 0 ? ` · ${without.toLocaleString('ar-EG')} بلا كتاب منشور` : ''}
      </p>
      <div className="az-prog" aria-label="تقدمك في الصف">
        <div className="az-bar"><i style={{ width: `${pct}%` }} /></div>
        <span>أنهيت {pct.toLocaleString('ar-EG')}٪ من مواد الصف</span>
      </div>
      {g.note && <p className="az-note">{g.note}</p>}
      <button type="button" className="az-par" onClick={() => setPar(true)}>
        <Ic n="pen" /> براجراف
        <span>جمل جاهزة وطريقة كتابة البراجراف الإنجليزي لمستوى {g.short}</span>
      </button>
      <Subjects g={g} done={done} toggle={toggle} files={bookFiles.files} onOpen={setOpenBk} nbs={nbs} />
      <div className="az-off">
        <b>خطة الدراسة ٢٠٢٦/٢٠٢٧ (ملفات المقررات الرسمية)</b>
        {CURR[g.stage].map((o) => (
          <a key={o.u} href={o.u} target="_blank" rel="noopener noreferrer">
            {o.t}
          </a>
        ))}
      </div>
      <p className="az-note">
        المواد وأسماء الكتب هنا كما تنشرها بوابة قطاع المعاهد الأزهرية لعام ٢٠٢٦/٢٠٢٧. وحيث لا ينشر الأزهر كتابًا للمادة تجد «
        {MISSING}» بدل الرابط، والروابط تفتح الملفات الرسمية.
      </p>
      <Related g={g} />
      <Portal />
      <Official />
    </section>
  );
}

type Panel =
  | { k: 'grade'; g: Grade }
  | { k: 'exam'; s: ExamSubject; unit?: string; note?: string }
  | { k: 'lib'; b: LB };

function Find({ onOpen }: { onOpen: (p: Panel) => void }) {
  const [q, setQ] = useState('');
  const [lib, setLib] = useState<LB[]>([]);
  useEffect(() => {
    fetch('/library/index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setLib)
      .catch(() => setLib([]));
  }, []);
  const t = q.trim();
  const gradeHits = t
    ? GRADES.flatMap((g) =>
        g.subjects.filter((s) => s.n.includes(t) || (s.b || []).some((bk) => bk.t.includes(t))).map((s) => ({ g, s })),
      )
    : [];
  const examHits = t ? EXAMS.filter((e) => e.n.includes(t)) : [];
  const bookletHits = t ? BOOKLET.filter((e) => e.n.includes(t)) : [];
  const libHits = t ? lib.filter((b) => (b.title + ' ' + b.author).includes(t)).slice(0, 12) : [];
  const none = t && !gradeHits.length && !examHits.length && !bookletHits.length && !libHits.length;
  return (
    <div className="az-find">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث في الكتب والنماذج والبوكليت ومكتبة التطبيق…" aria-label="بحث في الرواق" />
      {t && (
        <ul className="az-list">
          {none && <li>لا نتائج</li>}
          {gradeHits.map(({ g, s }) => (
            <li key={g.id + s.n}>
              <button type="button" className="az-hit" onClick={() => onOpen({ k: 'grade', g })}>
                <b>{s.n}</b>
                <span>كتاب الصف — {g.name}</span>
              </button>
            </li>
          ))}
          {examHits.map((s) => (
            <li key={'e' + s.id}>
              <button type="button" className="az-hit" onClick={() => onOpen({ k: 'exam', s })}>
                <b>{s.n}</b>
                <span>نماذج الامتحان — أولى ثانوي</span>
              </button>
            </li>
          ))}
          {bookletHits.map((s) => (
            <li key={'b' + s.id}>
              <button
                type="button"
                className="az-hit"
                onClick={() => onOpen({ k: 'exam', s, unit: 'ملف', note: 'البوكليت التجريبي — الثالث الثانوي، ١٤٤٧هـ / ٢٠٢٦م' })}
              >
                <b>{s.n}</b>
                <span>بوكليت الثالث الثانوي</span>
              </button>
            </li>
          ))}
          {libHits.map((b) => (
            <li key={'l' + b.id}>
              <button type="button" className="az-hit" onClick={() => onOpen({ k: 'lib', b })}>
                <b>{b.title}</b>
                <span>مكتبة التطبيق — {b.author}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const AZ_STYLE = `
        .az-my { margin: 6px 0 8px; display: grid; gap: 6px; }
        .az-my label { display: grid; gap: 6px; font-size: 13px; color: #f7ebc1; }
        .az-my select { padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: #1a1409; color: #f7ebc1; font-family: inherit; font-size: 14px; }
        .az-mybtn { display: grid; gap: 2px; text-align: right; padding: 12px 14px; border-radius: 14px; border: 1px solid rgba(232,194,90,.6); background: rgba(232,194,90,.16); color: #f1d77a; font-family: inherit; font-size: 15px; font-weight: 700; }
        .az-mybtn span { font-size: 12px; font-weight: 400; opacity: .8; }
        .az-plan { margin: 6px 0 8px; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.06); display: grid; gap: 6px; }
        .az-plan b { color: #f1d77a; font-size: 14px; }
        .az-streak { font-size: 12.5px; color: #ffcf8a; }
        .az-pl { display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 13.5px; color: #f7ebc1; }
        .az-pl button { padding: 5px 10px; border-radius: 10px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.12); color: #f1d77a; font-family: inherit; font-size: 12px; }
        .az-chg { justify-self: end; background: none; border: none; color: #d9c48b; font-family: inherit; font-size: 12px; text-decoration: underline; }
        .az-back { margin: 4px 0 8px; padding: 8px 14px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.1); color: #f1d77a; font-family: inherit; font-size: 13px; }
        .az-hit { all: unset; display: grid; gap: 2px; width: 100%; cursor: pointer; }
        .az-hit b { color: #f1d77a; font-size: 14.5px; }
        .az-hit span { font-size: 12.5px; opacity: .85; }
        .az-prog { display: grid; gap: 4px; margin: 4px 0 8px; text-align: center; font-size: 12.5px; color: #f7ebc1; }
        .az-bar { height: 8px; border-radius: 8px; background: rgba(232,194,90,.15); overflow: hidden; }
        .az-bar i { display: block; height: 100%; background: linear-gradient(90deg,#b88a22,#f1d77a); }
        .az-ck { justify-self: start; background: none; border: none; padding: 2px 0; color: #d9c48b; font-family: inherit; font-size: 12.5px; }
        .az-list li.az-done { border-color: rgba(120,200,120,.5); }
        .az-find { margin: 6px 0 10px; }
        .az-find input { width: 100%; box-sizing: border-box; padding: 11px 14px; border-radius: 14px; border: 1px solid rgba(232,194,90,.4); background: #1a1409; color: #f7ebc1; font-family: inherit; font-size: 14px; }
        .az-card .az-sum { text-align: center; opacity: .8; font-size: 13px; margin: 0 0 8px; }
        .az-list { list-style: none; padding: 0; margin: 8px 0; display: grid; gap: 8px; }
        .az-list li { padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); background: rgba(232,194,90,.06); display: grid; gap: 3px; }
        .az-list li b { color: #f1d77a; font-size: 14.5px; }
        .az-list li span { font-size: 12.5px; opacity: .85; }
        .az-list li.az-grp { border: none; background: none; padding: 10px 2px 0; color: #f1d77a; font-size: 13px; font-weight: 700; opacity: .9; border-top: 1px solid rgba(232,194,90,.25); }
        .az-list li.az-grp:first-child { border-top: none; padding-top: 0; }
        .az-h { font-size: 12px; opacity: .7; }
        .az-miss { font-size: 12px; opacity: .75; font-style: normal; color: #d9c48b; }
        .az-note { font-size: 12px; opacity: .7; line-height: 1.8; }
        .az-off { margin-top: 12px; display: grid; gap: 6px; }
        .az-off b { color: #f1d77a; font-size: 14px; }
        .az-off a { padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); color: #f7ebc1; text-decoration: none; font-size: 13px; }
        .az-pdf { margin-top: 2px; font-size: 12.5px; color: #f1d77a; text-decoration: none; }
        .az-open { text-align: right; background: rgba(232,194,90,.1); border: 1px solid rgba(232,194,90,.35); border-radius: 10px; padding: 7px 11px; font-family: inherit; cursor: pointer; }
        .az-rel { text-align: right; padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.07); color: #f7ebc1; font-family: inherit; font-size: 13.5px; }
        .az-rel span { opacity: .7; font-size: 12px; }
        .az-par { display: grid; gap: 3px; text-align: right; margin: 2px 0 10px; padding: 13px 15px; border-radius: 16px; border: 1.5px solid rgba(232,194,90,.7); background: linear-gradient(180deg, rgba(232,194,90,.22), rgba(232,194,90,.08)); color: #f1d77a; font-family: inherit; font-size: 16px; font-weight: 700; cursor: pointer; }
        .az-par span { font-size: 12px; font-weight: 400; opacity: .82; }
        .az-portal { display: block; margin-top: 10px; text-align: center; padding: 11px; border-radius: 14px; border: 1px solid rgba(232,194,90,.55); background: rgba(232,194,90,.15); color: #f1d77a; text-decoration: none; font-size: 14px; }
`;

const NUM5 = ['١', '٢', '٣', '٤', '٥'];

// نماذج الورقة الامتحانية: كل نموذج رابط مباشر إلى ملف البوابة الرسمي
function ExamView({ s, note, unit }: { s: ExamSubject; note?: string; unit?: string }) {
  // «النموذج التجريبي» لنماذج الامتحان، و«ملف» لبوكليت الثانوية — التسمية من القسم لا من ثابت مشترك
  const prefix = unit || 'النموذج التجريبي';
  return (
    <section className="content-card az-card">
      <h2 className="section-title">{s.n}</h2>
      <p className="az-sum">{note || 'نماذج الورقة الامتحانية — الصف الأول الثانوي، الفصل الدراسي الأول'}</p>
      <ul className="az-list">
        {s.m.map((m, i) => (
          <li key={m.u}>
            <b>{prefix} {NUM5[i] || m.n}</b>
            <a className="az-pdf" href={m.u} target="_blank" rel="noopener noreferrer">
              افتح النموذج (PDF) على بوابة الأزهر ↗
            </a>
          </li>
        ))}
      </ul>
      <p className="az-note">الملف منشور على بوابة قطاع المعاهد الأزهرية ويُفتح من عندهم مباشرة.</p>
    </section>
  );
}


// البوكليت التجريبي للثالث الثانوي: القسمان العلمي والأدبي، ولكل مادة ملفاتها
export function AzharBooklet() {
  const note = 'البوكليت التجريبي — الثالث الثانوي، ١٤٤٧هـ / ٢٠٢٦م';
  return (
    <div>
      <SectionGrid
        secs={BOOKLET_GROUPS.map((g) => ({
          id: `bkg-${g.id}`,
          label: g.label,
          icon: g.icon,
          hint: `${BOOKLET.filter((e) => e.g === g.id).length} مواد`,
          render: () => (
            <SectionGrid
              secs={BOOKLET.filter((e) => e.g === g.id).map((s) => ({
                id: `bks-${s.id}`,
                label: s.n,
                icon: <Ic n="file" />,
                hint: `${s.m.length} ملفات`,
                render: () => <ExamView s={s} note={note} unit="ملف" />,
              }))}
            />
          ),
        }))}
      />
      <style>{AZ_STYLE}</style>
    </div>
  );
}

export function AzharExams() {
  return (
    <div>
      <SectionGrid
        secs={EXAM_GROUPS.map((g) => ({
        id: `exg-${g.id}`,
        label: g.label,
        icon: g.icon,
        hint: `${EXAMS.filter((e) => e.g === g.id).length} مواد`,
        render: () => (
          <SectionGrid
            secs={EXAMS.filter((e) => e.g === g.id).map((s) => ({
              id: `exs-${s.id}`,
              label: s.n,
              icon: <Ic n="file" />,
              hint: `${s.m.length} نماذج`,
              render: () => <ExamView s={s} />,
            }))}
          />
        ),
      }))}
    />
    <style>{AZ_STYLE}</style>
    </div>
  );
}

// خطة اليوم: ثلاث مواد من صف الطالب لم يُنهِها بعد، وتتبدّل بتبدّل اليوم
function TodayPlan({ g }: { g: Grade }) {
  const [done, toggle] = useDone(g.id);
  const [days, setDays] = useState<string[]>([]);
  useEffect(() => setDays(lsGet<string[]>('az.days', [])), [done]);
  const left = g.subjects.filter((s) => !done.includes(s.n));
  const dayN = Math.floor(Date.now() / 86400000);
  const pick = left.length ? Array.from({ length: Math.min(3, left.length) }, (_, i) => left[(dayN * 3 + i) % left.length]) : [];
  const uniq = pick.filter((s, i) => pick.indexOf(s) === i);
  const st = streakOf(days);
  return (
    <div className="az-plan">
      <b><Ic n="calendar" /> خطة اليوم</b>
      {st > 0 && <span className="az-streak"><Ic n="flame" /> {st.toLocaleString('ar-EG')} {st === 1 ? 'يوم' : 'أيام'} متتالية</span>}
      {uniq.length === 0 ? (
        <p className="az-note">أنهيت كل مواد {g.name}، بارك الله فيك <Ic n="sparkle" /></p>
      ) : (
        uniq.map((s) => (
          <div key={s.n} className="az-pl">
            <span>{s.n}</span>
            <button type="button" onClick={() => toggle(s.n)}><Ic n="check" /> أنهيتها</button>
          </div>
        ))
      )}
    </div>
  );
}

export function AzharRiwaq() {
  const [my, setMy] = useState<string>('');
  const [panel, setPanel] = useState<Panel | null>(null);
  useEffect(() => setMy(lsGet<string>('az.my', '')), []);
  const pickMy = (id: string) => {
    setMy(id);
    lsSet('az.my', id);
  };
  const mine = GRADES.find((g) => g.id === my);
  if (panel)
    return (
      <div>
        <button type="button" className="az-back" onClick={() => setPanel(null)}>← رجوع</button>
        {panel.k === 'grade' && <GradeView g={panel.g} />}
        {panel.k === 'exam' && <ExamView s={panel.s} unit={panel.unit} note={panel.note} />}
        {panel.k === 'lib' && (
          <BookReader
            dir={`/library/${panel.b.id}/`}
            title={panel.b.title}
            author={panel.b.author}
            sub={panel.b.sub}
            backLabel="← رجوع"
            onBack={() => setPanel(null)}
          />
        )}
        <style>{AZ_STYLE}</style>
      </div>
    );
  return (
    <div>
      <div className="az-my">
        {mine ? (
          <>
            <button type="button" className="az-mybtn" onClick={() => setPanel({ k: 'grade', g: mine })}>
              <Ic n="star" /> صفّي: {mine.name}
              <span>كتبي ومواد صفي وتقدّمي</span>
            </button>
            <button type="button" className="az-chg" onClick={() => pickMy('')}>تغيير الصف</button>
          </>
        ) : (
          <label>
            <span>اختر صفّك ليفتح مباشرة في كل مرة:</span>
            <select value="" onChange={(e) => pickMy(e.target.value)} aria-label="اختر صفك">
              <option value="">— اختر صفّك —</option>
              {STAGES.map((st) => (
                <optgroup key={st.id} label={st.label}>
                  {GRADES.filter((g) => g.stage === st.id).map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
        )}
      </div>
      {mine && <TodayPlan g={mine} />}
      <Find onOpen={setPanel} />
      <SectionGrid
        secs={[...STAGES.map((st) => ({
          id: st.id,
          label: st.label,
          icon: st.icon,
          hint: st.hint,
          render: () => (
            <SectionGrid
              secs={GRADES.filter((g) => g.stage === st.id).map((g, i) => ({
                id: g.id,
                label: g.short,
                icon: NUM[i],
                hint: `${g.subjects.length.toLocaleString('ar-EG')} مادة`,
                render: () => <GradeView g={g} />,
              }))}
            />
          ),
        }))]}
      />
      <style>{AZ_STYLE}</style>
    </div>
  );
}

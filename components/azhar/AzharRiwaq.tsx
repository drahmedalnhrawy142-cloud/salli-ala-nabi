'use client';

import { Fragment, useEffect, useState } from 'react';
import { BookReader } from '@/components/BookReader';
import { SectionGrid } from '@/components/SectionGrid';
import { BOOKLET, BOOKLET_GROUPS, CURR, EXAMS, EXAM_GROUPS, GRADES, MISSING, OFFICIAL, PORTAL, type ExamSubject, type Grade, type Stage } from './data';

const STAGES: { id: Stage; label: string; icon: string; hint: string }[] = [
  { id: 'تمهيدي', label: 'رياض الأطفال', icon: '🧸', hint: 'مستويان' },
  { id: 'ابتدائي', label: 'المرحلة الابتدائية', icon: '🌱', hint: 'ستة صفوف' },
  { id: 'إعدادي', label: 'المرحلة الإعدادية', icon: '📗', hint: 'ثلاثة صفوف' },
  { id: 'ثانوي', label: 'المرحلة الثانوية', icon: '🎓', hint: 'ثلاثة صفوف' },
];
const NUM = ['١', '٢', '٣', '٤', '٥', '٦'];

function Portal() {
  return (
    <a className="az-portal" href={PORTAL} target="_blank" rel="noopener noreferrer">
      📥 تحميل الكتب الرسمية (PDF) من بوابة الأزهر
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
  const ids: string[] = [];
  if (names.includes('التجويد') || names.includes('القرآن')) ids.push('tuhfatatfal', 'jazariyya', 'tamhid');
  if (names.includes('ابن عقيل') || names.includes('النحو')) ids.push('alfiyya', 'awdah', 'sharhqatr', 'sharhshudhur');
  if (names.includes('الشافعي') || names.includes('الإقناع') || names.includes('الاقناع')) ids.push('minhajtalibin');
  if (names.includes('تفسير')) ids.push('usultafsir');
  if (names.includes('الحديث')) ids.push('umdat', 'muqaddima', 'arbacun');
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
          📚 {b.title} <span>— {b.author}</span>
        </button>
      ))}
    </div>
  );
}

function Subjects({ g }: { g: Grade }) {
  let last: string | undefined;
  return (
    <ul className="az-list">
      {g.subjects.map((s, i) => {
        const head = s.g && s.g !== last ? s.g : null;
        last = s.g;
        return (
          <Fragment key={`${s.n}-${i}`}>
            {head && <li className="az-grp">{head}</li>}
            <li>
              <b>{s.n}</b>
              {s.h && <span className="az-h">{s.h}</span>}
              {s.b && s.b.length > 0 ? (
                s.b.map((bk) => (
                  <a key={bk.u} className="az-pdf" href={bk.u} target="_blank" rel="noopener noreferrer">
                    📄 {bk.t === s.n ? 'افتح الكتاب (PDF رسمي)' : bk.t}
                  </a>
                ))
              ) : (
                <span className="az-miss">{MISSING}</span>
              )}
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
  return (
    <section className="content-card az-card">
      <h2 className="section-title">{g.name}</h2>
      <p className="az-sum">
        {g.subjects.length.toLocaleString('ar-EG')} مادة · {books.toLocaleString('ar-EG')} كتابًا رسميًا
        {without > 0 ? ` · ${without.toLocaleString('ar-EG')} بلا كتاب منشور` : ''}
      </p>
      {g.note && <p className="az-note">{g.note}</p>}
      <Subjects g={g} />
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

function Find() {
  const [q, setQ] = useState('');
  const t = q.trim();
  const hits = t
    ? GRADES.flatMap((g) =>
        g.subjects
          .filter((s) => s.n.includes(t) || (s.b || []).some((bk) => bk.t.includes(t)))
          .map((s) => ({ g, s })),
      )
    : [];
  return (
    <div className="az-find">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن مادة أو كتاب في كل الصفوف…" aria-label="بحث في كتب الصفوف" />
      {t && (
        <ul className="az-list">
          {hits.length === 0 && <li>لا نتائج</li>}
          {hits.map(({ g, s }) => (
            <li key={g.id + s.n}>
              <b>{s.n}</b>
              <span>{g.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const AZ_STYLE = `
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
        .az-rel { text-align: right; padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.07); color: #f7ebc1; font-family: inherit; font-size: 13.5px; }
        .az-rel span { opacity: .7; font-size: 12px; }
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
                icon: '📄',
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
              icon: '📄',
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

export function AzharRiwaq() {
  return (
    <div>
      <Find />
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

'use client';

import { useEffect, useState } from 'react';
import { BookReader } from '@/components/BookReader';
import { SectionGrid } from '@/components/SectionGrid';
import { BAC, CURR, GRADES, OFFICIAL, PORTAL, type Grade } from './data';

const STAGES: { id: Grade['stage']; label: string; icon: string; hint: string }[] = [
  { id: 'ابتدائي', label: 'المرحلة الابتدائية', icon: '🌱', hint: 'ست صفوف' },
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
      <p className="az-note">خطط الدراسة هناك منشورة كصور وبعضها لأعوام سابقة، فراجع ما يخص عامك.</p>
    </div>
  );
}


type LB = { id: string; title: string; author: string; sub: string };

// كتب في مكتبة التطبيق قريبة من مواد الصف (ليست نفس الكتاب المقرر)
function relatedIds(g: Grade): string[] {
  const names = g.subjects.map((s) => s.n).join('|');
  const ids: string[] = [];
  if (names.includes('التجويد')) ids.push('tuhfatatfal', 'jazariyya', 'tamhid');
  if (names.includes('ابن عقيل')) ids.push('alfiyya', 'awdah', 'sharhqatr', 'sharhshudhur');
  if (names.includes('الشافعي') || names.includes('الإقناع') || names.includes('الاقناع')) ids.push('minhajtalibin');
  if (names.includes('تفسير')) ids.push('usultafsir');
  if (names.includes('الحديث') && g.stage === 'ثانوي') ids.push('umdat', 'muqaddima', 'arbacun');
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

function GradeView({ g }: { g: Grade }) {
  const books = g.subjects.reduce((n, s) => n + s.b.length, 0);
  return (
    <section className="content-card az-card">
      <h2 className="section-title">{g.name}</h2>
      <p className="az-sum">
        {g.subjects.length.toLocaleString('ar-EG')} مادة · {books.toLocaleString('ar-EG')} كتابًا في البوابة الرسمية
      </p>
      <ul className="az-list">
        {g.subjects.map((s) => (
          <li key={s.n}>
            <b>{s.n}</b>
            <span>{s.b.join(' · ')}</span>
            {s.u && (
              <a className="az-pdf" href={s.u} target="_blank" rel="noopener noreferrer">
                📄 افتح الكتاب (PDF رسمي)
              </a>
            )}
          </li>
        ))}
      </ul>
      {g.stage === 'ثانوي' && (
        <div className="az-ex">
          <h3>نظام البكالوريا الأزهرية ٢٠٢٦/٢٠٢٧</h3>
          <p className="az-note">{BAC.intro}</p>
          {g.id === 's1' &&
            BAC.s1.map(([t, v]) => (
              <p key={t}>
                <b>{t}:</b> {v}
              </p>
            ))}
          <p>{BAC.tracks}</p>
        </div>
      )}
      <div className="az-off">
        <b>خطة الدراسة ٢٠٢٦/٢٠٢٧ (ملفات المقررات الرسمية)</b>
        {CURR[g.stage].map((o) => (
          <a key={o.u} href={o.u} target="_blank" rel="noopener noreferrer">
            {o.t}
          </a>
        ))}
      </div>
      <p className="az-note">
        هذه كتب عام ٢٠٢٦/٢٠٢٧ المنشورة في بوابة قطاع المعاهد الأزهرية، وليست بالضرورة كل مواد الصف (كالعلوم والرياضيات). الروابط تفتح الملفات الرسمية، وقد تتغير من عام لآخر.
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
    ? GRADES.flatMap((g) => g.subjects.filter((s) => s.n.includes(t)).map((s) => ({ g, s })))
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

export function AzharRiwaq() {
  return (
    <div>
      <Find />
      <SectionGrid
        secs={STAGES.map((st) => ({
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
        }))}
      />
      <style>{`
        .az-find { margin: 6px 0 10px; }
        .az-find input { width: 100%; box-sizing: border-box; padding: 11px 14px; border-radius: 14px; border: 1px solid rgba(232,194,90,.4); background: #1a1409; color: #f7ebc1; font-family: inherit; font-size: 14px; }
        .az-card .az-sum { text-align: center; opacity: .8; font-size: 13px; margin: 0 0 8px; }
        .az-list { list-style: none; padding: 0; margin: 8px 0; display: grid; gap: 8px; }
        .az-list li { padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); background: rgba(232,194,90,.06); display: grid; gap: 2px; }
        .az-list li b { color: #f1d77a; font-size: 14.5px; }
        .az-list li span { font-size: 12.5px; opacity: .85; }
        .az-ex h3 { margin: 12px 0 4px; color: #f1d77a; font-size: 15px; }
        .az-ex p { font-size: 13.5px; line-height: 1.9; margin: 4px 0; }
        .az-note { font-size: 12px; opacity: .7; line-height: 1.8; }
        .az-off { margin-top: 12px; display: grid; gap: 6px; }
        .az-off b { color: #f1d77a; font-size: 14px; }
        .az-off a { padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); color: #f7ebc1; text-decoration: none; font-size: 13px; }
        .az-pdf { margin-top: 4px; font-size: 12.5px; color: #f1d77a; text-decoration: none; }
        .az-rel { text-align: right; padding: 9px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.07); color: #f7ebc1; font-family: inherit; font-size: 13.5px; }
        .az-rel span { opacity: .7; font-size: 12px; }
        .az-portal { display: block; margin-top: 10px; text-align: center; padding: 11px; border-radius: 14px; border: 1px solid rgba(232,194,90,.55); background: rgba(232,194,90,.15); color: #f1d77a; text-decoration: none; font-size: 14px; }
      `}</style>
    </div>
  );
}

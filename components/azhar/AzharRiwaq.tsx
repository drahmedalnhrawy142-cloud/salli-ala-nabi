'use client';

import { useState } from 'react';
import { SectionGrid } from '@/components/SectionGrid';
import { GRADES, OFFICIAL, PORTAL, S1_EXAM, S1_NOTE, type Grade } from './data';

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

function GradeView({ g }: { g: Grade }) {
  const books = g.subjects.reduce((n, s) => n + s.b.length, 0);
  return (
    <section className="content-card az-card">
      <h2 className="section-title">{g.name}</h2>
      <p className="az-sum">
        {g.subjects.length.toLocaleString('ar-EG')} مادة · {books.toLocaleString('ar-EG')} كتابًا في القوائم المنشورة
      </p>
      <ul className="az-list">
        {g.subjects.map((s) => (
          <li key={s.n}>
            <b>{s.n}</b>
            <span>{s.b.join(' · ')}</span>
          </li>
        ))}
      </ul>
      {g.id === 's1' && (
        <div className="az-ex">
          <h3>مواد الامتحان</h3>
          <p>{S1_EXAM.join(' · ')}</p>
          <p className="az-note">{S1_NOTE}</p>
        </div>
      )}
      <p className="az-note">
        هذه الكتب المتاحة للتحميل في القوائم المنشورة، وليست بالضرورة كل مواد الصف (كمواد العلوم والرياضيات). المناهج تتغير من عام لآخر، فالمرجع كتبك الرسمية.
      </p>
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
        .az-portal { display: block; margin-top: 10px; text-align: center; padding: 11px; border-radius: 14px; border: 1px solid rgba(232,194,90,.55); background: rgba(232,194,90,.15); color: #f1d77a; text-decoration: none; font-size: 14px; }
      `}</style>
    </div>
  );
}

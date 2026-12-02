'use client';

import { useState } from 'react';
import { BookReader } from '@/components/BookReader';

/**
 * كتب أهل السنة في الأسماء والصفات، تُقرأ كاملةً من المكتبة بنصّ مؤلفيها بلا تعديل.
 * (النصوص من المكتبة الشاملة عبر OpenITI، والبيانات نفسها في public/library.)
 */
const BOOKS = [
  { id: 'wasitiyya', title: 'العقيدة الواسطية', author: 'ابن تيمية (ت ٧٢٨هـ)', sub: 'أصول الإيمان بالله وصفاته وبالقدر واليوم الآخر ومنهج أهل السنة' },
  { id: 'tadmuriyya', title: 'الرسالة التدمرية', author: 'ابن تيمية (ت ٧٢٨هـ)', sub: 'تحقيق الإثبات للأسماء والصفات وحقيقة التوحيد والقدر' },
  { id: 'lumca', title: 'لمعة الاعتقاد', author: 'ابن قدامة المقدسي (ت ٦٢٠هـ)', sub: 'عقيدة السلف بإيجاز' },
  { id: 'tahawiyya', title: 'متن العقيدة الطحاوية', author: 'أبو جعفر الطحاوي (ت ٣٢١هـ)', sub: 'عقيدة أهل السنة والجماعة بإيجاز' },
];

export function AsmaSifatBooks() {
  const [bk, setBk] = useState<(typeof BOOKS)[number] | null>(null);
  if (bk)
    return (
      <BookReader
        key={bk.id}
        dir={`/library/${bk.id}/`}
        title={bk.title}
        author={bk.author}
        sub={bk.sub}
        backLabel="← الكتب"
        onBack={() => setBk(null)}
      />
    );
  return (
    <section className="content-card asb">
      <h2 className="section-title">قواعد الأسماء والصفات</h2>
      <p className="asb-p">كتب أئمة أهل السنة في الأسماء والصفات، تقرؤها كاملةً بنصّ مؤلفيها.</p>
      <div className="asb-l">
        {BOOKS.map((b) => (
          <button key={b.id} type="button" onClick={() => setBk(b)}>
            <b>{b.title}</b>
            <span>{b.author}</span>
            <small>{b.sub}</small>
          </button>
        ))}
      </div>
      <style>{`
        .asb-p { text-align: center; line-height: 1.9; color: #fff1c4; margin: 4px 0 12px; font-family: var(--font-ruqaa), serif; }
        .asb-l { display: grid; gap: 10px; }
        .asb-l button { display: flex; flex-direction: column; gap: 4px; align-items: flex-start; text-align: right; padding: 14px 16px; border-radius: 16px; cursor: pointer; border: 1.5px solid #c9a032; color: #f3d77a; background: radial-gradient(120% 90% at 50% 0%, rgba(150,38,58,.5), transparent 70%), rgba(20,6,10,.9); font-family: inherit; }
        .asb-l b { font-family: var(--font-kufi), sans-serif; font-size: 1.1rem; }
        .asb-l span { color: #fff1c4; font-size: .9rem; opacity: .85; }
        .asb-l small { color: #fff1c4; opacity: .65; line-height: 1.7; }
      `}</style>
    </section>
  );
}

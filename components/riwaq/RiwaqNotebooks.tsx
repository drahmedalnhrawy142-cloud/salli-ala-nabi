'use client';

import { useEffect, useMemo, useState } from 'react';

/**
 * كراسات الرواق المشروحة: صفحات HTML مستقلة (ستايل الكراسة) في public/riwaq/.
 * الفهرس في /riwaq/index.json — لإضافة صفحة جديدة: نزّل الملف في public/riwaq/<book>/<id>.html
 * وضيف سطر في الفهرس. مفيش أي تعديل على الكود مطلوب.
 * الصفحات بتتفتح في تاب جديد، والـservice worker بيخزّنها فبتشتغل أوفلاين بعد أول فتح.
 */
type Page = { o: number; id: string; t: string; p?: string; n?: number; f: string; done?: string };
type Unit = { id: string; name: string; pages: Page[] };
type Book = { id: string; grade?: string; title: string; sub?: string; total?: number; units: Unit[] };

const INK = '#fff1c4';
const GOLD = '#e8c25a';
const MINT = '#7fe0c0';
const toAr = (n: number) => String(n).replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]);

export function RiwaqNotebooks() {
  const [books, setBooks] = useState<Book[] | null>(null);
  const [err, setErr] = useState(false);

  useEffect(() => {
    fetch('/riwaq/index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('index'))))
      .then((d: { books?: Book[] }) => setBooks(d.books || []))
      .catch(() => setErr(true));
  }, []);

  const total = useMemo(
    () => (books || []).reduce((a, b) => a + b.units.reduce((x, u) => x + u.pages.length, 0), 0),
    [books],
  );
  const planned = useMemo(() => (books || []).reduce((a, b) => a + (b.total || 0), 0), [books]);
  // تجميع الكتب تحت الصف مع الحفاظ على ترتيب ظهورها في الفهرس
  const grades = useMemo(() => {
    const out: { grade: string; books: Book[] }[] = [];
    for (const b of books || []) {
      const g = b.grade || '';
      const hit = out.find((x) => x.grade === g);
      if (hit) hit.books.push(b);
      else out.push({ grade: g, books: [b] });
    }
    return out;
  }, [books]);

  if (err) return <p style={{ textAlign: 'center', color: '#ffd9a0', fontSize: 13 }}>تعذّر تحميل الكراسات.</p>;
  if (!books) return <p style={{ textAlign: 'center', opacity: 0.7, fontSize: 13 }}>جارٍ التحميل…</p>;
  if (!total) return <p style={{ textAlign: 'center', opacity: 0.7, fontSize: 13 }}>مفيش كراسات منشورة لسه.</p>;

  return (
    <div>
      <p style={{ fontSize: 12.5, lineHeight: 1.9, opacity: 0.82, margin: '0 0 14px' }}>
        الكراسة المشروحة: النص الأصلي زي ما هو، وتحته الشرح بالمصري، بنفس ترتيب الكتاب. كل صفحة تفتح لوحدها في تاب جديد، وبتشتغل من غير نت بعد أول فتح.
      </p>
      {grades.map((g) => (
        <div key={g.grade || '_'} style={{ marginBottom: 20 }}>
          {g.grade && (
            <div style={{ fontSize: 12, letterSpacing: 0.3, color: 'rgba(255,241,196,.62)', margin: '0 0 10px', paddingBottom: 6, borderBottom: '1px solid rgba(232,194,90,.22)' }}>
              {g.grade}
            </div>
          )}
          {g.books.map((b) => (
            <div key={b.id} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, margin: '0 0 8px' }}>
                <b style={{ fontSize: 15.5, color: GOLD, fontWeight: 600 }}>{b.title}</b>
                {b.sub && <small style={{ fontSize: 11.5, color: MINT, opacity: 0.85 }}>{b.sub}</small>}
              </div>
              {b.units.map((u) => (
                <div key={u.id} style={{ marginBottom: 10 }}>
                  <div style={{ fontSize: 12.5, color: MINT, margin: '0 0 6px', opacity: 0.95 }}>{u.name}</div>
                  {[...u.pages].sort((x, y) => x.o - y.o).map((p) => (
                    <a
                      key={p.id}
                      href={'/riwaq/' + p.f}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'flex', gap: 10, alignItems: 'center', padding: '12px 14px', marginBottom: 8,
                        borderRadius: 14, border: '1px solid rgba(232,194,90,.35)', background: 'rgba(42,9,21,.82)',
                        color: INK, textDecoration: 'none', fontFamily: 'inherit',
                      }}
                    >
                      <span style={{ minWidth: 34, height: 34, borderRadius: 10, display: 'grid', placeItems: 'center', background: 'rgba(232,194,90,.16)', color: GOLD, fontSize: 13 }}>
                        {p.id}
                      </span>
                      <span style={{ flex: 1 }}>
                        <b style={{ display: 'block', fontSize: 14.5, fontWeight: 500 }}>{p.t}</b>
                        <small style={{ color: MINT, fontSize: 11.5 }}>
                          {p.p ? p.p : ''}
                          {p.n ? (p.p ? ' · ' : '') + toAr(p.n) + ' موضوعًا' : ''}
                          {p.done ? ' · ' + p.done : ''}
                        </small>
                      </span>
                      <span style={{ color: GOLD, fontSize: 13 }}>↗</span>
                    </a>
                  ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
      <p style={{ fontSize: 11, opacity: 0.55, textAlign: 'center', margin: '6px 0 0' }}>
        {planned ? toAr(total) + ' من ' + toAr(planned) + ' صفحة' : toAr(total) + ' صفحة'} منشورة · بتزيد أول ما كل صفحة تخلص
      </p>
    </div>
  );
}

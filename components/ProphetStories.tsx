'use client';

import { useState } from 'react';
import { BookReader } from '@/components/BookReader';

/** قصص الأنبياء لابن كثير (ت ٧٧٤هـ) كاملًا من المكتبة بنصه الحرفي. كتاب تراثي فيه روايات ضعيفة وإسرائيليات. */
export function ProphetStories() {
  const [open, setOpen] = useState(false);
  if (open)
    return (
      <BookReader
        key="qisas"
        dir="/library/qisas/"
        title="قصص الأنبياء"
        author="ابن كثير (ت ٧٧٤هـ)"
        sub="من آدم إلى عيسى عليهم السلام"
        backLabel="← رجوع"
        onBack={() => setOpen(false)}
      />
    );
  return (
    <section className="content-card" style={{ textAlign: 'center' }}>
      <h2 className="section-title">قصص الأنبياء</h2>
      <p style={{ lineHeight: 1.9 }}>قصص الأنبياء عليهم السلام من آدم إلى عيسى، كما جمعها الحافظ ابن كثير من القرآن والسنة وأقوال السلف، تقرؤها كاملةً بنصّه.</p>
      <p style={{ lineHeight: 1.9, fontSize: '.88rem', opacity: 0.8 }}>
        تراثي: فيه روايات ضعيفة وإسرائيليات، للاطلاع. والعمدة في أخبار الأنبياء على ما في القرآن وما صحّ في السنة؛ فميّز بين ما يورده المؤلف من الصحيح وما ينبّه على ضعفه.
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ marginTop: 8, padding: '12px 30px', borderRadius: 999, border: '1.5px solid #ffe08a', background: 'linear-gradient(180deg,#a3243d,#5e1021)', color: '#ffe9a8', fontWeight: 800, cursor: 'pointer' }}
      >
        اقرأ الكتاب
      </button>
    </section>
  );
}

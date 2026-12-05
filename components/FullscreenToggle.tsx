'use client';

import { useEffect, useState } from 'react';
import { fsActive, fsEnter, fsExit, fsOn, fsSet, fsSupported } from '@/components/fullscreen';

export function FullscreenToggle() {
  const [on, setOn] = useState(false);
  const [ok, setOk] = useState(true);
  useEffect(() => { setOn(fsOn()); setOk(fsSupported()); }, []);
  function toggle() {
    const v = !on;
    setOn(v); fsSet(v);
    if (v) fsEnter(); else if (fsActive()) fsExit();
  }
  return (
    <section className="content-card" style={{ textAlign: 'center' }}>
      <h2 className="section-title">ملء الشاشة</h2>
      <p style={{ lineHeight: 1.9 }}>
        {ok
          ? 'يخفي شريط المتصفح وأزرار النظام ليملأ الموقع الشاشة كلها. يُفعَّل بأول لمسة كلما فتحت الصفحة.'
          : 'متصفحك لا يدعم ملء الشاشة. أضِف الموقع إلى الشاشة الرئيسية من قائمة المتصفح ليفتح كتطبيق بملء الشاشة.'}
      </p>
      {ok && (
        <button
          type="button"
          onClick={toggle}
          style={{ marginTop: 8, padding: '12px 30px', borderRadius: 999, border: '1.5px solid #ffe08a', background: on ? 'linear-gradient(180deg,#a3243d,#5e1021)' : 'rgba(20,6,10,.9)', color: '#ffe9a8', fontWeight: 800, cursor: 'pointer' }}
        >
          {on ? 'ملء الشاشة مفعّل — اضغط للإيقاف' : 'تفعيل ملء الشاشة'}
        </button>
      )}
    </section>
  );
}

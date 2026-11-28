'use client';

import { useEffect, useState } from 'react';

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'];
const CELL = 46;

function Wheel({ pos }: { pos: number }) {
  const target = pos > 0 && pos % 10 === 0 ? 10 : pos % 10;
  const [st, setSt] = useState({ i: 0, tr: false });
  useEffect(() => {
    setSt({ i: target, tr: true });
    if (target === 10) {
      const t = setTimeout(() => setSt({ i: 0, tr: false }), 700);
      return () => clearTimeout(t);
    }
  }, [target]);
  return (
    <div className="od-wh">
      <div className="od-col" style={{ transform: `translateY(${-st.i * CELL}px)`, transition: st.tr ? 'transform .6s cubic-bezier(.3,1.3,.5,1)' : 'none' }}>
        {AR.map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <i className="od-sh" />
    </div>
  );
}

/** لوحة نحاسية بعجلات أرقام ميكانيكية (عدّاد المسافات): ترتفع الأرقام عجلةً عجلة عند تغيّر القيمة. */
export function Odometer({ value, label, min = 4, note }: { value: number; label: string; min?: number; note?: string }) {
  const v = Math.max(0, Math.floor(value || 0));
  const n = Math.max(min, String(v).length);
  const wheels = Array.from({ length: n }, (_, k) => Math.floor(v / Math.pow(10, n - 1 - k)));
  return (
    <div className="od" role="img" aria-label={`${label}: ${v.toLocaleString('ar-EG')}`}>
      <i className="od-sc l" /><i className="od-sc r" />
      <div className="od-win">{wheels.map((p, i) => <Wheel key={i} pos={p} />)}</div>
      <div className="od-lb">{label}{note ? <small>{note}</small> : null}</div>
      <style>{`
        .od { position: relative; padding: 12px 18px 10px; border-radius: 14px; background: linear-gradient(135deg,#f3dc92 0%,#c99a2e 28%,#fff0b8 48%,#a97c1c 72%,#e8c25a 100%); box-shadow: 0 6px 12px rgba(0,0,0,.65), inset 0 1px 0 rgba(255,255,255,.7), inset 0 -2px 3px rgba(0,0,0,.4); border: 1px solid #6a4a10; }
        .od-sc { position: absolute; top: 50%; width: 8px; height: 8px; margin-top: -14px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff3c0, #8a6414); box-shadow: 0 1px 1px rgba(0,0,0,.6); }
        .od-sc::after { content: ''; position: absolute; left: 1px; right: 1px; top: 3.4px; height: 1.2px; background: #3a2606; transform: rotate(-30deg); }
        .od-sc.l { left: 5px; } .od-sc.r { right: 5px; }
        .od-win { display: flex; direction: ltr; justify-content: center; gap: 2px; padding: 4px; border-radius: 8px; background: #050505; box-shadow: inset 0 2px 6px #000, 0 1px 0 rgba(255,255,255,.5); }
        .od-wh { position: relative; width: 30px; height: 46px; overflow: hidden; border-radius: 3px; background: linear-gradient(90deg,#141414,#262626 50%,#141414); }
        .od-col { display: flex; flex-direction: column; will-change: transform; }
        .od-col span { flex: none; height: 46px; line-height: 46px; text-align: center; font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 30px; color: #f6f1e0; }
        .od-sh { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(0,0,0,.8), transparent 30%, transparent 70%, rgba(0,0,0,.8)); }
        .od-lb { margin-top: 7px; text-align: center; font-family: var(--font-ruqaa), serif; font-size: 16px; color: #3a2606; text-shadow: 0 1px 0 rgba(255,240,180,.65); line-height: 1.3; }
        .od-lb small { display: block; font-family: var(--font-kufi), sans-serif; font-size: 10.5px; opacity: .8; }
      `}</style>
    </div>
  );
}

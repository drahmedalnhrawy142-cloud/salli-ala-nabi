'use client';

import { useEffect, useState } from 'react';

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'];
const CELL = 50;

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

const CORNER = 'M2 2 H20 M2 2 V20 M7 7 C7 15 11 19 19 19 M7 7 C15 7 19 11 19 19 M2 12 C6 12 12 6 12 2';

function Corner({ cls }: { cls: string }) {
  return (
    <svg className={`rl-cn ${cls}`} viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d={CORNER} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="4.5" cy="4.5" r="1.7" fill="currentColor" />
    </svg>
  );
}

/** لوحة ملكية كلاسيكية: مخمل عنّابي بإطار ذهبي مزدوج وزخارف الزوايا وتاج، وعجلات أرقام ذهبية محفورة. */
export function Odometer({ value, label, min = 4, note }: { value: number; label: string; min?: number; note?: string }) {
  const v = Math.max(0, Math.floor(value || 0));
  const n = Math.max(min, String(v).length);
  const wheels = Array.from({ length: n }, (_, k) => Math.floor(v / Math.pow(10, n - 1 - k)));
  return (
    <div className="rl" role="img" aria-label={`${label}: ${v.toLocaleString('ar-EG')}`}>
      <Corner cls="tl" /><Corner cls="tr" /><Corner cls="bl" /><Corner cls="br" />
      <svg className="rl-crown" viewBox="0 0 60 26" width="54" height="24" aria-hidden="true">
        <path d="M6 22 L9 8 L19 15 L30 3 L41 15 L51 8 L54 22 Z" fill="url(#rlg)" stroke="#6b4a0c" strokeWidth=".8" strokeLinejoin="round" />
        <rect x="6" y="22" width="48" height="3" rx="1.2" fill="#d9ae3c" stroke="#6b4a0c" strokeWidth=".6" />
        <circle cx="30" cy="3" r="2" fill="#fff0b8" /><circle cx="9" cy="8" r="1.6" fill="#fff0b8" /><circle cx="51" cy="8" r="1.6" fill="#fff0b8" />
        <defs><linearGradient id="rlg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0b8" /><stop offset=".55" stopColor="#d9ae3c" /><stop offset="1" stopColor="#9a6f12" /></linearGradient></defs>
      </svg>
      <div className="rl-lb"><i /><span>{label}</span><i /></div>
      <div className="rl-win">{wheels.map((p, i) => <Wheel key={i} pos={p} />)}</div>
      {note ? <div className="rl-note">{note}</div> : null}
      <style>{`
        .rl { position: relative; padding: 10px 16px 16px; border-radius: 18px; text-align: center; color: #e8c25a;
          background: radial-gradient(120% 140% at 50% 0%, #7a1a2c 0%, #4a0c1a 55%, #2a0610 100%);
          border: 2px solid #d9ae3c;
          box-shadow: 0 0 0 3px #2a0610, 0 0 0 4px rgba(217,174,60,.6), 0 10px 22px rgba(0,0,0,.55), inset 0 0 26px rgba(0,0,0,.55), inset 0 0 0 5px #4a0c1a, inset 0 0 0 6px rgba(232,194,90,.55); }
        .rl::before { content: ''; position: absolute; inset: 0; border-radius: 16px; pointer-events: none; opacity: .5;
          background: repeating-linear-gradient(45deg, rgba(255,255,255,.035) 0 2px, transparent 2px 5px), repeating-linear-gradient(-45deg, rgba(0,0,0,.12) 0 2px, transparent 2px 5px); }
        .rl-cn { position: absolute; color: #e8c25a; }
        .rl-cn.tl { top: 8px; left: 8px; } .rl-cn.tr { top: 8px; right: 8px; transform: scaleX(-1); }
        .rl-cn.bl { bottom: 8px; left: 8px; transform: scaleY(-1); } .rl-cn.br { bottom: 8px; right: 8px; transform: scale(-1,-1); }
        .rl-crown { display: block; margin: 0 auto; filter: drop-shadow(0 1px 1px rgba(0,0,0,.6)); }
        .rl-lb { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 2px 22px 10px; font-family: var(--font-ruqaa), serif; font-size: 17px; line-height: 1.7; color: #f6e49c; text-shadow: 0 1px 2px rgba(0,0,0,.8); }
        .rl-lb i { flex: 1; height: 8px; background: linear-gradient(90deg, transparent, #d9ae3c); clip-path: polygon(0 50%, 100% 0, 100% 100%); opacity: .85; }
        .rl-lb i:last-child { transform: scaleX(-1); }
        .rl-win { position: relative; display: flex; direction: ltr; justify-content: center; gap: 5px; padding: 8px; border-radius: 12px; background: linear-gradient(180deg,#e8c25a,#9a6f12 50%,#d9ae3c); box-shadow: inset 0 1px 0 #fff0b8, 0 2px 6px rgba(0,0,0,.6); }
        .od-wh { position: relative; width: 31px; height: 50px; overflow: hidden; border-radius: 15px 15px 4px 4px; background: linear-gradient(90deg,#0b1020,#1b2440 50%,#0b1020); box-shadow: inset 0 0 0 1px #6b4a0c, inset 0 3px 8px rgba(0,0,0,.9); }
        .od-col { display: flex; flex-direction: column; will-change: transform; }
        .od-col span { flex: none; height: 50px; line-height: 52px; text-align: center; font-family: var(--font-amiri), var(--font-ruqaa), serif; font-weight: 700; font-size: 32px; color: #f0cf6a; text-shadow: 0 1px 0 #6b4a0c, 0 -1px 0 rgba(255,240,184,.35), 0 0 6px rgba(232,194,90,.35); }
        .od-sh { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(0,0,0,.85), transparent 32%, transparent 68%, rgba(0,0,0,.85)); }
        .rl-note { margin-top: 8px; font-family: var(--font-kufi), sans-serif; font-size: 11px; color: #e8c25a; opacity: .85; }
      `}</style>
    </div>
  );
}

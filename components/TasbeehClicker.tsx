'use client';

import { useEffect, useId, useState } from 'react';

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '٠'];
const CELL = 60;

/** عجلة أرقام ميكانيكية: تدور للأمام دائمًا، وعند العودة من ٩ إلى ٠ تقفز بصمت دون دوران عكسي */
function Wheel({ pos }: { pos: number }) {
  const target = pos > 0 && pos % 10 === 0 ? 10 : pos % 10;
  const [st, setSt] = useState({ i: target, tr: false });
  useEffect(() => {
    setSt({ i: target, tr: true });
    if (target === 10) {
      const t = setTimeout(() => setSt({ i: 0, tr: false }), 300);
      return () => clearTimeout(t);
    }
  }, [target]);
  return (
    <div className="tk-wh">
      <div className="tk-col" style={{ transform: `translateY(${-st.i * CELL}px)`, transition: st.tr ? 'transform .26s cubic-bezier(.4,1.4,.5,1)' : 'none' }}>
        {AR.map((d, i) => <span key={i}>{d}</span>)}
      </div>
    </div>
  );
}

/**
 * عدّاد يدوي معدني كالذي يُمسك بالإصبع: جسم من الكروم المصقول، نافذة بأربع عجلات أرقام تدور،
 * لوحة محفورة باسم الذكر، حلقة للإصبع، وزرّ مقبّب يغوص عند الضغط.
 */
export function TallyCounter({ c, name, of, onTap }: { c: number; name: string; of: string; onTap: () => void }) {
  const uid = useId().replace(/:/g, '');
  const [down, setDown] = useState(false);
  const wheels = [Math.floor(c / 1000), Math.floor(c / 100), Math.floor(c / 10), c];
  return (
    <div className="tk" aria-label={`${name}: ${c}`}>
      <svg viewBox="0 0 300 340" width="100%" aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={'m' + uid} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#8c8e94" /><stop offset=".18" stopColor="#e9eaee" /><stop offset=".42" stopColor="#b3b5bb" /><stop offset=".62" stopColor="#f4f5f8" /><stop offset=".85" stopColor="#9a9ca2" /><stop offset="1" stopColor="#6e7076" />
          </linearGradient>
          <linearGradient id={'e' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".7" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".35" /></linearGradient>
          <radialGradient id={'d' + uid} cx="38%" cy="30%" r="80%">
            <stop offset="0" stopColor="#ffe9a8" /><stop offset=".35" stopColor="#d9a53a" /><stop offset=".8" stopColor="#7a4f10" /><stop offset="1" stopColor="#3a2206" />
          </radialGradient>
          <radialGradient id={'dp' + uid} cx="38%" cy="30%" r="80%">
            <stop offset="0" stopColor="#e8c878" /><stop offset=".4" stopColor="#b8862a" /><stop offset=".85" stopColor="#5a3a0c" /><stop offset="1" stopColor="#2a1804" />
          </radialGradient>
          <linearGradient id={'rb' + uid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f2f2f5" /><stop offset=".5" stopColor="#8a8c92" /><stop offset="1" stopColor="#d8d9de" /></linearGradient>
          <filter id={'bl' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6" /></filter>
          <linearGradient id={'pl' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1a1208" /><stop offset="1" stopColor="#0b0804" /></linearGradient>
        </defs>
        <rect width="300" height="340" rx="22" fill="#0e0a06" />
        {/* ظلّ على السطح */}
        <ellipse cx="140" cy="322" rx="112" ry="9" fill="#000" opacity=".75" filter={`url(#bl${uid})`} />
        {/* حلقة الإصبع */}
        <circle cx="258" cy="150" r="27" fill="none" stroke={`url(#rb${uid})`} strokeWidth="10" />
        <circle cx="258" cy="150" r="27" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="1.2" transform="translate(0 4)" />
        {/* الجسم */}
        <rect x="26" y="14" width="212" height="300" rx="36" fill="#000" opacity=".5" transform="translate(5 7)" />
        <rect x="26" y="14" width="212" height="300" rx="36" fill={`url(#m${uid})`} />
        <rect x="26" y="14" width="212" height="300" rx="36" fill={`url(#e${uid})`} />
        <rect x="31" y="19" width="202" height="290" rx="32" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="1.2" />
        {[[48, 34], [216, 34], [48, 296], [216, 296]].map((p, i) => (
          <g key={i}><circle cx={p[0]} cy={p[1]} r="5" fill="#707278" /><circle cx={p[0]} cy={p[1]} r="5" fill="none" stroke="#fff" strokeOpacity=".5" /><path d={`M${p[0] - 3} ${p[1] - 1} l6 2`} stroke="#2a2b2e" strokeWidth="1.2" /></g>
        ))}
        {/* النافذة */}
        <rect x="46" y="44" width="172" height="76" rx="12" fill="#000" opacity=".35" transform="translate(0 2)" />
        <rect x="46" y="44" width="172" height="76" rx="12" fill="#2a2b2f" />
        <rect x="52" y="52" width="160" height="60" rx="8" fill="#050505" />
        <foreignObject x="52" y="52" width="160" height="60">
          <div className="tk-win">
            {wheels.map((p, i) => <Wheel key={i} pos={p} />)}
            <i className="tk-sh" />
          </div>
        </foreignObject>
        <rect x="52" y="52" width="160" height="60" rx="8" fill="none" stroke="#000" strokeOpacity=".8" strokeWidth="2" />
        <path d="M58 56 H206" stroke="#fff" strokeOpacity=".16" strokeWidth="1.6" />
        {/* لوحة الاسم المحفورة */}
        <rect x="46" y="132" width="172" height="44" rx="9" fill={`url(#pl${uid})`} stroke="#c99a2e" strokeOpacity=".7" />
        <foreignObject x="46" y="132" width="172" height="44">
          <div className="tk-plate"><b>{name}</b><small>{of}</small></div>
        </foreignObject>
        {/* الزر المقبّب */}
        <circle cx="132" cy="246" r="58" fill="#000" opacity=".45" transform={`translate(2 ${down ? 2 : 5})`} />
        <circle cx="132" cy="246" r="58" fill={`url(#rb${uid})`} />
        <circle cx="132" cy="246" r="52" fill="#1a1208" />
        {Array.from({ length: 36 }, (_, i) => {
          const a = (i * 10 * Math.PI) / 180;
          return <line key={i} x1={132 + 52 * Math.cos(a)} y1={246 + 52 * Math.sin(a)} x2={132 + 57 * Math.cos(a)} y2={246 + 57 * Math.sin(a)} stroke="#444" strokeWidth="1.6" />;
        })}
        <g style={{ transform: `translateY(${down ? 3 : 0}px)`, transition: 'transform .07s' }}>
          <circle cx="132" cy="246" r="46" fill={`url(#${down ? 'dp' : 'd'}${uid})`} />
          <ellipse cx="116" cy="224" rx="22" ry="11" fill="#fff" opacity={down ? 0.22 : 0.5} transform="rotate(-28 116 224)" />
          <circle cx="132" cy="246" r="46" fill="none" stroke="#fff" strokeOpacity=".3" />
          <text x="132" y="256" textAnchor="middle" fontSize="28" fill="#4a2c06" opacity=".8" style={{ fontFamily: 'var(--font-ruqaa), serif' }}>ذكر</text>
        </g>
      </svg>
      <button
        type="button"
        className="tk-hit"
        aria-label={`${name}: ${c}`}
        onPointerDown={() => setDown(true)}
        onPointerUp={() => setDown(false)}
        onPointerLeave={() => setDown(false)}
        onPointerCancel={() => setDown(false)}
        onClick={onTap}
      />
      <style>{`
        .tk { position: relative; width: 300px; max-width: 100%; margin: 8px auto 0; user-select: none; }
        .tk-hit { position: absolute; left: 14%; top: 58%; width: 60%; height: 34%; border-radius: 50%; background: transparent; border: 0; touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; }
        .tk-win { position: relative; display: flex; width: 160px; height: 60px; overflow: hidden; border-radius: 8px; background: #0a0a0a; direction: ltr; }
        .tk-wh { position: relative; flex: 1; height: 60px; overflow: hidden; border-inline-end: 1px solid #000; background: linear-gradient(90deg,#161616,#222 50%,#161616); }
        .tk-col { display: flex; flex-direction: column; will-change: transform; }
        .tk-col span { flex: none; height: 60px; line-height: 60px; text-align: center; font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 38px; color: #f6f1e0; text-shadow: 0 1px 0 #000; }
        .tk-sh { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(0,0,0,.85), transparent 28%, transparent 72%, rgba(0,0,0,.85)); }
        .tk-plate { width: 172px; height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.25; text-align: center; }
        .tk-plate b { font-family: var(--font-ruqaa), serif; font-weight: 400; font-size: 17px; color: #f1d77a; text-shadow: 0 1px 0 #000, 0 -1px 0 rgba(255,255,255,.2); max-width: 160px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
        .tk-plate small { font-family: var(--font-kufi), sans-serif; font-size: 10.5px; color: #cdb878; opacity: .85; }
      `}</style>
    </div>
  );
}

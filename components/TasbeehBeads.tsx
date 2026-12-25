'use client';

import { memo, useEffect, useId, useRef, useState } from 'react';

export type BeadStyle =
  | 'amber' | 'ebony' | 'pearl' | 'turq'
  | 'lapis' | 'kuka' | 'jade' | 'oltu' | 'silver' | 'light';
export type BeadStyleDef = {
  id: BeadStyle; label: string; hi: string; mid: string; lo: string; rim: string;
  /** عدد أشكال العروق المرسومة على الحبّة (٠ = بلا عروق) */
  veins?: number;
  /** لون العروق */
  veinColor?: string;
  /** حبّة مضيئة من جوّها (مرحلة النور) */
  glow?: boolean;
  /** خامة خاصة بلعبة السبحة: ما تظهرش في شرائح السبحة العادية */
  game?: boolean;
};
export const BEAD_STYLES: BeadStyleDef[] = [
  { id: 'amber', label: 'عنبر', hi: '#ffe9a8', mid: '#d4891c', lo: '#5a2f05', rim: '#ffcf6a' },
  { id: 'ebony', label: 'أبنوس', hi: '#7a7a7a', mid: '#242424', lo: '#030303', rim: '#555555' },
  { id: 'pearl', label: 'لؤلؤ', hi: '#ffffff', mid: '#e8dfd0', lo: '#a39682', rim: '#f6dbe4' },
  { id: 'turq', label: 'فيروز', hi: '#c6fff3', mid: '#1fb5a0', lo: '#06463e', rim: '#7ff0da', veins: 3 },
  // خامات «سبحة النور» بترتيب مراحلها
  { id: 'lapis', label: 'لازورد', hi: '#b9d4ff', mid: '#1f43a8', lo: '#060d24', rim: '#e6c463', veins: 3, veinColor: '#f0d074', game: true },
  { id: 'kuka', label: 'خشب الكوكا', hi: '#e6c69a', mid: '#8a5a2b', lo: '#241305', rim: '#c79a5e', veins: 2, veinColor: '#3a1f0c', game: true },
  { id: 'jade', label: 'يشم', hi: '#d8ffee', mid: '#2f9c6a', lo: '#04160f', rim: '#9ff0c8', veins: 3, veinColor: '#0d4a33', game: true },
  { id: 'oltu', label: 'حجر الأولتو', hi: '#9a9aa2', mid: '#2b2b31', lo: '#000000', rim: '#6a6a70', veins: 2, veinColor: '#8a8a92', game: true },
  { id: 'silver', label: 'فضة', hi: '#ffffff', mid: '#c9d2da', lo: '#5b666f', rim: '#eaf2f8', game: true },
  { id: 'light', label: 'نور', hi: '#ffffff', mid: '#ffe9a0', lo: '#e8a91e', rim: '#fff6cf', glow: true, game: true },
];

const CX = 150;
const CY = 138;
const R = 100;
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** حبّة واحدة: ظلّ تلامس، جسم كروي بتدرّج، ضوء منعكس من الأسفل، لمعة، وعروق/دوّامات حسب الخامة */
const Bead = memo(function Bead({ x, y, r, uid, lit, style, k }: { x: number; y: number; r: number; uid: string; lit: boolean; style: BeadStyle; k: number }) {
  const rr = r * (0.97 + ((k * 7) % 5) * 0.015);
  const def = BEAD_STYLES.find((s) => s.id === style) || BEAD_STYLES[0];
  const nv = def.veins || 0;
  const vein = nv ? k % nv : -1;
  const vc = def.veinColor || '#0a3a33';
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
      <ellipse cx={rr * 0.22} cy={rr * 0.34} rx={rr * 1.04} ry={rr * 1.0} fill="#000" opacity=".5" />
      {def.glow && <circle r={rr * 1.9} fill={`url(#gl${uid})`} opacity=".85" />}
      {lit && <circle r={rr * 1.22} fill={`url(#gl${uid})`} />}
      <circle r={rr} fill={`url(#b${style}${uid})`} />
      {vein === 0 && <path d={`M${-rr * 0.7} ${-rr * 0.1} q${rr * 0.5} ${-rr * 0.5} ${rr * 1.1} ${rr * 0.2}`} stroke={vc} strokeWidth=".9" fill="none" opacity=".55" />}
      {vein === 1 && <path d={`M${-rr * 0.2} ${-rr * 0.8} q${rr * 0.4} ${rr * 0.7} ${-rr * 0.1} ${rr * 1.5}`} stroke={vc} strokeWidth=".9" fill="none" opacity=".5" />}
      {vein === 2 && <path d={`M${rr * 0.5} ${-rr * 0.6} q${-rr * 0.8} ${rr * 0.4} ${-rr * 0.2} ${rr * 1.3}`} stroke={vc} strokeWidth=".9" fill="none" opacity=".5" />}
      {style === 'amber' && <path d={`M${-rr * 0.5} ${rr * 0.3} a${rr * 0.6} ${rr * 0.6} 0 0 0 ${rr * 0.9} ${rr * 0.3}`} stroke="#fff0b8" strokeWidth=".9" fill="none" opacity=".35" />}
      <ellipse cx={rr * 0.3} cy={rr * 0.42} rx={rr * 0.42} ry={rr * 0.2} fill={BEAD_STYLES.find((s) => s.id === style)!.rim} opacity=".28" transform={`rotate(38 ${rr * 0.3} ${rr * 0.42})`} />
      <ellipse cx={-rr * 0.34} cy={-rr * 0.42} rx={rr * 0.34} ry={rr * 0.19} fill={`url(#sp${uid})`} transform={`rotate(-34 ${-rr * 0.34} ${-rr * 0.42})`} />
      <circle cx={-rr * 0.5} cy={-rr * 0.55} r={rr * 0.09} fill="#fff" opacity=".9" />
    </g>
  );
});

/**
 * سبحة بحبّات واقعية: خيط مجدول، حبّات كروية بإضاءة ثابتة من أعلى اليسار (تدور الحبّات ولا تدور اللمعة)،
 * فواصل ذهبية عند الثلث والثلثين في السبحة ذات التسع والتسعين، وحبّة الإمام والشرّابة الحريرية، على قماش مخمل.
 * كل لمسة (أو سحبة بالإبهام) تُمرّر حبّة واحدة. الحبّات المعدودة في الدورة يحيط بها وهج ذهبي.
 */
export function BeadTasbih({
  N, c, taps, style, name, num, of, onTap,
}: {
  N: number; c: number; taps: number; style: BeadStyle; name: string; num: string; of: string; onTap: () => void;
}) {
  const uid = useId().replace(/:/g, '');
  const st = BEAD_STYLES.find((s) => s.id === style) || BEAD_STYLES[0];
  const step = 360 / N;
  const r = Math.max(4.5, Math.min(14, 0.43 * ((2 * Math.PI * R) / N)));
  const cm = c % N;
  const drag = useRef<{ y: number; moved: boolean } | null>(null);

  /* تحريك سلس: طور الدوران يتدرّج نحو الهدف دون تدوير الحبّات نفسها */
  const [ph, setPh] = useState(taps * step);
  const phRef = useRef(taps * step);
  const raf = useRef(0);
  useEffect(() => {
    const from = phRef.current;
    const to = taps * step;
    if (from === to) return;
    const t0 = performance.now();
    cancelAnimationFrame(raf.current);
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / 260);
      const v = from + (to - from) * ease(k);
      phRef.current = v;
      setPh(v);
      if (k < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taps, N]);

  function down(e: React.PointerEvent) {
    drag.current = { y: e.clientY, moved: false };
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  }
  function move(e: React.PointerEvent) {
    const d = drag.current;
    if (!d) return;
    if (Math.abs(e.clientY - d.y) > 30) {
      d.moved = true;
      d.y = e.clientY;
      onTap();
    }
  }
  function up() {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved) onTap();
  }

  const beads = Array.from({ length: N }, (_, k) => {
    const a = ((90 - (k + 1) * step + ph) * Math.PI) / 180;
    return { k, x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), lit: k < cm, a };
  });
  const seps = N >= 99 ? [Math.round(N / 3), Math.round((2 * N) / 3)] : [];

  return (
    <div className="tbd" role="button" tabIndex={0} aria-label={`${name}: ${num}`}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onTap(); } }}>
      <svg viewBox="0 0 300 340" width="100%" aria-hidden="true">
        <defs>
          <radialGradient id={'vv' + uid} cx="30%" cy="18%" r="95%">
            <stop offset="0" stopColor="#5a1c28" /><stop offset=".55" stopColor="#2c0c14" /><stop offset="1" stopColor="#10040a" />
          </radialGradient>
          <pattern id={'wv' + uid} width="3" height="3" patternUnits="userSpaceOnUse">
            <path d="M0 0 L3 3 M3 0 L0 3" stroke="#000" strokeWidth=".5" opacity=".22" />
          </pattern>
          {BEAD_STYLES.map((s) => (
            <radialGradient key={s.id} id={'b' + s.id + uid} cx="36%" cy="30%" r="78%">
              <stop offset="0" stopColor={s.hi} /><stop offset=".38" stopColor={s.mid} /><stop offset=".85" stopColor={s.lo} /><stop offset="1" stopColor="#000" stopOpacity=".7" />
            </radialGradient>
          ))}
          <radialGradient id={'sp' + uid}><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
          <radialGradient id={'gl' + uid}><stop offset=".55" stopColor="#ffd24a" stopOpacity=".7" /><stop offset="1" stopColor="#ffd24a" stopOpacity="0" /></radialGradient>
          <linearGradient id={'gd' + uid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff3b8" /><stop offset=".5" stopColor="#d6a83a" /><stop offset="1" stopColor="#7a5410" /></linearGradient>
          <linearGradient id={'sk' + uid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f1d77a" /><stop offset=".6" stopColor="#c99a2e" /><stop offset="1" stopColor="#fff0b8" /></linearGradient>
          <filter id={'bl' + uid} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        </defs>
        {/* قماش المخمل */}
        <rect width="300" height="340" rx="22" fill={`url(#vv${uid})`} />
        <rect width="300" height="340" rx="22" fill={`url(#wv${uid})`} />
        <rect x="3" y="3" width="294" height="334" rx="20" fill="none" stroke="#c99a2e" strokeOpacity=".5" strokeWidth="1.2" strokeDasharray="5 4" />
        {/* ظلّ السبحة على القماش */}
        <circle cx={CX + 5} cy={CY + 9} r={R} fill="none" stroke="#000" strokeOpacity=".6" strokeWidth="16" filter={`url(#bl${uid})`} />
        {/* الخيط المجدول */}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#2a1a08" strokeWidth="3.4" />
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#d9c288" strokeWidth="1.1" strokeDasharray="2.4 2.4" opacity=".75" />
        {beads.map((b) => (
          <Bead key={b.k} x={b.x} y={b.y} r={r} uid={uid} lit={b.lit} style={style} k={b.k} />
        ))}
        {/* الفواصل الذهبية */}
        {seps.map((sk) => {
          const a = ((90 - (sk + 0.5) * step + ph) * Math.PI) / 180;
          const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a);
          return (
            <g key={sk} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${((a * 180) / Math.PI).toFixed(1)})`}>
              <rect x={-1.6} y={-r * 0.9} width="3.2" height={r * 1.8} rx="1.4" fill="#000" opacity=".5" transform="translate(1 1.5)" />
              <rect x={-1.6} y={-r * 0.9} width="3.2" height={r * 1.8} rx="1.4" fill={`url(#gd${uid})`} />
            </g>
          );
        })}
        {/* حبّة الإمام والشرّابة، ثابتتان عند الإبهام */}
        <g>
          <line x1={CX} y1={CY + R} x2={CX} y2={CY + R + 16} stroke="#2a1a08" strokeWidth="3" />
          <ellipse cx={CX + 2} cy={CY + R + 22} rx="9" ry="14" fill="#000" opacity=".5" />
          <ellipse cx={CX} cy={CY + R + 20} rx="9" ry="14" fill={`url(#b${style}${uid})`} />
          <ellipse cx={CX - 3} cy={CY + R + 14} rx="3" ry="5" fill={`url(#sp${uid})`} />
          <rect x={CX - 9.5} y={CY + R + 4} width="19" height="3.4" rx="1.5" fill={`url(#gd${uid})`} />
          <rect x={CX - 9.5} y={CY + R + 32.6} width="19" height="3.4" rx="1.5" fill={`url(#gd${uid})`} />
          <path d={`M${CX - 5} ${CY + R + 36} q5 8 10 0 l-1.5 7 h-7 Z`} fill={`url(#gd${uid})`} />
          {Array.from({ length: 17 }, (_, i) => {
            const t = (i - 8) / 8;
            return (
              <path key={i} d={`M${CX + t * 2.5} ${CY + R + 43} q${t * 9} 14 ${t * 14} 34`} stroke={`url(#sk${uid})`} strokeWidth={i % 2 ? 1.5 : 1.1} fill="none" strokeLinecap="round" opacity={0.85 - Math.abs(t) * 0.25} />
            );
          })}
          <rect x={CX - 7} y={CY + R + 55} width="14" height="3" rx="1.5" fill={`url(#gd${uid})`} opacity=".9" />
        </g>
        {/* مؤشر مكان الإبهام */}
        <path d={`M ${CX - 7} ${CY + R - 25} L ${CX + 7} ${CY + R - 25} L ${CX} ${CY + R - 15} Z`} fill="#f1d77a" opacity=".85" />
      </svg>
      <div className="tbd-mid">
        <span className="tbd-name">{name}</span>
        <span className="tbd-num">{num}</span>
        <span className="tbd-of">{of}</span>
      </div>
      <style>{`
        .tbd { position: relative; width: 300px; max-width: 100%; margin: 8px auto 0; touch-action: none; user-select: none; cursor: pointer; }
        .tbd:focus-visible { outline: 2px solid #f1d77a; border-radius: 16px; }
        .tbd-mid { position: absolute; left: 50%; top: 40.6%; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; width: 150px; pointer-events: none; text-align: center; }
        .tbd-name { font-family: var(--font-ruqaa), serif; font-size: 1.05rem; color: #fff1c4; line-height: 1.5; text-shadow: 0 1px 4px #000; }
        .tbd-num { font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 2.8rem; color: #f1d77a; line-height: 1.15; text-shadow: 0 2px 6px #000; }
        .tbd-of { font-family: var(--font-kufi), sans-serif; color: #e8d9a8; opacity: .85; font-size: .85rem; text-shadow: 0 1px 3px #000; }
      `}</style>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { BeadTasbih, type BeadStyle } from '@/components/TasbeehBeads';
import { Figure } from '@/components/learn/Figure';
import { toAr } from '@/components/quran/data';
import { gardenAdd } from '@/components/garden/store';
import { addStars, bump } from './store';
import { playBead, preloadVoice, setVoiceMuted } from './salawatVoice';

/**
 * «سبحة النور»: السبحة بتتكوّر حبّة كل لمسة، وكل حبّة بتقول «صلى الله عليه وسلم»
 * بصوت التطبيق نفسه. الهدف ٣٣ أو ١٠٠ أو ١٠٠٠ أو بلا حد، والمراحل ثمانية
 * (لازورد ← خشب الكوكا ← عنبر ← يشم ← لؤلؤ ← حجر الأولتو ← فضة ← نور)
 * بتتوزّع بالنسبة على الهدف، فآخر مرحلة (النور) بتيجي على الحبّة الأخيرة
 * والرحلة تخلص بسجدة.
 *
 * خيط السبحة ٣٣ حبّة دايمًا، وحبّة الإبهام = (العدّ - ١) % ٣٣ + ١.
 * الصوت: components/kids/salawatVoice.ts. الرسم: BeadTasbih (نفس حبّات سبحة التطبيق).
 * الشخصية والسجود: components/learn/Figure.tsx. الانفجار: نفس مفاتيح مشهد الرئيسية، منسوخة هنا
 * لأن ROUTINE.md بيمنع تغيير مشهد الرئيسية.
 */

const LOOP = 33;
const TARGETS = [33, 100, 1000, 0];
const KEY = 'salawat_game_v1';

type Stage = { id: BeadStyle; name: string; tint: string; deep: string; glow: string };

/** المراحل الثمانية بترتيب الفيديو */
const STAGES: Stage[] = [
  { id: 'lapis', name: 'اللازورد', tint: '#2f5fd0', deep: '#050a1c', glow: 'rgba(47,95,208,.32)' },
  { id: 'kuka', name: 'خشب الكوكا', tint: '#a8702f', deep: '#180e05', glow: 'rgba(168,112,47,.30)' },
  { id: 'amber', name: 'العنبر', tint: '#d4891c', deep: '#1b1004', glow: 'rgba(212,137,28,.32)' },
  { id: 'jade', name: 'اليشم', tint: '#2f9c6a', deep: '#04160f', glow: 'rgba(47,156,106,.30)' },
  { id: 'pearl', name: 'اللؤلؤ', tint: '#e8dfd0', deep: '#15101a', glow: 'rgba(232,223,208,.24)' },
  { id: 'oltu', name: 'حجر الأولتو', tint: '#4a4a52', deep: '#08080a', glow: 'rgba(120,120,132,.26)' },
  { id: 'silver', name: 'الفضة', tint: '#c9d2da', deep: '#0c1013', glow: 'rgba(201,210,218,.26)' },
  { id: 'light', name: 'نور خالص', tint: '#ffe9a0', deep: '#1a1305', glow: 'rgba(255,233,160,.34)' },
];

/** المرحلة من العدّ: نسبة من الهدف، وفي «بلا حد» دورة كل ٣٣ حبّة */
function stageOf(count: number, target: number): number {
  if (count <= 0) return 0;
  if (target > 0) return Math.min(7, Math.floor(((count - 1) * 8) / target));
  return Math.min(7, Math.floor((((count - 1) % LOOP) / LOOP) * 8));
}

type Saved = { target: number; muted: boolean; total: number; rounds: number; count: number };

function read(): Saved {
  const base: Saved = { target: 33, muted: false, total: 0, rounds: 0, count: 0 };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || 'null') as Partial<Saved> | null;
    if (!v || typeof v !== 'object') return base;
    const target = TARGETS.includes(Number(v.target)) ? Number(v.target) : 33;
    const count = Math.max(0, Math.min(99999, Number(v.count) || 0));
    return {
      target,
      muted: !!v.muted,
      total: Math.max(0, Number(v.total) || 0),
      rounds: Math.max(0, Number(v.rounds) || 0),
      // دورة خلصت قبل ما يقفل اللعبة تبدأ من الأول
      count: target > 0 && count >= target ? 0 : count,
    };
  } catch {
    return base;
  }
}

type Phase = 'run' | 'arrive' | 'finale';

export function SalawatGame({ onPrayer }: { onPrayer?: () => void }) {
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(33);
  const [muted, setMuted] = useState(false);
  const [total, setTotal] = useState(0);
  const [rounds, setRounds] = useState(0);
  const [phase, setPhase] = useState<Phase>('run');

  const countRef = useRef(0);
  const targetRef = useRef(33);
  const phaseRef = useRef<Phase>('run');
  const timer = useRef<number | undefined>(undefined);

  /* استرجاع الحالة */
  useEffect(() => {
    const s = read();
    countRef.current = s.count;
    targetRef.current = s.target;
    phaseRef.current = 'run';
    setCount(s.count);
    setTarget(s.target);
    setMuted(s.muted);
    setTotal(s.total);
    setRounds(s.rounds);
    setVoiceMuted(s.muted);
    setReady(true);
    preloadVoice();
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  /* الحفظ */
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({ target, muted, total, rounds, count } satisfies Saved),
      );
    } catch {}
  }, [ready, target, muted, total, rounds, count]);

  const tap = useCallback(() => {
    if (phaseRef.current !== 'run') return;
    const next = countRef.current + 1;
    countRef.current = next;
    setCount(next);
    setTotal((t) => t + 1);

    playBead();
    try {
      navigator.vibrate?.(next === targetRef.current ? [30, 40, 60] : 12);
    } catch {}
    // العدّاد الرسمي للتطبيق (نفس عدّاد الصلاة على النبي في الرئيسية) + البستان + إحصاء الأطفال
    onPrayer?.();
    gardenAdd(1);
    bump('tasbih');

    if (targetRef.current > 0 && next >= targetRef.current) {
      phaseRef.current = 'arrive';
      setPhase('arrive');
      addStars(2);
      setRounds((r) => r + 1);
      timer.current = window.setTimeout(() => {
        phaseRef.current = 'finale';
        setPhase('finale');
      }, 1100);
    }
  }, [onPrayer]);

  /* المسافة ومفتاح المسافة يحرّكوا حبّة، زي باقي ألعاب الأطفال */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        tap();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tap]);

  function pickTarget(t: number) {
    if (timer.current) window.clearTimeout(timer.current);
    targetRef.current = t;
    countRef.current = 0;
    phaseRef.current = 'run';
    setTarget(t);
    setCount(0);
    setPhase('run');
  }

  function toggleMute() {
    const m = !muted;
    setMuted(m);
    setVoiceMuted(m);
  }

  function newRound() {
    if (timer.current) window.clearTimeout(timer.current);
    countRef.current = 0;
    phaseRef.current = 'run';
    setCount(0);
    setPhase('run');
  }

  const stage = stageOf(count, target);
  const st = STAGES[stage];
  const bead = count === 0 ? 1 : ((count - 1) % LOOP) + 1;
  const done = target > 0 && count >= target;
  const progress = target > 0 ? Math.min(1, count / target) : (count % LOOP) / LOOP;
  const arrived = phase !== 'run';

  return (
    <div
      className={`sng-wrap sng-${st.id}`}
      style={{ '--sng-tint': st.tint, '--sng-deep': st.deep, '--sng-glow': st.glow } as CSSProperties}
    >
      {/* شريط المراحل الثمانية */}
      <div className="sng-top">
        <p className="sng-stage">
          <b>{st.name}</b>
          <span>المرحلة {toAr(stage + 1)} من ٨</span>
        </p>
        <div className="sng-dots" aria-hidden="true">
          {STAGES.map((s, i) => (
            <span key={s.id} className={`sng-dot${i <= stage ? ' sng-on' : ''}`} style={{ '--sng-c': s.tint } as CSSProperties} />
          ))}
        </div>
      </div>

      {/* خيط السبحة: ٣٣ حبّة، والخامة بتتغيّر مع المرحلة */}
      <BeadTasbih
        N={LOOP}
        c={bead}
        taps={count}
        style={st.id}
        name="صلى الله عليه وسلم"
        num={toAr(count)}
        of={target > 0 ? `من ${toAr(target)}` : 'بلا حد ∞'}
        onTap={tap}
      />

      {/* الطريق: الشخصية بتتقدّم لحد موضع السجود */}
      <div className="sng-track">
        <svg viewBox="0 0 360 124" className="sng-track-svg" aria-hidden="true">
          <defs>
            <linearGradient id="sng-path" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0" stopColor="#4a1406" />
              <stop offset=".42" stopColor="#123a44" />
              <stop offset="1" stopColor="#6a5218" />
            </linearGradient>
            <radialGradient id="sng-halo">
              <stop offset="0" stopColor="#ffd24a" stopOpacity=".5" />
              <stop offset="1" stopColor="#ffd24a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <ellipse cx="34" cy="88" rx="54" ry="28" fill="url(#sng-halo)" opacity={arrived ? 1 : 0.4} />
          <rect x="4" y="88" width="352" height="12" rx="6" fill="url(#sng-path)" opacity=".9" />
          {Array.from({ length: 11 }, (_, i) => (
            <ellipse key={i} cx={336 - i * 30} cy={94} rx="7" ry="2.4" fill="#fff3c4" opacity={i / 10 <= progress ? 0.6 : 0.14} />
          ))}
          {/* النار والماء تحت الطريق زي المشهد الأصلي */}
          <text x="300" y="121" fontSize="14">🔥</text>
          <text x="150" y="120" fontSize="13">💧</text>
          <text x="228" y="121" fontSize="11" opacity=".85">💧</text>
          {/* موضع السجود في آخر الطريق */}
          <g transform="translate(34 88)">
            <rect x="-26" y="-8" width="52" height="12" rx="3" fill="#7a1c28" />
            <rect x="-26" y="-8" width="52" height="12" rx="3" fill="none" stroke="#e8c25a" strokeWidth="1" strokeDasharray="3 2" />
            <text x="0" y="-16" fontSize="11" textAnchor="middle" fill="#f1d77a" opacity={arrived ? 1 : 0.62}>
              السجود
            </text>
          </g>
        </svg>
        <div className="sng-walker" style={{ left: `${92 - progress * 82}%` }}>
          <Figure plain pose={arrived ? 'sujud' : 'stand'} ms={arrived ? 900 : 300} vb="66 22 160 214" />
        </div>
      </div>

      {/* الهدف والصوت */}
      <div className="sng-ctl">
        <div className="sng-goals">
          <span className="sng-lbl">الهدف</span>
          {TARGETS.map((t) => (
            <button
              key={t}
              type="button"
              className={`sng-chip${t === target ? ' sng-on' : ''}`}
              onClick={() => pickTarget(t)}
              aria-pressed={t === target}
            >
              {t > 0 ? toAr(t) : '∞'}
            </button>
          ))}
        </div>
        <button
          type="button"
          className={`sng-sound${muted ? '' : ' sng-on'}`}
          onClick={toggleMute}
          aria-pressed={!muted}
        >
          {`الصوت: ${muted ? 'مكتوم' : 'مفعّل'}`}
        </button>
      </div>

      <p className="sng-hint">كل حبّة خطوة نحو السجود</p>
      {rounds > 0 && <p className="sng-rounds">{`أتممت ${toAr(rounds)} ${rounds === 1 ? 'دورة' : 'دورات'}`}</p>}

      {/* بطاقة الختام بعد السجود */}
      {phase === 'finale' && (
        <div className="sng-final" role="dialog" aria-label="انتهت الدورة">
          <div className="sng-burst" aria-hidden="true" />
          <div className="sng-fig">
            <Figure plain marks={false} pose="sujud" ms={900} vb="58 132 176 112" />
          </div>
          <p className="sng-had">
            «مَنْ صَلَّى عَلَيَّ صَلَاةً وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا»
          </p>
          <p className="sng-src">رواه مسلم (٤٠٨)</p>
          <p className="sng-done">{`أتممت ${toAr(target)} صلاة على النبي ﷺ`}</p>
          <button type="button" className="sng-new" onClick={newRound}>
            دورة جديدة
          </button>
        </div>
      )}

      <style>{`
        .sng-wrap {
          position: relative;
          margin: 6px auto 0;
          padding: 10px 10px 14px;
          border-radius: 22px;
          background:
            radial-gradient(120% 80% at 50% 0%, var(--sng-glow), transparent 70%),
            linear-gradient(180deg, var(--sng-deep), #08070a 75%);
          border: 1px solid var(--sng-glow);
          box-shadow: 0 10px 30px rgba(0,0,0,.45), inset 0 0 60px var(--sng-glow);
          transition: background .6s ease, border-color .6s ease, box-shadow .6s ease;
          overflow: hidden;
        }
        .sng-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 2px 4px 6px; }
        .sng-dots { display: flex; gap: 5px; }
        .sng-dot { width: 10px; height: 10px; border-radius: 50%; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.18); }
        .sng-dot.sng-on { background: var(--sng-c); border-color: transparent; box-shadow: 0 0 8px var(--sng-c); }
        .sng-stage { display: flex; flex-direction: column; align-items: flex-end; margin: 0; line-height: 1.3; }
        .sng-stage b { font-family: var(--font-ruqaa), serif; font-size: 1rem; color: #fff1c4; }
        .sng-stage span { font-family: var(--font-kufi), sans-serif; font-size: .72rem; color: rgba(255,241,196,.65); }

        .sng-track { position: relative; height: 124px; margin: 2px 2px 0; }
        .sng-track-svg { display: block; width: 100%; height: 100%; }
        .sng-walker {
          position: absolute; bottom: 25px; width: 58px; transform: translateX(-50%);
          transition: left .5s cubic-bezier(.4,0,.2,1);
          filter: drop-shadow(0 4px 6px rgba(0,0,0,.6));
          animation: sng-bob 2.4s ease-in-out infinite;
        }
        @keyframes sng-bob { 0%,100% { transform: translate(-50%, 0); } 50% { transform: translate(-50%, -3px); } }

        .sng-ctl { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
        .sng-goals { display: flex; align-items: center; justify-content: center; gap: 6px; flex-wrap: wrap; }
        .sng-lbl { font-family: var(--font-kufi), sans-serif; font-size: .8rem; color: rgba(255,241,196,.7); }
        .sng-chip {
          font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: .95rem;
          min-width: 46px; padding: 6px 12px; border-radius: 999px; cursor: pointer;
          border: 1px solid rgba(232,194,90,.4); background: transparent; color: #e8c25a;
        }
        .sng-chip.sng-on { background: rgba(232,194,90,.2); color: #f6e49c; border-color: rgba(232,194,90,.75); }
        .sng-sound {
          align-self: center; font-family: var(--font-kufi), sans-serif; font-size: .85rem;
          padding: 6px 14px; border-radius: 999px; cursor: pointer;
          border: 1px solid rgba(255,150,120,.45); background: transparent; color: #ffb19c;
        }
        .sng-sound.sng-on { border-color: rgba(232,194,90,.5); color: #f1d77a; }
        .sng-hint { font-family: var(--font-ruqaa), serif; text-align: center; color: rgba(255,241,196,.72); font-size: .88rem; margin: 10px 0 0; }
        .sng-rounds { font-family: var(--font-kufi), sans-serif; text-align: center; color: #e8c25a; font-size: .8rem; margin: 4px 0 0; }

        .sng-final {
          position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column;
          align-items: center; justify-content: center; gap: 6px; padding: 16px 14px;
          background: radial-gradient(90% 70% at 50% 30%, rgba(52,38,10,.97), rgba(8,7,10,.985));
          backdrop-filter: blur(7px) saturate(.85);
          -webkit-backdrop-filter: blur(7px) saturate(.85);
          animation: sng-fade .45s ease-out both;
        }
        @keyframes sng-fade { from { opacity: 0; } to { opacity: 1; } }
        .sng-burst {
          position: absolute; left: 50%; top: 30%; width: 10px; height: 10px; border-radius: 50%;
          background: #fff8d9; box-shadow: 0 0 18px 9px rgba(255,215,120,.85); opacity: 0;
          animation: sng-golden-burst 1.1s .1s ease-out forwards;
        }
        .sng-burst::before, .sng-burst::after {
          content: ''; position: absolute; inset: -18px; border: 2px solid rgba(255,232,170,.85);
          border-radius: 50%; animation: sng-burst-ring .95s .15s ease-out forwards;
        }
        .sng-burst::after { inset: -30px; animation-delay: .24s; }
        @keyframes sng-golden-burst {
          0% { transform: translate(-50%, 50%) scale(.1); opacity: 0; }
          25% { transform: translate(-50%, 50%) scale(2.6); opacity: 1; }
          100% { transform: translate(-50%, 50%) scale(.6); opacity: 0; }
        }
        @keyframes sng-burst-ring {
          0% { transform: scale(.25); opacity: 0; }
          25% { opacity: 1; }
          100% { transform: scale(1.9); opacity: 0; }
        }
        .sng-fig { width: 178px; max-width: 62%; margin: 2px 0 0; filter: drop-shadow(0 8px 16px rgba(0,0,0,.45)); }
        .sng-had {
          font-family: var(--font-ruqaa), serif; font-size: 1.02rem; line-height: 1.85;
          color: #fff4cf; text-align: center; margin: 6px 0 0; text-shadow: 0 1px 6px #000;
        }
        .sng-src { font-family: var(--font-kufi), sans-serif; font-size: .8rem; color: #e8c25a; margin: 0; }
        .sng-done { font-family: var(--font-ruqaa), serif; font-size: .95rem; color: #ffe9a8; margin: 6px 0 0; }
        .sng-new {
          margin-top: 10px; font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 1rem;
          padding: 10px 26px; border-radius: 999px; cursor: pointer; color: #2a1a05;
          border: 0; background: linear-gradient(180deg, #ffe9a0, #d6a83a);
          box-shadow: 0 6px 18px rgba(214,168,58,.35);
        }
        @media (prefers-reduced-motion: reduce) {
          .sng-walker { animation: none; }
          .sng-burst, .sng-burst::before, .sng-burst::after { animation-duration: .01s; }
        }
      `}</style>
    </div>
  );
}

export default SalawatGame;

'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { type BeadStyle } from '@/components/TasbeehBeads';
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
  const [walking, setWalking] = useState(false);
  // لو وقف عن الذكر: يتعلّق بالحبل ثم يقع في النار، ولما يرجع يذكر يطلع تاني
  const [pose, setPose] = useState<'on' | 'hang' | 'fall' | 'climb'>('on');
  const walkT = useRef<number | undefined>(undefined);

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
      if (walkT.current) window.clearTimeout(walkT.current);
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
    setWalking(true);
    if (walkT.current) window.clearTimeout(walkT.current);
    walkT.current = window.setTimeout(() => setWalking(false), 650);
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
    setPose('on');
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

  useEffect(() => {
    if (!ready || phase !== 'run' || count <= 0) {
      setPose('on');
      return;
    }
    setPose((p) => (p === 'on' ? 'on' : 'climb'));
    const c = window.setTimeout(() => setPose('on'), 800);
    const t1 = window.setTimeout(() => setPose('hang'), 5000);
    const t2 = window.setTimeout(() => setPose('fall'), 12000);
    return () => {
      window.clearTimeout(c);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [count, phase, ready]);

  const stage = stageOf(count, target);
  const st = STAGES[stage];
  const bead = count === 0 ? 1 : ((count - 1) % LOOP) + 1;
  const done = target > 0 && count >= target;
  const progress = target > 0 ? Math.min(1, count / target) : (count % LOOP) / LOOP;
  const arrived = phase !== 'run';
  // ثلاث مراحل لونية: ذهبي (١–٣) ثم أخضر (٤–٥) ثم أزرق (٦–٨)
  const ph = stage <= 2 ? 0 : stage <= 4 ? 1 : 2;
  const seg = (a: number, b: number) => Math.max(0, Math.min(1, (progress - a) / (b - a)));
  const segs = [seg(0, 3 / 8), seg(3 / 8, 5 / 8), seg(5 / 8, 1)];
  const walkerX = 20 + progress * 62;

  // الحبّات: من (الحالية − ١) إلى (الحالية + ٩)، مكانها حسب الفرق
  const beads: { n: number; slot: number }[] = [];
  for (let n = Math.max(1, bead - 1); n <= Math.min(LOOP, bead + 9); n++) beads.push({ n, slot: n - bead });
  const geo = (slot: number) => {
    if (slot < 0) return { x: 40.6, y: 120, r: 5, o: 0 };
    if (slot === 0) return { x: 40.6, y: 105.6, r: 7.2, o: 1 };
    const k = slot - 1;
    return { x: 47.2 + k * 5.6, y: 83.8 - k * 3.5, r: Math.max(1.8, 4.6 - k * 0.3), o: 1 };
  };
  const tassel = bead + 9 >= LOOP ? geo(LOOP - bead + 0.9) : null;

  return (
    <div className={`sng-wrap sng-p${ph}`} style={{ '--sng-tint': st.tint } as CSSProperties}>
      <div
        className="sng-scene"
        onClick={tap}
        role="button"
        tabIndex={0}
        aria-label="اضغط لتحريك حبّة والصلاة على النبي ﷺ"
      >
        {/* بوكيه خلفي */}
        {[
          [12, 20, 70, 0],
          [80, 36, 54, 2],
          [30, 70, 38, 4],
          [86, 92, 44, 1],
          [8, 112, 30, 3],
          [64, 118, 62, 5],
          [50, 52, 26, 6],
        ].map(([x, y, d, dl], i) => (
          <i key={i} className="sng-bk" style={{ left: `${x}cqw`, top: `${y}cqw`, width: `${d}cqw`, height: `${d}cqw`, animationDelay: `${dl}s` }} />
        ))}

        {/* الرأس: المصدر والعبارة والعدّاد */}
        <p className="sng-src0">رواه مسلم ٤٠٨</p>
        <p className="sng-phrase">صلى الله عليه وسلم</p>
        <p className="sng-sub">مَنْ صَلَّى عَلَيَّ صَلَاةً وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا</p>
        <p className="sng-cnt">
          <b>{toAr(count)}</b>
          <span>{target > 0 ? `/${toAr(target)}` : ' ∞'}</span>
        </p>
        <div className="sng-segs" aria-hidden="true">
          {segs.map((v, i) => (
            <span key={i}>
              <i style={{ width: `${v * 100}%` }} />
            </span>
          ))}
        </div>

        {/* الخيط */}
        <svg className="sng-string" viewBox="0 0 100 177.8" aria-hidden="true">
          <path d="M40.6 98.4 C40.6 90 42 86 47.2 83.8 L92 55.8" fill="none" stroke="rgba(255,225,150,.55)" strokeWidth=".35" />
        </svg>
        {beads.map(({ n, slot }) => {
          const g = geo(slot);
          return (
            <i
              key={n}
              className={`sng-bd b-${st.id}${slot === 0 ? ' sng-act' : ''}`}
              style={{ left: `${g.x}cqw`, top: `${g.y}cqw`, width: `${g.r * 2}cqw`, height: `${g.r * 2}cqw`, opacity: g.o }}
            />
          );
        })}
        {beads
          .filter((b) => b.n % 11 === 0 && b.n < LOOP && b.slot >= 1)
          .map((b) => {
            const g = geo(b.slot + 0.5);
            return <u key={`sp${b.n}`} className="sng-sp" style={{ left: `${g.x}cqw`, top: `${g.y}cqw`, width: `${g.r * 0.9}cqw`, height: `${g.r * 1.9}cqw` }} />;
          })}
        {tassel && <u className="sng-tas" style={{ left: `${tassel.x}cqw`, top: `${tassel.y}cqw` }} />}

        {/* حلقة الحبّة الحالية واسم المرحلة */}
        <i key={`ring${count}`} className="sng-ring" />
        <div className="sng-lab">
          <small>{`التسبيحة ${toAr(stage + 1)} من ٨`}</small>
          <b>{st.name}</b>
        </div>

        {/* الطريق: حبل رفيع فوق النار والشخصية تمشي عليه */}
        <div className="sng-rock" />
        <div className="sng-land" />
        <div className="sng-rope" />
        <svg className="sng-fire" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
          {[0, 1, 2].map((l) => (
            <g key={l} className={`sng-fl sng-fl${l}`}>
              <path
                d={Array.from({ length: 14 }, (_, i) => `${i === 0 ? 'M' : 'L'}${i * 7.2 + (l * 2.4) % 7} ${i % 2 ? [3, 9, 15][l] : [19, 23, 27][l]}`).join(' ') + ' L100 32 L0 32 Z'}
                fill={['#ff7a18', '#ffb02e', '#ffe27a'][l]}
                opacity={[0.9, 0.85, 0.8][l]}
              />
            </g>
          ))}
        </svg>
        <div className={`sng-walker${walking ? ' sng-walk' : ''}${arrived ? ' sng-arr' : ''} sng-${pose}`} style={{ left: `${walkerX}cqw` }}>
          <svg viewBox="0 0 40 80" aria-hidden="true">
            <g className="sng-limb sng-l2"><path d="M20 46 L18 62 L16 77" /></g>
            <g className="sng-limb sng-a2"><path d="M20 24 L16 36 L18 44" /></g>
            <path d="M20 16 L20 46" className="sng-torso" />
            <circle cx="20" cy="9" r="7.5" className="sng-head" />
            <circle cx="22.5" cy="8" r=".9" fill="#2a2418" />
            <g className="sng-limb sng-l1"><path d="M20 46 L22 62 L25 77" /></g>
            <g className="sng-limb sng-a1"><path d="M20 24 L25 35 L22 44" /></g>
          </svg>
        </div>

        {/* الهدف والصوت */}
        <div className="sng-ctl" onClick={(e) => e.stopPropagation()}>
          <span className="sng-lbl">الهدف</span>
          {TARGETS.map((t) => (
            <button key={t} type="button" className={`sng-chip${t === target ? ' sng-on' : ''}`} onClick={() => pickTarget(t)} aria-pressed={t === target}>
              {t > 0 ? toAr(t) : '∞'}
            </button>
          ))}
          <button type="button" className={`sng-chip sng-snd${muted ? '' : ' sng-on'}`} onClick={toggleMute} aria-pressed={!muted} aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}>
            {muted ? '🔇' : '🔊'}
          </button>
        </div>
        <p className="sng-hint">{rounds > 0 ? `اضغط في أي مكان • أتممت ${toAr(rounds)} ${rounds === 1 ? 'دورة' : 'دورات'}` : 'اضغط في أي مكان — كل حبّة خطوة'}</p>

        {/* بطاقة الختام بعد السجود */}
        {phase === 'finale' && (
          <div className="sng-final" role="dialog" aria-label="انتهت الدورة" onClick={(e) => e.stopPropagation()}>
            <div className="sng-rays" aria-hidden="true" />
            <div className="sng-burst" aria-hidden="true" />
            <div className="sng-fig">
              <Figure plain marks={false} pose="sujud" ms={900} vb="58 132 176 112" />
            </div>
            <p className="sng-had">«مَنْ صَلَّى عَلَيَّ صَلَاةً وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ بِهَا عَشْرًا»</p>
            <p className="sng-src">رواه مسلم (٤٠٨)</p>
            <p className="sng-done">{`أتممت ${toAr(target)} صلاة على النبي ﷺ`}</p>
            <button type="button" className="sng-new" onClick={newRound}>
              دورة جديدة
            </button>
          </div>
        )}
      </div>

      <style>{`
        .sng-wrap { width: min(100%, 520px); margin: 6px auto 0; direction: ltr; }
        .sng-scene {
          position: relative; width: 100%; aspect-ratio: 9 / 16; container-type: inline-size; overflow: hidden;
          border-radius: 22px; cursor: pointer; -webkit-tap-highlight-color: transparent; touch-action: manipulation; user-select: none;
          background: radial-gradient(120% 70% at 30% 40%, var(--bg1), var(--bg0) 75%);
          transition: background .9s ease; border: 1px solid rgba(255,255,255,.08); box-shadow: 0 10px 30px rgba(0,0,0,.5);
        }
        .sng-p0 { --bg0: #0a0804; --bg1: #2a1f0a; --acc: #f1d77a; --accg: rgba(241,215,122,.65); --bk: rgba(255,210,120,.13); }
        .sng-p1 { --bg0: #03100a; --bg1: #0f3a26; --acc: #6df0b0; --accg: rgba(109,240,176,.65); --bk: rgba(110,240,170,.12); }
        .sng-p2 { --bg0: #030814; --bg1: #0d2a55; --acc: #77c8ff; --accg: rgba(119,200,255,.65); --bk: rgba(110,180,255,.14); }
        .sng-bk { position: absolute; border-radius: 50%; background: var(--bk); transform: translate(-50%, -50%); animation: sng-fl 9s ease-in-out infinite alternate; transition: background .9s; }
        @keyframes sng-fl { from { transform: translate(-50%, -50%) scale(1); } to { transform: translate(-46%, -56%) scale(1.12); } }
        .sng-scene p { margin: 0; position: absolute; left: 0; right: 0; text-align: center; direction: rtl; }
        .sng-src0 { top: 15cqw; font-family: var(--font-kufi), sans-serif; font-size: 3.4cqw; color: rgba(255,255,255,.75); letter-spacing: .3cqw; }
        .sng-phrase { top: 21cqw; font-family: var(--font-ruqaa), serif; font-size: 10cqw; line-height: 1.5; white-space: nowrap; color: var(--acc); text-shadow: 0 0 5cqw var(--accg); transition: color .9s, text-shadow .9s; }
        .sng-sub { top: 42cqw; font-family: var(--font-ruqaa), serif; font-size: 3.7cqw; color: rgba(255,255,255,.78); padding: 0 8cqw; }
        .sng-cnt { top: 50.5cqw; display: flex; justify-content: center; align-items: baseline; gap: 1cqw; direction: ltr !important; }
        .sng-cnt b { font-family: var(--font-kufi), sans-serif; font-size: 14cqw; color: #fff; font-weight: 800; }
        .sng-cnt span { font-family: var(--font-kufi), sans-serif; font-size: 4.4cqw; color: rgba(255,255,255,.55); }
        .sng-segs { position: absolute; top: 73cqw; left: 29.6cqw; width: 40.8cqw; display: flex; gap: 2.3cqw; }
        .sng-segs span { flex: 1; height: .7cqw; background: rgba(255,255,255,.18); border-radius: 1cqw; overflow: hidden; }
        .sng-segs i { display: block; height: 100%; background: var(--acc); transition: width .35s; }
        .sng-string { position: absolute; left: 0; top: 0; width: 100cqw; height: 177.8cqw; pointer-events: none; }
        .sng-bd { position: absolute; border-radius: 50%; transform: translate(-50%, -50%); background: var(--bead); box-shadow: inset -.7cqw -1cqw 1.4cqw rgba(0,0,0,.55), 0 .8cqw 1.4cqw rgba(0,0,0,.45); transition: left .38s cubic-bezier(.3,.7,.2,1), top .38s cubic-bezier(.3,.7,.2,1), width .38s, height .38s, opacity .38s; }
        .sng-bd::after { content: ''; position: absolute; left: 22%; top: 14%; width: 34%; height: 24%; border-radius: 50%; background: rgba(255,255,255,.7); filter: blur(.25cqw); transform: rotate(-30deg); }
        .sng-act { z-index: 2; box-shadow: inset -.7cqw -1cqw 1.4cqw rgba(0,0,0,.55), 0 0 4cqw var(--accg); }
        .b-lapis { --bead: radial-gradient(circle at 35% 30%, #6e93ec, #1c3fa8 55%, #0a1a55); }
        .b-kuka { --bead: radial-gradient(circle at 35% 30%, #9c5230, #4a1f10 55%, #1d0a05); }
        .b-amber { --bead: radial-gradient(circle at 35% 30%, #ffc260, #d06a1c 55%, #6a2c08); }
        .b-jade { --bead: radial-gradient(circle at 35% 30%, #7ae0ad, #1f8a55 55%, #0b3d26); }
        .b-pearl { --bead: radial-gradient(circle at 35% 30%, #ffffff, #e6dfd2 55%, #a39b8e); }
        .b-oltu { --bead: radial-gradient(circle at 35% 30%, #5e5e68, #17171c 55%, #000); }
        .b-silver { --bead: radial-gradient(circle at 35% 30%, #ffffff, #b6bfca 55%, #6b7480); }
        .b-light { --bead: radial-gradient(circle at 35% 30%, #fffbe0, #ffd75a 55%, #d49a1c); }
        .sng-sp { position: absolute; transform: translate(-50%, -50%) rotate(-30deg); background: linear-gradient(90deg, #8a6420, #ffe08a, #8a6420); border-radius: .5cqw; }
        .sng-tas { position: absolute; width: 2.6cqw; height: 9cqw; transform: translate(-30%, -8%) rotate(8deg); background: linear-gradient(180deg, #c42a3c, #7a1220); clip-path: polygon(35% 0, 65% 0, 100% 100%, 0 100%); }
        .sng-ring { position: absolute; left: 40.6cqw; top: 105.6cqw; width: 14.4cqw; height: 14.4cqw; border-radius: 50%; border: .45cqw solid var(--acc); box-shadow: 0 0 3cqw var(--accg), inset 0 0 2cqw var(--accg); transform: translate(-50%, -50%); animation: sng-pop .45s ease-out; transition: border-color .9s; z-index: 3; pointer-events: none; }
        @keyframes sng-pop { 0% { transform: translate(-50%, -50%) scale(.8); opacity: .3; } 55% { transform: translate(-50%, -50%) scale(1.18); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(1); } }
        .sng-lab { position: absolute; left: 56.5cqw; top: 98cqw; direction: rtl; text-align: left; display: flex; flex-direction: column; gap: .8cqw; }
        .sng-lab::before { content: ''; position: absolute; left: -5.4cqw; top: 1.5cqw; width: 3.8cqw; height: .3cqw; background: var(--acc); opacity: .6; }
        .sng-lab small { font-family: var(--font-kufi), sans-serif; font-size: 3cqw; color: var(--acc); transition: color .9s; }
        .sng-lab b { font-family: var(--font-kufi), sans-serif; font-size: 4.6cqw; color: #fff; }
        .sng-rock { position: absolute; left: 0; width: 21cqw; top: 146.6cqw; bottom: 0; background: linear-gradient(180deg, #141428, #07070f); clip-path: polygon(0 0, 100% 0, 96% 20%, 100% 45%, 94% 70%, 100% 100%, 0 100%); }
        .sng-land { position: absolute; left: 80cqw; right: 0; top: 146.6cqw; bottom: 0; background: linear-gradient(180deg, #14532e, #072a17); clip-path: polygon(4% 0, 100% 0, 100% 100%, 0 100%, 6% 55%); }
        .sng-rope { position: absolute; left: 20.8cqw; right: 0; top: 145.9cqw; height: .9cqw; border-radius: 99px; background: linear-gradient(90deg, rgba(255,240,190,.95), rgba(255,235,170,.6)); box-shadow: 0 0 2.2cqw rgba(255,225,140,.75); }
        .sng-fire { position: absolute; left: 21cqw; width: 59cqw; top: 147cqw; height: 30.8cqw; }
        .sng-fl { transform-box: fill-box; transform-origin: 50% 100%; animation: sng-flick .7s ease-in-out infinite alternate; }
        .sng-fl1 { animation-duration: .55s; animation-delay: -.2s; } .sng-fl2 { animation-duration: .45s; animation-delay: -.35s; }
        @keyframes sng-flick { from { transform: scaleY(.82); } to { transform: scaleY(1.12); } }
        .sng-walker { position: absolute; z-index: 4; top: 118cqw; width: 11cqw; height: 28.6cqw; transform: translateX(-50%); transition: left .55s cubic-bezier(.4,0,.2,1); filter: drop-shadow(0 1cqw 1.4cqw rgba(0,0,0,.5)); }
        .sng-walker svg { width: 100%; height: 100%; overflow: visible; }
        .sng-walker path, .sng-limb path { fill: none; stroke: #e8dfc6; stroke-width: 5.4; stroke-linecap: round; stroke-linejoin: round; }
        .sng-torso { stroke: #efe6cf; } .sng-head { fill: #f3ecd8; }
        .sng-limb { transform-box: view-box; transform-origin: 20px 46px; }
        .sng-a1, .sng-a2 { transform-origin: 20px 24px; }
        .sng-l2 path, .sng-a2 path { stroke: #bdb49c; }
        .sng-walk .sng-l1, .sng-walk .sng-a2 { animation: sng-sw .3s ease-in-out infinite alternate; }
        .sng-walk .sng-l2, .sng-walk .sng-a1 { animation: sng-sw .3s ease-in-out infinite alternate-reverse; }
        @keyframes sng-sw { from { transform: rotate(-26deg); } to { transform: rotate(26deg); } }
        .sng-walker svg { transition: transform .4s ease; }
        .sng-hang svg { transform: translateY(26cqw); }
        .sng-hang .sng-a1 { transform: rotate(178deg); } .sng-hang .sng-a2 { transform: rotate(-178deg); }
        .sng-hang .sng-l1 { animation: sng-dangle 1.1s ease-in-out infinite alternate; } .sng-hang .sng-l2 { animation: sng-dangle 1.1s ease-in-out infinite alternate-reverse; }
        @keyframes sng-dangle { from { transform: rotate(-9deg); } to { transform: rotate(9deg); } }
        .sng-fall svg { animation: sng-drop 1.1s cubic-bezier(.5,0,1,.6) forwards; }
        @keyframes sng-drop { 0% { transform: translateY(26cqw); opacity: 1; } 100% { transform: translateY(62cqw) rotate(200deg); opacity: 0; } }
        .sng-climb svg { animation: sng-up .8s ease-out; }
        @keyframes sng-up { from { transform: translateY(26cqw); } to { transform: translateY(0); } }
        .sng-arr { animation: sng-jump .5s ease-out; }
        @keyframes sng-jump { 50% { transform: translateX(-50%) translateY(-4cqw); } }
        .sng-ctl { position: absolute; left: 50%; bottom: 4.6cqw; transform: translateX(-50%); display: flex; align-items: center; gap: 1.6cqw; padding: 1.5cqw 2.6cqw; border-radius: 99px; background: rgba(8,6,4,.86); box-shadow: 0 1px 6px rgba(0,0,0,.5); backdrop-filter: blur(4px); direction: rtl; white-space: nowrap; }
        .sng-lbl { font-family: var(--font-kufi), sans-serif; font-size: 3.2cqw; color: rgba(255,241,196,.8); }
        .sng-chip { font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 3.8cqw; min-width: 9cqw; padding: 1.1cqw 2.4cqw; border-radius: 99px; cursor: pointer; border: 1px solid rgba(232,194,90,.4); background: transparent; color: #e8c25a; }
        .sng-chip.sng-on { background: rgba(232,194,90,.22); color: #f6e49c; border-color: rgba(232,194,90,.8); }
        .sng-hint { position: absolute; bottom: 31.5cqw; left: 0; right: 0; text-align: center; font-family: var(--font-kufi), sans-serif; font-size: 2.8cqw; color: rgba(255,241,196,.7); }
        .sng-final { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2.2cqw; padding: 5cqw; background: radial-gradient(90% 70% at 50% 35%, rgba(60,44,10,.97), rgba(8,7,10,.985)); animation: sng-fade .5s ease-out both; overflow: hidden; direction: rtl; }
        @keyframes sng-fade { from { opacity: 0; } to { opacity: 1; } }
        .sng-rays { position: absolute; left: 50%; top: 34%; width: 220cqw; height: 220cqw; transform: translate(-50%, -50%); background: repeating-conic-gradient(from 0deg, rgba(255,226,140,.28) 0 6deg, transparent 6deg 18deg); -webkit-mask: radial-gradient(circle, #000 0, transparent 62%); mask: radial-gradient(circle, #000 0, transparent 62%); animation: sng-spin 40s linear infinite; }
        @keyframes sng-spin { to { transform: translate(-50%, -50%) rotate(360deg); } }
        .sng-burst { position: absolute; left: 50%; top: 34%; width: 3cqw; height: 3cqw; border-radius: 50%; background: #fff8d9; box-shadow: 0 0 6cqw 3cqw rgba(255,215,120,.9); opacity: 0; animation: sng-golden-burst 1.1s .1s ease-out forwards; }
        @keyframes sng-golden-burst { 0% { transform: translate(-50%, -50%) scale(.1); opacity: 0; } 25% { transform: translate(-50%, -50%) scale(3); opacity: 1; } 100% { transform: translate(-50%, -50%) scale(.8); opacity: .3; } }
        .sng-scene .sng-final p { position: relative; left: auto; right: auto; }
        .sng-fig svg { width: 100%; height: 100%; display: block; }
        .sng-fig { position: relative; flex: none; width: 50cqw; aspect-ratio: 176 / 112; filter: drop-shadow(0 2cqw 4cqw rgba(0,0,0,.45)); }
        .sng-had { position: relative; font-family: var(--font-ruqaa), serif; font-size: 5.2cqw; line-height: 2; color: #fff4cf; text-align: center; margin: 1cqw 0 1.5cqw; text-shadow: 0 1px 6px #000; }
        .sng-src { position: relative; font-family: var(--font-kufi), sans-serif; font-size: 3.4cqw; color: #e8c25a; margin: 0 0 1.5cqw; }
        .sng-done { position: relative; font-family: var(--font-ruqaa), serif; font-size: 4.6cqw; color: #ffe9a8; margin: 0; }
        .sng-new { position: relative; margin-top: 3cqw; font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 4.4cqw; padding: 2.6cqw 8cqw; border-radius: 999px; cursor: pointer; color: #2a1a05; border: 0; background: linear-gradient(180deg, #ffe9a0, #d6a83a); box-shadow: 0 6px 18px rgba(214,168,58,.35); }
        @media (prefers-reduced-motion: reduce) { .sng-bk, .sng-fl, .sng-rays, .sng-walk * { animation: none !important; } }
      `}</style>
    </div>
  );
}

export default SalawatGame;

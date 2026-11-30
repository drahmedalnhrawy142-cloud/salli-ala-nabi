'use client';

import { useRef, useState } from 'react';
import { toAr } from '@/components/quran/data';
import { addStars, bump } from './store';

/**
 * «رتّب وتعلّم» و«لوّن»: معلومات متفق عليها بين المسلمين فقط، بلا أي رواية ولا فضل.
 * الترتيب: أركان الإسلام (حديث جبريل)، أركان الإيمان (حديث جبريل)، الصلوات الخمس بترتيب اليوم،
 * ركعات الفرائض، خطوات الوضوء، الأشهر الهجرية.
 * لا صور ولا تجسيد لأي نبي أو صحابي: التلوين لمسجد وهلال وفانوس ونجمة فقط.
 */
const SETS: { id: string; icon: string; t: string; hint: string; items: string[] }[] = [
  { id: 'arkan', icon: '🕋', t: 'أركان الإسلام', hint: 'رتّبها كما في حديث جبريل', items: ['الشهادتان', 'إقام الصلاة', 'إيتاء الزكاة', 'صوم رمضان', 'حج البيت'] },
  { id: 'iman', icon: '💫', t: 'أركان الإيمان', hint: 'الإيمان بالله وما بعده', items: ['الإيمان بالله', 'وملائكته', 'وكتبه', 'ورسله', 'واليوم الآخر', 'والقدر خيره وشره'] },
  { id: 'salat', icon: '🕌', t: 'الصلوات الخمس', hint: 'من الفجر إلى العشاء', items: ['الفجر', 'الظهر', 'العصر', 'المغرب', 'العشاء'] },
  { id: 'rak', icon: '🔢', t: 'ركعات الفرائض', hint: 'رتّب الصلوات من الأقل ركعاتٍ للأكثر', items: ['المغرب · ٣', 'الفجر · ٢', 'الظهر · ٤', 'العصر · ٤', 'العشاء · ٤'] },
  { id: 'wudu', icon: '💧', t: 'خطوات الوضوء', hint: 'من البداية إلى النهاية', items: ['النية والتسمية', 'غسل الكفين', 'المضمضة والاستنشاق', 'غسل الوجه', 'غسل اليدين إلى المرفقين', 'مسح الرأس والأذنين', 'غسل الرجلين إلى الكعبين'] },
  { id: 'months', icon: '🌙', t: 'الأشهر الهجرية', hint: 'من محرم إلى ذي الحجة', items: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'] },
];

/* في «ركعات الفرائض» الترتيب الصحيح تصاعدي بعدد الركعات: ٢ ثم ٣ ثم ٤ ٤ ٤ ، فنُعرِّفه صراحةً */
const ANSWER: Record<string, string[]> = {
  rak: ['الفجر · ٢', 'المغرب · ٣', 'الظهر · ٤', 'العصر · ٤', 'العشاء · ٤'],
};

function Order({ set, onBack }: { set: (typeof SETS)[number]; onBack: () => void }) {
  const ans = ANSWER[set.id] || set.items;
  const shuffle = () => {
    let a = [...set.items].sort(() => Math.random() - 0.5);
    if (a.join() === ans.join()) a = [...a].reverse();
    return a;
  };
  const [pool, setPool] = useState<string[]>(shuffle);
  const [got, setGot] = useState<string[]>([]);
  const [bad, setBad] = useState('');
  const [tries, setTries] = useState(0);
  const won = got.length === ans.length;
  function pick(t: string) {
    if (won) return;
    /* في ركعات الفرائض تتساوى بعض العناصر في العدد، فنقبل أي عنصر له نفس عدد الركعات في هذا الموضع */
    const want = ans[got.length];
    const ok = t === want || (set.id === 'rak' && t.split('·')[1] === want.split('·')[1]);
    if (ok) {
      const g = [...got, t];
      setGot(g);
      setPool(pool.filter((x) => x !== t));
      if (g.length === ans.length) { bump('plays'); addStars(tries === 0 ? 3 : 2); }
    } else {
      setBad(t);
      setTries((x) => x + 1);
      setTimeout(() => setBad(''), 400);
    }
  }
  function again() { setPool(shuffle()); setGot([]); setTries(0); }
  return (
    <div className="kl-box">
      <button type="button" className="kl-back" onClick={onBack}>→ رجوع</button>
      <h3 className="kl-h">{set.icon} {set.t}</h3>
      <p className="kl-p">{won ? (tries === 0 ? 'أحسنت! رتّبتها من أول مرة ✨' : `أحسنت! أخطأت ${toAr(tries)} مرة ثم أصبت`) : 'المس العناصر بالترتيب الصحيح'}</p>
      <ol className="kl-got">
        {ans.map((_, i) => <li key={i} className={got[i] ? 'on' : ''}>{got[i] || toAr(i + 1)}</li>)}
      </ol>
      {!won && (
        <div className="kl-pool">
          {pool.map((t, i) => <button key={t} type="button" className={bad === t ? 'bad' : ''} style={{ transform: bad === t ? undefined : `rotate(${[-2.2, 1.6, -1, 2.4, -1.8, 1][i % 6]}deg)` }} onClick={() => pick(t)}>{t}</button>)}
        </div>
      )}
      {won && <button type="button" className="kl-go" onClick={again}>مرة أخرى</button>}
    </div>
  );
}

/* ———————— التلوين ———————— */
const PAL = ['#ffd24a', '#7fe0c0', '#ff9a7a', '#9ab8ff', '#e6a8ff', '#ffb3c7', '#ffffff', '#3a3a3a'];
const PICS: { id: string; t: string; parts: { d: string }[] }[] = [
  {
    id: 'mosque', t: 'المسجد',
    parts: [
      { d: 'M70 300 V150 L85 110 L100 150 V300 Z' },
      { d: 'M200 300 V150 L215 110 L230 150 V300 Z' },
      { d: 'M100 300 V230 Q150 120 200 230 V300 Z' },
      { d: 'M135 300 V260 Q150 235 165 260 V300 Z' },
      { d: 'M40 300 H260 V325 H40 Z' },
    ],
  },
  {
    id: 'moon', t: 'الهلال والنجمة',
    parts: [
      { d: 'M180 60 A100 100 0 1 0 180 290 A80 80 0 1 1 180 60 Z' },
      { d: 'M225 130 L237 165 L275 165 L245 187 L256 223 L225 201 L194 223 L205 187 L175 165 L213 165 Z' },
    ],
  },
  {
    id: 'lamp', t: 'الفانوس',
    parts: [
      { d: 'M120 70 H180 L190 95 H110 Z' },
      { d: 'M110 95 H190 L205 180 Q150 215 95 180 Z' },
      { d: 'M95 180 Q150 215 205 180 L190 265 H110 Z' },
      { d: 'M105 265 H195 L205 290 H95 Z' },
      { d: 'M150 40 V70' },
    ],
  },
];

function Color({ onBack }: { onBack: () => void }) {
  const [pi, setPi] = useState(0);
  const [col, setCol] = useState(PAL[0]);
  const [fills, setFills] = useState<Record<string, string>>({});
  const doneStar = useRef(false);
  const pic = PICS[pi];
  function paint(i: number) {
    const k = pic.id + i;
    const nf = { ...fills, [k]: col };
    setFills(nf);
    if (!doneStar.current && pic.parts.every((_, j) => nf[pic.id + j])) { doneStar.current = true; bump('plays'); addStars(1); }
  }
  return (
    <div className="kl-box">
      <button type="button" className="kl-back" onClick={onBack}>→ رجوع</button>
      <h3 className="kl-h">🎨 لوّن: {pic.t}</h3>
      <div className="kl-tabs">
        {PICS.map((p, i) => <button key={p.id} type="button" className={i === pi ? 'on' : ''} onClick={() => { setPi(i); doneStar.current = false; }}>{p.t}</button>)}
      </div>
      <svg viewBox="0 0 300 340" width="300" className="kl-sheet">
        <defs>
          <pattern id="kl-cray" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <path d="M0 1 H7 M0 4.5 H7" stroke="#fff" strokeWidth="1.3" opacity=".34" />
            <path d="M0 3 H7 M0 6.5 H7" stroke="#000" strokeWidth=".9" opacity=".12" />
          </pattern>
          <pattern id="kl-paper" width="180" height="180" patternUnits="userSpaceOnUse"><rect width="180" height="180" fill="#f6ecd0" /></pattern>
        </defs>
        <rect width="300" height="340" fill="#f6ecd0" />
        {pic.parts.map((p, i) => (
          <g key={i} onClick={() => paint(i)} style={{ cursor: 'pointer' }}>
            <path d={p.d} fill={fills[pic.id + i] || 'transparent'} stroke="#3a2a14" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round" />
            {fills[pic.id + i] && <path d={p.d} fill="url(#kl-cray)" pointerEvents="none" />}
          </g>
        ))}
      </svg>
      <div className="kl-pal">
        {PAL.map((c) => <button key={c} type="button" aria-label={c} className={c === col ? 'on' : ''} style={{ background: c }} onClick={() => setCol(c)} />)}
      </div>
      <button type="button" className="kl-go" onClick={() => { setFills({}); doneStar.current = false; }}>مسح التلوين</button>
    </div>
  );
}

export function KidsLearn() {
  const [m, setM] = useState<string>('menu');
  const set = SETS.find((s) => s.id === m);
  return (
    <div className="kl">
      {m === 'menu' && (
        <div className="kl-menu">
          {SETS.map((s) => (
            <button key={s.id} type="button" onClick={() => setM(s.id)}><b>{s.icon}</b><span>{s.t}</span><small>{s.hint}</small></button>
          ))}
          <button type="button" onClick={() => setM('color')}><b>🎨</b><span>لوّن</span><small>مسجد وهلال وفانوس</small></button>
        </div>
      )}
      {set && <Order key={set.id} set={set} onBack={() => setM('menu')} />}
      {m === 'color' && <Color onBack={() => setM('menu')} />}
      <style>{`
        .kl { font-family: var(--font-kufi), sans-serif; color: #fff1c4; }
        .kl-menu { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
        /* مكعّبات خشبية ملوّنة */
        .kl-menu button { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 18px 8px 14px; border-radius: 14px; border: 1px solid #5a3a14; color: #3a220a; font-family: inherit; font-size: 14px; font-weight: 700;
          background: repeating-linear-gradient(94deg, rgba(120,70,20,.16) 0 2px, transparent 2px 7px), linear-gradient(160deg, #f0c987, #d79d4a 55%, #b87a2e);
          box-shadow: 0 6px 0 #7a4a14, 0 10px 12px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.55), inset 0 -3px 5px rgba(90,50,10,.35); transition: transform .08s, box-shadow .08s; }
        .kl-menu button:nth-child(4n+2) { background: repeating-linear-gradient(94deg, rgba(10,60,50,.18) 0 2px, transparent 2px 7px), linear-gradient(160deg, #7fd8bf, #2fae92 55%, #1a7a66); border-color: #0e4a3c; box-shadow: 0 6px 0 #0e4a3c, 0 10px 12px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.5), inset 0 -3px 5px rgba(0,50,40,.4); color: #06302a; }
        .kl-menu button:nth-child(4n+3) { background: repeating-linear-gradient(94deg, rgba(90,10,20,.18) 0 2px, transparent 2px 7px), linear-gradient(160deg, #f59a9a, #d9535c 55%, #a8303a); border-color: #6a141c; box-shadow: 0 6px 0 #6a141c, 0 10px 12px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.45), inset 0 -3px 5px rgba(80,0,10,.4); color: #3a060c; }
        .kl-menu button:nth-child(4n) { background: repeating-linear-gradient(94deg, rgba(10,30,90,.18) 0 2px, transparent 2px 7px), linear-gradient(160deg, #9ab8ff, #4f7be0 55%, #2b4fa8); border-color: #14286a; box-shadow: 0 6px 0 #14286a, 0 10px 12px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.5), inset 0 -3px 5px rgba(0,10,80,.4); color: #08143a; }
        .kl-menu button:active { transform: translateY(5px); box-shadow: 0 1px 0 #7a4a14, 0 3px 5px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.4); }
        .kl-menu b { font-size: 32px; filter: drop-shadow(0 2px 1px rgba(0,0,0,.35)); } .kl-menu small { color: inherit; opacity: .8; font-size: 11.5px; text-align: center; font-weight: 400; }
        .kl-box { display: flex; flex-direction: column; align-items: center; gap: 10px; }
        .kl-back { align-self: flex-start; background: none; border: 0; color: #e8c25a; font-family: inherit; font-size: 14px; }
        .kl-h { margin: 0; color: #f1d77a; font-size: 18px; } .kl-p { margin: 0; font-size: 14px; text-align: center; min-height: 22px; }
        /* صينية خشبية بأخاديد */
        .kl-got { list-style: none; padding: 12px; margin: 0; display: flex; flex-direction: column; gap: 8px; width: 290px; max-width: 100%; box-sizing: border-box; border-radius: 16px; border: 2px solid #3a220a;
          background: repeating-linear-gradient(94deg, rgba(0,0,0,.12) 0 2px, transparent 2px 9px), linear-gradient(180deg, #8a5a22, #6a4216); box-shadow: 0 8px 14px rgba(0,0,0,.65), inset 0 2px 0 rgba(255,255,255,.18); }
        .kl-got li { padding: 10px 12px; border-radius: 10px; background: #2f1b08; box-shadow: inset 0 3px 6px #000, 0 1px 0 rgba(255,220,150,.35); color: rgba(255,225,170,.5); text-align: center; font-size: 14px; }
        .kl-got li.on { background: repeating-linear-gradient(94deg, rgba(120,70,20,.16) 0 2px, transparent 2px 7px), linear-gradient(160deg, #f0c987, #d79d4a); box-shadow: 0 3px 0 #7a4a14, 0 5px 6px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.55); color: #3a220a; font-weight: 700; }
        .kl-pool { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; max-width: 320px; padding: 6px; }
        .kl-pool button { padding: 10px 16px; border-radius: 10px; border: 1px solid #5a3a14; color: #3a220a; font-weight: 700; font-family: inherit; font-size: 14px; transition: transform .12s;
          background: repeating-linear-gradient(94deg, rgba(120,70,20,.16) 0 2px, transparent 2px 7px), linear-gradient(160deg, #f0c987, #d79d4a 60%, #b87a2e);
          box-shadow: 0 4px 0 #7a4a14, 0 7px 8px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.55); }
        .kl-pool button:active { transform: translateY(3px) !important; box-shadow: 0 1px 0 #7a4a14, inset 0 2px 0 rgba(255,255,255,.4); }
        .kl-pool button.bad { background: linear-gradient(160deg, #f59a9a, #d9535c); color: #3a060c; transform: translateX(5px) !important; }
        .kl-go { padding: 11px 24px; border-radius: 12px; border: 1px solid #5a3a14; color: #3a220a; font-weight: 700; font-family: inherit; font-size: 15px;
          background: linear-gradient(160deg, #f0c987, #d79d4a 60%, #b87a2e); box-shadow: 0 4px 0 #7a4a14, 0 7px 8px rgba(0,0,0,.6), inset 0 2px 0 rgba(255,255,255,.55); }
        .kl-go:active { transform: translateY(3px); box-shadow: 0 1px 0 #7a4a14; }
        .kl-tabs { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
        .kl-tabs button { padding: 6px 14px; border-radius: 8px 8px 0 0; border: 1px solid #5a3a14; border-bottom: 0; background: linear-gradient(180deg, #b87a2e, #8a5a22); color: #fff1c4; font-family: inherit; font-size: 13px; }
        .kl-tabs button.on { background: linear-gradient(180deg, #f0c987, #d79d4a); color: #3a220a; font-weight: 700; }
        /* ورقة رسم في إطار خشبي */
        .kl-sheet { max-width: 100%; width: 300px; background: #f6ecd0; border: 10px solid #7a4a14; border-image: none; border-radius: 6px; box-shadow: 0 0 0 2px #3a220a, 0 10px 18px rgba(0,0,0,.7), inset 0 0 18px rgba(120,80,20,.35); }
        /* أقلام شمعية */
        .kl-pal { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; align-items: flex-end; padding-top: 10px; }
        .kl-pal button { position: relative; width: 24px; height: 70px; border: 0; border-radius: 3px 3px 5px 5px; margin-top: 12px; box-shadow: inset -4px 0 5px rgba(0,0,0,.28), inset 3px 0 4px rgba(255,255,255,.35), 0 3px 4px rgba(0,0,0,.55); transition: transform .12s; }
        .kl-pal button::before { content: ''; position: absolute; left: 0; right: 0; top: -12px; height: 13px; background: inherit; clip-path: polygon(0 100%, 50% 0, 100% 100%); filter: brightness(.9); }
        .kl-pal button::after { content: ''; position: absolute; left: 0; right: 0; top: 18px; height: 22px; background: repeating-linear-gradient(0deg, rgba(255,255,255,.88) 0 3px, rgba(255,255,255,.7) 3px 4px); border-top: 1px solid rgba(0,0,0,.25); border-bottom: 1px solid rgba(0,0,0,.25); mix-blend-mode: soft-light; }
        .kl-pal button.on { transform: translateY(-12px); }
      `}</style>
    </div>
  );
}

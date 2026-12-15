'use client';

import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

/**
 * غرفة مكتبة حقيقية ثلاثية الأبعاد (CSS 3D): أربعة جدران من الخزائن الخشبية، أرضية بسجادة، سقف بثريا، نافذة وباب.
 * يدور الطالب بإصبعه (أو بالسهمين) ويلمس أي خزانة فتُفتح رفوف فنّها.
 * الأداء: عنصر واحد يتحرك بـ transform فقط، والخزائن بلا صور.
 */

type Bk = { id: string; title: string; cat: string };

const W = 900; // عرض الجدار
const H = 430; // ارتفاع الغرفة
const PAL = [
  ['#5a1620', '#8a2433'], ['#0f4a3a', '#17705a'], ['#13294b', '#1f4478'], ['#4a2c12', '#744520'],
  ['#2b1a42', '#472a6b'], ['#222', '#3c3c3c'], ['#5b4210', '#8a6618'], ['#0f3d47', '#1a6475'],
];
const hash = (t: string) => [...t].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);

function Case({ cat, books, onPick }: { cat: string; books: Bk[]; onPick: () => void }) {
  // خمسة رفوف، وكل رف يُملأ بكتب الفن (تتكرر الألوان إن قلّت الكتب)
  const rows = useMemo(() => {
    const out: { c: string[]; h: number; w: number }[][] = [];
    const src = books.length ? books : [{ id: cat, title: cat, cat }];
    let n = 0;
    for (let r = 0; r < 5; r++) {
      const row: { c: string[]; h: number; w: number }[] = [];
      let used = 0;
      while (used < 196) {
        const b = src[n % src.length];
        const h = hash(b.id + n);
        const w = 9 + (h % 4) * 3;
        if (used + w > 196) break;
        row.push({ c: PAL[(h >>> 2) % PAL.length], h: 44 + ((h >>> 5) % 5) * 7, w });
        used += w + 1;
        n++;
      }
      out.push(row);
    }
    return out;
  }, [books, cat]);
  return (
    <button type="button" className="rr-case" onClick={onPick} aria-label={`${cat} — ${books.length} كتابًا`}>
      <span className="rr-plaq">{cat}<i>{books.length}</i></span>
      {rows.map((row, r) => (
        <span className="rr-row" key={r}>
          {row.map((s, k) => (
            <i key={k} style={{ height: s.h, width: s.w, background: `linear-gradient(90deg,${s.c[0]},${s.c[1]} 45%,${s.c[0]})` }} />
          ))}
        </span>
      ))}
    </button>
  );
}

export function RealRoom({ books, cats, onCat }: { books: Bk[]; cats: string[]; onCat: (c: string) => void }) {
  const [yaw, setYaw] = useState(0);
  const [pitch, setPitch] = useState(-4);
  const [drag, setDrag] = useState(false);
  const st = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const list = useMemo(() => cats.filter((c) => books.some((b) => b.cat === c)), [cats, books]);
  // توزيع الفنون على الجدران الأربعة
  const walls = useMemo(() => {
    const per = Math.ceil(list.length / 4) || 1;
    return [0, 1, 2, 3].map((i) => list.slice(i * per, i * per + per));
  }, [list]);

  const down = (e: React.PointerEvent) => {
    st.current = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false };
    setDrag(true);
  };
  const move = (e: React.PointerEvent) => {
    const s = st.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) s.moved = true;
    if (s.moved) {
      setYaw(s.yaw + dx * 0.32);
      setPitch(Math.max(-18, Math.min(10, s.pitch + dy * 0.12)));
    }
  };
  const up = () => {
    const s = st.current;
    st.current = null;
    setDrag(false);
    if (s?.moved) setYaw((y) => Math.round(y / 90) * 90); // يستقر أمام جدار
  };
  // منع نقرة الخزانة بعد السحب
  const click = (e: React.MouseEvent) => {
    if (st.current?.moved) e.stopPropagation();
  };

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const stop = (e: TouchEvent) => e.cancelable && e.preventDefault();
    el.addEventListener('touchmove', stop, { passive: false });
    return () => el.removeEventListener('touchmove', stop);
  }, []);

  const wallStyle = (i: number) => ({ transform: `rotateY(${i * 90}deg) translateZ(${-W / 2}px)` });

  return (
    <div className="rr">
      <style>{CSS}</style>
      <div
        className={`rr-stage${drag ? ' drag' : ''}`}
        ref={stage}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={click}
      >
        <div className="rr-scene" style={{ transform: `translateZ(80px) rotateX(${pitch}deg) rotateY(${yaw}deg)` }}>
          {/* السقف */}
          <div className="rr-ceil" style={{ transform: `translateY(${-H / 2}px) rotateX(-90deg)` }}>
            <span className="rr-beam" style={{ top: '25%' }} />
            <span className="rr-beam" style={{ top: '50%' }} />
            <span className="rr-beam" style={{ top: '75%' }} />
          </div>
          {/* الأرضية */}
          <div className="rr-floor" style={{ transform: `translateY(${H / 2}px) rotateX(90deg)` }}>
            <span className="rr-rug"><span /></span>
          </div>
          {/* الجدران */}
          {[0, 1, 2, 3].map((i) => (
            <div className="rr-wall" key={i} style={wallStyle(i)}>
              <div className="rr-panel" />
              <div className="rr-skirt" />
              <div className="rr-cornice" />
              <div className="rr-cases">
                {walls[i].map((c, k) => (
                  <Fragment key={c}>
                    {i === 2 && k === 1 && (
                      <div className="rr-window" aria-hidden="true"><span /><span /><span /><span /></div>
                    )}
                    <Case cat={c} books={books.filter((b) => b.cat === c)} onPick={() => onCat(c)} />
                  </Fragment>
                ))}
              </div>
            </div>
          ))}
          <div className="rr-chand"><i /><i /><i /></div>
        </div>
        <div className="rr-vig" aria-hidden="true" />
      </div>
      <div className="rr-nav">
        <button type="button" onClick={() => setYaw((y) => Math.round(y / 90) * 90 + 90)} aria-label="يمينًا">›</button>
        <span>اسحب لتدور في الغرفة · المس أي خزانة لتفتح رفوفها</span>
        <button type="button" onClick={() => setYaw((y) => Math.round(y / 90) * 90 - 90)} aria-label="يسارًا">‹</button>
      </div>
    </div>
  );
}

const CSS = `
.rr{position:relative;margin:4px 0 6px}
.rr-stage{position:relative;height:500px;overflow:hidden;border-radius:14px;perspective:620px;perspective-origin:50% 50%;
  background:#0b0603;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;contain:layout paint}
.rr-stage.drag{cursor:grabbing}
.rr-scene{position:absolute;left:50%;top:50%;width:0;height:0;transform-style:preserve-3d;will-change:transform;
  transition:transform .55s cubic-bezier(.22,.61,.36,1)}
.rr-stage.drag .rr-scene{transition:none}
.rr-wall,.rr-floor,.rr-ceil{position:absolute;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.rr-wall{width:${W}px;height:${H}px;left:${-W / 2}px;top:${-H / 2}px;background:linear-gradient(180deg,#3a1b13,#2a120d 60%,#1a0a07);
  overflow:hidden}
.rr-panel{position:absolute;left:0;right:0;bottom:0;height:34%;background:
  repeating-linear-gradient(90deg,rgba(0,0,0,.35) 0 3px,transparent 3px 150px),linear-gradient(180deg,#5a3a1c,#3a2210);
  box-shadow:inset 0 3px 0 #8a5a28}
.rr-skirt{position:absolute;left:0;right:0;bottom:0;height:18px;background:linear-gradient(180deg,#6a4620,#2a170a)}
.rr-cornice{position:absolute;left:0;right:0;top:0;height:26px;background:linear-gradient(180deg,#7a4e22,#4a2c12);box-shadow:0 4px 8px rgba(0,0,0,.6)}
.rr-cases{position:absolute;left:0;right:0;top:46px;bottom:18px;display:flex;justify-content:center;align-items:flex-end;gap:26px;padding:0 20px}
.rr-case{position:relative;flex:0 0 236px;height:340px;display:flex;flex-direction:column;justify-content:flex-end;gap:0;
  border:10px solid #5a3818;border-top-width:26px;border-radius:6px 6px 0 0;padding:0 2px 6px;cursor:pointer;font-family:inherit;
  background:linear-gradient(90deg,#0f0803,#241508 50%,#0f0803);
  box-shadow:inset 0 0 24px rgba(0,0,0,.85),0 0 0 2px #8a5a28,0 14px 22px rgba(0,0,0,.65)}
.rr-plaq{position:absolute;top:-24px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:1px 10px;border-radius:3px;
  background:linear-gradient(180deg,#f3d27a,#b08430);color:#2a1604;font-size:13px;font-weight:700;display:flex;gap:6px;align-items:center}
.rr-plaq i{font-style:normal;font-size:10px;opacity:.7}
.rr-row{display:flex;align-items:flex-end;justify-content:center;gap:1px;height:64px;border-bottom:5px solid #6a4620;
  background:linear-gradient(180deg,rgba(0,0,0,.4),transparent 35%)}
.rr-row i{display:block;border-radius:2px 2px 0 0;box-shadow:inset -2px 0 3px rgba(0,0,0,.5),inset 1px 0 1px rgba(255,255,255,.15)}
.rr-row i:nth-child(5n)::after{content:'';display:block;height:2px;margin-top:8px;background:#e8c25a;opacity:.7}
.rr-floor{width:${W}px;height:${W}px;left:${-W / 2}px;top:${-W / 2}px;
  background:repeating-linear-gradient(90deg,rgba(0,0,0,.28) 0 2px,transparent 2px 60px),repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 180px),linear-gradient(135deg,#6a4220,#432510)}
.rr-rug{position:absolute;inset:18%;border-radius:10px;background:linear-gradient(135deg,#5a1620,#7a1f2d);
  box-shadow:0 0 0 6px #d9b058,0 0 0 9px #3a0a10,0 0 30px rgba(0,0,0,.6);display:grid;place-items:center}
.rr-rug span{width:60%;height:60%;border:3px solid #e8c25a;border-radius:50%;opacity:.7;background:radial-gradient(circle,rgba(232,194,90,.28),transparent 70%)}
.rr-ceil{width:${W}px;height:${W}px;left:${-W / 2}px;top:${-W / 2}px;background:linear-gradient(180deg,#2a1810,#1a0e08)}
.rr-beam{position:absolute;left:0;right:0;height:34px;background:linear-gradient(180deg,#6a4620,#3a2210);box-shadow:0 4px 8px rgba(0,0,0,.6)}
.rr-window{position:relative;flex:0 0 200px;height:300px;align-self:center;display:grid;grid-template:1fr 1fr/1fr 1fr;gap:6px;
  padding:10px;border-radius:120px 120px 4px 4px;background:#3a2210;box-shadow:0 0 0 4px #8a5a28,0 0 60px 20px rgba(255,214,130,.28);z-index:3}
.rr-window span{background:linear-gradient(180deg,#ffe9b0,#f7c86a);opacity:.9}
.rr-window span:nth-child(1){border-radius:100px 0 0 0}.rr-window span:nth-child(2){border-radius:0 100px 0 0}
.rr-clock{position:absolute;left:50%;top:70px;width:92px;height:92px;margin-left:-46px;border-radius:50%;background:radial-gradient(circle,#f6ecd0 55%,#c8a24a 58% 70%,#5a3818 72%);box-shadow:0 4px 10px rgba(0,0,0,.7)}
.rr-clock span{position:absolute;left:50%;top:50%;width:3px;height:30px;background:#2a1604;transform-origin:top center;transform:translate(-50%,0) rotate(150deg);box-shadow:0 0 0 0}
.rr-chand{position:absolute;left:-30px;top:${-H / 2 + 20}px;width:60px;height:60px;display:flex;justify-content:space-between;pointer-events:none;
  transform:translateZ(0)}
.rr-chand i{width:14px;height:14px;border-radius:50%;background:#ffe4a0;box-shadow:0 0 30px 14px rgba(255,200,100,.55)}
.rr-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 45%,transparent 45%,rgba(0,0,0,.65));
  box-shadow:inset 0 0 40px rgba(0,0,0,.6)}
.rr-nav{display:flex;align-items:center;gap:8px;margin-top:8px}
.rr-nav span{flex:1;text-align:center;font-size:11.5px;color:#9fe6c8}
.rr-nav button{width:40px;height:40px;border-radius:50%;border:1px solid rgba(232,194,90,.5);background:rgba(42,9,21,.85);color:#f7dfa0;font-size:22px;font-family:inherit}
@media (prefers-reduced-motion:reduce){.rr-scene{transition:none}}
`;

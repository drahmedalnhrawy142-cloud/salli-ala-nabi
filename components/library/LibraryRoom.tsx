'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

/**
 * قاعة المكتبة: مدخل يمشي فيه الطالب بين خزائن الكتب.
 *
 * مبدأ الأداء: ما يُرسم هو ما في المدى فقط. الخزائن تُرسم لثلاثة أقسام (السابق والحالي والتالي)
 * وكل خزانة عدد spines ثابت، فلا يزيد العمل برفع عدد الكتب في المكتبة.
 * الحركة كلها transform على عنصر واحد (عمل المُركِّب compositor)، ولا تُعاد تخطيطات ولا تُبنى عقد جديدة أثناء السير.
 * إن لم تحقق الأجهزة الضعيفة ميزانية الإطار، تُلغى الحركة المتصلة ويصبح الانتقال فوريًا بدل أن يتقطع.
 */

type Book = { id: string; title: string; author: string; cat: string; sub: string; dir?: string };

const SPINES = 16; // أقصى عدد كتب على الخزانة الواحدة
const VISIBLE = 3; // الخزائن المرسومة: السابق والحالي والتالي

type RoomBay = { cat: string; ids: string[]; count: number };

export function LibraryRoom({
  books,
  onOpen,
  onExit,
  onSlow,
}: {
  books: Book[];
  onOpen: (b: Book) => void;
  onExit: () => void;
  onSlow?: () => void;
}) {
  const byId = useMemo(() => new Map(books.map((b) => [b.id, b] as const)), [books]);
  const [bays, setBays] = useState<RoomBay[] | null>(null);

  // التخطيط في عامل مستقل: الخيط الرئيسي لا يحسب شيئا بعدد الكتب.
  useEffect(() => {
    let dead = false;
    const sync = () => {
      const order: string[] = [];
      const map = new Map<string, string[]>();
      for (const b of books) {
        let ids = map.get(b.cat);
        if (!ids) {
          ids = [];
          map.set(b.cat, ids);
          order.push(b.cat);
        }
        ids.push(b.id);
      }
      if (!dead) setBays(order.map((cat) => ({ cat, ids: map.get(cat)!.slice(0, SPINES), count: map.get(cat)!.length })));
    };
    let worker: Worker | null = null;
    let timer = 0;
    try {
      worker = new Worker(new URL('./roomLayout.worker.ts', import.meta.url));
      worker.onmessage = (e: MessageEvent<RoomBay[]>) => {
        if (!dead) setBays(e.data);
        worker?.terminate();
      };
      worker.onerror = () => {
        worker?.terminate();
        sync();
      };
      worker.postMessage({ books: books.map((b) => ({ id: b.id, title: b.title, author: b.author, cat: b.cat })), spines: SPINES });
      // شبكة أمان: لو لم يرد العامل (متصفح قديم أو CSP) نبنيها هنا.
      timer = window.setTimeout(() => {
        if (!dead) sync();
      }, 1500);
    } catch {
      sync();
    }
    return () => {
      dead = true;
      window.clearTimeout(timer);
      worker?.terminate();
    };
  }, [books]);

  const [idx, setIdx] = useState(0);
  // عرض الخزانة بالبكسل: النسبة المئوية في transform تتحسب على عرض الشريط نفسه فتضلّل، فبنقيس ونحرّك بالبكسل.
  const [bayW, setBayW] = useState(0);
  const [flat, setFlat] = useState(false); // حركة فورية للأجهزة الضعيفة
  const stage = useRef<HTMLDivElement>(null);
  const probe = useRef<{ last: number; slow: number; warm: number }>({ last: 0, slow: 0, warm: 0 });
  const demoted = useRef(false);

  // ميزانية الإطار: نقيس بعد تسخين قصير. تجاوز 22ms يلغي الحركة المتصلة،
  // واستمرار البطء بعد إلغائها معناه أن الجهاز لا يحمل الغرفة، فنرجع للرفوف العادية.
  const watch = useCallback(() => {
    const p = probe.current;
    const now = performance.now();
    if (p.last) {
      if (p.warm < 40) {
        p.warm += 1;
        p.last = now;
        return;
      }
      const dt = now - p.last;
      if (dt > 22) p.slow += 1;
      else if (p.slow > 0) p.slow -= 1;
      if (p.slow >= 2) setFlat(true);
      if (p.slow >= 12 && !demoted.current && onSlow) {
        demoted.current = true;
        onSlow();
      }
    }
    p.last = now;
  }, [onSlow]);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      watch();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [watch]);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const read = () => setBayW(el.clientWidth);
    read();
    let ro: ResizeObserver | null = null;
    try {
      ro = new ResizeObserver(read);
      ro.observe(el);
    } catch {}
    return () => ro?.disconnect();
  }, []);

  const go = useCallback(
    (d: number) => setIdx((i) => Math.max(0, Math.min((bays?.length ?? 1) - 1, i + d))),
    [bays],
  );

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let sx = 0;
    let sy = 0;
    let on = false;
    const down = (e: TouchEvent) => {
      on = true;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    };
    const up = (e: TouchEvent) => {
      if (!on) return;
      on = false;
      const dx = e.changedTouches[0].clientX - sx;
      const dy = e.changedTouches[0].clientY - sy;
      // في RTL السحب لليسار يعني التقدّم
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) go(dx > 0 ? -1 : 1);
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchend', up);
    };
  }, [go]);

  if (!bays || !bays.length) return <p style={{ textAlign: 'center', opacity: 0.7 }}>جارٍ التحميل…</p>;
  const cur = bays[idx];

  return (
    <div className="lroom">
      <style>{CSS}</style>

      <div className="lroom-bar">
        <button type="button" onClick={() => go(-1)} disabled={idx === 0} aria-label="الخزانة السابقة">›</button>
        <div className="lroom-title">
          <b>{cur.cat}</b>
          <small>
            {cur.ids.length} من {cur.count} كتابًا · رف {idx + 1} من {bays.length}
          </small>
        </div>
        <button type="button" onClick={() => go(1)} disabled={idx === bays.length - 1} aria-label="الخزانة التالية">‹</button>
      </div>

      <div className="lroom-dots" role="tablist" aria-label="خزائن القاعة">
        {bays.map((bay, i) => (
          <button
            key={bay.cat}
            type="button"
            role="tab"
            aria-selected={i === idx}
            aria-label={bay.cat}
            className={i === idx ? 'on' : ''}
            onClick={() => setIdx(i)}
          />
        ))}
      </div>

      <div className={`lroom-stage${flat ? ' flat' : ''}`} ref={stage}>
        <div className="lroom-track" style={{ transform: `translate3d(${-idx * bayW}px,0,0)` }}>
          {bays.map((bay, i) =>
            Math.abs(i - idx) >= VISIBLE ? (
              <div className="lroom-bay" key={bay.cat} aria-hidden="true" />
            ) : (
              <div className="lroom-bay" key={bay.cat}>
                <div className="lroom-wall lroom-left" aria-hidden="true">
                  <Shelf n={3} />
                </div>
                <div className="lroom-wall lroom-right" aria-hidden="true">
                  <Shelf n={4} />
                </div>
                <div className="lroom-floor" aria-hidden="true" />
                <div className="lroom-lamp" aria-hidden="true" />

                <div className="lroom-case">
                  <div className="lroom-case-top" aria-hidden="true" />
                  <div className="lroom-spines">
                    {bay.ids.map((id) => byId.get(id)).filter((b): b is Book => !!b).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        className="lroom-spine"
                        onClick={() => onOpen(b)}
                        title={`${b.title} — ${b.author}`}
                      >
                        <span className="lroom-spine-t">{b.title}</span>
                        <span className="lroom-spine-a">{b.author}</span>
                      </button>
                    ))}
                  </div>
                  <div className="lroom-case-base" aria-hidden="true" />
                </div>

                {bay.count > bay.ids.length && (
                  <button type="button" className="lroom-more" onClick={onExit}>
                    باقي كتب الرف ({bay.count - bay.ids.length}) — افتح الفهرس
                  </button>
                )}
              </div>
            ),
          )}
        </div>
      </div>

      <div className="lroom-foot">
        <span>اسحب بين الخزائن، أو استخدم السهمين</span>
        <button type="button" onClick={onExit}>الفهرس والبحث</button>
      </div>
    </div>
  );
}

/** خزانة جانبية مرسومة: خطوط فقط، لا صور، ولا عدد يتغير بعدد الكتب. */
function Shelf({ n }: { n: number }) {
  return (
    <div className="lroom-shelf">
      {Array.from({ length: n }).map((_, r) => (
        <div className="lroom-row" key={r}>
          {Array.from({ length: 9 }).map((__, k) => (
            <i key={k} style={{ opacity: 0.28 + ((r * 7 + k * 3) % 5) * 0.1 }} />
          ))}
        </div>
      ))}
    </div>
  );
}

const CSS = `
.lroom{position:relative;display:flex;flex-direction:column;gap:10px;padding:2px 0 4px}
.lroom-bar{display:flex;align-items:center;gap:8px}
.lroom-bar>button{width:38px;height:38px;flex:0 0 38px;border-radius:50%;border:1px solid rgba(232,194,90,.45);
  background:rgba(42,9,21,.85);color:#f7dfa0;font-size:20px;line-height:1;display:grid;place-items:center;font-family:inherit}
.lroom-bar>button:disabled{opacity:.3}
.lroom-title{flex:1;text-align:center;line-height:1.5}
.lroom-title b{display:block;font-size:15px;font-weight:600;color:#f7dfa0}
.lroom-title small{display:block;font-size:11.5px;color:#9fe6c8}
.lroom-dots{display:flex;gap:5px;justify-content:center;flex-wrap:wrap;padding:0 2px}
.lroom-dots button{width:7px;height:7px;padding:0;border-radius:50%;border:1px solid rgba(232,194,90,.45);background:transparent}
.lroom-dots button.on{background:#e8c25a;border-color:#e8c25a}
.lroom-stage{position:relative;overflow:hidden;border-radius:18px;background:#160a06;
  box-shadow:inset 0 0 60px rgba(0,0,0,.75);perspective:900px;contain:layout paint style}
.lroom-track{display:flex;will-change:transform;transition:transform .45s cubic-bezier(.22,.61,.36,1)}
.lroom-stage.flat .lroom-track{transition:none}
.lroom-bay{position:relative;flex:0 0 100%;height:418px;overflow:hidden}
.lroom-wall{position:absolute;top:0;bottom:0;width:31%;background:linear-gradient(90deg,#2a170c,#120a06);
  display:flex;align-items:center}
.lroom-left{left:0;transform:rotateY(24deg);transform-origin:left center}
.lroom-right{right:0;transform:rotateY(-24deg);transform-origin:right center;justify-content:flex-end}
.lroom-shelf{width:100%;padding:8px 6px;display:flex;flex-direction:column;gap:7px}
.lroom-row{display:flex;align-items:flex-end;gap:3px;height:44px;border-bottom:3px solid #6a4620;
  background:linear-gradient(180deg,rgba(255,220,150,.05),rgba(0,0,0,.25))}
.lroom-row i{display:block;flex:1;height:calc(26px + var(--h,0px));min-height:22px;max-height:40px;
  border-radius:2px 2px 0 0;background:linear-gradient(180deg,#8a2433,#4a1119)}
.lroom-row i:nth-child(3n){background:linear-gradient(180deg,#17705a,#0d3c30)}
.lroom-row i:nth-child(3n+2){background:linear-gradient(180deg,#1f4478,#122745)}
.lroom-floor{position:absolute;left:0;right:0;bottom:0;height:92px;
  background:linear-gradient(180deg,rgba(120,70,30,.42),rgba(20,10,6,.95));
  transform:rotateX(58deg);transform-origin:bottom center}
.lroom-lamp{position:absolute;left:50%;top:-6px;width:150px;height:150px;margin-left:-75px;border-radius:50%;
  background:radial-gradient(circle,rgba(255,214,130,.34),rgba(255,214,130,0) 70%);pointer-events:none}
.lroom-case{position:absolute;left:50%;top:40px;width:71%;margin-left:-35.5%;z-index:2}
.lroom-case-top{height:12px;border-radius:6px 6px 0 0;background:linear-gradient(180deg,#8a5a28,#5a3818);
  box-shadow:0 2px 0 #3a2210}
.lroom-case-base{height:14px;border-radius:0 0 6px 6px;background:linear-gradient(180deg,#5a3818,#2a170a);
  box-shadow:0 -2px 0 #3a2210}
.lroom-spines{display:flex;align-items:flex-end;justify-content:center;gap:4px;padding:8px 9px;
  background:linear-gradient(180deg,#2a170a,#160b05);min-height:302px}
.lroom-spine{flex:0 1 46px;height:262px;border:0;border-radius:3px 3px 0 0;cursor:pointer;padding:8px 3px;
  display:flex;flex-direction:column;justify-content:space-between;align-items:center;gap:6px;
  writing-mode:vertical-rl;text-orientation:mixed;font-family:inherit;
  background:linear-gradient(180deg,#8a2433,#4a1119);color:#ffeec2;
  box-shadow:inset 0 0 0 1px rgba(255,225,160,.22),0 3px 0 rgba(0,0,0,.5)}
.lroom-spine:nth-child(4n+2){background:linear-gradient(180deg,#17705a,#0d3c30)}
.lroom-spine:nth-child(4n+3){background:linear-gradient(180deg,#1f4478,#122745)}
.lroom-spine:nth-child(4n){background:linear-gradient(180deg,#744520,#3a2210)}
.lroom-spine:active{transform:translateY(2px)}
.lroom-spine-t{font-size:12px;line-height:1.4;font-weight:600;max-height:200px;overflow:hidden}
.lroom-spine-a{font-size:10px;opacity:.75;max-height:74px;overflow:hidden}
.lroom-more{position:absolute;left:50%;bottom:8px;transform:translateX(-50%);z-index:3;
  border:1px solid rgba(232,194,90,.5);background:rgba(20,10,6,.9);color:#f7dfa0;
  border-radius:999px;padding:6px 14px;font-size:11.5px;font-family:inherit}
.lroom-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11.5px;color:#9fe6c8}
.lroom-foot button{border:1px solid rgba(232,194,90,.45);background:rgba(42,9,21,.85);color:#f7dfa0;
  border-radius:999px;padding:6px 12px;font-size:11.5px;font-family:inherit}
@media (max-width:380px){.lroom-bay{height:384px}.lroom-spine{height:236px}.lroom-spines{min-height:276px}}
@media (prefers-reduced-motion:reduce){.lroom-track{transition:none}}
`;

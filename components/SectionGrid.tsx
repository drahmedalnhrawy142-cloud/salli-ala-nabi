'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';

/**
 * إدارة سجل الرجوع: ندفع مدخلًا بنفس state الحالية بالظبط (علشان Next.js ما يشوفش حاجة غريبة ويعمل reload)،
 * ونتتبّع الأقسام المفتوحة في مكدّس خاص بنا بدل ما نكتب فيها.
 */
const live = new Map<string, () => void>(); // gid -> يقفل القسم
const stack: string[] = []; // gid لكل مدخل دفعناه
let skip = 0; // عدد أحداث popstate المتوقعة من رجوع برمجي
let wired = false;

function wire() {
  if (wired || typeof window === 'undefined') return;
  wired = true;
  window.addEventListener('popstate', () => {
    if (skip > 0) {
      skip--;
      return;
    }
    const top = stack.pop();
    if (!top) return;
    const close = live.get(top);
    if (close) {
      close();
      try {
        window.scrollTo({ top: 0 });
      } catch {}
      return;
    }
    // مدخل ليتيم (الشبكة اتشالت): نكمل رجوع لحد أقرب قسم حي
    try {
      history.back();
    } catch {}
  });
}

function pushEntry(gid: string) {
  wire();
  try {
    history.pushState(history.state, '');
    stack.push(gid);
  } catch {}
}

/** يقفل مداخل القسم (وأي أقسام داخله) من السجل مرة واحدة. */
function dropEntries(gid: string) {
  const idx = stack.lastIndexOf(gid);
  if (idx < 0) return;
  const k = stack.length - idx;
  stack.splice(idx);
  skip += 1;
  try {
    history.go(-k);
  } catch {
    skip = Math.max(0, skip - 1);
  }
}

export type Sec = {
  id: string;
  label: string;
  icon: string;
  /** وصف قصير يظهر تحت اسم القسم داخل البطاقة */
  hint?: string;
  /** المحتوى: دالة علشان ما يتحمّلش غير لما القسم يتفتح */
  render: () => ReactNode;
  /** يفضل شغّال (مخفي) حتى لو القسم مقفول — للأقسام اللي ليها مهام خلفية */
  keepMounted?: boolean;
  hidden?: boolean;
  /** عنوان المجموعة التي يظهر تحتها القسم (اختياري). الأقسام بلا مجموعة تظهر أولًا بلا عنوان. */
  group?: string;
};

/**
 * شبكة أيقونات: كل قسم أيقونة صغيرة منظمة، ولما تدوس عليها يفتح محتواها
 * (بدل ما كل المحتوى يتفرد على الشاشة). زر الرجوع في الجهاز يقفل القسم.
 */
export function SectionGrid({
  secs,
  onOpenChange,
  command,
  groupOrder,
}: {
  secs: Sec[];
  /** ترتيب عناوين المجموعات؛ ما لم يُذكر يأتي بعد المذكور بترتيب ظهوره */
  groupOrder?: string[];
  onOpenChange?: (id: string | null) => void;
  /** فتح قسم برمجيًا (مثلًا من الفهرس إلى المصحف). غيّر n لتنفيذ الأمر. */
  command?: { id: string; n: number } | null;
}) {
  const gid = useId();
  const [open, setOpen] = useState<string | null>(null);
  const cb = useRef(onOpenChange);
  cb.current = onOpenChange;

  const set = useCallback((id: string | null) => {
    setOpen(id);
    cb.current?.(id);
  }, []);
  // سجّل القسم علشان رجوع الجهاز يقدر يقفله
  useEffect(() => {
    live.set(gid, () => set(null));
    return () => {
      live.delete(gid);
    };
  }, [gid, set]);

  const lastCmd = useRef(0);
  useEffect(() => {
    if (command && command.n !== lastCmd.current) {
      lastCmd.current = command.n;
      openSec(command.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  function openSec(id: string) {
    if (open === null) pushEntry(gid);
    set(id);
    try {
      window.scrollTo({ top: 0 });
    } catch {}
  }

  function back() {
    set(null);
    try {
      window.scrollTo({ top: 0 });
    } catch {}
    dropEntries(gid);
  }

  const visible = secs.filter((s) => !s.hidden);
  const cur = visible.find((s) => s.id === open) || null;
  const groups: { t: string; items: Sec[] }[] = [];
  for (const s of visible) {
    const t = s.group || '';
    let g = groups.find((x) => x.t === t);
    if (!g) groups.push((g = { t, items: [] }));
    g.items.push(s);
  }
  const rank = (t: string) => {
    if (!t) return -1;
    const i = (groupOrder || []).indexOf(t);
    return i < 0 ? 999 : i;
  };
  groups.sort((a, b) => rank(a.t) - rank(b.t));

  return (
    <div className="sg">
      {!cur && (
        <nav aria-label="الأقسام">
          {groups.map((g) => (
            <section key={g.t} className="sg-sec">
              {g.t && <h2 className="sg-gh"><span>{g.t}</span></h2>}
              <div className="sg-grid">
                {g.items.map((s) => (
                  <button key={s.id} type="button" className="sg-tile" onClick={() => openSec(s.id)}>
                    <span className="sg-ico" aria-hidden="true">
                      {s.icon}
                    </span>
                    <span className="sg-lbl">{s.label}</span>
                    {s.hint && <span className="sg-hint">{s.hint}</span>}
                  </button>
                ))}
              </div>
            </section>
          ))}
        </nav>
      )}

      {cur && (
        <div className="sg-bar">
          <button type="button" className="sg-back" onClick={back} aria-label="رجوع">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <span className="sg-bar-ico" aria-hidden="true">{cur.icon}</span>
          <span className="sg-bar-title">{cur.label}</span>
        </div>
      )}

      {visible.map((s) => {
        const on = s.id === open;
        if (!on && !s.keepMounted) return null;
        return (
          <div key={s.id} className="sg-body" hidden={!on}>
            {s.render()}
          </div>
        );
      })}

      <style>{`
        .sg-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
          margin: 0 0 8px;
        }
        .sg-sec { margin: 0 0 18px; }
        .sg-gh {
          display: flex; align-items: center; gap: 10px; margin: 8px 2px 12px;
          font-family: var(--font-ruqaa), serif; font-weight: 700; font-size: 20px; color: #f3d77a;
          text-shadow: 0 1px 2px rgba(0,0,0,.8);
        }
        .sg-gh::before, .sg-gh::after { content: ''; flex: 1; height: 8px; opacity: .85;
          background: linear-gradient(90deg, transparent, #d9ae3c); clip-path: polygon(0 50%, 100% 0, 100% 100%); }
        .sg-gh::before { order: 2; transform: scaleX(-1); }
        .sg-gh span { order: 1; }
        .sg-gh::after { order: 0; }
        .sg-tile {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          gap: 8px;
          padding: 16px 6px 13px;
          min-height: 122px;
          min-width: 0;
          border-radius: 18px;
          border: 1.5px solid #c9a032;
          background:
            radial-gradient(120% 90% at 50% 0%, rgba(150, 38, 58, .55), rgba(60, 10, 24, .0) 70%),
            repeating-linear-gradient(45deg, rgba(255,255,255,.03) 0 2px, transparent 2px 5px),
            linear-gradient(180deg, #3d0b19, #1d050c);
          box-shadow: inset 0 0 0 3px #260711, inset 0 0 0 4px rgba(232,194,90,.45), inset 0 -14px 22px rgba(0,0,0,.45), 0 5px 12px rgba(0,0,0,.5);
          color: #f3d77a;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: transform 0.12s ease, border-color 0.2s ease;
        }
        .sg-tile::before, .sg-tile::after { content: ''; position: absolute; width: 11px; height: 11px; border: 1.5px solid #e8c25a; opacity: .8; pointer-events: none; }
        .sg-tile::before { top: 7px; left: 7px; border-right: 0; border-bottom: 0; border-top-left-radius: 6px; }
        .sg-tile::after { bottom: 7px; right: 7px; border-left: 0; border-top: 0; border-bottom-right-radius: 6px; }
        .sg-tile:active { transform: scale(0.95); border-color: #fff0b8; }
        .sg-ico {
          display: grid;
          place-items: center;
          width: 54px;
          height: 54px;
          border-radius: 50%;
          background: radial-gradient(circle at 35% 28%, #5a1424, #1d050c 75%);
          border: 2px solid #d9ae3c;
          box-shadow: 0 0 0 2px #1d050c, 0 0 0 3px rgba(232,194,90,.5), inset 0 2px 6px rgba(0,0,0,.7), 0 2px 5px rgba(0,0,0,.6);
          font-size: 26px;
          line-height: 1;
        }
        .sg-lbl {
          font-family: var(--font-ruqaa), var(--font-kufi), serif;
          font-weight: 700;
          font-size: 16px;
          line-height: 1.4;
          text-align: center;
          text-shadow: 0 1px 2px rgba(0,0,0,.8);
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          word-break: normal;
          hyphens: auto;
          -webkit-hyphens: auto;
        }
        .sg-hint {
          font-family: var(--font-kufi), sans-serif;
          font-size: 11.5px;
          line-height: 1.4;
          color: rgba(255, 233, 170, 0.62);
          text-align: center;
          max-width: 100%;
          min-width: 0;
          overflow-wrap: anywhere;
          word-break: normal;
          hyphens: auto;
          -webkit-hyphens: auto;
        }
        .sg-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0 0 14px;
          padding: 8px 12px;
          border-radius: 16px;
          border: 1.5px solid #c9a032;
          background: linear-gradient(180deg, #4a0e1e, #240610);
          box-shadow: inset 0 0 0 3px #240610, inset 0 0 0 4px rgba(232,194,90,.4), 0 6px 14px rgba(0,0,0,.55);
          position: sticky;
          top: 8px;
          z-index: 6;
        }
        .sg-back {
          display: grid;
          place-items: center;
          width: 38px;
          height: 38px;
          border-radius: 50%;
          border: 2px solid #d9ae3c;
          background: radial-gradient(circle at 35% 28%, #6a1a2c, #240610 75%);
          box-shadow: inset 0 2px 5px rgba(0,0,0,.6);
          color: #f3d77a;
          cursor: pointer;
        }
        .sg-bar-ico { font-size: 20px; }
        .sg-bar-title {
          font-family: var(--font-ruqaa), var(--font-kufi), serif;
          font-weight: 700;
          font-size: 20px;
          color: #f3d77a;
          text-shadow: 0 1px 2px rgba(0,0,0,.8);
          min-width: 0;
          overflow-wrap: anywhere;
          hyphens: auto;
          -webkit-hyphens: auto;
        }
        /* لغات طويلة النصوص (ru/de/fr/es): البطاقة تتسع، والخط يصغر مع عرض البطاقة
           علشان أطول كلمة تفضل جوه البطاقة بدل ما تتقطع في نصها. العربي مش داخل هنا. */
        :is(html:lang(ru), html:lang(de), html:lang(fr), html:lang(es)) .sg-tile { container-type: inline-size; }
        :is(html:lang(ru), html:lang(de), html:lang(fr), html:lang(es)) .sg-lbl { font-size: min(16px, 14cqw); }
        :is(html:lang(ru), html:lang(de), html:lang(fr), html:lang(es)) .sg-hint { font-size: min(11.5px, 11.5cqw); }
        :is(html:lang(ru), html:lang(de), html:lang(fr), html:lang(es)) .sg-bar-title { font-size: min(20px, 18cqw); }
        .sg-body[hidden] { display: none; }
      `}</style>
    </div>
  );
}

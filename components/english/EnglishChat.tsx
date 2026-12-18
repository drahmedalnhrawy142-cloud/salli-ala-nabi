'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toAr, lsGet, lsSet } from '@/components/quran/data';

/**
 * محادثات الإنجليزية: كل محادثة جُمل متبادلة؛ المس أي جملة فتظهر ترجمتها وطريقة نطقها بالحروف العربية
 * ويُنطق لك الإنجليزي بصوت الجهاز (speechSynthesis) عادي أو ببطء. زر واحد يحمّل كل المحادثات للاستخدام بلا نت.
 */

type Idx = { id: string; t: string; ic: string; n: number };
type Line = [string, string, string, string]; // [المتحدث، إنجليزي، عربي، نطق]
type Conv = { id: string; t: string; l: Line[] };

const CACHE = 'sn-v1';
const OFF_KEY = 'off.v1';

function useVoice() {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setOk(false);
      return;
    }
    const pick = () => {
      const vs = window.speechSynthesis.getVoices().filter((v) => /^en[-_]/i.test(v.lang) || v.lang === 'en');
      const best = vs.find((v) => /en[-_]US/i.test(v.lang) && v.localService) || vs.find((v) => /en[-_]US/i.test(v.lang)) || vs[0] || null;
      setVoice(best);
      if (vs.length) setOk(true);
    };
    pick();
    window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    const t = setTimeout(() => {
      if (!window.speechSynthesis.getVoices().length) setOk(true); // بعض الأجهزة تنطق بصوتها الافتراضي بلا قائمة
    }, 1500);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', pick);
      clearTimeout(t);
    };
  }, []);
  const speak = useCallback(
    (text: string, opt: { rate?: number; pitch?: number; onend?: () => void } = {}) => {
      try {
        const ss = window.speechSynthesis;
        ss.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        if (voice) u.voice = voice;
        u.rate = opt.rate ?? 0.92;
        u.pitch = opt.pitch ?? 1;
        u.onend = () => opt.onend?.();
        u.onerror = () => opt.onend?.();
        ss.speak(u);
      } catch {
        opt.onend?.();
      }
    },
    [voice],
  );
  const stop = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }, []);
  return { speak, stop, ok };
}

export function EnglishChat() {
  const [idx, setIdx] = useState<Idx[] | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [cur, setCur] = useState<Conv | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [done, setDone] = useState<Record<string, number>>(() => lsGet<Record<string, number>>('en.done', {}));
  const [off, setOff] = useState<boolean>(() => !!(lsGet<Record<string, number>>(OFF_KEY, {}) || {}).english);
  const [dl, setDl] = useState<number | null>(null);
  const run = useRef(0);
  const { speak, stop, ok } = useVoice();

  useEffect(() => {
    fetch('/english/index.json')
      .then((r) => r.json())
      .then(setIdx)
      .catch(() => setErr('تعذّر تحميل المحادثات. اتصل بالإنترنت مرة، أو حمّلها من زر التحميل.'));
    return () => {
      run.current++;
      stop();
    };
  }, [stop]);

  const openConv = async (i: Idx) => {
    setErr('');
    try {
      const r = await fetch(`/english/${i.id}.json`);
      const c = (await r.json()) as Conv;
      setCur(c);
      setOpen(null);
      setPlaying(null);
      try {
        window.scrollTo({ top: 0 });
      } catch {}
    } catch {
      setErr('تعذّر فتح المحادثة بدون نت. حمّل المحادثات أولًا وأنت متصل.');
    }
  };

  const back = () => {
    run.current++;
    stop();
    setPlaying(null);
    setCur(null);
  };

  const markDone = (id: string) => {
    const nd = { ...done, [id]: Date.now() };
    setDone(nd);
    lsSet('en.done', nd);
  };

  const sayLine = (n: number) => {
    if (!cur) return;
    run.current++;
    setPlaying(null);
    setOpen(n);
    speak(cur.l[n][1], { rate: 0.9 });
  };
  const sayLineSlow = (n: number) => {
    if (!cur) return;
    run.current++;
    speak(cur.l[n][1], { rate: 0.55 });
  };

  const playAll = () => {
    if (!cur) return;
    const my = ++run.current;
    const step = (n: number) => {
      if (my !== run.current) return;
      if (n >= cur.l.length) {
        setPlaying(null);
        markDone(cur.id);
        return;
      }
      setPlaying(n);
      setOpen(n);
      const [who, en] = cur.l[n];
      speak(en, { rate: 0.9, pitch: who === 'A' ? 1 : 1.25, onend: () => setTimeout(() => step(n + 1), 450) });
    };
    step(0);
  };
  const stopAll = () => {
    run.current++;
    stop();
    setPlaying(null);
  };

  const download = async () => {
    if (!idx || dl !== null) return;
    if (!('caches' in window)) {
      setErr('المتصفح لا يدعم التخزين للاستخدام بدون نت.');
      return;
    }
    setDl(0);
    setErr('');
    try {
      const c = await caches.open(CACHE);
      const files = ['/english/index.json', ...idx.map((i) => `/english/${i.id}.json`)];
      let n = 0;
      let fail = 0;
      for (const f of files) {
        try {
          const r = await fetch(f, { cache: 'reload' });
          if (r.ok) await c.put(f, r);
          else fail++;
        } catch {
          fail++;
        }
        n++;
        setDl(Math.round((n / files.length) * 100));
      }
      if (!fail) {
        const o = lsGet<Record<string, number>>(OFF_KEY, {}) || {};
        lsSet(OFF_KEY, { ...o, english: Date.now() });
        setOff(true);
      } else setErr(`تعذّر تحميل ${toAr(fail)} ملفًّا. تأكد من الاتصال وأعد المحاولة.`);
    } catch {
      setErr('تعذّر التحميل (ربما المساحة ممتلئة).');
    }
    setDl(null);
  };

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (idx || []).filter((i) => !k || i.t.includes(k) || i.id.includes(k));
  }, [idx, q]);

  const total = idx?.length || 0;
  const doneN = idx ? idx.filter((i) => done[i.id]).length : 0;

  return (
    <div className="en-wrap" dir="rtl">
      <style>{CSS}</style>
      {!cur && (
        <>
          <div className="en-top">
            <b>
              {toAr(total)} محادثة · {toAr(idx ? idx.reduce((a, i) => a + i.n, 0) : 0)} جملة
            </b>
            <span>أنجزت {toAr(doneN)} من {toAr(total)}</span>
          </div>
          <button type="button" className={`en-dl${off ? ' ok' : ''}`} onClick={download} disabled={dl !== null}>
            {dl !== null ? `جارٍ التحميل… ${toAr(dl)}٪` : off ? '✅ محمّلة للاستخدام بدون نت · اضغط للتحديث' : '⬇️ حمّل كل المحادثات للاستخدام بدون نت (مرة واحدة)'}
          </button>
          {!ok && <p className="en-note">جهازك لا يدعم النطق الصوتي، لكن الترجمة وطريقة النطق مكتوبتان.</p>}
          <input className="en-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن موضوع: مطعم، سفر، دكتور…" />
          {err && <p className="en-err">{err}</p>}
          <div className="en-grid">
            {list.map((i) => (
              <button key={i.id} type="button" className={`en-card${done[i.id] ? ' d' : ''}`} onClick={() => openConv(i)}>
                <span className="en-ic">{i.ic}</span>
                <b>{i.t}</b>
                <i>{toAr(i.n)} جملة{done[i.id] ? ' · ✓' : ''}</i>
              </button>
            ))}
          </div>
          <p className="en-note">المس أي جملة داخل المحادثة لتظهر ترجمتها ونطقها وتسمعها. النطق بالحروف العربية تقريبي للمساعدة، والصوت الإنجليزي من جهازك.</p>
        </>
      )}

      {cur && (
        <>
          <div className="en-bar">
            <button type="button" onClick={back}>← المحادثات</button>
            <b>{cur.t}</b>
          </div>
          <div className="en-ctl">
            {playing === null ? (
              <button type="button" className="en-play" onClick={playAll}>▶ شغّل المحادثة كاملة</button>
            ) : (
              <button type="button" className="en-play stop" onClick={stopAll}>⏹ إيقاف</button>
            )}
            <button type="button" className="en-ghost" onClick={() => markDone(cur.id)}>{done[cur.id] ? '✓ أنجزتها' : 'علّمها منجزة'}</button>
          </div>
          <div className="en-chat">
            {cur.l.map((ln, n) => (
              <div key={n} className={`en-row ${ln[0] === 'A' ? 'a' : 'b'}${playing === n ? ' now' : ''}`}>
                <button type="button" className="en-b" onClick={() => (open === n ? setOpen(null) : sayLine(n))}>
                  <span dir="ltr" lang="en">{ln[1]}</span>
                </button>
                {open === n && (
                  <div className="en-det">
                    <p className="ar">{ln[2]}</p>
                    <p className="pr">{ln[3]}</p>
                    <div className="en-acts">
                      <button type="button" onClick={() => sayLine(n)}>🔊 اسمع</button>
                      <button type="button" onClick={() => sayLineSlow(n)}>🐢 ببطء</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const CSS = `
.en-wrap{display:flex;flex-direction:column;gap:10px;font-family:var(--font-kufi),sans-serif;color:#f5e6c8}
.en-top{display:flex;justify-content:space-between;align-items:center;font-size:13px}
.en-top b{color:#f3d77a}.en-top span{opacity:.7;font-size:12px}
.en-dl{padding:11px 12px;border-radius:14px;border:1.5px solid rgba(232,194,90,.6);background:linear-gradient(180deg,#5a1230,#3a0a1e);color:#f7dfa0;font-family:inherit;font-size:13.5px;font-weight:700}
.en-dl.ok{border-color:rgba(120,220,160,.55);color:#bff0d4}
.en-q{padding:11px 14px;border-radius:14px;border:1px solid rgba(232,194,90,.35);background:rgba(20,6,12,.7);color:#fff1d0;font-family:inherit;font-size:14px}
.en-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.en-card{display:flex;flex-direction:column;align-items:center;gap:3px;padding:14px 8px;border-radius:16px;border:1px solid rgba(232,194,90,.35);
  background:linear-gradient(180deg,rgba(74,14,30,.95),rgba(34,6,16,.95));color:#f7dfa0;font-family:inherit}
.en-card.d{border-color:rgba(120,220,160,.5)}
.en-ic{font-size:28px}.en-card b{font-size:14px}.en-card i{font-style:normal;font-size:11px;opacity:.65}
.en-note{margin:0;font-size:11.5px;line-height:1.8;opacity:.65;text-align:center}
.en-err{margin:0;padding:8px 12px;border-radius:12px;background:rgba(120,20,20,.5);font-size:12.5px;color:#ffd0c0}
.en-bar{display:flex;align-items:center;justify-content:space-between;gap:8px}
.en-bar b{color:#f3d77a;font-size:16px}
.en-bar button,.en-ghost{padding:7px 12px;border-radius:999px;border:1px solid rgba(232,194,90,.5);background:rgba(42,9,21,.85);color:#f7dfa0;font-family:inherit;font-size:12.5px}
.en-ctl{display:flex;gap:8px;align-items:center}
.en-play{flex:1;padding:12px;border-radius:14px;border:0;background:linear-gradient(180deg,#f7dd93,#d3a63a);color:#2a0610;font-family:inherit;font-size:14.5px;font-weight:700}
.en-play.stop{background:linear-gradient(180deg,#ffb4a0,#d6573a)}
.en-chat{display:flex;flex-direction:column;gap:10px;padding-bottom:20px}
.en-row{display:flex;flex-direction:column;max-width:88%;gap:6px}
.en-row.a{align-self:flex-start;align-items:flex-start}.en-row.b{align-self:flex-end;align-items:flex-end}
.en-b{padding:10px 14px;border-radius:16px;border:1px solid rgba(232,194,90,.3);font-family:inherit;font-size:15.5px;line-height:1.5;text-align:left;color:#fff4d8}
.en-row.a .en-b{background:linear-gradient(180deg,#4a0e1e,#2c0812);border-top-right-radius:4px}
.en-row.b .en-b{background:linear-gradient(180deg,#1d3a2c,#0f2219);border-top-left-radius:4px}
.en-row.now .en-b{box-shadow:0 0 0 2px #f3d77a,0 0 18px rgba(243,215,122,.4)}
.en-det{padding:10px 12px;border-radius:14px;background:rgba(18,6,10,.9);border:1px solid rgba(232,194,90,.25);display:flex;flex-direction:column;gap:5px}
.en-det p{margin:0}.en-det .ar{font-size:15px;color:#fff1d0}.en-det .pr{font-size:13.5px;color:#9fe6c8}
.en-acts{display:flex;gap:7px;margin-top:2px}
.en-acts button{padding:6px 12px;border-radius:999px;border:1px solid rgba(232,194,90,.5);background:rgba(74,14,30,.9);color:#f7dfa0;font-family:inherit;font-size:12.5px}
`;

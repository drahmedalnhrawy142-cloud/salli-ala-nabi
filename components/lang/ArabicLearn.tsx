'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toAr } from '@/components/quran/data';

/**
 * «عربي تعليمي»: عربي فصيح هو اللغة الهدف — الجملة العربية هي اللي بتتنطق،
 * وتحت كل جملة ترجمتها بالألمانية والروسية والإسبانية.
 *
 * البيانات بنفس شكل باقي اللغات: public/lang/arteach.index.json (١٠٢ مشهد)
 * و public/lang/arteach.json (المشاهد) و public/lang/arteach/audio.json (ملفات الصوت).
 * سطر الحوار: [المتحدث، الجملة العربية، الألماني، الروسي، الإسباني].
 * لو الملف الصوتي مش موجود بعد، بيتنطق بصوت الجهاز العربي بدل ما يبان مكسور.
 */
type Line = [string, string, ...string[]];
type Scene = { id: string; t: string; ic?: string; lv?: number; l: Line[] };
type Idx = { id: string; t: string; ic?: string; n: number; lv?: number; k?: string };

const BASE = '/lang/arteach';
const SHOW: { i: number; code: string }[] = [
  { i: 2, code: 'DE' },
  { i: 3, code: 'RU' },
  { i: 4, code: 'ES' },
  { i: 5, code: 'EN' },
  { i: 6, code: 'TR' },
  { i: 7, code: 'ID' },
  { i: 8, code: 'MS' },
  { i: 9, code: 'UR' },
  { i: 10, code: 'BN' },
];

// في تطبيق الأندرويد الملفات بتتحمّل من الموقع زي باقي اللغات
const SITE = 'https://salli-ala-nabi.vercel.app';
const isNativeApp = () => {
  try {
    return !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
};
const audioUrl = (u: string) =>
  typeof window !== 'undefined' && /^\/lang\/[a-z]+\/audio\//.test(u) && isNativeApp() ? SITE + u : u;

export function ArabicLearn() {
  const [list, setList] = useState<Idx[] | null>(null);
  const [pack, setPack] = useState<Record<string, Scene> | null>(null);
  const [audio, setAudio] = useState<Record<string, string[]>>({});
  const [open, setOpen] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [playing, setPlaying] = useState<number | null>(null);
  const [slow, setSlow] = useState(false);
  const [rec, setRec] = useState<boolean | null>(null); // null = لسه ما اتجربش
  const [err, setErr] = useState('');
  const aud = useRef<HTMLAudioElement | null>(null);
  const run = useRef(0);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const [i, p, a] = await Promise.all([
          fetch(`${BASE}.index.json`).then((r) => (r.ok ? r.json() : [])),
          fetch(`${BASE}.json`).then((r) => (r.ok ? r.json() : null)),
          fetch(`${BASE}/audio.json`).then((r) => (r.ok ? r.json() : {})),
        ]);
        if (!live) return;
        if (!Array.isArray(i) || !i.length || !p) {
          setErr('empty');
          return;
        }
        setList(i as Idx[]);
        setPack(p as Record<string, Scene>);
        setAudio(a || {});
      } catch {
        if (live) setErr('offline');
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const stop = useCallback(() => {
    run.current++;
    try {
      aud.current?.pause();
    } catch {}
    aud.current = null;
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    setPlaying(null);
  }, []);

  useEffect(() => () => stop(), [stop]);

  /** صوت الجهاز العربي: احتياطي لما الملف المسجّل لسه ما نزلش */
  const speak = useCallback((text: string, rate: number, onend?: () => void) => {
    try {
      const ss = window.speechSynthesis;
      if (!ss) {
        onend?.();
        return;
      }
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ar-EG';
      const ar = ss.getVoices().filter((v) => /^ar([-_]|$)/i.test(v.lang));
      const male = ar.find((v) => /(maged|majed|hazem|hamza|omar|ali|tarik|shakir|hamdan|mohamed|naayf)/i.test(v.name));
      if (male || ar[0]) u.voice = male || ar[0];
      u.rate = rate;
      u.pitch = 0.9;
      u.onend = () => onend?.();
      u.onerror = () => onend?.();
      ss.speak(u);
    } catch {
      onend?.();
    }
  }, []);

  const scene = open && pack ? pack[open] : null;

  const playLine = useCallback(
    (n: number, onend?: () => void) => {
      if (!scene) return;
      const line = scene.l[n];
      if (!line) return;
      const url = audio[scene.id]?.[n];
      setPlaying(n);
      if (!url) {
        setRec(false);
        speak(line[1], slow ? 0.7 : 0.9, () => {
          setPlaying((p) => (p === n ? null : p));
          onend?.();
        });
        return;
      }
      stop();
      setPlaying(n);
      const a = new Audio(audioUrl(url));
      a.playbackRate = slow ? 0.75 : 1;
      a.onended = () => {
        setPlaying((p) => (p === n ? null : p));
        onend?.();
      };
      a.onerror = () => {
        setRec(false);
        speak(line[1], slow ? 0.7 : 0.9, () => {
          setPlaying((p) => (p === n ? null : p));
          onend?.();
        });
      };
      aud.current = a;
      a.play().then(
        () => setRec(true),
        () => {
          setRec(false);
          speak(line[1], slow ? 0.7 : 0.9, () => {
            setPlaying((p) => (p === n ? null : p));
            onend?.();
          });
        },
      );
    },
    [scene, audio, slow, speak, stop],
  );

  /** تشغيل المشهد كله ورا بعضه */
  const playScene = useCallback(() => {
    if (!scene) return;
    const mine = ++run.current;
    const step = (n: number) => {
      if (mine !== run.current || n >= scene.l.length) {
        setPlaying(null);
        return;
      }
      playLine(n, () => step(n + 1));
    };
    step(0);
  }, [scene, playLine]);

  const shown = useMemo(() => {
    if (!list) return [];
    const t = q.trim();
    if (!t) return list;
    return list.filter((s) => (s.t + ' ' + (s.k || '')).includes(t));
  }, [list, q]);

  const n = (v: number) => toAr(v);

  function openScene(id: string) {
    stop();
    setRec(null);
    setOpen(id);
    try {
      window.scrollTo({ top: 0 });
    } catch {}
  }
  function back() {
    stop();
    setOpen(null);
    setQ('');
  }

  if (err) return <p className="al-msg">المشهد لسه ما نزلش</p>;
  if (!list) return <p className="al-msg">…</p>;

  if (!scene) {
    return (
      <div className="al-wrap">
        <input
          className="al-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="ابحث في هذا الموضوع…"
          aria-label="ابحث في هذا الموضوع…"
        />
        <ul className="al-scenes">
          {shown.map((s) => (
            <li key={s.id}>
              <button type="button" className="al-scene" onClick={() => openScene(s.id)}>
                <span className="al-ic" aria-hidden="true">{s.ic || '🗣️'}</span>
                <span className="al-scene-t">{s.t}</span>
                <span className="al-scene-n">{`${n(s.n)} جملة`}</span>
              </button>
            </li>
          ))}
        </ul>
        <style>{`
          .al-wrap { display: flex; flex-direction: column; gap: 10px; }
          .al-msg { text-align: center; padding: 24px 12px; opacity: .8; }
          .al-search {
            width: 100%; box-sizing: border-box; padding: 10px 14px; border-radius: 999px;
            border: 1px solid rgba(232,194,90,.35); background: rgba(255,255,255,.05);
            color: #fff1c4; font-family: var(--font-ruqaa), serif; font-size: .95rem;
          }
          .al-search::placeholder { color: rgba(255,241,196,.45); }
          .al-scenes { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
          .al-scene {
            width: 100%; display: flex; align-items: center; gap: 10px; text-align: right;
            padding: 10px 12px; border-radius: 14px; cursor: pointer;
            border: 1px solid rgba(232,194,90,.18); background: rgba(255,255,255,.035);
            color: #fff1c4; font-family: var(--font-ruqaa), serif; font-size: 1rem;
          }
          .al-scene:hover { border-color: rgba(232,194,90,.5); background: rgba(232,194,90,.08); }
          .al-ic { font-size: 1.25rem; line-height: 1; }
          .al-scene-t { flex: 1 1 auto; }
          .al-scene-n { flex: 0 0 auto; font-family: var(--font-kufi), sans-serif; font-size: .72rem; color: rgba(255,241,196,.55); }
        `}</style>
      </div>
    );
  }

  return (
    <div className="al-wrap">
      <div className="al-bar">
        <button type="button" className="al-back" onClick={back} aria-label="رجوع">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
        <span className="al-ic" aria-hidden="true">{scene.ic || '🗣️'}</span>
        <div className="al-ttl">
          <h2>{scene.t}</h2>
          <p className="al-sub">{`${n(scene.l.length)} جملة · عربي فصيح`}</p>
        </div>
      </div>

      <div className="al-ctl">
        <button type="button" className="al-btn" onClick={playScene}>
          شغّل المشهد
        </button>
        <button
          type="button"
          className={`al-btn al-slow${slow ? ' al-on' : ''}`}
          onClick={() => setSlow((s) => !s)}
          aria-pressed={slow}
        >
          ببطء
        </button>
        {rec === false && <span className="al-tag">صوت الجهاز</span>}
      </div>

      <ol className="al-lines">
        {scene.l.map((line, i) => (
          <li key={i} className={`al-line${playing === i ? ' al-live' : ''}`}>
            <div className="al-ar-row">
              <span className="al-spk" aria-hidden="true">{line[0]}</span>
              <p className="al-ar">{line[1]}</p>
              <button
                type="button"
                className="al-play"
                onClick={() => (playing === i ? stop() : playLine(i))}
                aria-label="اسمع الجملة"
              >
                {playing === i ? '■' : '▶'}
              </button>
            </div>
            <div className="al-tr">
              {SHOW.filter((c) => line[c.i]).map((c) => (
                <p key={c.code} className="al-tr-row">
                  <span className="al-code">{c.code}</span>
                  <span className="al-tr-txt" dir="auto">
                    {line[c.i]}
                  </span>
                </p>
              ))}
            </div>
          </li>
        ))}
      </ol>

      <style>{`
        .al-wrap { display: flex; flex-direction: column; gap: 10px; }
        .al-bar { display: flex; align-items: center; gap: 8px; }
        .al-back {
          flex: 0 0 auto; width: 32px; height: 32px; border-radius: 50%; cursor: pointer;
          display: grid; place-items: center; transform: scaleX(-1);
          border: 1px solid rgba(232,194,90,.4); background: transparent; color: #e8c25a;
        }
        .al-ic { font-size: 1.6rem; margin: 0; line-height: 1; }
        .al-ttl h2 { margin: 0; font-family: var(--font-ruqaa), serif; font-size: 1.2rem; color: #fff1c4; }
        .al-sub { margin: 2px 0 0; font-family: var(--font-kufi), sans-serif; font-size: .75rem; color: rgba(255,241,196,.65); }
        .al-ctl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .al-btn {
          font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: .92rem;
          padding: 8px 16px; border-radius: 999px; cursor: pointer;
          border: 1px solid rgba(232,194,90,.5); background: rgba(232,194,90,.14); color: #f1d77a;
        }
        .al-slow { background: transparent; color: #e8c25a; }
        .al-slow.al-on { background: rgba(232,194,90,.22); color: #f6e49c; }
        .al-tag { font-family: var(--font-kufi), sans-serif; font-size: .75rem; color: rgba(255,241,196,.6); }
        .al-lines { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
        .al-line {
          padding: 12px 12px 10px; border-radius: 16px;
          background: rgba(255,255,255,.035); border: 1px solid rgba(232,194,90,.18);
          transition: border-color .2s, background .2s;
        }
        .al-line.al-live { border-color: rgba(232,194,90,.7); background: rgba(232,194,90,.09); }
        .al-ar-row { display: flex; align-items: center; gap: 8px; }
        .al-spk {
          flex: 0 0 auto; width: 22px; height: 22px; border-radius: 50%;
          display: grid; place-items: center; font: 700 11px var(--font-kufi), sans-serif;
          color: #1b1205; background: linear-gradient(180deg, #ffe9a0, #d6a83a);
        }
        .al-ar { flex: 1 1 auto; margin: 0; font-family: var(--font-ruqaa), serif; font-size: 1.3rem; line-height: 1.9; color: #fff6d8; }
        .al-play {
          flex: 0 0 auto; width: 34px; height: 34px; border-radius: 50%; cursor: pointer;
          border: 1px solid rgba(232,194,90,.55); background: rgba(232,194,90,.16);
          color: #f1d77a; font-size: .8rem; line-height: 1;
        }
        .al-tr { margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(232,194,90,.22); display: flex; flex-direction: column; gap: 4px; }
        .al-tr-row { display: flex; align-items: baseline; gap: 8px; margin: 0; }
        .al-code {
          flex: 0 0 auto; font: 700 10px var(--font-kufi), sans-serif; letter-spacing: .5px;
          color: #c9a24a; border: 1px solid rgba(201,162,74,.4); border-radius: 5px; padding: 1px 4px;
        }
        .al-tr-txt { font-size: .92rem; line-height: 1.6; color: rgba(255,255,255,.82); }
      `}</style>
    </div>
  );
}

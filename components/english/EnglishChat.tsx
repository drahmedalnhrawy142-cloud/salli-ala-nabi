'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toAr, lsGet, lsSet } from '@/components/quran/data';

/**
 * محادثات الإنجليزية: مشاهد سينمائية قصيرة، كل مشهد موقف حقيقي بين شخصيات رجالة، والجمل هي سطور الحوار.
 * المس أي سطر فتظهر ترجمته وطريقة نطقه بالحروف العربية ويُنطق لك الإنجليزي بصوت الجهاز (speechSynthesis) عادي أو ببطء.
 * زر واحد يحمّل كل المشاهد للاستخدام بلا نت.
 */

type Idx = { id: string; t: string; ic: string; n: number; lv?: number; k?: string };
type Line = [string, string, ...string[]]; // [المتحدث، النص، ثم الترجمات]

// عربي تعليمي: الجملة عربية منطوقة، والترجمات في الأعمدة ٢ وما بعدها
// الإنجليزية أولًا (تحت العربية مباشرة)، وبعدها باقي اللغات بالترتيب
const TRS = [
  { i: 5, code: 'EN' },
  { i: 2, code: 'DE' },
  { i: 3, code: 'RU' },
  { i: 4, code: 'ES' },
  { i: 6, code: 'TR' },
  { i: 7, code: 'ID' },
  { i: 8, code: 'MS' },
  { i: 9, code: 'UR' },
  { i: 10, code: 'BN' },
];
const SPK: Record<string, string> = { A: 'سارة', B: 'أحمد', C: 'سارة', D: 'أحمد', E: 'سارة' };
type Conv = { id: string; t: string; ic?: string; lv?: number; d?: string; ch?: Record<string, string>; l: Line[] };

const OFF_KEY = 'off.v1';

const LV = [
  { n: 1, t: 'مبتدئ' },
  { n: 2, t: 'متوسط' },
  { n: 3, t: 'متقدم' },
];

// أصوات إنجليزية معروفة بأنها رجالية: نفضّلها حتى لا يخرج صوت أنثوي من الجهاز
const MALE = /(alex|aaron|daniel|fred|tom\b|david|mark\b|james|guy|ryan|brian|christopher|eric|matthew|nathan|oliver|arthur|george|liam|ravi|rishi|diego|jorge|juan|carlos|miguel|mohamed|omar|tarik|ali|hassan|youssef|karim|maged|majed|hazem|hamza|adam|andrew|jason|justin|kevin|marcus|paul|peter|richard|robert|steven|stephen|thomas|tony|william|yuri|juri|dmitri|dmitry|pavel|maksim|maxim|aleksandr|alexandr|sergei|sergey|andrei|ivan|artem|nikolai|pablo|enrique|javier|alejandro|klaus|stefan|hans|dieter|markus|wolfgang|lukas|jonas|felix)/i;
const FEMALE = /(samantha|victoria|karen|moira|tessa|fiona|susan|allison|ava|nicky|joanna|salli|kendra|kimberly|ivy|zira|aria|jenny|michelle|sonia|libby|natasha|female|woman|zoe|sara|emma|olivia|amy|anna|kate|kathy|claire|serena|veena|lekha|paulina|monica|luciana|isabela|renata|camila|alice|amelie|audrey|chantal|gabrielle|julie|lea|marie|sophie|amelia|catherine|linda|heather|samantha|milena|katya|tatiana|tatyana|irina|alena|yelena|elena|olga|helena|katja|julia|mariska|vicki|aleksandra)/i;

// لغة النطق: كل لغة بتتنطق بصوتها هي، مش بصوت إنجليزي
const LOCALE: Record<string, string> = { en: 'en-US', ru: 'ru-RU', es: 'es-ES', de: 'de-DE' };
const LNAME: Record<string, string> = { ru: 'روسي', es: 'إسباني', de: 'ألماني' };

function useVoice(loc: string) {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setOk(false);
      return;
    }
    const pre = loc.slice(0, 2).toLowerCase();
    const re = new RegExp('^' + pre + '([-_]|$)', 'i');
    const pick = () => {
      const all = window.speechSynthesis.getVoices().filter((v) => re.test(v.lang));
      const male = all.filter((v) => MALE.test(v.name) && !FEMALE.test(v.name));
      const best = male.find((v) => v.localService) || male[0] || all.find((v) => !FEMALE.test(v.name)) || all[0] || null;
      setVoice(best);
      if (all.length) setOk(true);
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
  }, [loc]);
  const speak = useCallback(
    (text: string, opt: { rate?: number; pitch?: number; onend?: () => void } = {}) => {
      try {
        const ss = window.speechSynthesis;
        ss.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = loc;
        if (voice) u.voice = voice;
        u.rate = opt.rate ?? 0.92;
        u.pitch = opt.pitch ?? 0.85;
        u.onend = () => opt.onend?.();
        u.onerror = () => opt.onend?.();
        ss.speak(u);
      } catch {
        opt.onend?.();
      }
    },
    [voice, loc],
  );
  const stop = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }, []);
  return { speak, stop, ok };
}

// درجات صوت رجالية مختلفة لكل شخصية (كلها أقل من ١ حتى لا يطلع صوت نسائي)
const PITCH: Record<string, number> = { A: 0.85, B: 0.7, C: 1, D: 0.6, E: 0.9 };

async function readCached(url: string, cacheName: string): Promise<Response | null> {
  try {
    if (!('caches' in window)) return null;
    const c = await caches.open(cacheName);
    return (await c.match(url)) || null;
  } catch {
    return null;
  }
}

async function getJson<T>(url: string, cacheName: string): Promise<T> {
  try {
    const r = await fetch(url);
    if (r.ok) return (await r.json()) as T;
  } catch {}
  const m = await readCached(url, cacheName);
  if (m) return (await m.json()) as T;
  throw new Error('offline');
}

// في تطبيق الأندرويد ملفات الصوت (٩٦ ميجا) مش جوّه التطبيق، بتتحمّل من الموقع وقت الاستماع أو زر «تحميل للاستخدام بدون نت».
const SITE = 'https://salli-ala-nabi.vercel.app';
const isNativeApp = () => {
  try {
    return !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();
  } catch {
    return false;
  }
};
const audioUrl = (u: string) =>
  typeof window !== 'undefined' && /^\/(english|lang\/[a-z]+)\/audio\//.test(u) && isNativeApp() ? SITE + u : u;

export function EnglishChat({ lang = 'en', teach = false }: { lang?: string; teach?: boolean } = {}) {
  // الإنجليزية ليها تسجيلات صوتية ومخزنها الخاص؛ باقي اللغات نصّية لحد ما صوتها يخلص
  // teach: نفس الشاشات بالضبط، لكن المحتوى عربي والترجمات تحته
  const EN = !teach && lang === 'en';
  const BASE = teach ? '/lang/arteach' : EN ? '/english' : `/lang/${lang}`;
  // كل لغة بتتحمّل في ملف واحد بدل ١٠٢ ملف — أسرع على الموبايل وأخف
  const PACK_URL = teach ? '/lang/arteach.json' : `/lang/${lang}.json`;
  const IDX_URL = teach ? '/lang/arteach.index.json' : EN ? '/english/index.json' : `/lang/${lang}.index.json`;
  const CACHE = teach ? 'salli-arteach-v1' : EN ? 'salli-english-v1' : `salli-lang-${lang}-v1`;
  const DONE_KEY = teach ? 'arteach.done' : EN ? 'en.done' : `${lang}.done`;
  const OFF_ID = teach ? 'arteach' : lang;
  const [idx, setIdx] = useState<Idx[] | null>(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [lv, setLv] = useState(0);
  const [cur, setCur] = useState<Conv | null>(null);
  const [pack, setPack] = useState<Record<string, Conv> | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [playing, setPlaying] = useState<number | null>(null);
  const [done, setDone] = useState<Record<string, number>>(() => lsGet<Record<string, number>>(DONE_KEY, {}));
  const [off, setOff] = useState<boolean>(() => !!(lsGet<Record<string, number>>(OFF_KEY, {}) || {})[OFF_ID]);
  const [dl, setDl] = useState<number | null>(null);
  const [audio, setAudio] = useState<Record<string, string[]>>({});
  const run = useRef(0);
  const aud = useRef<HTMLAudioElement | null>(null);
  const objUrl = useRef<string | null>(null);
  const LOC = teach ? 'ar-EG' : LOCALE[lang] ?? 'en-US';
  const lname = LNAME[lang] ?? '';
  const { speak, stop, ok } = useVoice(LOC);

  useEffect(() => {
    if (!EN) {
      getJson<Record<string, Conv>>(PACK_URL, CACHE)
        .then(setPack)
        .catch(() => {});
    }
  }, [EN, PACK_URL, CACHE]);

  useEffect(() => {
    const fail = () => setErr('تعذّر تحميل المشاهد. اتصل بالإنترنت مرة، أو حمّلها من زر التحميل.');
    if (EN) getJson<Idx[]>('/english/index.json', CACHE).then(setIdx).catch(fail);
    else if (teach) getJson<Idx[]>(IDX_URL, CACHE).then(setIdx).catch(fail);
    else
      getJson<Idx[]>(IDX_URL, CACHE)
        .then(setIdx)
        .catch(() => getJson<Idx[]>('/english/index.json', CACHE).then(setIdx).catch(fail));
    return () => {
      run.current++;
      stop();
    };
  }, [EN, teach, IDX_URL, CACHE, stop]);

  // تسجيلات صوتية جاهزة للجمل (لو موجودة) — بتغلب صوت الجهاز. أي لغة ينزل لها ملف صوت بتقرأه لوحدها
  useEffect(() => {
    getJson<Record<string, string[]>>(`${BASE}/audio.json`, CACHE)
      .then(setAudio)
      .catch(() => setAudio({}));
  }, [BASE, CACHE]);

  // مقاطع المشهد بتتحمّل قبل ما يبدأ، فالجملة اللي بعدها تبدأ في نفس لحظة ما اللي قبلها تخلص
  const blobs = useRef<string[]>([]);
  const dropBlobs = useCallback(() => {
    blobs.current.forEach((u) => {
      try {
        URL.revokeObjectURL(u);
      } catch {}
    });
    blobs.current = [];
  }, []);
  const srcOf = useCallback(
    async (rawUrl: string) => {
      const url = audioUrl(rawUrl);
      try {
        if (typeof window !== 'undefined' && 'caches' in window) {
          const c = await caches.open(CACHE);
          const m = await c.match(url);
          if (m) {
            const b = URL.createObjectURL(await m.blob());
            blobs.current.push(b);
            return b;
          }
        }
      } catch {}
      return url;
    },
    [CACHE],
  );
  const stopAudio = useCallback(() => {
    try {
      aud.current?.pause();
    } catch {}
    aud.current = null;
    if (objUrl.current) {
      try {
        URL.revokeObjectURL(objUrl.current);
      } catch {}
      objUrl.current = null;
    }
  }, []);
  const haltAll = useCallback(() => {
    stop();
    stopAudio();
    dropBlobs();
  }, [stop, stopAudio, dropBlobs]);
  useEffect(() => () => stopAudio(), [stopAudio]);

  // يشغّل ملف الصوت لو موجود (من الكاش أو الشبكة)، ولو مفيش يرجع لصوت الجهاز
  const playOne = useCallback(
    async (convId: string, n: number, text: string, who: string, fileRate: number, voiceRate: number, onend?: () => void) => {
      const rawUrl = audio[convId]?.[n];
      const url = rawUrl ? audioUrl(rawUrl) : rawUrl;
      const fallback = () => speak(text, { rate: voiceRate, pitch: PITCH[who] ?? 0.85, onend });
      if (!url) {
        fallback();
        return;
      }
      stopAudio();
      let src = url;
      try {
        if (typeof window !== 'undefined' && 'caches' in window) {
          const c = await caches.open(CACHE);
          const m = await c.match(url);
          if (m) {
            src = URL.createObjectURL(await m.blob());
            objUrl.current = src;
          }
        }
      } catch {}
      try {
        const a = new Audio(src);
        a.playbackRate = fileRate;
        a.onended = () => onend?.();
        a.onerror = () => {
          stopAudio();
          fallback();
        };
        aud.current = a;
        await a.play();
      } catch {
        stopAudio();
        fallback();
      }
    },
    [audio, speak, stopAudio],
  );

  const openConv = async (i: Idx) => {
    setErr('');
    try {
      let c: Conv | undefined = EN ? undefined : pack?.[i.id];
      if (!c && EN) c = await getJson<Conv>(`${BASE}/${i.id}.json`, CACHE);
      if (!c) {
        const p = await getJson<Record<string, Conv>>(PACK_URL, CACHE);
        setPack(p);
        c = p[i.id];
      }
      if (!c) throw new Error('missing');
      setCur(c);
      setOpen(null);
      setPlaying(null);
      try {
        window.scrollTo({ top: 0 });
      } catch {}
    } catch {
      setErr('تعذّر فتح المشهد بدون نت. حمّل المشاهد أولًا وأنت متصل.');
    }
  };

  const back = () => {
    run.current++;
    haltAll();
    setPlaying(null);
    setCur(null);
  };

  const markDone = (id: string) => {
    const nd = { ...done, [id]: Date.now() };
    setDone(nd);
    lsSet(DONE_KEY, nd);
  };

  const sayLine = (n: number) => {
    if (!cur) return;
    run.current++;
    setPlaying(null);
    setOpen(n);
    haltAll();
    playOne(cur.id, n, cur.l[n][1], cur.l[n][0], 0.9, 0.9);
  };
  const sayLineSlow = (n: number) => {
    if (!cur) return;
    run.current++;
    haltAll();
    playOne(cur.id, n, cur.l[n][1], cur.l[n][0], 0.75, 0.55);
  };

  // كل مقاطع المشهد بتتجهّز مرة واحدة قبل ما يبدأ، وكل سطر بيبدأ في نفس لحظة ما اللي قبله يخلص
  const playAll = async () => {
    if (!cur) return;
    const my = ++run.current;
    const conv = cur;
    const urls = audio[conv.id] ?? [];
    const srcs: (string | null)[] = [];
    for (let n = 0; n < conv.l.length; n++) srcs.push(urls[n] ? await srcOf(urls[n]) : null);
    if (my !== run.current) {
      dropBlobs();
      return;
    }
    const els = srcs.map((src) => {
      if (!src) return null;
      const a = new Audio(src);
      a.preload = 'auto';
      a.playbackRate = 0.9;
      return a;
    });
    els.forEach((a) => {
      try {
        a?.load();
      } catch {}
    });
    const step = (n: number) => {
      if (my !== run.current) return;
      if (n >= conv.l.length) {
        setPlaying(null);
        markDone(conv.id);
        return;
      }
      setPlaying(n);
      setOpen(n);
      const [who, text] = conv.l[n];
      const go = () => {
        if (my === run.current) step(n + 1);
      };
      const fallback = () => speak(text, { rate: 0.9, pitch: PITCH[who] ?? 0.85, onend: go });
      const a = els[n];
      if (!a) {
        fallback();
        return;
      }
      a.onended = go;
      a.onerror = fallback;
      try {
        a.currentTime = 0;
      } catch {}
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') pr.catch(fallback);
    };
    step(0);
  };
  const stopAll = () => {
    run.current++;
    haltAll();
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
      const hasAudio = Object.keys(audio).length > 0;
      const files = [
        IDX_URL,
        ...(hasAudio ? [`${BASE}/audio.json`] : []),
        ...(EN ? idx.map((i) => `${BASE}/${i.id}.json`) : [PACK_URL]),
        ...(hasAudio ? Object.values(audio).flat().map(audioUrl) : []),
      ];
      let n = 0;
      let fail = 0;
      let skip = 0;
      for (const f of files) {
        try {
          const r = await fetch(f, { cache: 'reload' });
          if (r.ok) await c.put(f, r);
          else if (teach && f.includes('/audio/')) skip++; // تسجيلات لسه ما وصلتش
          else fail++;
        } catch {
          if (teach && f.includes('/audio/')) skip++;
          else fail++;
        }
        n++;
        setDl(Math.round((n / files.length) * 100));
      }
      if (!fail) {
        const o = lsGet<Record<string, number>>(OFF_KEY, {}) || {};
        lsSet(OFF_KEY, { ...o, [OFF_ID]: Date.now() });
        setOff(true);
      } else setErr(`تعذّر تحميل ${toAr(fail)} ملفًّا. تأكد من الاتصال وأعد المحاولة.`);
    } catch {
      setErr('تعذّر التحميل (ربما المساحة ممتلئة).');
    }
    setDl(null);
  };

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return (idx || []).filter((i) => {
      if (lv && i.lv !== lv) return false;
      if (!k) return true;
      return i.t.toLowerCase().includes(k) || (i.k || '').toLowerCase().includes(k) || i.id.includes(k);
    });
  }, [idx, q, lv]);

  const total = idx?.length || 0;
  const totalLines = idx ? idx.reduce((a, i) => a + i.n, 0) : 0;
  const doneN = idx ? idx.filter((i) => done[i.id]).length : 0;

  return (
    <div className="en-wrap" dir="rtl">
      <style>{CSS}</style>
      {!cur && (
        <>
          <div className="en-top">
            <b>
              {toAr(total)} مشهد · {toAr(totalLines)} جملة
            </b>
            <span>أنجزت {toAr(doneN)} من {toAr(total)}</span>
          </div>
          <button type="button" className={`en-dl${off ? ' ok' : ''}`} onClick={download} disabled={dl !== null}>
            {dl !== null ? `جارٍ التحميل… ${toAr(dl)}٪` : off ? '✅ محمّلة للاستخدام بدون نت · اضغط للتحديث' : '⬇️ حمّل كل المشاهد للاستخدام بدون نت (مرة واحدة)'}
          </button>
          {!ok && <p className="en-note">جهازك لا يدعم النطق الصوتي، لكن الترجمة وطريقة النطق مكتوبتان.</p>}
          <input className="en-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن موقف: مطار، مقابلة شغل، ورشة…" />
          <div className="en-lv">
            <button type="button" className={!lv ? 'on' : ''} onClick={() => setLv(0)}>الكل</button>
            {LV.map((x) => (
              <button key={x.n} type="button" className={lv === x.n ? 'on' : ''} onClick={() => setLv(x.n)}>
                {x.t}
              </button>
            ))}
          </div>
          {err && <p className="en-err">{err}</p>}
          <div className="en-grid">
            {list.map((i) => (
              <button key={i.id} type="button" className={`en-card${done[i.id] ? ' d' : ''}`} onClick={() => openConv(i)}>
                <span className="en-ic">{i.ic}</span>
                <b>{i.t}</b>
                <i>
                  {i.lv ? `${LV[i.lv - 1].t} · ` : ''}
                  {toAr(i.n)} جملة{done[i.id] ? ' · ✓' : ''}
                </i>
              </button>
            ))}
          </div>
          {teach ? (
            <p className="en-note">كل مشهد موقف حقيقي من الحياة اليومية، بجمل عربية منطوقة وتحتها ترجمتها. المس أي جملة تسمعها وتشوف ترجماتها. التسجيل البشري بيوصل مشهدًا مشهدًا، وأي جملة لسه من غير تسجيل بتتنطق بصوت جهازك.</p>
          ) : EN ? (
            <p className="en-note">كل مشهد موقف حقيقي بحوار بين شخصين، من أول الكلام لآخره. المس أي جملة داخل المشهد لتظهر ترجمتها ونطقها وتسمعها. النطق بالحروف العربية تقريبي للمساعدة، والصوت الإنجليزي تسجيل بشري مسجّل داخل التطبيق.</p>
          ) : (
            <p className="en-note">نفس المشاهد الـ١٢٣ مترجمة، بالعنوان العربي وتحته لغة المشهد. المس أي جملة تظهر ترجمتها ونطقها بالحروف العربية وتسمعها.{Object.keys(audio).length ? ' كل جملة ليها تسجيل صوتي مسجّل.' : ok ? ` صوت ${lname} من جهازك دلوقتي، والتسجيل البشري لسه بيُسجَّل.` : ` جهازك مالوش صوت ${lname} مثبّت، فالترجمة والنطق مكتوبين.`}</p>
          )}
        </>
      )}

      {cur && (
        <>
          <div className="en-bar">
            <button type="button" onClick={back}>← المشاهد</button>
            <b>{cur.t}</b>
          </div>
          {cur.d && <p className="en-brief">{cur.d}</p>}
          <div className="en-ctl">
            {playing === null ? (
              <button type="button" className="en-play" onClick={playAll}>▶ شغّل المشهد كامل</button>
            ) : (
              <button type="button" className="en-play stop" onClick={stopAll}>⏹ إيقاف</button>
            )}
            <button type="button" className="en-ghost" onClick={() => markDone(cur.id)}>{done[cur.id] ? '✓ أنجزته' : 'علّمه منجزًا'}</button>
          </div>
          <div className="en-chat">
            {cur.l.map((ln, n) => (
              <div key={n} className={`en-row ${ln[0] === 'B' || ln[0] === 'D' ? 'b' : ln[0] === 'C' || ln[0] === 'E' ? 'c' : 'a'}${playing === n ? ' now' : ''}`}>
                {(cur.ch?.[ln[0]] || (teach ? SPK[ln[0]] : '')) && <span className="en-who">{cur.ch?.[ln[0]] || SPK[ln[0]]}</span>}
                <button type="button" className="en-b" onClick={() => (open === n ? setOpen(null) : sayLine(n))}>
                  <span dir={teach ? 'rtl' : 'ltr'} lang={teach ? 'ar' : LOC.slice(0, 2)}>{ln[1]}</span>
                </button>
                {open === n && (
                  <div className="en-det">
                    {teach ? (
                      TRS.filter((t) => ln[t.i]).map((t) => (
                        <p key={t.code} className="tr">
                          <span className="en-code">{t.code}</span>
                          <span dir="auto">{ln[t.i]}</span>
                        </p>
                      ))
                    ) : (
                      <>
                        <p className="ar">{ln[2]}</p>
                        <p className="pr">{ln[3]}</p>
                      </>
                    )}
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
.en-lv{display:flex;gap:7px}
.en-lv button{flex:1;padding:7px 6px;border-radius:999px;border:1px solid rgba(232,194,90,.35);background:rgba(30,7,16,.7);color:#e9d3a2;font-family:inherit;font-size:12.5px}
.en-lv button.on{background:linear-gradient(180deg,#f7dd93,#d3a63a);color:#2a0610;font-weight:700;border-color:transparent}
.en-grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
.en-card{display:flex;flex-direction:column;align-items:center;gap:3px;padding:14px 8px;border-radius:16px;border:1px solid rgba(232,194,90,.35);
  background:linear-gradient(180deg,rgba(74,14,30,.95),rgba(34,6,16,.95));color:#f7dfa0;font-family:inherit}
.en-card.d{border-color:rgba(120,220,160,.5)}
.en-ic{font-size:28px}.en-card b{font-size:13.5px;line-height:1.35;text-align:center}.en-card i{font-style:normal;font-size:10.5px;opacity:.65;white-space:nowrap;letter-spacing:0}
.en-note{margin:0;font-size:11.5px;line-height:1.8;opacity:.65;text-align:center}
.en-err{margin:0;padding:8px 12px;border-radius:12px;background:rgba(120,20,20,.5);font-size:12.5px;color:#ffd0c0}
.en-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:nowrap}
.en-bar b{color:#f3d77a;font-size:15px;text-align:left;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.en-bar button{flex:0 0 auto}
.en-bar button,.en-ghost{padding:7px 12px;border-radius:999px;border:1px solid rgba(232,194,90,.5);background:rgba(42,9,21,.85);color:#f7dfa0;font-family:inherit;font-size:12.5px}
.en-brief{margin:0;padding:10px 12px;border-radius:14px;background:rgba(20,8,12,.75);border:1px dashed rgba(232,194,90,.3);font-size:12.5px;line-height:1.9;color:#e8d6ae}
.en-ctl{display:flex;gap:8px;align-items:center}
.en-play{flex:1;padding:12px;border-radius:14px;border:0;background:linear-gradient(180deg,#f7dd93,#d3a63a);color:#2a0610;font-family:inherit;font-size:14.5px;font-weight:700}
.en-play.stop{background:linear-gradient(180deg,#ffb4a0,#d6573a)}
.en-chat{display:flex;flex-direction:column;gap:10px;padding-bottom:20px}
.en-row{display:flex;flex-direction:column;max-width:88%;gap:4px}
.en-row.a{align-self:flex-start;align-items:flex-start}.en-row.b{align-self:flex-end;align-items:flex-end}.en-row.c{align-self:center;align-items:center}
.en-who{font-size:11px;color:#f3d77a;opacity:.85;padding:0 6px}
.en-b{padding:10px 14px;border-radius:16px;border:1px solid rgba(232,194,90,.3);font-family:inherit;font-size:15.5px;line-height:1.5;text-align:left;color:#fff4d8}
.en-row.a .en-b{background:linear-gradient(180deg,#4a0e1e,#2c0812);border-top-right-radius:4px}
.en-row.b .en-b{background:linear-gradient(180deg,#1d3a2c,#0f2219);border-top-left-radius:4px}.en-row.c .en-b{background:linear-gradient(180deg,#16324a,#0b1c2a);border-radius:16px 16px 16px 16px;border-color:rgba(160,210,240,.35)}
.en-row.now .en-b{box-shadow:0 0 0 2px #f3d77a,0 0 18px rgba(243,215,122,.4)}
.en-det{padding:10px 12px;border-radius:14px;background:rgba(18,6,10,.9);border:1px solid rgba(232,194,90,.25);display:flex;flex-direction:column;gap:5px}
.en-det p{margin:0}.en-det .ar{font-size:15px;color:#fff1d0}.en-det .pr{font-size:13.5px;color:#9fe6c8}
.en-det .tr{display:flex;gap:7px;align-items:baseline;font-size:13.5px;color:#e8d6ae;line-height:1.6}
.en-det .tr .en-code{flex:0 0 auto;font-size:10px;font-weight:700;letter-spacing:.5px;color:#2a0610;background:rgba(232,194,90,.75);border-radius:5px;padding:1px 5px}
.en-det .tr span:last-child{flex:1 1 auto;min-width:0}
.en-acts{display:flex;gap:7px;margin-top:2px}
.en-acts button{padding:6px 12px;border-radius:999px;border:1px solid rgba(232,194,90,.5);background:rgba(74,14,30,.9);color:#f7dfa0;font-family:inherit;font-size:12.5px}
.en-soon{display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:999px;border:1px dashed rgba(232,194,90,.45);background:rgba(232,194,90,.08);color:#e9d3a2;font-size:12px;opacity:.9}
.en-soon.wide{flex:1;justify-content:center;text-align:center;line-height:1.6;padding:9px 12px}
`;

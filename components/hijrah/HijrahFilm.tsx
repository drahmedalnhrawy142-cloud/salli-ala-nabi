'use client';

// الهجرة إلى المدينة — الصفحة نفسها بقت الفيلم.
// فيلم المرجع شغّال جوّه الصفحة بمشغّل يوتيوب (IFrame API) مليان الشاشة من الحرف للحرف،
// وعليه طبقة ترجمة من عندنا: مسارات في subs.ts، والمشاهد بيختار اللغة من قائمة صغيرة.
// التوقيت بيتقرأ من المشغّل نفسه (getCurrentTime) كل ٢٠٠ مللي، مش تخمين.
// الصوت مكتوم افتراضيًا (المتصفحات بتمنع التشغيل التلقائي بالصوت) وبزرار واضح يشغّله.

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HAS_SUBS, TRACKS, cueAt } from './subs';

const VIDEO_ID = 'LpLJgmeXf5M';

type YTPlayer = {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  destroy: () => void;
  /** إلغاء تحميل موديول (captions/cc): بيقفل كابشن يوتيوب نفسه */
  unloadModule?: (m: string) => void;
  setOption?: (module: string, option: string, value: unknown) => void;
  setSize?: (w: number, h: number) => void;
  getIframe?: () => HTMLIFrameElement;
  getPlayerState?: () => number;
};

type YTGlobal = {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => YTPlayer;
};

let apiPromise: Promise<void> | null = null;
function loadApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  const w = window as unknown as { YT?: YTGlobal; onYouTubeIframeAPIReady?: () => void };
  if (w.YT?.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<void>((resolve) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    document.head.appendChild(s);
  });
  return apiPromise;
}

/** كابشن يوتيوب بيتقفل بالكامل: الترجمة الوحيدة اللي تظهر هي بتاعتنا */
function killYouTubeCaptions(p: YTPlayer) {
  try {
    p.unloadModule?.('captions');
    p.unloadModule?.('cc');
    p.setOption?.('captions', 'track', {});
    p.setOption?.('captions', 'reload', true);
  } catch {}
}

const btn: React.CSSProperties = {
  border: '1px solid rgba(255,235,190,.45)',
  background: 'rgba(12,10,8,.62)',
  color: '#f4e7c8',
  borderRadius: 12,
  padding: '8px 12px',
  fontSize: 13,
  fontFamily: 'inherit',
  cursor: 'pointer',
  backdropFilter: 'blur(6px)',
};

export function HijrahFilm() {
  const [open, setOpen] = useState(true);
  const [sound, setSound] = useState(false);
  const [trackId, setTrackId] = useState('ar');
  const [cap, setCap] = useState('');
  const host = useRef<HTMLDivElement | null>(null);
  const wrap = useRef<HTMLDivElement | null>(null);
  // لو الـAPI ما جاش أصلًا (شبكة بتحجب youtube.com/iframe_api) الفيلم لازم يشتغل برضه
  const [apiFailed, setApiFailed] = useState(false);
  /** المشغّل فتح بس الفيلم مش شغّال (autoplay اتمنع أو الشبكة بطيئة): بنعرض زرار تشغيل بتاعنا */
  const [stalled, setStalled] = useState(false);
  const player = useRef<YTPlayer | null>(null);
  const trackRef = useRef(trackId);
  trackRef.current = trackId;

  // المشغّل + قراءة الوقت منه
  useEffect(() => {
    if (!open) return;
    let dead = false;
    let tick = 0;
    // مهلة قصيرة: لو الـAPI ما جهزش، نعرض iframe عادي بدل شاشة سودا
    const guard = window.setTimeout(() => {
      if (!dead && !player.current) setApiFailed(true);
    }, 7000);
    loadApi().then(() => {
      if (dead || !host.current) return;
      const YT = (window as unknown as { YT: YTGlobal }).YT;
      // مقاس صريح بالبكسل قبل الخلق: المشغّل بياخد مقاسه من الحاوية في لحظة الإنشاء
      host.current.style.width = window.innerWidth + 'px';
      host.current.style.height = window.innerHeight + 'px';
      player.current = new YT.Player(host.current, {
        videoId: VIDEO_ID,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          iv_load_policy: 3,
          cc_load_policy: 0,
          host: 'https://www.youtube-nocookie.com',
          hl: 'ar',
          origin: window.location.origin,
        },
        events: {
          onReady: (e: { target: YTPlayer }) => {
            window.clearTimeout(guard);
            player.current = e.target;
            fit();
            // إعادة الضبط بعد لحظة: بعض المتصفحات بتخطّط الحاوية متأخر
            window.setTimeout(fit, 350);
            window.setTimeout(fit, 1400);
            killYouTubeCaptions(e.target);
            e.target.playVideo();
          },
          // يوتيوب بيرجّع الكابشن لو المشغّل عمل reload أو الزائر غيّر الحالة — بنقفله كل مرة
          onStateChange: (e: { target: YTPlayer; data: number }) => {
            if (e.data === 1 || e.data === 2 || e.data === 3 || e.data === 5) killYouTubeCaptions(e.target);
          },
        },
      });
      const born = Date.now();
      tick = window.setInterval(() => {
        const p = player.current;
        if (!p || typeof p.getCurrentTime !== 'function') return;
        try {
          const st = p.getPlayerState?.() ?? -1;
          if (st === 1) setStalled(false);
          else if (st !== 3 && Date.now() - born > 6000) setStalled(true);
        } catch {}
        const tr = TRACKS.find((x) => x.id === trackRef.current);
        const next = cueAt(tr, p.getCurrentTime() || 0);
        setCap((c) => (c === next ? c : next));
      }, 200);
    });
    return () => {
      dead = true;
      window.clearTimeout(guard);
      window.clearInterval(tick);
      try {
        player.current?.destroy();
      } catch {}
      player.current = null;
    };
  }, [open]);

  // المشغّل لازم ياخد مقاس الشاشة بالظبط: على الموبايل كان بيرسم نفسه في مربع صغير فوق
  const fit = useCallback(() => {
    const p = player.current;
    const box = wrap.current?.getBoundingClientRect();
    const W = Math.round(box?.width || window.innerWidth);
    const H = Math.round(box?.height || window.innerHeight);
    // مربع ١٦:٩ متمركز جوّه الشاشة: مشغّل يوتيوب بيرسم ١٦:٩ جوّه الـiframe،
    // فلو الـiframe ملي الشاشة بالطول بيرسم الشريط فوق ويسيب الباقي أسود
    const w = Math.max(160, Math.min(W, Math.round((H * 16) / 9)));
    const h = Math.round((w * 9) / 16);
    const left = Math.round((W - w) / 2);
    const top = Math.round((H - h) / 2);
    try {
      p?.setSize?.(w, h);
      const f = p?.getIframe?.();
      if (f) {
        f.style.position = 'absolute';
        f.style.inset = 'auto';
        f.style.left = left + 'px';
        f.style.top = top + 'px';
        f.style.width = w + 'px';
        f.style.height = h + 'px';
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!open) return;
    const onResize = () => fit();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [open, fit]);

  /** ملء الشاشة + قفل الاتجاه على الأفقي لو المتصفح بيسمح (أندرويد بيسيبه، iOS غالبًا لأ) */
  const goFullscreen = useCallback(async () => {
    const el = wrap.current as (HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> }) | null;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (el?.requestFullscreen) await el.requestFullscreen();
      else if (el?.webkitRequestFullscreen) await el.webkitRequestFullscreen();
    } catch {}
    try {
      const so = (screen as unknown as { orientation?: { lock?: (o: string) => Promise<void> } }).orientation;
      if (so?.lock && document.fullscreenElement) await so.lock('landscape');
    } catch {}
    window.setTimeout(fit, 250);
    window.setTimeout(fit, 900);
  }, [fit]);

  useEffect(() => {
    const onFs = () => {
      window.setTimeout(fit, 250);
      window.setTimeout(fit, 900);
    };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [fit]);

  const toggleSound = useCallback(() => {
    setSound((v) => {
      const next = !v;
      try {
        if (next) player.current?.unMute();
        else player.current?.mute();
      } catch {}
      return next;
    });
  }, []);

  if (!open) {
    return (
      <div style={{ padding: '26px 14px', textAlign: 'center' }}>
        <button onClick={() => setOpen(true)} style={{ ...btn, border: '1px solid #c9b18a', background: '#fffaf0', color: '#4a3a22', padding: '12px 22px', fontSize: 15 }}>
          افتح الفيلم
        </button>
      </div>
    );
  }

  const track = TRACKS.find((x) => x.id === trackId);

  // على body مباشرةً: الفيلم لازم يغطي شريط التنقّل السفلي كمان، مش بس محتوى القسم
  return createPortal(
    <div ref={wrap} dir="rtl" style={{ position: 'fixed', inset: 0, zIndex: 50000, background: '#000' }}>
      {/* الفيلم ١٦:٩ أفقي: على شاشة بالطول بيبقى شريط متمركز بخلفية سودا — مش مليان مستحيل */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#000' }}>
        <div ref={host} style={{ width: 'min(100%, calc(100dvh * 16 / 9))', aspectRatio: '16 / 9', maxHeight: '100%' }} />
      </div>
      {stalled && !apiFailed && (
        <button
          onClick={() => {
            try {
              player.current?.playVideo();
              player.current?.unMute();
            } catch {}
            setSound(true);
            setStalled(false);
          }}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            padding: '16px 30px',
            borderRadius: 16,
            border: '1.5px solid rgba(227,201,139,.9)',
            background: 'rgba(12,10,8,.88)',
            color: '#f4e7c8',
            fontFamily: 'inherit',
            fontSize: 17,
            lineHeight: 1.5,
            cursor: 'pointer',
            boxShadow: '0 6px 26px rgba(0,0,0,.6)',
            textAlign: 'center',
          }}
        >
          <span style={{ display: 'block', fontFamily: 'var(--f-amiri), serif', fontSize: 19, color: '#e3c98b' }}>▶ شغّل الفيلم</span>
          <span style={{ display: 'block', fontSize: 12, color: '#a49b86', marginTop: 4 }}>الفيلم جاهز — اضغط للتشغيل</span>
        </button>
      )}
      {apiFailed && (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&mute=1&controls=1&rel=0&modestbranding=1&playsinline=1&iv_load_policy=3&cc_load_policy=0&hl=ar`}
          title="الهجرة إلى المدينة — الفيلم"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, display: 'block' }}
        />
      )}

      {/* الترجمة: طبقة فوق الفيلم، فوق شريط المشغّل بشوية */}
      {HAS_SUBS && cap && (
        <div
          dir={track?.dir ?? 'rtl'}
          style={{
            position: 'absolute',
            left: '8%',
            right: '8%',
            bottom: 'calc(11% + env(safe-area-inset-bottom, 0px))',
            textAlign: 'center',
            pointerEvents: 'none',
            fontFamily: 'inherit',
            fontSize: 'clamp(15px, 2.1vw, 22px)',
            lineHeight: 1.6,
            color: '#fff',
            textShadow: '0 2px 8px rgba(0,0,0,.9)',
          }}
        >
          <span style={{ background: 'rgba(0,0,0,.66)', padding: '4px 12px', borderRadius: 8, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>
            {cap}
          </span>
        </div>
      )}

      {/* أدوات صغيرة: خروج، الصوت، لغة الترجمة. مفيش شريط عنوان ولا حاجة بتنافس الكادر. */}
      <div style={{ position: 'absolute', left: 10, top: 'calc(10px + env(safe-area-inset-top, 0px))', display: 'flex', gap: 8, alignItems: 'center', pointerEvents: 'none' }}>
        <button onClick={() => setOpen(false)} style={{ ...btn, pointerEvents: 'auto' }} aria-label="خروج من الفيلم">
          ✕ خروج
        </button>
        <button
          onClick={toggleSound}
          style={{ ...btn, pointerEvents: 'auto', background: sound ? 'rgba(31,94,75,.78)' : 'rgba(120,64,20,.78)' }}
          aria-pressed={sound}
          aria-label={sound ? 'اكتم الصوت' : 'شغّل الصوت'}
        >
          {sound ? '🔊 الصوت شغال' : '🔇 شغّل الصوت'}
        </button>
        <button onClick={goFullscreen} style={{ ...btn, pointerEvents: 'auto' }} aria-label="ملء الشاشة أفقي">
          ⛶ ملء الشاشة
        </button>
        {HAS_SUBS && (
        <label style={{ ...btn, pointerEvents: 'auto', display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}>
          <span style={{ fontSize: 12, opacity: 0.85 }}>الترجمة</span>
          <select
            value={trackId}
            onChange={(e) => setTrackId(e.target.value)}
            aria-label="لغة الترجمة"
            style={{ background: 'transparent', color: '#f4e7c8', border: 0, fontFamily: 'inherit', fontSize: 13, outline: 'none', cursor: 'pointer' }}
          >
            {TRACKS.map((t) => (
              <option key={t.id} value={t.id} style={{ color: '#111' }}>
                {t.label}
              </option>
            ))}
            <option value="off" style={{ color: '#111' }}>
              بدون
            </option>
          </select>
        </label>
        )}
      </div>
    </div>,
    document.body,
  );
}

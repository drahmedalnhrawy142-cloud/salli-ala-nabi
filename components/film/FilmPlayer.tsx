'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Lang = 'ar' | 'en' | 'off';

const LABELS: Record<Lang, string> = { ar: 'العربية', en: 'English', off: 'بلا ترجمة' };

export default function FilmPlayer() {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [lang, setLang] = useState<Lang>('ar');

  const apply = useCallback((next: Lang) => {
    const v = ref.current;
    if (!v) return;
    const tracks = v.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      const t = tracks[i];
      const want = next !== 'off' && t.language === next;
      t.mode = want ? 'showing' : 'disabled';
    }
    setLang(next);
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const onLoaded = () => apply(lang);
    v.addEventListener('loadedmetadata', onLoaded);
    apply(lang);
    return () => v.removeEventListener('loadedmetadata', onLoaded);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apply]);

  return (
    <div style={{ width: '100%' }}>
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          background: '#0d1220',
          borderRadius: 14,
          overflow: 'hidden',
          border: '1px solid var(--line)',
        }}
      >
        <video
          ref={ref}
          controls
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
        >
          <source src="/film/hijra.mp4" type="video/mp4" />
          <track kind="subtitles" src="/film/subs/hijra-ar.vtt" srcLang="ar" label="العربية" default />
          <track kind="subtitles" src="/film/subs/hijra-en.vtt" srcLang="en" label="English" />
        </video>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }} role="group" aria-label="الترجمة">
        {(Object.keys(LABELS) as Lang[]).map((k) => {
          const active = lang === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => apply(k)}
              aria-pressed={active}
              style={{
                padding: '9px 16px',
                borderRadius: 999,
                cursor: 'pointer',
                fontSize: 15,
                color: active ? '#100d20' : 'var(--ink)',
                background: active ? 'var(--gold)' : 'rgba(255,255,255,.06)',
                border: active ? '1px solid var(--gold)' : '1px solid var(--line)',
              }}
            >
              {LABELS[k]}
            </button>
          );
        })}
      </div>
    </div>
  );
}

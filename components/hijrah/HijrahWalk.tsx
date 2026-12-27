'use client';

// الهجرة إلى المدينة — جولة مشي بمنظور الشخص الأول، ليل.
// كارت افتتاح ٢ ثانية (عنوان المشهد، بلا قائمة) بيتخطى باللمس، وبعده المشهد على طول.
// القرار من الأب: تتر قصير ٢ ثانية، والمشي حر — اللي عايز يقف في الفناء ويبص حواليه يقدر.
// شاشة «بنجهّز المشهد…» بتقفل أول ما موديلات الـGLB توصل، وبتقول «التحميل بطيء» بعد ٣٠ ثانية.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WalkTour } from '../scene3d/WalkTour';
import { buildWalkWorld } from './walkHijrah';

const SLOW_MS = 30000;

export function HijrahWalk({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(true);
  const [card, setCard] = useState(true);
  const [fade, setFade] = useState(false);
  const done = useRef(false);

  // تقدّم تحميل الموديلات: (وصل، الإجمالي، خلص؟، فشل)
  const [load, setLoad] = useState({ got: 0, total: 0, done: false, failed: 0 });
  const [slow, setSlow] = useState(false);
  const [hideLoader, setHideLoader] = useState(false);

  const world = useMemo(() => buildWalkWorld(), []);

  // ٢ ثانية بالظبط، وبعدها تلاشي قصير بدل القطع
  useEffect(() => {
    const t1 = setTimeout(() => setFade(true), 2000);
    const t2 = setTimeout(() => {
      if (!done.current) {
        done.current = true;
        setCard(false);
      }
    }, 2350);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // سقف ٣٠ ثانية: لو لسه بيحمّل، نقول «التحميل بطيء» ونسبه يكمّل
  useEffect(() => {
    if (load.done || hideLoader) return;
    const t = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(t);
  }, [load.done, hideLoader]);

  // لو بعض الملفات فشلت، رسالة قصيرة وبعدها نقفل الشاشة
  useEffect(() => {
    if (!load.done) return;
    if (load.failed === 0) {
      setHideLoader(true);
      return;
    }
    const t = setTimeout(() => setHideLoader(true), 2600);
    return () => clearTimeout(t);
  }, [load.done, load.failed]);

  const onAssets = useCallback((got: number, total: number, isDone: boolean, failed: number) => {
    setLoad({ got, total, done: isDone, failed });
  }, []);

  const mountOpts = useMemo(
    () => ({ ...(world.mountOpts as Record<string, unknown>), onAssets }),
    [world.mountOpts, onAssets],
  );

  const skip = () => {
    if (done.current) return;
    done.current = true;
    setCard(false);
  };

  const close = () => {
    if (onClose) onClose();
    else setOpen(false);
  };

  if (!open) {
    return (
      <div style={{ padding: '26px 14px', textAlign: 'center' }}>
        <button
          onClick={() => {
            setOpen(true);
            setCard(true);
            setFade(false);
            setHideLoader(false);
            setSlow(false);
            setLoad({ got: 0, total: 0, done: false, failed: 0 });
            done.current = false;
          }}
          style={{
            padding: '12px 22px',
            borderRadius: 12,
            border: '1px solid #c9b18a',
            background: '#fffaf0',
            color: '#4a3a22',
            fontFamily: 'inherit',
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          افتح المشهد
        </button>
      </div>
    );
  }

  const pct = load.total > 0 ? Math.round((load.got / load.total) * 100) : 0;
  const showLoader = !hideLoader;

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0d1220' }}>
      <WalkTour
        prims={world.prims}
        labels={world.labels}
        notes={world.notes}
        animate={world.animate}
        mountOpts={mountOpts}
        start={world.start}
        title="الهجرة — الشارع ليلًا"
        note="طين #61393a · سما #152342 · أرض #5e2e22 · فوانيس هي مصدر الدفء الوحيد"
        onClose={close}
      />
      {showLoader &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 99999,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 16,
              background: '#0d1220',
              transition: 'opacity 300ms ease',
              opacity: 1,
            }}
          >
            {slow ? (
              <>
                <div
                  style={{
                    fontFamily: 'var(--f-amiri), serif',
                    fontSize: 'clamp(20px, 3.6vw, 28px)',
                    color: '#e3c98b',
                    textAlign: 'center',
                    lineHeight: 1.6,
                  }}
                >
                  التحميل بطيء
                </div>
                <div style={{ fontSize: 12.5, color: '#8b8574' }}>
                  <span dir="ltr">
                    {load.got} / {load.total}
                  </span>
                </div>
                <button
                  onClick={() => setHideLoader(true)}
                  style={{
                    marginTop: 6,
                    padding: '10px 20px',
                    borderRadius: 10,
                    border: '1px solid #6b6250',
                    background: 'transparent',
                    color: '#cfc4a8',
                    fontFamily: 'inherit',
                    fontSize: 13.5,
                    cursor: 'pointer',
                  }}
                >
                  كمّل من غير الباقي
                </button>
              </>
            ) : (
              <>
                <div
                  style={{
                    fontFamily: 'var(--f-amiri), serif',
                    fontSize: 'clamp(20px, 3.6vw, 28px)',
                    color: '#e3c98b',
                  }}
                >
                  بنجهّز المشهد…
                </div>
                <div
                  style={{
                    width: 'min(240px, 60vw)',
                    height: 4,
                    borderRadius: 2,
                    background: '#232b3d',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: '#e3c98b',
                      transition: 'width 220ms ease',
                    }}
                  />
                </div>
                <div style={{ fontSize: 12.5, color: '#8b8574' }}>
                  {load.done && load.failed > 0 ? (
                    'بعض العناصر مش راضية تحمّل — هنكمّل من غيرها'
                  ) : load.total > 0 ? (
                    <span dir="ltr">
                      {load.got} / {load.total}
                    </span>
                  ) : (
                    '…'
                  )}
                </div>
              </>
            )}
          </div>,
          document.body,
        )}
      {card &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            onClick={skip}
            onTouchStart={skip}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100000,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              background: '#0d1220',
              opacity: fade ? 0 : 1,
              transition: 'opacity 340ms ease',
              cursor: 'pointer',
            }}
          >
            <div
              style={{
                fontFamily: 'var(--f-amiri), serif',
                fontSize: 'clamp(26px, 5.2vw, 46px)',
                color: '#e3c98b',
                textAlign: 'center',
                lineHeight: 1.5,
              }}
            >
              الهجرة إلى المدينة
            </div>
            <div style={{ fontSize: 12, color: '#8b8574', marginTop: 6 }}>اضغط في أي مكان</div>
          </div>,
          document.body,
        )}
    </div>
  );
}

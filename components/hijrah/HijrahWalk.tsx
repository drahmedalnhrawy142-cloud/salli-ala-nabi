'use client';

// الهجرة إلى المدينة — جولة مشي بمنظور الشخص الأول، ليل.
// كارت افتتاح ٢ ثانية (عنوان المشهد، بلا قائمة) بيتخطى باللمس، وبعده المشهد على طول.
// القرار من الأب: تتر قصير ٢ ثانية، والمشي حر — اللي عايز يقف في الفناء ويبص حواليه يقدر.

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WalkTour } from '../scene3d/WalkTour';
import { buildWalkWorld } from './walkHijrah';

export function HijrahWalk({ onClose }: { onClose?: () => void }) {
  const world = useMemo(() => buildWalkWorld(), []);
  const [card, setCard] = useState(true);
  const [fade, setFade] = useState(false);
  const done = useRef(false);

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

  const skip = () => {
    if (done.current) return;
    done.current = true;
    setCard(false);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0d1220' }}>
      <WalkTour
        prims={world.prims}
        labels={world.labels}
        notes={world.notes}
        animate={world.animate}
        mountOpts={world.mountOpts}
        start={world.start}
        title="الهجرة — الشارع ليلًا"
        note="طين #61393a · سما #152342 · أرض #5e2e22 · فوانيس هي مصدر الدفء الوحيد"
        onClose={onClose ?? (() => {})}
      />
      {card && typeof document !== 'undefined' && createPortal((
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
              letterSpacing: 0,
              textAlign: 'center',
              lineHeight: 1.5,
            }}
          >
            الهجرة إلى المدينة
          </div>
          <div style={{ fontSize: 12, color: '#8b8574', marginTop: 6 }}>اضغط في أي مكان</div>
        </div>
      ), document.body)}
    </div>
  );
}

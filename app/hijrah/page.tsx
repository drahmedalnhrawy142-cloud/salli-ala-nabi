'use client';

// صفحة محلية للمعاينة فقط (تُحذف قبل أي دفع): مشهد الهجرة — أساس الليل والطين.
import { useMemo, useState } from 'react';
import { WalkTour } from '../../components/scene3d/WalkTour';
import { buildWalkWorld } from '../../components/hijrah/walkHijrah';

export default function HijrahPage() {
  const [walk, setWalk] = useState(true);
  const world = useMemo(() => buildWalkWorld(), []);
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0d1220' }}>
      {walk ? (
        <WalkTour
          prims={world.prims}
          labels={world.labels}
          notes={world.notes}
          animate={world.animate}
          mountOpts={world.mountOpts}
          start={world.start}
          title="الهجرة — الشارع ليلًا"
          note="طين #61393a · سما #152342 · أرض #5e2e22 · فوانيس هي مصدر الدفء الوحيد"
          onClose={() => setWalk(false)}
        />
      ) : (
        <button onClick={() => setWalk(true)} style={{ margin: 40, padding: 12 }}>
          افتح المشهد
        </button>
      )}
    </div>
  );
}

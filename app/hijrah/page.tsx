'use client';

// صفحة محلية للمعاينة فقط (تُحذف قبل أي دفع): مشهد الهجرة — أساس الليل والطين.
import { useEffect, useMemo, useState } from 'react';
import { WalkTour } from '../../components/scene3d/WalkTour';
import { HijrahWalk } from '../../components/hijrah/HijrahWalk';
import { buildWalkWorld } from '../../components/hijrah/walkHijrah';

export default function HijrahPage() {
  const [walk, setWalk] = useState(true);
  const world = useMemo(() => buildWalkWorld(), []);
  // وضع كاميرا للتصوير من زاوية معيّنة: ?x=&z=&yaw= (معاينة محلية بس)
  // البناء بيحصل بعد التركيب عشان الـstart يتقرأ متزامن قبل أول تركيب لـWalkTour
  const [start, setStart] = useState<{ x: number; z: number; yaw: number; pitch?: number } | null>(null);
  const [cardMode, setCardMode] = useState(false);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get('card') === '1') setCardMode(true);
    const nx = q.get('x'), nz = q.get('z'), ny = q.get('yaw'), np = q.get('p');
    setStart({
      x: nx !== null ? Number(nx) : world.start.x,
      z: nz !== null ? Number(nz) : world.start.z,
      yaw: ny !== null ? Number(ny) : world.start.yaw,
      pitch: np !== null ? Number(np) : 0,
    });
  }, [world]);
  // معاينة كارت الافتتاح بس: ?card=1
  if (cardMode) return <HijrahWalk />;
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#0d1220' }}>
      {walk && start ? (
        <WalkTour
          prims={world.prims}
          labels={world.labels}
          notes={world.notes}
          animate={world.animate}
          mountOpts={world.mountOpts}
          start={start}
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

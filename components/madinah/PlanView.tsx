'use client';

import { useMemo } from 'react';
import type { Place } from './types';
import { MD, MW, placeItems } from './geometry';

/**
 * مخطط أفقي (SVG) للمسجد وما حوله. يعمل بلا WebGL وبلا شبكة،
 * ويبقى البديل الكامل للمشهد ثلاثي الأبعاد.
 *
 * الإحداثيات في السجل: متر، الأصل وسط المسجد، +س شرقًا، +ص جنوبًا.
 */

const S = 1.42; // وحدة الرسم لكل متر
const CX = 50;
const CY = 50;

const X = (m: number) => CX + m * S;
const Y = (m: number) => CY + m * S;

export function PlanView({
  places,
  onPick,
  dim,
  labels,
}: {
  places: Place[];
  onPick: (id: string) => void;
  /** true في وضع «الآن»: تخفيف كل شيء */
  dim: boolean;
  labels: { north: string; east: string; qibla: string };
}) {
  const shapes = useMemo(
    () => places.filter((p) => p.id !== 'masjid').map((p) => ({ p, items: placeItems(p) })),
    [places],
  );

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid meet"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
      role="img"
      aria-label="مخطط المسجد النبوي وما حوله في السنة الأولى"
    >
      <defs>
        <pattern id="md-hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#f3ebda" />
          <line x1="0" y1="0" x2="0" y2="6" stroke="#8d7a63" strokeWidth="2.2" />
        </pattern>
      </defs>

      <rect x={X(-MW / 2)} y={Y(-MD / 2)} width={MW * S} height={MD * S} fill="#fbf5e7" stroke="#8a6a42" strokeWidth="1.4" />
      {Array.from({ length: 3 }).map((_, r) =>
        Array.from({ length: 7 }).map((__, i) => (
          <circle key={`${r}-${i}`} cx={X(-12 + i * 4)} cy={Y(11 - r * 7)} r={0.8} fill="#c0a888" />
        )),
      )}

      {shapes.map(({ p, items }) => {
        const isDoor = p.kind === 'باب' || p.kind === 'خوخة';
        const isStreet = p.kind === 'زقاق';
        const fill = isDoor ? '#2f6b55' : isStreet ? '#e6dcc4' : p.form === 'documented' ? '#b5854a' : 'url(#md-hatch)';
        const stroke = isDoor ? '#1c4636' : p.form === 'documented' ? '#6d4c22' : '#6b5c46';
        return items.map((it, i) => (
          <rect
            key={`${p.id}-${i}`}
            x={X(it.x - it.w / 2)}
            y={Y(it.z - it.d / 2)}
            width={it.w * S}
            height={it.d * S}
            fill={fill}
            stroke={stroke}
            strokeWidth={isDoor ? 0.5 : 0.7}
            opacity={dim ? 0.3 : 1}
            style={{ cursor: 'pointer' }}
            onClick={() => onPick(p.id)}
          >
            <title>{p.name_ar}</title>
          </rect>
        ));
      })}

      <text x={88} y={4} fill="#6b5c46" fontSize={3.4} fontFamily="Tahoma" textAnchor="middle">
        {labels.north}
      </text>
      <text x={95} y={97} fill="#6b5c46" fontSize={3.4} fontFamily="Tahoma" textAnchor="middle">
        {labels.east}
      </text>
      <text x={50} y={97} fill="#6b5c46" fontSize={3.4} fontFamily="Tahoma" textAnchor="middle">
        {labels.qibla}
      </text>
    </svg>
  );
}

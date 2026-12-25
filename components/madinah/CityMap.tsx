'use client';

import { useMemo, type CSSProperties } from 'react';

/**
 * خريطة المدينة بمقياس المدينة: معالم مرجعية بإحداثياتها، وآبار لا تُرسم إلا إذا حدد المصدر
 * موضعها بالنسبة إلى معلم قائم. ما لا يُحدَّد موضعه لا يُرسم، ويُذكر في القائمة تحتها.
 */

import type { AnchorRef as Anchor, Well } from './types';
export type { Anchor, Well };

const LAT0 = 24.47;
const LON0 = 39.613;
const M_PER_DEG_LAT = 110574;
const M_PER_DEG_LON = 111320 * Math.cos((LAT0 * Math.PI) / 180);

/** موضع النص بالنسبة إلى العلامة، لتجنّب التصادم */
function labelPos(side: string | undefined, x: number, y: number) {
  switch (side) {
    case 'below':
      return { x, y: y + 330, anchor: 'middle' as const };
    case 'left':
      return { x: x - 170, y: y + 80, anchor: 'end' as const };
    case 'right':
      return { x: x + 170, y: y + 80, anchor: 'start' as const };
    default:
      return { x, y: y - 290, anchor: 'middle' as const };
  }
}

function toXY(lat: number, lon: number) {
  return { x: (lon - LON0) * M_PER_DEG_LON, y: -(lat - LAT0) * M_PER_DEG_LAT };
}

export function CityMap({
  anchors,
  wells,
  onPickWell,
  labels,
}: {
  anchors: Anchor[];
  wells: Well[];
  onPickWell: (id: string) => void;
  labels: { km: string; anchor: string; unpinned: string };
}) {
  const pts = useMemo(
    () => anchors.map((a) => ({ ...a, ...toXY(a.lat, a.lon) })),
    [anchors],
  );
  const pins = useMemo(
    () =>
      wells
        .filter((w) => w.map_mode === 'pin' && w.anchor)
        .map((w) => {
          const a = pts.find((p) => p.id === w.anchor);
          if (!a) return null;
          return {
            w,
            x: a.x + (w.offset_m?.east ?? 0),
            y: a.y - (w.offset_m?.north ?? 0),
            ax: a.x,
            ay: a.y,
          };
        })
        .filter((v): v is NonNullable<typeof v> => !!v),
    [pts, wells],
  );

  const unpinned = wells.filter((w) => w.map_mode !== 'pin');

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <svg
        viewBox="-2200 -4950 4400 8850"
        preserveAspectRatio="xMidYMid meet"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        role="img"
        aria-label="خريطة المدينة المنورة: المعالم المرجعية والآبار"
      >
        <rect x="-2200" y="-4950" width="4400" height="8850" fill="#efe6d2" />
        {/* سهم الشمال */}
        <g>
          <path d="M1900 -4300 l80 220 -80 -65 -80 65 z" fill="#6b5c46" />
          <text x="1900" y="-3960" fontSize="200" fill="#6b5c46" textAnchor="middle" fontFamily="Tahoma">
            شمال
          </text>
        </g>

        {/* حلقات المسافة من المسجد النبوي */}
        {[1000, 2000, 3000, 4000, 5000].map((r) => {
          const m = pts.find((p) => p.id === 'masjid');
          if (!m) return null;
          return (
            <g key={`ring-${r}`}>
              <circle cx={m.x} cy={m.y} r={r} fill="none" stroke="#ddd0b6" strokeWidth="14" strokeDasharray="34 46" />
              <text x={m.x + r * 0.72} y={m.y - r * 0.72} fontSize="165" fill="#b3a488" fontFamily="Tahoma">
                {r / 1000} {labels.km}
              </text>
            </g>
          );
        })}

        {/* الآبار المثبتة */}
        {pins.map(({ w, x, y, ax, ay }) => (
          <g key={w.id}>
            <line x1={ax} y1={ay} x2={x} y2={y} stroke="#b0a189" strokeWidth="22" strokeDasharray="60 50" />
            <circle cx={x} cy={y} r={w.radius_m ?? 200} fill="#2f6b5522" stroke="#2f6b55" strokeWidth="16" strokeDasharray="40 40" />
            <circle cx={x} cy={y} r={70} fill="#2f6b55" style={{ cursor: 'pointer' }} onClick={() => onPickWell(w.id)} />
            <text
              {...labelPos((w as Well & { label_side?: string }).label_side, x, y)}
              fontSize="220"
              fill="#1c4636"
              fontFamily="Tahoma"
              stroke="#efe6d2"
              strokeWidth="26"
              paintOrder="stroke"
              style={{ cursor: 'pointer' }}
              onClick={() => onPickWell(w.id)}
            >
              {w.name_ar}
            </text>
          </g>
        ))}

        {/* المعالم المرجعية */}
        {pts.map((a) => (
          <g key={a.id}>
            <circle cx={a.x} cy={a.y} r={110} fill="#8a5a20" />
            <circle cx={a.x} cy={a.y} r={210} fill="none" stroke="#8a5a20" strokeWidth="22" />
            <text
              {...labelPos((a as Anchor & { label_side?: string }).label_side, a.x, a.y)}
              fontSize="260"
              fill="#5b4a33"
              fontFamily="Tahoma"
              stroke="#efe6d2"
              strokeWidth="28"
              paintOrder="stroke"
            >
              {a.name_ar}
            </text>
          </g>
        ))}
      </svg>

      <div
        style={{
          position: 'absolute',
          insetInline: 8,
          bottom: 8,
          background: '#fffaf0ee',
          border: '1px solid #e5d9c0',
          borderRadius: 10,
          padding: '7px 9px',
          fontSize: 11,
          lineHeight: 1.5,
          color: '#5b4a33',
          maxWidth: '92%',
          maxHeight: '48%',
          overflowY: 'auto',
        }}
      >
        <div style={{ marginBottom: 4 }}>
          <i style={{ ...dot, background: '#2f6b55' }} />
          {labels.anchor}
        </div>
        <div style={{ opacity: 0.85 }}>
          {labels.unpinned}
          {unpinned.length > 0 && (
            <span>
              {' '}
              {unpinned.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onPickWell(w.id)}
                  style={{
                    font: 'inherit',
                    fontSize: 11,
                    background: 'transparent',
                    border: 0,
                    borderBottom: '1px dotted #8a7a5e',
                    color: '#43362a',
                    padding: '0 2px',
                    cursor: 'pointer',
                  }}
                >
                  {w.name_ar}
                </button>
              ))}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

const dot: CSSProperties = {
  display: 'inline-block',
  width: 9,
  height: 9,
  borderRadius: '50%',
  marginInlineEnd: 5,
  verticalAlign: -1,
};

// هندسة مشتركة بين المشهد ثلاثي الأبعاد والمخطط: تحويل مدخلات السجل إلى مستطيلات.
// نفس الدوال تُستخدم في الاثنين، فلا يختلف المشهد عن المخطط.

import type { Place } from './types';

export const MW = 32.9; // عرض المسجد شرقًا (70 ذراعًا × 0.47م)
export const MD = 28.2; // عمقه جنوبًا (60 ذراعًا)
export const WT = 0.6; // سمك الجدار
export const WH = 3.5; // ارتفاع الجدار

export type Item = { x: number; z: number; w: number; d: number };

/** يحوّل مدخلًا واحدًا إلى مستطيلات (حجرات متكررة، أبواب موزّعة…). */
export function placeItems(p: Place): Item[] {
  const g = p.geom ?? {};
  if (p.id === 'hujurat') {
    const n = g.count ?? 8;
    const out: Item[] = [];
    for (let i = 0; i < n; i++) {
      const east = i < 5;
      out.push({
        x: east ? 18.2 : 12 - (i - 5) * 5.24,
        z: east ? 2.76 - i * 5.24 : -17.2,
        w: g.w ?? 3.5,
        d: g.d ?? 5.24,
      });
    }
    return out;
  }
  if (g.count) {
    const out: Item[] = [];
    for (let i = 0; i < g.count; i++) {
      let x = g.x ?? 0;
      let z = g.z ?? 0;
      if (p.id.startsWith('abwab_sham')) x = -10 + i * 6.6;
      if (p.id.startsWith('abwab_maghrib')) z = -12 + i * 4.4;
      out.push({ x, z, w: g.w ?? 1.6, d: g.d ?? 0.6 });
    }
    return out;
  }
  return [{ x: g.x ?? 0, z: g.z ?? 0, w: g.w ?? 6, d: g.d ?? 6 }];
}

/** ألوان الرسم، مشتركة بين المشهد والمخطط. */
export const PALETTE = {
  doc: '#b5854a',
  inf: '#a2917a',
  door: '#2f6b55',
  street: '#d6c9ae',
  wall: '#c9a97e',
  ground: '#efe6d2',
  groundNow: '#d9dad5',
};

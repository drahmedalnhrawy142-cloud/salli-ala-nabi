'use client';

import { useEffect, useState } from 'react';

/** صفحة كراسة مشروحة واحدة */
export type NbPage = { t: string; p?: string; f: string };
export type NbMap = Record<string, NbPage[]>;

/**
 * كراسات الرواق المشروحة: بتتجمع تحت المادة بتاعتها جوه الصف الأزهري.
 * الفهرس /riwaq/index.json فيه لكل كتاب gradeId + subject، فالمفتاح هنا `${gradeId}|${subject}`.
 * الملفات نفسها صفحات HTML مستقلة في public/riwaq/ — بتفتح في تاب جديد وبتشتغل أوفلاين.
 */
export function useRiwaqPages(): NbMap {
  const [map, setMap] = useState<NbMap>({});
  useEffect(() => {
    let live = true;
    fetch('/riwaq/index.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('index'))))
      .then((d: { books?: { gradeId?: string; subject?: string; units?: { pages?: NbPage[] }[] }[] }) => {
        if (!live) return;
        const out: NbMap = {};
        for (const b of d.books || []) {
          if (!b.gradeId || !b.subject) continue;
          const k = b.gradeId + '|' + b.subject;
          const pages: NbPage[] = [];
          for (const u of b.units || []) for (const p of u.pages || []) pages.push(p);
          if (pages.length) out[k] = (out[k] || []).concat(pages);
        }
        setMap(out);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return map;
}

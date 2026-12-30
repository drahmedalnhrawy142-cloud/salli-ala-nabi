'use client';

import type { ReactNode } from 'react';
import { SectionGrid, type Sec } from '@/components/SectionGrid';
import { MadinahOneAH } from './MadinahOneAH';
import MakkahProphetic from '@/components/makkah/MakkahProphetic';
import AqsaSite from '@/components/aqsa/AqsaSite';
import QubaSite from '@/components/madinah/QubaSite';
import { HijrahFilm } from '@/components/hijrah/HijrahFilm';
import { HijrahWalk } from '@/components/hijrah/HijrahWalk';
import GhazawatSite from '@/components/ghazawat/GhazawatSite';

/**
 * قسم «3D»: شبكة مشاهد ثلاثية الأبعاد، كل مشهد في بطاقة زي باقي شبكات التطبيق.
 *
 * إضافة مشهد جديد = سطر واحد هنا + ملف المشهد. اللي لسه ما اتعملش بيظهر ببطاقة
 * «قريبًا» بدل ما يتخبّى، علشان القسم يبان خطة بتتكمل.
 */

type Scene = {
  id: string;
  label: string;
  icon: string;
  /** المشهد نفسه؛ null يعني لسه ما اتعملش */
  view: (() => ReactNode) | null;
};

const SCENES: Scene[] = [
  { id: 'madinah', label: 'المدينة المنورة', icon: '🕌', view: () => <MadinahOneAH /> },
  { id: 'makkah', label: 'مكة المكرمة', icon: '🕋', view: () => <MakkahProphetic /> },
  { id: 'hijrah', label: 'الهجرة إلى المدينة', icon: '🐪', view: () => <HijrahFilm /> },
  { id: 'hijrah-walk', label: 'الهجرة — المشي في الشارع', icon: '🚶', view: () => <HijrahWalk /> },
  { id: 'quba', label: 'مسجد قباء (رمزي)', icon: '🕌', view: () => <QubaSite /> },
  { id: 'aqsa', label: 'المسجد الأقصى وقبة الصخرة', icon: '🕌', view: () => <AqsaSite /> },
  { id: 'ghazawat', label: 'الغزوات والسرايا (٣٠ موضعًا بأعدادها)', icon: '⚔️', view: () => <GhazawatSite /> },
];

function Soon({ label }: { label: string }) {
  return (
    <div style={{ textAlign: 'center', padding: '26px 14px', color: '#5b4a33' }}>
      <div style={{ fontSize: 34, marginBottom: 8 }}>🚧</div>
      <p style={{ margin: 0, fontFamily: 'var(--font-ruqaa), serif', fontSize: 17 }}>{label}</p>
      <p style={{ margin: '6px 0 0', fontSize: 12.5, opacity: 0.7 }}>قريبًا إن شاء الله</p>
    </div>
  );
}

export function Madinah3DGrid() {
  const secs: Sec[] = SCENES.map((s) => ({
    id: s.id,
    label: s.label,
    icon: s.icon,
    hint: s.view ? undefined : 'قريبًا',
    render: s.view ?? (() => <Soon label={s.label} />),
  }));
  return <SectionGrid secs={secs} />;
}

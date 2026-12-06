'use client';

import { SectionGrid } from '@/components/SectionGrid';
import { SahihCollection, DUA_CFG } from '@/components/SahihCollection';
import { QuranDuas } from '@/components/QuranDuas';

/** أيقونة واحدة للأدعية، وفيها أيقونة لكل نوع. */
export function DuasHub() {
  return (
    <SectionGrid
      secs={[
        { id: 'dq', label: 'أدعية القرآن', icon: '📖', hint: 'ربَّنا… رَبِّ… بنص المصحف', render: () => <QuranDuas /> },
        { id: 'dn', label: 'أدعية النبي ﷺ', icon: '🤲', hint: 'الصحيح منها مرتبًا بالمواضع', render: () => <SahihCollection cfg={DUA_CFG} /> },
      ]}
    />
  );
}

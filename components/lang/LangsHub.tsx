'use client';

import { SectionGrid } from '@/components/SectionGrid';
import { EnglishChat } from '@/components/english/EnglishChat';

/**
 * قسم «اللغات»: نفس المشاهد الـ١٠٢ لكل لغة، بالعنوان العربي وتحته لغة المشهد.
 * الإنجليزية ليها تسجيلات صوتية جاهزة، والتلاتة التانية نص كامل و«الصوت قريبًا» لحد ما تتسجل.
 */
// اللغة بتتفتح لما ملفاتها الـ١٠٢ تبقى كاملة — مفيش قسم فاضي ولا مشهد ناقص
const LANGS: { id: string; label: string; icon: string; hint: string; ready: boolean }[] = [
  { id: 'en', label: 'الإنجليزية', icon: '🇬🇧', hint: '١٠٢ مشهد · ١٠٢١ جملة · بالصوت المسجّل', ready: true },
  { id: 'de', label: 'الألمانية', icon: '🇩🇪', hint: '١٠٢ مشهد · نص وترجمة · الصوت قريبًا', ready: false },
  { id: 'ru', label: 'الروسية', icon: '🇷🇺', hint: '١٠٢ مشهد · نص وترجمة · الصوت قريبًا', ready: false },
  { id: 'es', label: 'الإسبانية', icon: '🇪🇸', hint: '١٠٢ مشهد · نص وترجمة · الصوت قريبًا', ready: false },
];

export function LangsHub() {
  return (
    <div>
      <SectionGrid
        secs={LANGS.filter((l) => l.ready).map((l) => ({
          id: `lang-${l.id}`,
          label: l.label,
          icon: l.icon,
          hint: l.hint,
          render: () => <EnglishChat lang={l.id} />,
        }))}
      />
    </div>
  );
}

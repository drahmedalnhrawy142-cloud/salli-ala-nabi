'use client';

import { SectionGrid } from '@/components/SectionGrid';
import { EnglishChat } from '@/components/english/EnglishChat';
import { ArabicLearn } from '@/components/lang/ArabicLearn';

/**
 * قسم «اللغات»: نفس المشاهد الـ١٠٢ لكل لغة، بالعنوان العربي وتحته لغة المشهد.
 * الإنجليزية ليها تسجيلات صوتية جاهزة، والتلاتة التانية نص كامل وشرح بالمصري للموقف،
 * وبتتنطق بصوت الجهاز بلغة المشهد لحد ما التسجيل البشري ينزل لكل لغة.
 */
// اللغة بتتفتح لما ملفاتها الـ١٠٢ تبقى كاملة — مفيش قسم فاضي ولا مشهد ناقص
const LANGS: { id: string; label: string; icon: string; hint: string; ready: boolean }[] = [
  // العربي هو اللغة الهدف هنا: الجملة العربية هي اللي بتتنطق، وتحتها ترجمتها
  { id: 'arteach', label: 'عربي تعليمي', icon: '🇪🇬', hint: '١٠٢ مشهد · ١٠٢١ جملة · عربي منطوق وترجمتها تحته', ready: true },
  { id: 'en', label: 'الإنجليزية', icon: '🇬🇧', hint: '١٢٣ مشهد · ١٤٧٦ جملة · بالصوت المسجّل', ready: true },
  { id: 'de', label: 'الألمانية', icon: '🇩🇪', hint: '١٠٢ مشهد · ١٠٢١ جملة · بالصوت المسجّل', ready: true },
  { id: 'ru', label: 'الروسية', icon: '🇷🇺', hint: '١٠٢ مشهد · ١٠٢١ جملة · بالصوت المسجّل', ready: true },
  { id: 'es', label: 'الإسبانية', icon: '🇪🇸', hint: '١٠٢ مشهد · ١٠٢١ جملة · بالصوت المسجّل', ready: true },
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
          render: () => (l.id === 'arteach' ? <ArabicLearn /> : <EnglishChat lang={l.id} />),
        }))}
      />
    </div>
  );
}

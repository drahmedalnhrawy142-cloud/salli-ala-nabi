'use client';

import { useState } from 'react';
import { AsmaAllah } from '@/components/AsmaAllah';
import { HadithQudsi } from '@/components/HadithQudsi';
import { GhazawatMap } from '@/components/GhazawatMap';
import { SurahInfo } from '@/components/quran/SurahInfo';
import { WordDictionary } from '@/components/lugha/WordDictionary';
import { QuranSciencesHub } from '@/components/QuranSciencesHub';

/**
 * مراجع وعلوم — كانت في تبويب «مراجع» جوه المكتبة، واتنقلت لقسم «الحديث» بقرار المستخدم.
 * المحتوى زي ما هو بالحرف؛ اللي اتغيّر مكان العرض بس.
 */
const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;

function Tour() {
  const L: [string, string, string][] = [
    ['🏠', 'داخل بيت النبي ﷺ في المدينة', 'محاكاة ثلاثية الأبعاد لحجرات بيت النبي صلى الله عليه وسلم'],
    ['🕌', 'المسجد النبوي في عهد النبي ﷺ', 'مجسّم المسجد النبوي الأول وما كان فيه'],
    ['🏛️', 'متحف «السلام عليك أيها النبي»', 'جولة في المتحف: مدينة النبي ﷺ ومكة والمدينة في زمنه'],
    ['🗺️', 'رحلة الهجرة من مكة إلى المدينة', 'مسار الهجرة النبوية وتجسيده للزوار'],
  ];
  const Q = ['بيت النبي صلى الله عليه وسلم محاكاة ثلاثية الأبعاد المدينة', 'المسجد النبوي القديم في عهد النبي مجسم محاكاة', 'متحف السلام عليك أيها النبي جولة', 'مشروع في خطى النبي الهجرة من مكة إلى المدينة'];
  return (
    <div>
      <p style={{ fontSize: 12.5, lineHeight: 1.9, opacity: 0.8, margin: '0 0 10px' }}>مقاطع مرئية لمشاريع سعودية تعيد تصوير بيت النبي ﷺ ومسجده كما كانا. تفتح في المتصفح أو تطبيق يوتيوب، وتحتاج اتصالًا بالإنترنت.</p>
      {L.map(([i, t, h], k) => (
        <a key={t} href={yt(Q[k])} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 14, marginBottom: 10, borderRadius: 16, border: '1px solid rgba(232,194,90,.35)', background: 'rgba(42,9,21,.82)', color: '#fff1c4', textDecoration: 'none', fontFamily: 'inherit' }}>
          <span style={{ fontSize: 30 }}>{i}</span>
          <span>
            <b style={{ display: 'block', fontSize: 15, fontWeight: 500 }}>{t}</b>
            <small style={{ color: '#7fe0c0', fontSize: 12 }}>{h}</small>
          </span>
          <span style={{ marginInlineStart: 'auto', color: '#e8c25a' }}>▶</span>
        </a>
      ))}
    </div>
  );
}

export const REF_ITEMS: { id: string; icon: string; t: string; h: string; r: () => React.ReactNode }[] = [
  { id: 'tour', icon: '🎥', t: 'جولة داخل بيت النبي ﷺ', h: 'مقاطع مرئية كأنك هناك', r: () => <Tour /> },
  { id: 'asma', icon: '🌙', t: 'أسماء الله الحسنى', h: 'معانيها وأدلتها', r: () => <AsmaAllah /> },
  { id: 'sinfo', icon: '📑', t: 'بطاقة السورة', h: 'مكية/مدنية وفضلها وأسباب نزولها', r: () => <SurahInfo /> },
  { id: 'qudsi', icon: '📜', t: 'الأحاديث القدسية', h: 'من الصحيحين', r: () => <HadithQudsi /> },
  { id: 'uloom', icon: '🔬', t: 'علوم القرآن', h: 'مكي ومدني وأسباب النزول', r: () => <QuranSciencesHub /> },
  { id: 'wdict', icon: '📖', t: 'معجم غريب القرآن', h: 'ابحث عن معنى كلمة', r: () => <WordDictionary /> },
  { id: 'gmap', icon: '🗺️', t: 'الغزوات على الخريطة', h: 'بسنواتها من سير الذهبي', r: () => <GhazawatMap /> },
];

export function RefHub() {
  const [tool, setTool] = useState<string | null>(null);
  if (tool) {
    return (
      <div>
        <button type="button" className="lib-bkb" onClick={() => setTool(null)}>
          ← المراجع
        </button>
        {REF_ITEMS.find((t) => t.id === tool)?.r()}
      </div>
    );
  }
  return (
    <div className="lib-tl">
      {REF_ITEMS.map((t) => (
        <button key={t.id} type="button" onClick={() => setTool(t.id)}>
          <i>{t.icon}</i>
          <b>{t.t}</b>
          <small>{t.h}</small>
        </button>
      ))}
    </div>
  );
}

/** عنصر واحد من المراجع — عشان كل واحد يبقى كارت لوحده في قسم الحديث */
export function RefOne({ id }: { id: string }) {
  const it = REF_ITEMS.find((x) => x.id === id);
  return <div>{it ? it.r() : null}</div>;
}

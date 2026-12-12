'use client';

import { SectionGrid } from '@/components/SectionGrid';
import { SahihCollection, type Cfg } from '@/components/SahihCollection';

const mk = (key: string, head: string, intro: string, note: string): Cfg => ({
  idx: `c_${key}_index`,
  pre: `c_${key}`,
  head,
  intro: (n) => `${n} ${intro}`,
  note: `${note} هذه الأحاديث مأخوذة من مجموعة «الأحاديث الصحيحة» ذاتها (فلها ضابطها)، والانتقاء بصيغ لفظية صريحة آليًّا، فقد يفوت بعض ما يدخل في الباب وقد يدخل ما هو قريب منه؛ والتصنيف تحت المواضيع الأصلية للمجموعة.`,
});

export const SALAT = mk('salat', 'الصلاة عليه ﷺ', 'أحاديث في الصلاة على النبي ﷺ وصيغها وفضلها.', 'اقتُصر على ما فيه صيغة الصلاة عليه أو فضلها بنصّها، فهو قليل العدد عن قصد حتى لا يختلط بصلاة الجنازة وغيرها.');
const WASAYA = mk('wasaya', 'وصاياه ﷺ', 'حديثًا فيها وصيته ﷺ لأصحابه (أوصاني، أوصيكم…).', 'تنتقى الأحاديث التي فيها لفظ الوصية.');
const NAHY = mk('nahy', 'ما نهى عنه ﷺ', 'حديثًا فيها نهيه ﷺ (نهى، نهانا…).', 'تنتقى الأحاديث التي فيها لفظ النهي؛ والنهي قد يكون للتحريم أو للكراهة بحسب القرائن، فارجع إلى أهل العلم.');
const SUILA = mk('suila', 'سُئل ﷺ فأجاب', 'حديثًا في سؤالٍ وُجِّه إليه ﷺ وجوابه.', 'تنتقى الأحاديث التي تبدأ بسؤال سائل.');
const FADAIL = mk('fadail', 'من فضائل الأعمال', 'حديثًا في ثواب عملٍ بصيغة «من فعل كذا فله كذا».', 'اقتُصر على ما اجتمع فيه صيغة الشرط (من …) والجزاء الصريح (دخل الجنة، غُفر له، بنى الله له…).');
const JAWAMI = mk('jawami', 'جوامع الكَلِم القصيرة', 'حديثًا قصيرًا سهل الحفظ من كلامه ﷺ.', 'تنتقى الأحاديث القصيرة (نحو ستة عشر كلمة فأقل) المقتبس فيها كلامه ﷺ، وهي مناسبة للحفظ.');
const AKHIRA = mk('akhira', 'أحاديث الآخرة', 'حديثًا في القبر والبعث والحساب والجنة والنار.', 'تنتقى الأحاديث التي فيها ألفاظ الآخرة.');

/** أيقونة واحدة لتجميعات الأحاديث الموضوعية، وفيها أيقونة لكل تجميعة. */
export function CollectionsHub() {
  return (
    <SectionGrid
      secs={[
        { id: 'jawami', label: 'جوامع الكَلِم', icon: '💎', hint: 'قصيرة للحفظ', render: () => <SahihCollection cfg={JAWAMI} /> },
        { id: 'suila', label: 'سُئل فأجاب', icon: '❔', hint: 'أسئلة الصحابة وأجوبته ﷺ', render: () => <SahihCollection cfg={SUILA} /> },
        { id: 'wasaya', label: 'وصاياه ﷺ', icon: '📜', hint: 'أوصاني، أوصيكم…', render: () => <SahihCollection cfg={WASAYA} /> },
        { id: 'nahy', label: 'ما نهى عنه ﷺ', icon: '⛔', hint: 'مرتبًا بالأبواب', render: () => <SahihCollection cfg={NAHY} /> },
        { id: 'fadail', label: 'فضائل الأعمال', icon: '🌟', hint: 'من فعل كذا فله كذا', render: () => <SahihCollection cfg={FADAIL} /> },
        { id: 'akhira', label: 'أحاديث الآخرة', icon: '🌅', hint: 'القبر والبعث والجنة والنار', render: () => <SahihCollection cfg={AKHIRA} /> },
      ]}
    />
  );
}

/** صيغ الصلاة على النبي ﷺ وفضلها (تُعرض في صفحة «الصلاة» الرئيسية) */
export function SalatSighaPane() {
  return <SahihCollection cfg={SALAT} />;
}

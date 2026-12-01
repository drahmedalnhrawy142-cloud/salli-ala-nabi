'use client';

import { Evidence, type Ev } from '@/components/learn/Evidence';

/**
 * دليل الجمعة والجنازة: عناوين الأبواب من وضعنا، وكل ما تحتها نصوص أحاديث تُجلب من
 * صحيح البخاري وصحيح مسلم الموجودين في التطبيق (public/hadith) بدل الكتابة من الذاكرة.
 */
const B = (file: number, num: string, phrase: string): Ev => ({ coll: 'bukhari', file, num, phrase });
const M = (file: number, num: string, phrase: string): Ev => ({ coll: 'muslim', file, num, phrase });

type Topic = { t: string; ev: Ev[] };
const JUMUA: Topic[] = [
  { t: 'فضل يوم الجمعة', ev: [M(7, '1868', 'خير يوم طلعت عليه الشمس يوم الجمعة')] },
  { t: 'الغسل للجمعة', ev: [B(11, '856', 'إذا جاء أحدكم الجمعة فليغتسل')] },
  { t: 'التبكير إلى الجمعة', ev: [B(11, '860', 'من اغتسل يوم الجمعة غسل الجنابة ثم راح')] },
  { t: 'الملائكة تكتب الأوائل', ev: [B(59, '3078', 'إذا كان يوم الجمعة كان على كل باب من أبواب المسجد الملائكة')] },
  { t: 'الخطبة والإنصات', ev: [B(11, '898', 'كان النبي صلى الله عليه وسلم يخطب قائما'), M(7, '1857', 'إذا قلت لصاحبك أنصت يوم الجمعة والإمام يخطب فقد لغوت'), M(7, '1880', 'من توضأ فأحسن الوضوء ثم أتى الجمعة فاستمع وأنصت')] },
  { t: 'ساعة الإجابة', ev: [B(11, '913', 'فيه ساعة لا يوافقها عبد مسلم وهو قائم يصلي')] },
];
const JANAZA: Topic[] = [
  { t: 'حق المسلم على المسلم', ev: [B(23, '1204', 'حق المسلم على المسلم خمس')] },
  { t: 'غسل الميت', ev: [B(23, '1215', 'اغسلنها ثلاثا أو خمسا')] },
  { t: 'التكفين', ev: [B(23, '1225', 'كفن في ثلاثة أثواب')] },
  { t: 'الصلاة على الميت والتكبير', ev: [B(23, '1283', 'فكبر عليه أربعا')] },
  { t: 'الدعاء للميت', ev: [M(11, '2118', 'اللهم اغفر له وارحمه')] },
  { t: 'الإسراع بالجنازة', ev: [B(23, '1272', 'أسرعوا بالجنازة')] },
  { t: 'فضل اتباع الجنازة والصلاة عليها', ev: [B(23, '1281', 'من شهد الجنازة حتى يصلى عليها فله قيراط'), M(11, '2086', 'ما من رجل مسلم يموت فيقوم على جنازته أربعون')] },
  { t: 'النهي عن سبّ الأموات', ev: [B(23, '1347', 'لا تسبوا الأموات')] },
];

function Part({ title, icon, topics }: { title: string; icon: string; topics: Topic[] }) {
  return (
    <section className="jj-part">
      <h2 className="jj-h">{icon} {title}</h2>
      {topics.map((x) => (
        <article key={x.t} className="jj-t">
          <h3>{x.t}</h3>
          {x.ev.map((e) => (
            <Evidence key={e.coll + e.num} ev={e} />
          ))}
        </article>
      ))}
    </section>
  );
}

export function JumuaJanaza() {
  return (
    <div className="jj">
      <p className="jj-note">الأبواب عناوين فقط، والنصوص أحاديث منقولة من الصحيحين الموجودين في التطبيق. للأحكام التفصيلية راجع أهل العلم.</p>
      <Part title="أحكام يوم الجمعة وصلاتها" icon="🕌" topics={JUMUA} />
      <Part title="أحكام الجنازة" icon="🤍" topics={JANAZA} />
      <style>{`
        .jj { display: flex; flex-direction: column; gap: 18px; font-family: var(--font-kufi), sans-serif; color: #fff1c4; }
        .jj-note { margin: 0; text-align: center; font-family: var(--font-ruqaa), serif; font-size: 15px; line-height: 1.9; color: rgba(255,241,196,.7); }
        .jj-h { margin: 0 0 8px; font-family: var(--font-ruqaa), serif; font-size: 22px; color: #f3d77a; text-align: center; }
        .jj-t { margin-bottom: 12px; padding: 12px; border-radius: 16px; border: 1.5px solid #c9a032; background: linear-gradient(180deg, #34091a, #1a050b); box-shadow: inset 0 0 0 3px #260711, inset 0 0 0 4px rgba(232,194,90,.35); }
        .jj-t h3 { margin: 0 0 8px; font-family: var(--font-ruqaa), serif; font-size: 18px; color: #f3d77a; text-align: center; }
      `}</style>
    </div>
  );
}

'use client';

import { useState } from 'react';
import type { Stage } from './data';

/**
 * تبويب «جمل عامة» داخل براجراف: جمل توصيلية وجمل تنفع لأي موضوع تتحط في أي براجراف
 * علشان تكمّل العدد وتربط الأفكار. بتتلمس الجملة فتتنسخ. ٣ مستويات حسب المرحلة.
 * (كلمة it/this/them بتشاور على موضوع البراجراف، والطالب بيستخدمها زي ما هي.)
 */

type L = { en: string; ar: string };
type Group = { k: string; icon: string; hint: string; lines: L[] };

const BASIC: Group[] = [
  { k: 'جمل توصيلية', icon: '🔗', hint: 'بتنقلك من جملة للي بعدها', lines: [
    { en: 'Now I will tell you more.', ar: 'دلوقتي هقولك أكتر.' },
    { en: 'There is something else.', ar: 'فيه حاجة تانية.' },
    { en: 'Let me give you an example.', ar: 'خليني أديك مثال.' },
    { en: 'Here is why.', ar: 'وده السبب.' },
    { en: 'That is all about it.', ar: 'ده كل اللي عندي عنه.' },
  ] },
  { k: 'تنفع لأي موضوع', icon: '🧩', hint: 'حطها في أي براجراف', lines: [
    { en: 'It is very important to me.', ar: 'هو مهم جدًا بالنسبة لي.' },
    { en: 'I think about it a lot.', ar: 'بفكر فيه كتير.' },
    { en: 'It is part of my life.', ar: 'هو جزء من حياتي.' },
    { en: 'Many people like it too.', ar: 'ناس كتير بتحبه كمان.' },
    { en: 'It makes me feel good.', ar: 'بيخليني أحس بالراحة.' },
    { en: 'I enjoy it every day.', ar: 'بستمتع بيه كل يوم.' },
  ] },
  { k: 'تكمّل الفكرة', icon: '➕', hint: 'لو عايز تزوّد جملة', lines: [
    { en: 'I do it with my family.', ar: 'بعمله مع عيلتي.' },
    { en: 'I want to learn more about it.', ar: 'عايز أتعلم عنه أكتر.' },
    { en: 'It is nice and easy.', ar: 'هو حلو وسهل.' },
    { en: 'I tell my friends about it.', ar: 'بحكي لصحابي عنه.' },
  ] },
];

const MID: Group[] = [
  { k: 'جمل توصيلية', icon: '🔗', hint: 'بتنقلك بين الأفكار', lines: [
    { en: 'Let me explain this in more detail.', ar: 'خليني أشرح دا بتفصيل أكتر.' },
    { en: 'There is another point I would like to mention.', ar: 'فيه نقطة تانية أحب أذكرها.' },
    { en: 'This brings me to my next idea.', ar: 'دا بيوصلني لفكرتي الجاية.' },
    { en: 'Here is a clear example of what I mean.', ar: 'ودا مثال واضح على قصدي.' },
    { en: 'Now let us look at the other side.', ar: 'دلوقتي نبص على الناحية التانية.' },
    { en: 'Let me sum up what I have said.', ar: 'خليني ألخّص اللي قلته.' },
  ] },
  { k: 'تنفع لأي موضوع', icon: '🧩', hint: 'تركّب في أي براجراف', lines: [
    { en: 'It is something I care about a lot.', ar: 'هو حاجة بهتم بيها جدًا.' },
    { en: 'It has a big place in my daily life.', ar: 'له مكان كبير في حياتي اليومية.' },
    { en: 'Many people agree that it is useful.', ar: 'ناس كتير متفقة إنه مفيد.' },
    { en: 'It teaches us something new every day.', ar: 'بيعلمنا حاجة جديدة كل يوم.' },
    { en: 'We can all learn a lot from it.', ar: 'كلنا نقدر نتعلم منه كتير.' },
    { en: 'It brings people closer to each other.', ar: 'بيقرّب الناس من بعض.' },
    { en: 'It helps us become better people.', ar: 'بيساعدنا نبقى ناس أحسن.' },
  ] },
  { k: 'تكمّل الفكرة', icon: '➕', hint: 'تزوّد بيها العدد', lines: [
    { en: 'This is true for people of all ages.', ar: 'دا صحيح لكل الأعمار.' },
    { en: 'I have noticed this many times in my life.', ar: 'لاحظت دا مرات كتير في حياتي.' },
    { en: 'It is worth our time and effort.', ar: 'بيستاهل وقتنا ومجهودنا.' },
    { en: 'This is something we should not forget.', ar: 'دا حاجة ميصحش ننساها.' },
    { en: 'It does not cost much, but it gives a lot.', ar: 'مبيكلفش كتير، لكن بيدّي كتير.' },
  ] },
];

const ADV: Group[] = [
  { k: 'جمل توصيلية', icon: '🔗', hint: 'بتربط الأفكار بنعومة', lines: [
    { en: 'This leads us to an important point.', ar: 'دا بيوصلنا لنقطة مهمة.' },
    { en: 'It is worth mentioning that this is not the whole story.', ar: 'ويجدر الذكر إن دي مش الحكاية كلها.' },
    { en: 'Let us now consider the opposite view.', ar: 'تعالوا دلوقتي نفكر في الرأي المعاكس.' },
    { en: 'To put it differently, the idea is simple.', ar: 'بصياغة تانية، الفكرة بسيطة.' },
    { en: 'Taking all this into account, we can say the following.', ar: 'لو حطينا ده كله في الحسبان، نقدر نقول الآتي.' },
    { en: 'This is exactly where the problem begins.', ar: 'وهنا بالظبط بتبدأ المشكلة.' },
  ] },
  { k: 'تنفع لأي موضوع', icon: '🧩', hint: 'تركّب في أي براجراف', lines: [
    { en: 'It is a topic that deserves serious attention.', ar: 'موضوع يستاهل اهتمام جاد.' },
    { en: 'It affects both individuals and society as a whole.', ar: 'بيأثر على الأفراد والمجتمع كله.' },
    { en: 'It is closely connected to our daily habits.', ar: 'مرتبط بقوة بعاداتنا اليومية.' },
    { en: 'Many experts stress the need to deal with it wisely.', ar: 'خبراء كتير بيأكدوا على ضرورة التعامل معاه بحكمة.' },
    { en: 'It cannot be separated from our values and culture.', ar: 'ميتفصلش عن قيمنا وثقافتنا.' },
    { en: 'It can be seen everywhere around us.', ar: 'بنشوفه في كل حتة حوالينا.' },
    { en: 'It is not a new issue, but it is more important today.', ar: 'مش مشكلة جديدة، لكن أهميتها النهارده أكبر.' },
  ] },
  { k: 'تكمّل الفكرة', icon: '➕', hint: 'تزوّد بيها العدد', lines: [
    { en: 'This is especially true for the young generation.', ar: 'دا صحيح خصوصًا للجيل الصغير.' },
    { en: 'We should therefore pay more attention to it.', ar: 'علشان كده لازم نهتم بيه أكتر.' },
    { en: 'The results can be seen clearly over time.', ar: 'النتايج بتبان بوضوح مع الوقت.' },
    { en: 'Small steps can lead to big changes.', ar: 'خطوات صغيرة ممكن توصّل لتغيير كبير.' },
    { en: 'Everyone has a part to play in this.', ar: 'كل واحد له دور في دا.' },
  ] },
];

const TIER: Record<Stage, Group[]> = { 'تمهيدي': BASIC, 'ابتدائي': BASIC, 'إعدادي': MID, 'ثانوي': ADV };

export function ParagrafGeneral({ stage }: { stage: Stage }) {
  const groups = TIER[stage];
  const [done, setDone] = useState('');
  const copy = async (en: string) => {
    try {
      await navigator.clipboard.writeText(en);
      setDone(en);
      setTimeout(() => setDone(''), 1500);
    } catch {}
  };
  return (
    <div className="pg-body">
      <p className="pg-lead">
        جمل بتركّب في أي براجراف من غير ما تغيّر فيها حاجة. كلمة it أو this بتشاور على موضوعك. استخدم جملة توصيلية بين كل فكرتين، وجملة عامة لو محتاج تكمّل الأسطر. المس الجملة تتنسخ.
      </p>
      {groups.map((g) => (
        <section className="pg-grp" key={g.k}>
          <h3>{g.icon} {g.k} <em>{g.hint}</em></h3>
          <ul className="pg-sent">
            {g.lines.map((l) => (
              <li key={l.en} onClick={() => copy(l.en)} style={{ cursor: 'pointer' }}>
                <span className="pg-en" dir="ltr">{l.en}{done === l.en ? '  ✅' : ''}</span>
                <span className="pg-ar">{l.ar}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="pg-note">متحطش كل الجمل دي مرة واحدة. اتنين أو تلاتة بس، في الأماكن اللي محتاج فيها تربط أو تكمّل.</p>
    </div>
  );
}

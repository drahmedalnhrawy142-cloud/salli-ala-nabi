'use client';

import { useState } from 'react';
import type { Stage } from './data';

/**
 * تبويب «مبدع ✨» داخل قسم براجراف: جمل وعبارات سهلة تنفع أي موضوع (مش مرتبطة بموضوع بعينه)
 * علشان البراجراف يطلع أحلى من غير ما الطالب يغلط. مقسّمة على ٣ مستويات حسب المرحلة.
 * كل المحتوى جمل إنجليزية عامة وأمثال شائعة، والترجمة العربية تقريبية للفهم.
 */

type L = { en: string; ar: string };
type Group = { k: string; icon: string; hint: string; lines: L[] };
type Up = { a: string; b: string[]; ex: string; ar: string };

const BASIC: Group[] = [
  { k: 'افتتاحية تشدّ المصحح', icon: '🎣', hint: 'أول جملة مختلفة', lines: [
    { en: 'Let me tell you about something special.', ar: 'خليني أحكيلك عن حاجة مميزة.' },
    { en: 'Do you want to know a secret? I love this.', ar: 'عايز تعرف سر؟ أنا بحب دا.' },
    { en: 'Guess what? I have a nice story for you.', ar: 'خمّن إيه؟ عندي حكاية حلوة ليك.' },
    { en: 'Everyone has a favourite thing. Mine is this one.', ar: 'كل واحد عنده حاجة مفضلة. وأنا مفضلتي دي.' },
  ] },
  { k: 'تشبيهات سهلة', icon: '🌈', hint: 'as … as / like', lines: [
    { en: 'He is as brave as a lion.', ar: 'هو شجاع زي الأسد.' },
    { en: 'She is as sweet as honey.', ar: 'هي حلوة زي العسل.' },
    { en: 'The class is as quiet as a mouse.', ar: 'الفصل هادي زي الفار.' },
    { en: 'He runs as fast as a rabbit.', ar: 'بيجري سريع زي الأرنب.' },
    { en: 'My friend is like a brother to me.', ar: 'صاحبي زي أخويا بالظبط.' },
    { en: 'The sun is like a big golden coin.', ar: 'الشمس زي عملة دهب كبيرة.' },
  ] },
  { k: 'ختام لا يتنسى', icon: '💛', hint: 'آخر جملة', lines: [
    { en: 'I love it with all my heart.', ar: 'بحبه من كل قلبي.' },
    { en: 'It makes me smile every day.', ar: 'بيخليني أبتسم كل يوم.' },
    { en: 'This is the best thing in my life.', ar: 'دي أحلى حاجة في حياتي.' },
    { en: 'I will never forget it.', ar: 'عمري ما هنساه.' },
  ] },
  { k: 'حكم وأمثال', icon: '📜', hint: 'جملة واحدة تكفي', lines: [
    { en: 'Practice makes perfect.', ar: 'التدريب بيصنع الإتقان.' },
    { en: 'Honesty is the best policy.', ar: 'الصدق أحسن سياسة.' },
    { en: 'Health is better than wealth.', ar: 'الصحة أحسن من الفلوس.' },
    { en: 'A friend in need is a friend indeed.', ar: 'الصاحب وقت الشدة هو الصاحب الحقيقي.' },
    { en: 'Knowledge is power.', ar: 'العلم قوة.' },
  ] },
];

const MID: Group[] = [
  { k: 'افتتاحية تشدّ المصحح', icon: '🎣', hint: 'تبدأ بيها بشكل مختلف', lines: [
    { en: 'Have you ever wondered why this matters so much?', ar: 'اتسألت قبل كده ليه الموضوع دا مهم أوي؟' },
    { en: 'Imagine a day without it. How boring it would be!', ar: 'تخيّل يوم من غيره. هيبقى ممل قد إيه!' },
    { en: 'Some people take it for granted, but I do not.', ar: 'فيه ناس بتاخده كأنه حاجة عادية، لكن أنا لأ.' },
    { en: 'Life without it would be empty.', ar: 'الحياة من غيره هتبقى فاضية.' },
  ] },
  { k: 'تشبيهات واستعارات', icon: '🌈', hint: 'صورة في جملة', lines: [
    { en: 'School is a garden where minds grow.', ar: 'المدرسة جنينة بتكبر فيها العقول.' },
    { en: 'Books are windows to the world.', ar: 'الكتب شبابيك على العالم.' },
    { en: 'A good friend is a light in the dark.', ar: 'الصاحب الكويس نور في الضلمة.' },
    { en: 'Time is like a river that never returns.', ar: 'الوقت زي نهر عمره ما بيرجع.' },
    { en: 'Reading is food for the mind.', ar: 'القراية غذاء للعقل.' },
    { en: 'My mother is the heart of our home.', ar: 'أمي قلب بيتنا.' },
  ] },
  { k: 'عبارات قوية جاهزة', icon: '💪', hint: 'تركّبها في أي موضوع', lines: [
    { en: 'It plays a big role in our life.', ar: 'له دور كبير في حياتنا.' },
    { en: 'It is of great importance to everyone.', ar: 'مهم جدًا لكل واحد.' },
    { en: 'It can make a real difference.', ar: 'ممكن يعمل فرق حقيقي.' },
    { en: 'It is one of the best things I have ever known.', ar: 'هو من أحلى الحاجات اللي عرفتها.' },
    { en: 'It makes me feel proud and happy.', ar: 'بيخليني أحس بالفخر والسعادة.' },
    { en: 'Everyone should take part in it.', ar: 'كل واحد لازم يشارك فيه.' },
  ] },
  { k: 'ختام لا يتنسى', icon: '💛', hint: 'آخر جملة', lines: [
    { en: 'In short, nothing is better than this.', ar: 'باختصار، مفيش أحسن من كده.' },
    { en: 'This is what makes it unforgettable.', ar: 'ودا اللي بيخليه ميتنسيش.' },
    { en: 'I hope everyone can enjoy it one day.', ar: 'أتمنى كل واحد يستمتع بيه يومًا.' },
    { en: 'It is a part of me, and I am proud of it.', ar: 'هو جزء مني وأنا فخور بيه.' },
  ] },
  { k: 'حكم وأمثال', icon: '📜', hint: 'جملة واحدة تكفي', lines: [
    { en: 'Practice makes perfect.', ar: 'التدريب بيصنع الإتقان.' },
    { en: 'Better late than never.', ar: 'أن تأتي متأخرًا خير من ألا تأتي.' },
    { en: 'Time is money.', ar: 'الوقت من دهب.' },
    { en: 'Actions speak louder than words.', ar: 'الأفعال أبلغ من الأقوال.' },
    { en: 'Where there is a will, there is a way.', ar: 'اللي عنده إرادة يلاقي طريق.' },
  ] },
];

const ADV: Group[] = [
  { k: 'افتتاحية تشدّ المصحح', icon: '🎣', hint: 'بداية بتفرّق عن الباقي', lines: [
    { en: 'Imagine a world without it.', ar: 'تخيّل عالم من غيره.' },
    { en: 'It is no secret that it shapes our future.', ar: 'مش سر إنه بيشكّل مستقبلنا.' },
    { en: 'Few things in life are as valuable as this.', ar: 'قليل من الحاجات في الحياة بقيمة دي.' },
    { en: 'Since the beginning of time, people have needed it.', ar: 'من بداية الزمن والناس محتاجاه.' },
    { en: 'What would our life be like without it?', ar: 'الحياة هتبقى عاملة إزاي من غيره؟' },
  ] },
  { k: 'عبارات تفرّق في الدرجة', icon: '💪', hint: 'ركّبها في أي موضوع', lines: [
    { en: 'It plays a vital role in building society.', ar: 'بيلعب دور حيوي في بناء المجتمع.' },
    { en: 'It has a deep impact on young people.', ar: 'له تأثير عميق على الشباب.' },
    { en: 'It is a double-edged sword.', ar: 'سلاح ذو حدّين.' },
    { en: 'It is a matter of great concern.', ar: 'موضوع بيقلق جدًا.' },
    { en: 'Its importance cannot be ignored.', ar: 'أهميته مينفعش تتجاهل.' },
    { en: 'It goes without saying that it needs our care.', ar: 'ما يحتاجش كلام إنه محتاج اهتمامنا.' },
    { en: 'In the long run, the benefits far outweigh the drawbacks.', ar: 'على المدى الطويل، الفوايد أكبر بكتير من العيوب.' },
    { en: 'It paves the way for a better future.', ar: 'بيمهّد الطريق لمستقبل أحسن.' },
    { en: 'There is a growing need for it nowadays.', ar: 'فيه احتياج متزايد ليه في الأيام دي.' },
  ] },
  { k: 'تشبيهات واستعارات', icon: '🌈', hint: 'صورة في جملة', lines: [
    { en: 'Education is the key that opens every door.', ar: 'التعليم هو المفتاح اللي بيفتح كل باب.' },
    { en: 'Time is a treasure that we spend every day.', ar: 'الوقت كنز بنصرفه كل يوم.' },
    { en: 'Patience is a bridge that leads to success.', ar: 'الصبر جسر بيوصل للنجاح.' },
    { en: 'A good book is a friend that never leaves you.', ar: 'الكتاب الكويس صاحب مبيسيبكش.' },
    { en: 'The family is the backbone of society.', ar: 'الأسرة عمود المجتمع الفقري.' },
  ] },
  { k: 'ختام لا يتنسى', icon: '💛', hint: 'آخر جملة بموقف', lines: [
    { en: 'The ball is in our court now.', ar: 'الكورة في ملعبنا دلوقتي.' },
    { en: 'Let us act before it is too late.', ar: 'تعالوا نتحرك قبل ما يفوت الأوان.' },
    { en: 'Only then can we build the future we dream of.', ar: 'ساعتها بس نقدر نبني المستقبل اللي بنحلم بيه.' },
    { en: 'The choice we make today shapes the life we live tomorrow.', ar: 'اختيارنا النهارده هو اللي بيشكل حياتنا بكرة.' },
  ] },
  { k: 'حكم وأمثال', icon: '📜', hint: 'جملة واحدة في المكان المناسب', lines: [
    { en: 'Rome was not built in a day.', ar: 'روما ما اتبنتش في يوم.' },
    { en: 'Prevention is better than cure.', ar: 'الوقاية خير من العلاج.' },
    { en: 'United we stand, divided we fall.', ar: 'متحدين نقف، متفرقين نقع.' },
    { en: 'Every cloud has a silver lining.', ar: 'في كل محنة منحة.' },
    { en: 'Do not judge a book by its cover.', ar: 'متحكمش على الكتاب من غلافه.' },
  ] },
];

const UP_BASIC: Up[] = [
  { a: 'nice', b: ['lovely', 'wonderful'], ex: 'I have a lovely family.', ar: 'عندي عيلة جميلة.' },
  { a: 'big', b: ['huge'], ex: 'My school has a huge yard.', ar: 'مدرستي فيها فناء ضخم.' },
  { a: 'small', b: ['tiny'], ex: 'I have a tiny cat.', ar: 'عندي قطة صغيرة جدًا.' },
  { a: 'happy', b: ['glad', 'delighted'], ex: 'I am delighted to see my friends.', ar: 'أنا مبسوط جدًا إني بشوف أصحابي.' },
  { a: 'tasty', b: ['delicious'], ex: 'My mother makes delicious food.', ar: 'أمي بتعمل أكل لذيذ جدًا.' },
  { a: 'pretty', b: ['beautiful'], ex: 'The garden is beautiful.', ar: 'الجنينة جميلة.' },
];

const UP_MID: Up[] = [
  { a: 'good', b: ['excellent', 'wonderful'], ex: 'He is an excellent teacher.', ar: 'هو مدرس ممتاز.' },
  { a: 'bad', b: ['terrible', 'harmful'], ex: 'Smoking is harmful to our health.', ar: 'التدخين ضار بصحتنا.' },
  { a: 'important', b: ['essential', 'vital'], ex: 'Water is essential for life.', ar: 'الميه ضرورية للحياة.' },
  { a: 'help', b: ['support', 'assist'], ex: 'My parents always support me.', ar: 'أهلي دايمًا بيدعموني.' },
  { a: 'hard', b: ['challenging', 'difficult'], ex: 'The exam was challenging but fair.', ar: 'الامتحان كان صعب لكن عادل.' },
  { a: 'very big', b: ['enormous', 'huge'], ex: 'The city has an enormous library.', ar: 'في المدينة مكتبة ضخمة.' },
  { a: 'think', b: ['believe', 'feel'], ex: 'I believe that kindness matters.', ar: 'أنا مؤمن إن الطيبة مهمة.' },
];

const UP_ADV: Up[] = [
  { a: 'important', b: ['crucial', 'significant'], ex: 'Sleep is crucial for good results.', ar: 'النوم حاسم للنتايج الكويسة.' },
  { a: 'bad', b: ['harmful', 'damaging'], ex: 'Wasting time is damaging to our future.', ar: 'ضياع الوقت مضر بمستقبلنا.' },
  { a: 'show', b: ['reveal', 'demonstrate'], ex: 'Studies demonstrate that exercise improves memory.', ar: 'الدراسات بتبيّن إن الرياضة بتحسّن الذاكرة.' },
  { a: 'get', b: ['gain', 'obtain'], ex: 'Students gain confidence through practice.', ar: 'الطلبة بيكتسبوا ثقة بالتدريب.' },
  { a: 'a lot of', b: ['a great deal of', 'numerous'], ex: 'Numerous people benefit from it.', ar: 'ناس كتير بتستفيد منه.' },
  { a: 'problem', b: ['challenge', 'obstacle'], ex: 'Every obstacle teaches us something.', ar: 'كل عقبة بتعلمنا حاجة.' },
  { a: 'help', b: ['contribute to', 'promote'], ex: 'Reading contributes to a richer vocabulary.', ar: 'القراية بتساهم في مفردات أغنى.' },
];

const TIER: Record<Stage, { g: Group[]; up: Up[]; tip: string }> = {
  'تمهيدي': { g: BASIC, up: UP_BASIC, tip: 'استخدم جملة واحدة بس من اللي تحت لو المدرس طلب. الأهم إن جملك بسيطة وصح.' },
  'ابتدائي': { g: BASIC, up: UP_BASIC, tip: 'جملة إبداعية واحدة في البداية وواحدة في الآخر تكفي. باقي البراجراف بسيط وصح.' },
  'إعدادي': { g: MID, up: UP_MID, tip: 'خد جملة إبداعية واحدة أو اتنين بس، وكمل بقية البراجراف بالطريقة العادية. الجملة الحلوة وسط جمل غلط ملهاش لازمة.' },
  'ثانوي': { g: ADV, up: UP_ADV, tip: 'اختار ٢ أو ٣ عبارات تناسب الموضوع بس، متحشرش كل حاجة. كل عبارة مكانها: افتتاحية، وسط الفكرة، أو ختام.' },
};

export function ParagrafCreative({ stage }: { stage: Stage }) {
  const t = TIER[stage];
  const [k, setK] = useState('all');
  const chips = [...t.g.map((g) => g.k), 'كلمات أقوى'];
  const show = (n: string) => k === 'all' || k === n;
  return (
    <div className="pg-body">
      <p className="pg-lead">{t.tip}</p>
      <div className="pgc-chips">
        <button type="button" className={k === 'all' ? 'on' : ''} onClick={() => setK('all')}>الكل</button>
        {chips.map((c) => (
          <button type="button" key={c} className={k === c ? 'on' : ''} onClick={() => setK(c)}>{c}</button>
        ))}
      </div>
      {t.g.filter((g) => show(g.k)).map((g) => (
        <section className="pg-grp" key={g.k}>
          <h3>{g.icon} {g.k} <em>{g.hint}</em></h3>
          <ul className="pg-sent">
            {g.lines.map((l, i) => (
              <li key={i}>
                <span className="pg-en" dir="ltr">{l.en}</span>
                <span className="pg-ar">{l.ar}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {show('كلمات أقوى') && (
        <section className="pg-grp">
          <h3>🚀 كلمات أقوى <em>بدّل الكلمة العادية بالأقوى</em></h3>
          <ul className="pg-sent">
            {t.up.map((u) => (
              <li key={u.a}>
                <span className="pg-en" dir="ltr">{u.a} → {u.b.join(' / ')}</span>
                <span className="pg-en" dir="ltr" style={{ fontWeight: 400 }}>{u.ex}</span>
                <span className="pg-ar">{u.ar}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <style>{`
        .pgc-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .pgc-chips button { padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: inherit; font-size: 12.5px; cursor: pointer; }
        .pgc-chips button.on { background: #e8c25a; color: #1d050c; font-weight: 700; }
      `}</style>
    </div>
  );
}

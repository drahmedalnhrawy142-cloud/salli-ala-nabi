'use client';

import { useState } from 'react';
import { SectionGrid } from '@/components/SectionGrid';
import type { Stage } from './data';
import { ParagrafCreative } from './ParagrafCreative';
import { ParagrafGeneral } from './ParagrafGeneral';

/**
 * قسم «براجراف» داخل الصفوف الأزهرية: جمل جاهزة وطريقة بناء البراجراف الإنجليزي.
 * كل مرحلة ليها مستوى: تمهيدي (٣ جمل)، ابتدائي (٥ جمل)، إعدادي (٨ جمل)، ثانوي (١٢ جملة مع رأي).
 * الأساسيات مشتركة (الوظائف والوصلات والأخطاء)، والمتدرّج في الطريقة والقوالب.
 */

type Line = { en: string; ar: string };
type Fun = { k: string; icon: string; hint: string; lines: Line[] };
type LinkW = { k: string; icon: string; lines: { w: string; en: string; ar: string }[] };
type Step = { t: string; d: string; en: string; ar: string };
type Part = { k: string; en: string; ar: string };
type Tpl = { t: string; icon: string; parts: Part[] };
type Mistake = { t: string; bad: string; good: string; why: string };

/* ============ بنك الجمل: مقسّم بالوظيفة، ينفع أي موضوع ============ */

const BANK_BASIC: Fun[] = [
  {
    k: 'بداية',
    icon: '🚪',
    hint: 'أول جملة تقول عن إيه',
    lines: [
      { en: 'I want to talk about my family.', ar: 'عايز أتكلم عن عيلتي.' },
      { en: 'Today I will write about my school.', ar: 'النهارده هكتب عن مدرستي.' },
      { en: 'My name is Ahmed.', ar: 'اسمي أحمد.' },
      { en: 'This is my best friend.', ar: 'دا أعز أصحابي.' },
      { en: 'I have a small family.', ar: 'عندي عيلة صغيرة.' },
    ],
  },
  {
    k: 'رأي',
    icon: '💭',
    hint: 'أنا شايف إيه',
    lines: [
      { en: 'I like football very much.', ar: 'أنا بحب الكورة جدًا.' },
      { en: 'My favourite colour is blue.', ar: 'لوني المفضل الأزرق.' },
      { en: 'I think school is fun.', ar: 'أنا شايف إن المدرسة حلوة.' },
      { en: 'I love my mother and my father.', ar: 'بحب أمي وأبويا.' },
    ],
  },
  {
    k: 'سبب',
    icon: '❓',
    hint: 'ليه؟',
    lines: [
      { en: 'I like it because it is easy.', ar: 'بحبها علشان سهلة.' },
      { en: 'I am happy because my friend is here.', ar: 'أنا مبسوط علشان صاحبي هنا.' },
      { en: 'I go to school because I love English.', ar: 'بروح المدرسة علشان بحب الإنجليزي.' },
    ],
  },
  {
    k: 'مثال',
    icon: '🔎',
    hint: 'أدّي دليل',
    lines: [
      { en: 'For example, I play with my brother.', ar: 'مثلًا، بلعب مع أخويا.' },
      { en: 'For example, I have a small cat.', ar: 'مثلًا، عندي قطة صغيرة.' },
      { en: 'My school has a big yard, for example.', ar: 'مدرستي فيها فناء كبير، مثلًا.' },
    ],
  },
  {
    k: 'مقارنة',
    icon: '⚖️',
    hint: 'شبه إيه',
    lines: [
      { en: 'My school is like a big home.', ar: 'مدرستي زي بيت كبير.' },
      { en: 'Ali is tall like his father.', ar: 'علي طويل زي أبوه.' },
      { en: 'English is easy, like Arabic.', ar: 'الإنجليزي سهل زي العربي.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    hint: 'لكن الحكاية فيها كلام تاني',
    lines: [
      { en: 'I like tea, but I do not like coffee.', ar: 'بحب الشاي، لكن مش بحب القهوة.' },
      { en: 'My brother is quiet, but I am loud.', ar: 'أخويا هادي، لكن أنا صوتي عالي.' },
      { en: 'The test was hard, but I did well.', ar: 'الامتحان كان صعب، لكن عملت كويس.' },
    ],
  },
  {
    k: 'ختام',
    icon: '🔚',
    hint: 'اقفل الكلام',
    lines: [
      { en: 'That is why I love my family.', ar: 'علشان كده بحب عيلتي.' },
      { en: 'This is why I like my school.', ar: 'علشان كده بحب مدرستي.' },
      { en: 'I hope you like my paragraph.', ar: 'أتمنى يعجبك موضوعي.' },
      { en: 'In the end, I am happy with my life.', ar: 'في الآخر، أنا مبسوط بحياتي.' },
    ],
  },
];

const BANK_MID: Fun[] = [
  {
    k: 'بداية',
    icon: '🚪',
    hint: 'تفتح بيها البراجراف',
    lines: [
      { en: 'I would like to talk about my school.', ar: 'أحب أتكلم عن مدرستي.' },
      { en: 'Today I am going to write about my best friend.', ar: 'النهارده هكتب عن أعز أصحابي.' },
      { en: 'In this paragraph, I will talk about my family.', ar: 'في الموضوع دا هتكلم عن عيلتي.' },
      { en: 'It is known that sport is good for everyone.', ar: 'من المعروف إن الرياضة مفيدة لكل واحد.' },
      { en: 'Everyone has a place that makes him happy.', ar: 'كل واحد عنده مكان بيخليه مبسوط.' },
    ],
  },
  {
    k: 'رأي',
    icon: '💭',
    hint: 'تقول كلامك انت',
    lines: [
      { en: 'In my opinion, school is the second home.', ar: 'في رأيي، المدرسة هي البيت التاني.' },
      { en: 'I believe that reading is very important.', ar: 'أنا مؤمن إن القراية مهمة جدًا.' },
      { en: 'From my point of view, this subject is useful.', ar: 'من وجهة نظري، المادة دي مفيدة.' },
      { en: 'I think that health is the most important thing in life.', ar: 'أنا شايف إن الصحة أهم حاجة في الدنيا.' },
    ],
  },
  {
    k: 'سبب',
    icon: '❓',
    hint: 'ليه بتحب أو مش بتحب',
    lines: [
      { en: 'I like it because it makes me happy.', ar: 'بحبها علشان بتخليني مبسوط.' },
      { en: 'The main reason is that it teaches us new things.', ar: 'السبب الأساسي إنها بتعلمنا حاجات جديدة.' },
      { en: 'That is why I go there every day.', ar: 'علشان كده بروح هناك كل يوم.' },
      { en: 'This is because my family helps me.', ar: 'دا علشان عيلتي بتساعدني.' },
    ],
  },
  {
    k: 'مثال',
    icon: '🔎',
    hint: 'تفصيلة تشهد لك',
    lines: [
      { en: 'For example, we play together in the yard.', ar: 'مثلًا، بنلعب مع بعض في الفناء.' },
      { en: 'For instance, my friend helps me with my homework.', ar: 'مثلًا، صاحبي بيساعدني في الواجب.' },
      { en: 'One clear example of this is our science lesson.', ar: 'مثال واضح على دا درس العلوم بتاعنا.' },
      { en: 'I have many hobbies, such as football and drawing.', ar: 'عندي هوايات كتير، زي الكورة والرسم.' },
    ],
  },
  {
    k: 'مقارنة',
    icon: '⚖️',
    hint: 'تشابه',
    lines: [
      { en: 'My school is like a small town.', ar: 'مدرستي زي بلد صغيرة.' },
      { en: 'Reading is similar to travelling without moving.', ar: 'القراية شبه السفر من غير ما تتحرك.' },
      { en: 'Both my brother and I love football.', ar: 'أنا وأخويا بنحب الكورة.' },
      { en: 'Just as the body needs food, the mind needs books.', ar: 'زي ما الجسم محتاج أكل، العقل محتاج كتب.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    hint: 'تشوف الناحية التانية',
    lines: [
      { en: 'However, not everyone likes the same thing.', ar: 'لكن مش كل واحد بيحب نفس الحاجة.' },
      { en: 'On the other hand, it has some problems.', ar: 'من الناحية التانية، فيها شوية مشاكل.' },
      { en: 'Although it is hard, I enjoy it.', ar: 'رغم إنها صعبة، أنا بستمتع بيها.' },
      { en: 'In contrast, my friend prefers reading.', ar: 'على عكس كده، صاحبي بيفضل القراية.' },
    ],
  },
  {
    k: 'ختام',
    icon: '🔚',
    hint: 'تلخّص وتقفل',
    lines: [
      { en: 'In conclusion, my school means a lot to me.', ar: 'في الختام، مدرستي معناها كتير عندي.' },
      { en: 'To sum up, family is the most important thing.', ar: 'باختصار، العيلة أهم حاجة.' },
      { en: 'All in all, I am lucky to have such friends.', ar: 'في المجمل، أنا محظوظ بأصحاب زي دول.' },
      { en: 'Finally, I hope to be a good student.', ar: 'في الآخر، أتمنى أكون طالب شاطر.' },
    ],
  },
];

const BANK_ADV: Fun[] = [
  {
    k: 'بداية',
    icon: '🚪',
    hint: 'تفتح بيها براجراف الثانوي',
    lines: [
      { en: 'Nowadays, technology has become part of our daily life.', ar: 'في الأيام دي، التكنولوجيا بقت جزء من حياتنا اليومية.' },
      { en: 'There is no doubt that education is the key to success.', ar: 'مفيش شك إن التعليم مفتاح النجاح.' },
      { en: 'It is widely believed that health is more important than money.', ar: 'من المعروف على نطاق واسع إن الصحة أهم من الفلوس.' },
      { en: 'When we talk about friendship, we should think about trust.', ar: 'لما نتكلم عن الصداقة، لازم نفكر في الثقة.' },
      { en: 'Every person has a dream that he works for.', ar: 'كل واحد عنده حلم بيشتغل علشانه.' },
    ],
  },
  {
    k: 'رأي',
    icon: '💭',
    hint: 'موقفك انت بوضوح',
    lines: [
      { en: 'In my opinion, sport is necessary for every student.', ar: 'في رأيي، الرياضة ضرورية لكل طالب.' },
      { en: 'I strongly believe that reading builds the mind.', ar: 'أنا مؤمن إيمان قوي إن القراية بتبني العقل.' },
      { en: 'I am convinced that hard work always pays off.', ar: 'أنا مقتنع إن الاجتهاد بيدفع تمنه دايمًا.' },
      { en: 'As far as I am concerned, family comes first.', ar: 'بالنسبة لي، العيلة بتيجي في الأول.' },
      { en: 'It seems to me that this habit saves time and money.', ar: 'باين ليا إن العادة دي بتوفر وقت وفلوس.' },
    ],
  },
  {
    k: 'سبب',
    icon: '❓',
    hint: 'السبب ورا رأيك',
    lines: [
      { en: 'The main reason behind this is that it saves effort.', ar: 'السبب الأساسي ورا دا إنه بيوفر مجهود.' },
      { en: 'This is mainly because students learn faster.', ar: 'دا أساسًا علشان الطلبة بيتعلموا أسرع.' },
      { en: 'One reason for this is the easy access to information.', ar: 'من أسباب دا سهولة الوصول للمعلومات.' },
      { en: 'That is why I depend on it every day.', ar: 'علشان كده بعتمد عليه كل يوم.' },
    ],
  },
  {
    k: 'مثال',
    icon: '🔎',
    hint: 'دليل ملموس',
    lines: [
      { en: 'A clear example of this is online learning.', ar: 'مثال واضح على دا التعليم أونلاين.' },
      { en: 'For instance, a student can watch a lesson twice.', ar: 'مثلًا، الطالب يقدر يشوف الدرس مرتين.' },
      { en: 'This can be seen in the way people use their phones.', ar: 'دا بيبان في طريقة استخدام الناس لموبايلاتهم.' },
      { en: 'Take my school as an example: we use a smart board every day.', ar: 'خد مدرستي مثال: بنستخدم السبورة الذكية كل يوم.' },
    ],
  },
  {
    k: 'مقارنة',
    icon: '⚖️',
    hint: 'تشابه بين حاجتين',
    lines: [
      { en: 'Compared with the past, learning is much easier now.', ar: 'مقارنة بالماضي، التعلم بقى أسهل بكتير دلوقتي.' },
      { en: 'In the same way, books and websites give us knowledge.', ar: 'بنفس الطريقة، الكتب والمواقع بيدونا معرفة.' },
      { en: 'Similarly, a good friend is like a mirror.', ar: 'كذلك، الصاحب الكويس زي المراية.' },
      { en: 'Both reading and sport build a strong character.', ar: 'القراية والرياضة الاتنين بيبنوا شخصية قوية.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    hint: 'الناحية التانية بإنصاف',
    lines: [
      { en: 'However, it also has some disadvantages.', ar: 'لكن، فيه كمان شوية عيوب.' },
      { en: 'On the other hand, some people prefer the old way.', ar: 'من الناحية التانية، فيه ناس بتفضل الطريقة القديمة.' },
      { en: 'Although it is useful, it can waste our time.', ar: 'رغم إنه مفيد، ممكن يضيع وقتنا.' },
      { en: 'Despite these problems, the benefits are greater.', ar: 'رغم المشاكل دي، الفوايد أكبر.' },
      { en: 'Nevertheless, we should use it carefully.', ar: 'مع كل دا، لازم نستخدمه بحرص.' },
    ],
  },
  {
    k: 'ختام',
    icon: '🔚',
    hint: 'تقفل بموقف واضح',
    lines: [
      { en: 'To conclude, technology is a tool, not a teacher.', ar: 'في الختام، التكنولوجيا أداة مش مدرس.' },
      { en: 'To sum up, a healthy body makes a healthy mind.', ar: 'باختصار، الجسم السليم بيعمل عقل سليم.' },
      { en: 'For all these reasons, I believe that reading must be a daily habit.', ar: 'لكل الأسباب دي، أنا مؤمن إن القراية لازم تكون عادة يومية.' },
      { en: 'In the end, the choice is ours.', ar: 'في الآخر، الاختيار اختيارنا.' },
    ],
  },
];

/* ============ الوصلات (Linking words) مقسّمة بالوظيفة ومعاها مثال جوه جملة ============ */

const LINK_BASIC: LinkW[] = [
  {
    k: 'إضافة',
    icon: '➕',
    lines: [
      { w: 'and', en: 'I have a brother and a sister.', ar: 'عندي أخ وأخت.' },
      { w: 'also', en: 'I also like milk.', ar: 'أنا كمان بحب اللبن.' },
      { w: 'too', en: 'I like football too.', ar: 'أنا كمان بحب الكورة.' },
    ],
  },
  {
    k: 'سبب',
    icon: '❓',
    lines: [
      { w: 'because', en: 'I am happy because my friend is here.', ar: 'أنا مبسوط علشان صاحبي هنا.' },
      { w: 'so', en: 'It is hot, so I drink water.', ar: 'الجو حر، علشان كده بشرب ميه.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    lines: [
      { w: 'but', en: 'I like tea, but I do not like coffee.', ar: 'بحب الشاي، لكن مش بحب القهوة.' },
    ],
  },
  {
    k: 'ترتيب',
    icon: '🔢',
    lines: [
      { w: 'first', en: 'First, I eat my breakfast.', ar: 'الأول، بفطر.' },
      { w: 'then', en: 'Then, I go to school.', ar: 'بعدين، بروح المدرسة.' },
      { w: 'finally', en: 'Finally, I do my homework.', ar: 'في الآخر، بعمل واجبي.' },
    ],
  },
];

const LINK_MID: LinkW[] = [
  {
    k: 'إضافة',
    icon: '➕',
    lines: [
      { w: 'and', en: 'My school is big and clean.', ar: 'مدرستي كبيرة ونضيفة.' },
      { w: 'also', en: 'It also has a library.', ar: 'فيها كمان مكتبة.' },
      { w: 'in addition', en: 'In addition, we have a sports day.', ar: 'بالإضافة لكده، عندنا يوم رياضي.' },
      { w: 'besides', en: 'Besides English, I study French.', ar: 'جانب الإنجليزي، بدرس فرنساوي.' },
    ],
  },
  {
    k: 'سبب',
    icon: '❓',
    lines: [
      { w: 'because', en: 'I respect him because he is honest.', ar: 'بحترمه علشان هو صادق.' },
      { w: 'so', en: 'It was late, so I went home.', ar: 'كان الوقت اتأخر، علشان كده رجعت البيت.' },
      { w: 'therefore', en: 'He works hard; therefore, he succeeds.', ar: 'هو بيجتهد، وبالتالي بينجح.' },
      { w: 'that is why', en: 'That is why I never miss school.', ar: 'علشان كده عمري ما بغيب عن المدرسة.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    lines: [
      { w: 'but', en: 'The lesson was long, but it was useful.', ar: 'الدرس كان طويل، لكنه مفيد.' },
      { w: 'however', en: 'However, not all students agree.', ar: 'لكن، مش كل الطلبة متفقين.' },
      { w: 'although', en: 'Although it is hard, I enjoy it.', ar: 'رغم إنه صعب، أنا بستمتع بيه.' },
      { w: 'on the other hand', en: 'On the other hand, it takes much time.', ar: 'من الناحية التانية، بياخد وقت كبير.' },
    ],
  },
  {
    k: 'مثال',
    icon: '🔎',
    lines: [
      { w: 'for example', en: 'For example, we play football together.', ar: 'مثلًا، بنلعب كورة مع بعض.' },
      { w: 'for instance', en: 'For instance, my friend helps me in maths.', ar: 'مثلًا، صاحبي بيساعدني في الرياضة.' },
      { w: 'such as', en: 'I like sports such as football and swimming.', ar: 'بحب رياضات زي الكورة والسباحة.' },
    ],
  },
  {
    k: 'ترتيب',
    icon: '🔢',
    lines: [
      { w: 'first', en: 'First, I wake up early.', ar: 'الأول، بصحى بدري.' },
      { w: 'then', en: 'Then, I revise my lessons.', ar: 'بعدين، براجع دروسي.' },
      { w: 'finally', en: 'Finally, I go to bed early.', ar: 'في الآخر، بنام بدري.' },
    ],
  },
  {
    k: 'ختام',
    icon: '🔚',
    lines: [
      { w: 'in conclusion', en: 'In conclusion, school teaches us life, not only books.', ar: 'في الختام، المدرسة بتعلمنا الحياة مش الكتب بس.' },
      { w: 'to sum up', en: 'To sum up, friends make life easier.', ar: 'باختصار، الأصحاب بيخلوا الحياة أسهل.' },
    ],
  },
];

const LINK_ADV: LinkW[] = [
  {
    k: 'إضافة',
    icon: '➕',
    lines: [
      { w: 'moreover', en: 'Moreover, it saves a lot of time.', ar: 'علاوة على كده، بيوفر وقت كبير.' },
      { w: 'furthermore', en: 'Furthermore, it helps students study alone.', ar: 'كمان، بيساعد الطلبة يذاكروا لوحدهم.' },
      { w: 'in addition', en: 'In addition, it costs less than private lessons.', ar: 'بالإضافة لكده، بيكلف أقل من الدروس الخصوصية.' },
    ],
  },
  {
    k: 'سبب ونتيجة',
    icon: '➡️',
    lines: [
      { w: 'because of', en: 'Because of the internet, we learn from home.', ar: 'بسبب الإنترنت، بنتعلم من البيت.' },
      { w: 'since', en: 'Since time is short, we must plan well.', ar: 'بما إن الوقت قصير، لازم نخطط كويس.' },
      { w: 'as a result', en: 'As a result, marks improved this year.', ar: 'نتيجة لكده، الدرجات اتحسنت السنة دي.' },
      { w: 'therefore', en: 'Therefore, I advise every student to read.', ar: 'لذلك، بنصح كل طالب يقرا.' },
      { w: 'thus', en: 'Thus, the problem can be solved easily.', ar: 'وبكده، المشكلة تنحل بسهولة.' },
    ],
  },
  {
    k: 'تعارض',
    icon: '↔️',
    lines: [
      { w: 'however', en: 'However, it also wastes our time.', ar: 'لكن، هو كمان بيضيع وقتنا.' },
      { w: 'nevertheless', en: 'Nevertheless, the benefits are greater.', ar: 'مع كل دا، الفوايد أكبر.' },
      { w: 'although', en: 'Although it is expensive, it is worth it.', ar: 'رغم إنه غالي، إلا إنه يستاهل.' },
      { w: 'whereas', en: 'Books are quiet, whereas videos are lively.', ar: 'الكتب هادية، في حين إن الفيديوهات مليانة حركة.' },
      { w: 'on the contrary', en: 'On the contrary, it makes us stronger.', ar: 'على العكس، بيخلينا أقوى.' },
    ],
  },
  {
    k: 'مثال وتوضيح',
    icon: '🔎',
    lines: [
      { w: 'for instance', en: 'For instance, a student can watch a lesson twice.', ar: 'مثلًا، الطالب يشوف الدرس مرتين.' },
      { w: 'in particular', en: 'In particular, the science subjects need practice.', ar: 'خصوصًا، المواد العلمية محتاجة تدريب.' },
      { w: 'that is', en: 'That is, the effort is not lost.', ar: 'يعني، المجهود مش بيروح على الفاضي.' },
    ],
  },
  {
    k: 'ترتيب',
    icon: '🔢',
    lines: [
      { w: 'first of all', en: 'First of all, we must set a clear goal.', ar: 'أول حاجة، لازم نحط هدف واضح.' },
      { w: 'secondly', en: 'Secondly, we should follow a plan.', ar: 'تانيًا، لازم نمشي على خطة.' },
      { w: 'finally', en: 'Finally, we should review every week.', ar: 'في الآخر، لازم نراجع كل أسبوع.' },
    ],
  },
  {
    k: 'ختام',
    icon: '🔚',
    lines: [
      { w: 'to conclude', en: 'To conclude, technology is a tool, not a teacher.', ar: 'في الختام، التكنولوجيا أداة مش مدرس.' },
      { w: 'to sum up', en: 'To sum up, health is the real wealth.', ar: 'باختصار، الصحة هي الثروة الحقيقية.' },
      { w: 'for all these reasons', en: 'For all these reasons, I believe reading must be a habit.', ar: 'لكل الأسباب دي، أنا مؤمن إن القراية لازم تكون عادة.' },
    ],
  },
];

/* ============ أخطاء شائعة ============ */

const MISTAKES: Mistake[] = [
  {
    t: 'التكرار',
    bad: 'My school is big. My school is nice. My school is clean.',
    good: 'My school is big, nice and clean.',
    why: 'لو كررت نفس الجملة بتبان ضعيف. اربط الصفات في جملة واحدة، أو استبدل الجملة المكررة بسبب أو مثال.',
  },
  {
    t: 'جملة من غير فعل',
    bad: 'My family very big.',
    good: 'My family is very big.',
    why: 'كل جملة إنجليزي لازم يكون فيها فعل (is / are / have / go / like). العربي يسمح تسيب الفعل، الإنجليزي لأ.',
  },
  {
    t: 'الخروج عن الموضوع',
    bad: 'اكتب عن رحلتك، فتقعد تحكي عن صحابك وأكلهم وملابسهم.',
    good: 'كل جملة ليها علاقة بالرحلة: المكان، الطريق، اليوم الأول، أحلى حاجة، الختام.',
    why: 'قبل ما تكتب جملة اسأل نفسك: دي بتخدم عنوان الموضوع ولا خارجة عنه؟ لو خارجة، اشطبها.',
  },
  {
    t: 'العربي المترجم حرفيًا',
    bad: 'I have hunger. (عندي جوع)',
    good: 'I am hungry.',
    why: 'ما تترجمش كلمة بكلمة. اسأل نفسك: الإنجليزي بيقولها إزاي؟ والعبارة الجاهزة من بنك الجمل أفضل من الترجمة.',
  },
  {
    t: 'طول الجملة',
    bad: 'I went to school and I saw my friend and we played football and then we ate and we went home and I was happy.',
    good: 'I went to school and saw my friend. We played football, then we ate. I went home happy.',
    why: 'الجملة الطويلة بتلخبط القاري والمصحح. جملة واحدة لكل فكرة، وبعدين وصلة تنقلك للفكرة اللي بعدها.',
  },
  {
    t: 'حروف كبيرة ونقط',
    bad: 'i like english . my friend ali like it too',
    good: 'I like English. My friend Ali likes it too.',
    why: 'أول حرف في الجملة وفي الأسماء والأيام والبلاد واللغات بيبقى كبير، وفي الآخر نقطة.',
  },
  {
    t: 'نسيان الـ s في الفعل',
    bad: 'My brother like football.',
    good: 'My brother likes football.',
    why: 'لو الفاعل مفرد (he / she / it / اسم واحد) الفعل بياخد s: likes, plays, goes.',
  },
  {
    t: 'مفيش جملة بداية ولا ختام',
    bad: 'جمل شرح على طول من غير مقدمة ولا خاتمة.',
    good: 'بداية تقول عن إيه، وبعدها الشرح، وبعدها ختام يلخص.',
    why: 'المصحح بيدور على البداية والختام. جملة بداية وجملة ختام بياخدوا درجات ببلاش.',
  },
];

/* ============ طريقة البناء: خطوة خطوة، وبعدد جمل واقعي لكل مرحلة ============ */

type Method = { n: string; note: string; steps: Step[]; ex: { t: string; parts: Part[] } };

const METHOD: Record<Stage, Method> = {
  'تمهيدي': {
    n: '٣ جمل',
    note: 'في رياض الأطفال المطلوب جمل قصيرة ورا بعضها: جملة اسمها، وجملة عن حاجة بتحبها، وجملة تقفل بيها. كل جملة من ٣ لـ٥ كلمات، وبلاش وصلات كتير.',
    steps: [
      { t: '١. جملة اسمها', d: 'تقول اسمك أو اسم اللي بتكتب عنه. بسيطة جدًا.', en: 'My name is Ahmed.', ar: 'اسمي أحمد.' },
      { t: '٢. جملة عن حاجة بتحبها', d: 'حاجة واحدة بس: أكل، لعبة، أو حد بتحبه.', en: 'I like milk and bread.', ar: 'بحب اللبن والعيش.' },
      { t: '٣. جملة تقفل بيها', d: 'جملة قصيرة تقول انت مبسوط أو بتحب حاجة.', en: 'I am happy with my family.', ar: 'أنا مبسوط مع عيلتي.' },
    ],
    ex: {
      t: 'نموذج كامل: عن نفسي',
      parts: [
        { k: 'بداية', en: 'My name is Ahmed.', ar: 'اسمي أحمد.' },
        { k: 'شرح', en: 'I am six years old.', ar: 'عندي ست سنين.' },
        { k: 'ختام', en: 'I like milk and bread.', ar: 'بحب اللبن والعيش.' },
      ],
    },
  },
  'ابتدائي': {
    n: '٥ جمل',
    note: 'في الابتدائي البراجراف من ٤ لـ٦ جمل. القاعدة: جملة بداية، جملتين أو تلاتة شرح (فيهم سبب أو مثال)، وجملة ختام. متكتبش أقل من ٤ ولا أكتر من ٦ إلا لو قالك غير كده.',
    steps: [
      { t: '١. جملة البداية', d: 'تقول هتكتب عن إيه بالظبط. من غيرها المصحح مش عارف موضوعك.', en: 'I want to talk about my school.', ar: 'عايز أتكلم عن مدرستي.' },
      { t: '٢. شرح ١: وصف', d: 'تقول شكل الحاجة أو أول حاجة فيها.', en: 'My school is big and clean.', ar: 'مدرستي كبيرة ونضيفة.' },
      { t: '٣. شرح ٢: سبب', d: 'تقول ليه بتحبها أو ليه هي مهمة، بـ because.', en: 'I like it because my friends are there.', ar: 'بحبها علشان صحابي فيها.' },
      { t: '٤. مثال', d: 'مثال صغير يثبت كلامك، بـ For example.', en: 'For example, we play football in the yard.', ar: 'مثلًا، بنلعب كورة في الفناء.' },
      { t: '٥. جملة الختام', d: 'ترجع تقول رأيك في الموضوع في جملة واحدة.', en: 'That is why I love my school.', ar: 'علشان كده بحب مدرستي.' },
    ],
    ex: {
      t: 'نموذج كامل: مدرستي (٥ جمل)',
      parts: [
        { k: 'بداية', en: 'I want to talk about my school.', ar: 'عايز أتكلم عن مدرستي.' },
        { k: 'شرح', en: 'My school is big and clean.', ar: 'مدرستي كبيرة ونضيفة.' },
        { k: 'سبب', en: 'I like it because my friends are there.', ar: 'بحبها علشان صحابي فيها.' },
        { k: 'مثال', en: 'For example, we play football in the yard.', ar: 'مثلًا، بنلعب كورة في الفناء.' },
        { k: 'ختام', en: 'That is why I love my school.', ar: 'علشان كده بحب مدرستي.' },
      ],
    },
  },
  'إعدادي': {
    n: '٨ جمل',
    note: 'في الإعدادي البراجراف من ٧ لـ٩ جمل، وبيتقاس فيه الوصلات: لازم تستخدم because و For example و However أو but. اكتب فكرة واحدة في كل جملة، واربط بينهم.',
    steps: [
      { t: '١. جملة البداية', d: 'تفتح الموضوع بجملة عامة، وتقول هتتكلم عن إيه.', en: 'I would like to talk about my best friend.', ar: 'أحب أتكلم عن أعز أصحابي.' },
      { t: '٢. شرح ١: مين هو', d: 'تعريف سريع: اسمه، شكله، علاقتك بيه.', en: 'His name is Ali and he is my classmate.', ar: 'اسمه علي وهو زميلي في الفصل.' },
      { t: '٣. شرح ٢: صفاته', d: 'صفة أو اتنين بالدليل، مش كلام عام.', en: 'He is kind and he always helps others.', ar: 'هو طيب ودايمًا بيساعد الناس.' },
      { t: '٤. سبب', d: 'ليه هو صاحبك؟ جملة بـ because.', en: 'I like him because he never lies to me.', ar: 'بحبه علشان عمره ما كدب عليّا.' },
      { t: '٥. مثال', d: 'موقف صغير حصل فعلًا، بـ For example.', en: 'For example, he helped me with maths last week.', ar: 'مثلًا، ساعدني في الرياضة الأسبوع اللي فات.' },
      { t: '٦. الناحية التانية', d: 'جملة بـ However أو but تقول حاجة مش مثالية.', en: 'However, he talks too much in class.', ar: 'لكن، بيتكلم كتير في الفصل.' },
      { t: '٧. نتيجة', d: 'تربط الناحيتين بجملة نتيجة.', en: 'That is why everybody likes him.', ar: 'علشان كده كل الناس بتحبه.' },
      { t: '٨. جملة الختام', d: 'تلخص موقفك في جملة واحدة بـ In conclusion.', en: 'In conclusion, a true friend is a great gift.', ar: 'في الختام، الصاحب الحقيقي هدية كبيرة.' },
    ],
    ex: {
      t: 'نموذج كامل: صديقي (٨ جمل)',
      parts: [
        { k: 'بداية', en: 'I would like to talk about my best friend.', ar: 'أحب أتكلم عن أعز أصحابي.' },
        { k: 'شرح', en: 'His name is Ali and he is my classmate.', ar: 'اسمه علي وهو زميلي في الفصل.' },
        { k: 'شرح', en: 'He is kind and he always helps others.', ar: 'هو طيب ودايمًا بيساعد الناس.' },
        { k: 'سبب', en: 'I like him because he never lies to me.', ar: 'بحبه علشان عمره ما كدب عليّا.' },
        { k: 'مثال', en: 'For example, he helped me with maths last week.', ar: 'مثلًا، ساعدني في الرياضة الأسبوع اللي فات.' },
        { k: 'تعارض', en: 'However, he talks too much in class.', ar: 'لكن، بيتكلم كتير في الفصل.' },
        { k: 'نتيجة', en: 'That is why everybody likes him.', ar: 'علشان كده كل الناس بتحبه.' },
        { k: 'ختام', en: 'In conclusion, a true friend is a great gift.', ar: 'في الختام، الصاحب الحقيقي هدية كبيرة.' },
      ],
    },
  },
  'ثانوي': {
    n: '١٢ جملة',
    note: 'في الثانوي البراجراف من ١٠ لـ١٤ جملة، وبيتقاس فيه الرأي والدليل. الطريقة: مقدمة، شرح، سبب، مثال، الناحية التانية، ردك عليها، رأيك، نتيجة، ختام. كل ما تحط مثال تاني وتفصيلة، البراجراف يقوى.',
    steps: [
      { t: '١. مقدمة عامة', d: 'تبدأ بجملة عن الموضوع نفسه، مش عنك.', en: 'Nowadays, technology has become part of our daily life.', ar: 'في الأيام دي، التكنولوجيا بقت جزء من حياتنا اليومية.' },
      { t: '٢. توضيح الفكرة', d: 'تقول الفكرة الأساسية اللي هتدافع عنها.', en: 'It has changed the way we learn and communicate.', ar: 'غيّرت طريقة تعلمنا وتواصلنا.' },
      { t: '٣. شرح ٢', d: 'تفصيلة أو مجال واحد بالتحديد.', en: 'For students, it opens doors that were closed before.', ar: 'بالنسبة للطلبة، بتفتح أبواب كانت مقفولة قبل كده.' },
      { t: '٤. سبب', d: 'السبب الأساسي ورا الفايدة، بـ because أو The main reason.', en: 'The main reason is that information is now available in seconds.', ar: 'السبب الأساسي إن المعلومة بقت متاحة في ثواني.' },
      { t: '٥. مثال ١', d: 'مثال محدد ملموس.', en: 'For instance, a student can watch a lesson twice at home.', ar: 'مثلًا، الطالب يقدر يشوف الدرس مرتين في البيت.' },
      { t: '٦. مثال ٢ أو دليل', d: 'دليل تاني أو رقم أو تجربة.', en: 'Take my school as an example: we use a smart board every day.', ar: 'خد مدرستي مثال: بنستخدم السبورة الذكية كل يوم.' },
      { t: '٧. الناحية التانية', d: 'تبيّن إنك فاهم الموضوع كله، مش طرف واحد.', en: 'However, it also has disadvantages.', ar: 'لكن، فيه كمان عيوب.' },
      { t: '٨. تفصيل العيب', d: 'عيب واحد واضح، وبلاش تبالغ.', en: 'Some students waste hours on games instead of studying.', ar: 'فيه طلبة بيضيعوا ساعات على الألعاب بدل المذاكرة.' },
      { t: '٩. ردك', d: 'ترجع توازن الموضوع وتقول الحل.', en: 'Nevertheless, the problem is the way we use it, not the tool itself.', ar: 'مع كل دا، المشكلة في طريقة استخدامنا، مش في الأداة نفسها.' },
      { t: '١٠. رأيك', d: 'موقفك انت بوضوح، بـ In my opinion أو I believe.', en: 'In my opinion, every student should learn how to use it wisely.', ar: 'في رأيي، كل طالب لازم يتعلم يستخدمها بحكمة.' },
      { t: '١١. نتيجة', d: 'تلخّص اللي وصلت له.', en: 'As a result, technology can be a friend or an enemy.', ar: 'نتيجة لكده، التكنولوجيا تقدر تكون صاحب أو عدو.' },
      { t: '١٢. ختام', d: 'تقفل بجملة قوية تفضل في دماغ المصحح.', en: 'To conclude, technology is a tool, not a teacher.', ar: 'في الختام، التكنولوجيا أداة مش مدرس.' },
    ],
    ex: {
      t: 'نموذج كامل: التكنولوجيا والتعليم (١٢ جملة)',
      parts: [
        { k: 'بداية', en: 'Nowadays, technology has become part of our daily life.', ar: 'في الأيام دي، التكنولوجيا بقت جزء من حياتنا اليومية.' },
        { k: 'شرح', en: 'It has changed the way we learn and communicate.', ar: 'غيّرت طريقة تعلمنا وتواصلنا.' },
        { k: 'شرح', en: 'For students, it opens doors that were closed before.', ar: 'بالنسبة للطلبة، بتفتح أبواب كانت مقفولة قبل كده.' },
        { k: 'سبب', en: 'The main reason is that information is now available in seconds.', ar: 'السبب الأساسي إن المعلومة بقت متاحة في ثواني.' },
        { k: 'مثال', en: 'For instance, a student can watch a lesson twice at home.', ar: 'مثلًا، الطالب يقدر يشوف الدرس مرتين في البيت.' },
        { k: 'مثال', en: 'Take my school as an example: we use a smart board every day.', ar: 'خد مدرستي مثال: بنستخدم السبورة الذكية كل يوم.' },
        { k: 'تعارض', en: 'However, it also has disadvantages.', ar: 'لكن، فيه كمان عيوب.' },
        { k: 'شرح', en: 'Some students waste hours on games instead of studying.', ar: 'فيه طلبة بيضيعوا ساعات على الألعاب بدل المذاكرة.' },
        { k: 'رد', en: 'Nevertheless, the problem is the way we use it, not the tool itself.', ar: 'مع كل دا، المشكلة في طريقة استخدامنا، مش في الأداة نفسها.' },
        { k: 'رأي', en: 'In my opinion, every student should learn how to use it wisely.', ar: 'في رأيي، كل طالب لازم يتعلم يستخدمها بحكمة.' },
        { k: 'نتيجة', en: 'As a result, technology can be a friend or an enemy.', ar: 'نتيجة لكده، التكنولوجيا تقدر تكون صاحب أو عدو.' },
        { k: 'ختام', en: 'To conclude, technology is a tool, not a teacher.', ar: 'في الختام، التكنولوجيا أداة مش مدرس.' },
      ],
    },
  },
};

/* ============ قوالب مواضيع شائعة: نموذج كامل يقلّده الطالب ============ */

const TPL_KG: Tpl[] = [
  {
    t: 'نفسي',
    icon: '🙂',
    parts: [
      { k: 'بداية', en: 'My name is Ahmed.', ar: 'اسمي أحمد.' },
      { k: 'شرح', en: 'I am six years old.', ar: 'عندي ست سنين.' },
      { k: 'ختام', en: 'I like milk and bread.', ar: 'بحب اللبن والعيش.' },
    ],
  },
  {
    t: 'عائلتي',
    icon: '👨‍👩‍👦',
    parts: [
      { k: 'بداية', en: 'This is my family.', ar: 'دي عيلتي.' },
      { k: 'شرح', en: 'I have a father and a mother.', ar: 'عندي أب وأم.' },
      { k: 'ختام', en: 'I love my family.', ar: 'بحب عيلتي.' },
    ],
  },
  {
    t: 'مدرستي',
    icon: '🏫',
    parts: [
      { k: 'بداية', en: 'This is my school.', ar: 'دي مدرستي.' },
      { k: 'شرح', en: 'My school is big.', ar: 'مدرستي كبيرة.' },
      { k: 'ختام', en: 'I play with my friends.', ar: 'بلعب مع صحابي.' },
    ],
  },
];

const TPL_PRI: Tpl[] = [
  {
    t: 'نفسي',
    icon: '🙂',
    parts: [
      { k: 'بداية', en: 'I want to talk about myself.', ar: 'عايز أتكلم عن نفسي.' },
      { k: 'شرح', en: 'My name is Ahmed and I am eleven years old.', ar: 'اسمي أحمد وعندي حداشر سنة.' },
      { k: 'سبب', en: 'I like English because it is easy and fun.', ar: 'بحب الإنجليزي علشانه سهل وممتع.' },
      { k: 'مثال', en: 'For example, I read a small story every night.', ar: 'مثلًا، بقرا قصة صغيرة كل ليلة.' },
      { k: 'ختام', en: 'That is why I am happy at school.', ar: 'علشان كده أنا مبسوط في المدرسة.' },
    ],
  },
  {
    t: 'عائلتي',
    icon: '👨‍👩‍👦',
    parts: [
      { k: 'بداية', en: 'I want to talk about my family.', ar: 'عايز أتكلم عن عيلتي.' },
      { k: 'شرح', en: 'My family is small: my father, my mother, my sister and me.', ar: 'عيلتي صغيرة: أبويا وأمي وأختي وأنا.' },
      { k: 'سبب', en: 'I love them because they help me every day.', ar: 'بحبهم علشان بيساعدوني كل يوم.' },
      { k: 'مثال', en: 'For example, my father helps me with my homework.', ar: 'مثلًا، أبويا بيساعدني في الواجب.' },
      { k: 'ختام', en: 'That is why my family is the best thing in my life.', ar: 'علشان كده عيلتي أحلى حاجة في حياتي.' },
    ],
  },
  {
    t: 'مدرستي',
    icon: '🏫',
    parts: [
      { k: 'بداية', en: 'I want to talk about my school.', ar: 'عايز أتكلم عن مدرستي.' },
      { k: 'شرح', en: 'My school is big and clean, and it has a nice yard.', ar: 'مدرستي كبيرة ونضيفة، وفيها فناء حلو.' },
      { k: 'سبب', en: 'I like it because my teachers are kind.', ar: 'بحبها علشان مدرسيني طيبين.' },
      { k: 'مثال', en: 'For example, we play football in the yard every day.', ar: 'مثلًا، بنلعب كورة في الفناء كل يوم.' },
      { k: 'ختام', en: 'That is why I love my school.', ar: 'علشان كده بحب مدرستي.' },
    ],
  },
  {
    t: 'صديقي',
    icon: '🤝',
    parts: [
      { k: 'بداية', en: 'I want to talk about my best friend.', ar: 'عايز أتكلم عن أعز أصحابي.' },
      { k: 'شرح', en: 'His name is Ali and he is in my class.', ar: 'اسمه علي وهو معايا في الفصل.' },
      { k: 'سبب', en: 'I like him because he is kind and honest.', ar: 'بحبه علشانه طيب وصادق.' },
      { k: 'مثال', en: 'For example, he helped me in maths last week.', ar: 'مثلًا، ساعدني في الرياضة الأسبوع اللي فات.' },
      { k: 'ختام', en: 'That is why he is my best friend.', ar: 'علشان كده هو أعز أصحابي.' },
    ],
  },
  {
    t: 'رحلة',
    icon: '🚌',
    parts: [
      { k: 'بداية', en: 'I want to talk about my last trip.', ar: 'عايز أتكلم عن رحلتي اللي فاتت.' },
      { k: 'شرح', en: 'We went to the zoo with my school last Friday.', ar: 'رُحنا حديقة الحيوان مع المدرسة الجمعة اللي فاتت.' },
      { k: 'سبب', en: 'I was happy because I saw many animals.', ar: 'كنت مبسوط علشان شفت حيوانات كتير.' },
      { k: 'مثال', en: 'For example, I saw a big lion and a small monkey.', ar: 'مثلًا، شفت أسد كبير وقرد صغير.' },
      { k: 'ختام', en: 'That is why I want to go there again.', ar: 'علشان كده عايز أروح تاني.' },
    ],
  },
  {
    t: 'التكنولوجيا',
    icon: '📱',
    parts: [
      { k: 'بداية', en: 'I want to talk about the mobile phone.', ar: 'عايز أتكلم عن الموبايل.' },
      { k: 'شرح', en: 'I use my father phone to learn new words.', ar: 'بستخدم موبايل أبويا علشان أتعلم كلمات جديدة.' },
      { k: 'سبب', en: 'I like it because it helps me in English.', ar: 'بحبه علشان بيساعدني في الإنجليزي.' },
      { k: 'مثال', en: 'For example, I watch a short lesson every day.', ar: 'مثلًا، بتفرج على درس قصير كل يوم.' },
      { k: 'ختام', en: 'That is why it is useful for me.', ar: 'علشان كده هو مفيد ليا.' },
    ],
  },
  {
    t: 'الصحة',
    icon: '🥗',
    parts: [
      { k: 'بداية', en: 'I want to talk about my health.', ar: 'عايز أتكلم عن صحتي.' },
      { k: 'شرح', en: 'I eat fruit and drink water every day.', ar: 'بأكل فاكهة وبشرب ميه كل يوم.' },
      { k: 'سبب', en: 'I do this because I want to be strong.', ar: 'بعمل كده علشان عايز أكون قوي.' },
      { k: 'مثال', en: 'For example, I eat an apple after school.', ar: 'مثلًا، بأكل تفاحة بعد المدرسة.' },
      { k: 'ختام', en: 'That is why I am healthy and happy.', ar: 'علشان كده أنا صحيح ومبسوط.' },
    ],
  },
];

const TPL_MID: Tpl[] = [
  {
    t: 'نفسي',
    icon: '🙂',
    parts: [
      { k: 'بداية', en: 'I would like to talk about myself.', ar: 'أحب أتكلم عن نفسي.' },
      { k: 'شرح', en: 'My name is Ahmed and I am fourteen years old.', ar: 'اسمي أحمد وعندي أربعتاشر سنة.' },
      { k: 'شرح', en: 'I study in the second year of the Azhari preparatory stage.', ar: 'بدرس في الصف التاني الإعدادي الأزهري.' },
      { k: 'سبب', en: 'I like English because it opens a wide world for me.', ar: 'بحب الإنجليزي علشان بيفتح ليا دنيا واسعة.' },
      { k: 'مثال', en: 'For example, I watch short videos and write down new words.', ar: 'مثلًا، بتفرج على فيديوهات قصيرة وبكتب الكلمات الجديدة.' },
      { k: 'تعارض', en: 'However, I still find grammar a little difficult.', ar: 'لكن، لسه بحس إن القواعد صعبة شوية.' },
      { k: 'نتيجة', en: 'That is why I practise a little every day.', ar: 'علشان كده بتدرب شوية كل يوم.' },
      { k: 'ختام', en: 'In conclusion, I hope to be a good student.', ar: 'في الختام، أتمنى أكون طالب شاطر.' },
    ],
  },
  {
    t: 'عائلتي',
    icon: '👨‍👩‍👦',
    parts: [
      { k: 'بداية', en: 'I would like to talk about my family.', ar: 'أحب أتكلم عن عيلتي.' },
      { k: 'شرح', en: 'We are five people: my parents, my two sisters and me.', ar: 'إحنا خمسة: أبويا وأمي وأختين وأنا.' },
      { k: 'شرح', en: 'My father works in a shop and my mother is a teacher.', ar: 'أبويا بيشتغل في محل وأمي مدرسة.' },
      { k: 'سبب', en: 'I love them because they always support me.', ar: 'بحبهم علشان دايمًا بيدعموني.' },
      { k: 'مثال', en: 'For example, my mother helps me with Arabic every evening.', ar: 'مثلًا، أمي بتساعدني في العربي كل مسا.' },
      { k: 'تعارض', en: 'However, we have little time to sit together on weekdays.', ar: 'لكن، عندنا وقت قليل نقعد مع بعض في أيام الأسبوع.' },
      { k: 'نتيجة', en: 'That is why Friday is the best day for us.', ar: 'علشان كده الجمعة أحلى يوم عندنا.' },
      { k: 'ختام', en: 'In conclusion, my family is the most important thing to me.', ar: 'في الختام، عيلتي أهم حاجة عندي.' },
    ],
  },
  {
    t: 'مدرستي',
    icon: '🏫',
    parts: [
      { k: 'بداية', en: 'I would like to talk about my school.', ar: 'أحب أتكلم عن مدرستي.' },
      { k: 'شرح', en: 'It is an Azhari school with a big yard and a small library.', ar: 'دي مدرسة أزهرية فيها فناء كبير ومكتبة صغيرة.' },
      { k: 'شرح', en: 'We study the Quran, Arabic and English every day.', ar: 'بندرس القرآن والعربي والإنجليزي كل يوم.' },
      { k: 'سبب', en: 'I like it because it teaches us manners as well as lessons.', ar: 'بحبها علشان بتعلمنا أخلاق زي ما بتعلمنا دروس.' },
      { k: 'مثال', en: 'For example, our teacher tells us a story from the Prophet life every week.', ar: 'مثلًا، مدرسنا بيحكيلنا قصة من حياة النبي كل أسبوع.' },
      { k: 'تعارض', en: 'However, the classrooms are crowded.', ar: 'لكن، الفصول زحمة.' },
      { k: 'نتيجة', en: 'That is why we try to help each other.', ar: 'علشان كده بنحاول نساعد بعض.' },
      { k: 'ختام', en: 'In conclusion, my school is my second home.', ar: 'في الختام، مدرستي هي بيتي التاني.' },
    ],
  },
  {
    t: 'صديقي',
    icon: '🤝',
    parts: [
      { k: 'بداية', en: 'I would like to talk about my best friend.', ar: 'أحب أتكلم عن أعز أصحابي.' },
      { k: 'شرح', en: 'His name is Ali and he is my classmate.', ar: 'اسمه علي وهو زميلي في الفصل.' },
      { k: 'شرح', en: 'He is kind and he always helps others.', ar: 'هو طيب ودايمًا بيساعد الناس.' },
      { k: 'سبب', en: 'I like him because he never lies to me.', ar: 'بحبه علشان عمره ما كدب عليّا.' },
      { k: 'مثال', en: 'For example, he helped me with maths last week.', ar: 'مثلًا، ساعدني في الرياضة الأسبوع اللي فات.' },
      { k: 'تعارض', en: 'However, he talks too much in class.', ar: 'لكن، بيتكلم كتير في الفصل.' },
      { k: 'نتيجة', en: 'That is why everybody likes him.', ar: 'علشان كده كل الناس بتحبه.' },
      { k: 'ختام', en: 'In conclusion, a true friend is a great gift.', ar: 'في الختام، الصاحب الحقيقي هدية كبيرة.' },
    ],
  },
  {
    t: 'رحلة',
    icon: '🚌',
    parts: [
      { k: 'بداية', en: 'I would like to talk about my last school trip.', ar: 'أحب أتكلم عن آخر رحلة مدرسية ليا.' },
      { k: 'شرح', en: 'Last month we went to the pyramids in Giza.', ar: 'الشهر اللي فات رُحنا الأهرامات في الجيزة.' },
      { k: 'شرح', en: 'We travelled by bus and arrived at eight in the morning.', ar: 'سافرنا بالأتوبيس ووصلنا الساعة تمانية الصبح.' },
      { k: 'سبب', en: 'I was excited because I had never seen them before.', ar: 'كنت متحمس علشان عمري ما شفتهم قبل كده.' },
      { k: 'مثال', en: 'For example, our teacher explained how they were built.', ar: 'مثلًا، مدرسنا شرح إزاي اتبنوا.' },
      { k: 'تعارض', en: 'However, the weather was very hot.', ar: 'لكن، الجو كان حر جدًا.' },
      { k: 'نتيجة', en: 'That is why we drank a lot of water.', ar: 'علشان كده شربنا ميه كتير.' },
      { k: 'ختام', en: 'In conclusion, it was a day I will never forget.', ar: 'في الختام، كان يوم عمري ما هنساه.' },
    ],
  },
  {
    t: 'التكنولوجيا',
    icon: '📱',
    parts: [
      { k: 'بداية', en: 'I would like to talk about technology in our life.', ar: 'أحب أتكلم عن التكنولوجيا في حياتنا.' },
      { k: 'شرح', en: 'Today we use phones and computers every day.', ar: 'النهارده بنستخدم الموبايلات والكمبيوتر كل يوم.' },
      { k: 'شرح', en: 'They help us learn, work and talk to people far away.', ar: 'بيساعدونا نتعلم ونشتغل ونتكلم مع ناس بعيدة.' },
      { k: 'سبب', en: 'I like it because it saves time and effort.', ar: 'بحبها علشان بتوفر وقت ومجهود.' },
      { k: 'مثال', en: 'For example, I watch an English lesson on my phone.', ar: 'مثلًا، بتفرج على درس إنجليزي على موبايلي.' },
      { k: 'تعارض', en: 'However, some students waste hours on games.', ar: 'لكن، فيه طلبة بيضيعوا ساعات على الألعاب.' },
      { k: 'نتيجة', en: 'That is why we should use it carefully.', ar: 'علشان كده لازم نستخدمها بحرص.' },
      { k: 'ختام', en: 'In conclusion, technology is useful if we control it.', ar: 'في الختام، التكنولوجيا مفيدة لو إحنا اللي بنتحكم فيها.' },
    ],
  },
  {
    t: 'الصحة',
    icon: '🥗',
    parts: [
      { k: 'بداية', en: 'I would like to talk about health.', ar: 'أحب أتكلم عن الصحة.' },
      { k: 'شرح', en: 'A healthy body helps us study and play well.', ar: 'الجسم الصحيح بيساعدنا نذاكر ونلعب كويس.' },
      { k: 'شرح', en: 'We should eat fruit, sleep early and do sport.', ar: 'لازم نأكل فاكهة وننام بدري ونعمل رياضة.' },
      { k: 'سبب', en: 'I try to sleep early because I feel fresh in the morning.', ar: 'بحاول أنام بدري علشان بحس إني نَشيط الصبح.' },
      { k: 'مثال', en: 'For example, I play football twice a week.', ar: 'مثلًا، بلعب كورة مرتين في الأسبوع.' },
      { k: 'تعارض', en: 'However, many students eat too much sugar.', ar: 'لكن، طلبة كتير بيأكلوا سكر كتير.' },
      { k: 'نتيجة', en: 'That is why they feel tired in class.', ar: 'علشان كده بيحسوا بتعب في الفصل.' },
      { k: 'ختام', en: 'In conclusion, health is the real wealth.', ar: 'في الختام، الصحة هي الثروة الحقيقية.' },
    ],
  },
];

const TPL_SEC: Tpl[] = [
  {
    t: 'نفسي',
    icon: '🙂',
    parts: [
      { k: 'بداية', en: 'Every person has a story that shapes his character.', ar: 'كل واحد عنده حكاية بتشكّل شخصيته.' },
      { k: 'شرح', en: 'My name is Ahmed and I am a student in the Azhari secondary stage.', ar: 'اسمي أحمد وأنا طالب في الثانوي الأزهري.' },
      { k: 'شرح', en: 'I am known among my friends as a calm person who loves reading.', ar: 'أصحابي عارفيني شخص هادي بيحب القراية.' },
      { k: 'سبب', en: 'The main reason behind this is that books taught me how to think.', ar: 'السبب الأساسي ورا دا إن الكتب علمتني أفكر.' },
      { k: 'مثال', en: 'For instance, I finished three books last month alone.', ar: 'مثلًا، خلصت تلات كتب الشهر اللي فات لوحده.' },
      { k: 'تعارض', en: 'However, reading has taken much of my free time.', ar: 'لكن، القراية خدت وقت كبير من فراغي.' },
      { k: 'رد', en: 'Nevertheless, I believe this time is the best investment.', ar: 'مع كل دا، مؤمن إن الوقت دا أحسن استثمار.' },
      { k: 'رأي', en: 'In my opinion, a student who reads is never lost.', ar: 'في رأيي، الطالب اللي بيقرا عمره ما يتوه.' },
      { k: 'شرح', en: 'My dream is to study at Al-Azhar University and teach Arabic later.', ar: 'حلمي أدرس في جامعة الأزهر وأدرّس عربي بعدين.' },
      { k: 'نتيجة', en: 'As a result, I organise my day between study and reading.', ar: 'نتيجة لكده، بنظم يومي بين المذاكرة والقراية.' },
      { k: 'ختام', en: 'To conclude, I want to be a person who benefits others.', ar: 'في الختام، عايز أكون إنسان ينفع الناس.' },
    ],
  },
  {
    t: 'عائلتي',
    icon: '👨‍👩‍👦',
    parts: [
      { k: 'بداية', en: 'Family is the first school where a person learns values.', ar: 'العيلة أول مدرسة يتعلم فيها الإنسان القيم.' },
      { k: 'شرح', en: 'My family is simple but strong: my parents, my brother and me.', ar: 'عيلتي بسيطة لكن قوية: أبويا وأمي وأخويا وأنا.' },
      { k: 'شرح', en: 'My father works hard and my mother keeps the home together.', ar: 'أبويا بيتعب في شغله وأمي هي اللي ماسكة البيت.' },
      { k: 'سبب', en: 'I respect them because they never forced me to be someone else.', ar: 'بحترمهم علشان عمرهم ما أجبروني أكون حد تاني.' },
      { k: 'مثال', en: 'For example, when I failed a test, they encouraged me instead of blaming me.', ar: 'مثلًا، لما وقعت في امتحان، شجعوني بدل ما يلوموني.' },
      { k: 'تعارض', en: 'However, we sometimes disagree about my free time.', ar: 'لكن، أحيانًا بنختلف على وقتي الفاضي.' },
      { k: 'رد', en: 'Nevertheless, we always end the day with a calm talk.', ar: 'مع كل دا، دايمًا بنقفل اليوم بكلام هادي.' },
      { k: 'رأي', en: 'I am convinced that a quiet home makes a strong student.', ar: 'أنا مقتنع إن البيت الهادي بيعمل طالب قوي.' },
      { k: 'نتيجة', en: 'As a result, I try to help at home whenever I can.', ar: 'نتيجة لكده، بحاول أساعد في البيت وقت ما أقدر.' },
      { k: 'ختام', en: 'To sum up, my family is the reason I keep going.', ar: 'باختصار، عيلتي هي السبب إني بكمل.' },
    ],
  },
  {
    t: 'مدرستي',
    icon: '🏫',
    parts: [
      { k: 'بداية', en: 'School is not only a building; it is a small society.', ar: 'المدرسة مش مبنى بس، دي مجتمع صغير.' },
      { k: 'شرح', en: 'My school is an Azhari school where we study religion and modern subjects together.', ar: 'مدرستي أزهرية بندرس فيها الدين والمواد الحديثة مع بعض.' },
      { k: 'شرح', en: 'We have a yard, a library and a small mosque.', ar: 'عندنا فناء ومكتبة وجامع صغير.' },
      { k: 'سبب', en: 'I value it because it taught me discipline and respect.', ar: 'بقدرها علشان علمتني النظام والاحترام.' },
      { k: 'مثال', en: 'For instance, we memorise part of the Quran every week.', ar: 'مثلًا، بنحفظ جزء من القرآن كل أسبوع.' },
      { k: 'تعارض', en: 'However, some classrooms need repair.', ar: 'لكن، فيه فصول محتاجة صيانة.' },
      { k: 'رد', en: 'Nevertheless, the teachers do their best with what they have.', ar: 'مع كل دا، المدرسين بيعملوا اللي عليهم بالمتاح.' },
      { k: 'رأي', en: 'In my opinion, the teacher matters more than the building.', ar: 'في رأيي، المدرس أهم من المبنى.' },
      { k: 'نتيجة', en: 'As a result, I try to take part in school activities.', ar: 'نتيجة لكده، بحاول أشارك في أنشطة المدرسة.' },
      { k: 'ختام', en: 'To conclude, my school prepares me for life, not only for exams.', ar: 'في الختام، مدرستي بتجهزني للحياة مش للامتحانات بس.' },
    ],
  },
  {
    t: 'صديقي',
    icon: '🤝',
    parts: [
      { k: 'بداية', en: 'A true friend is the brother you choose yourself.', ar: 'الصاحب الحقيقي هو الأخ اللي انت بتختاره بنفسك.' },
      { k: 'شرح', en: 'My best friend Ali has been with me since primary school.', ar: 'أعز أصحابي علي معايا من الابتدائي.' },
      { k: 'شرح', en: 'He is honest, calm and always ready to help.', ar: 'هو صادق وهادي ودايمًا مستعد يساعد.' },
      { k: 'سبب', en: 'I trust him because he tells me the truth even when it hurts.', ar: 'بثق فيه علشان بيقولي الحقيقة حتى لو وجعتني.' },
      { k: 'مثال', en: 'For example, he once told me my writing was weak and helped me fix it.', ar: 'مثلًا، مرة قاللي كتابتي ضعيفة وساعدني أصلحها.' },
      { k: 'تعارض', en: 'However, we sometimes compete in marks.', ar: 'لكن، أحيانًا بنتنافس في الدرجات.' },
      { k: 'رد', en: 'Nevertheless, this competition pushes both of us forward.', ar: 'مع كل دا، المنافسة دي بتدفعنا الاتنين لقدام.' },
      { k: 'رأي', en: 'From my point of view, a friend who corrects you is better than one who flatters you.', ar: 'من وجهة نظري، الصاحب اللي يصححلك أحسن من اللي يجامل.' },
      { k: 'نتيجة', en: 'As a result, I have learned to accept honest advice.', ar: 'نتيجة لكده، اتعلمت أقبل النصيحة الصادقة.' },
      { k: 'ختام', en: 'To conclude, good friends are the best support in difficult days.', ar: 'في الختام، الأصحاب الحلوين أحسن سند في الأيام الصعبة.' },
    ],
  },
  {
    t: 'رحلة',
    icon: '🚌',
    parts: [
      { k: 'بداية', en: 'Some days stay in the memory more than whole years.', ar: 'فيه أيام بتفضل في الذاكرة أكتر من سنين كاملة.' },
      { k: 'شرح', en: 'Last spring my school organised a trip to Alexandria.', ar: 'الربيع اللي فات مدرستي نظمت رحلة للإسكندرية.' },
      { k: 'شرح', en: 'We visited the library, the sea and an old castle.', ar: 'زرنا المكتبة والبحر وقلعة قديمة.' },
      { k: 'سبب', en: 'I enjoyed it because I had never seen the sea before.', ar: 'استمتعت علشان عمري ما شفت البحر قبل كده.' },
      { k: 'مثال', en: 'For instance, we spent an hour watching the waves quietly.', ar: 'مثلًا، قضينا ساعة بنتفرج على الموج بهدوء.' },
      { k: 'تعارض', en: 'However, the trip was short and the way back was tiring.', ar: 'لكن، الرحلة كانت قصيرة والرجوع كان متعب.' },
      { k: 'رد', en: 'Nevertheless, I would repeat it tomorrow without thinking.', ar: 'مع كل دا، كنت هكررها بكرة من غير ما أفكر.' },
      { k: 'رأي', en: 'In my opinion, trips teach us more than classrooms sometimes.', ar: 'في رأيي، الرحلات أحيانًا بتعلمنا أكتر من الفصول.' },
      { k: 'نتيجة', en: 'As a result, I decided to save money for another trip.', ar: 'نتيجة لكده، قررت أوفر فلوس لرحلة تانية.' },
      { k: 'ختام', en: 'To conclude, travel is the best lesson that is not written in books.', ar: 'في الختام، السفر أحسن درس مش مكتوب في كتاب.' },
    ],
  },
  {
    t: 'التكنولوجيا',
    icon: '📱',
    parts: [
      { k: 'بداية', en: 'Nowadays, technology has become part of our daily life.', ar: 'في الأيام دي، التكنولوجيا بقت جزء من حياتنا اليومية.' },
      { k: 'شرح', en: 'It has changed the way we learn and communicate.', ar: 'غيّرت طريقة تعلمنا وتواصلنا.' },
      { k: 'شرح', en: 'For students, it opens doors that were closed before.', ar: 'بالنسبة للطلبة، بتفتح أبواب كانت مقفولة قبل كده.' },
      { k: 'سبب', en: 'The main reason is that information is now available in seconds.', ar: 'السبب الأساسي إن المعلومة بقت متاحة في ثواني.' },
      { k: 'مثال', en: 'For instance, a student can watch a lesson twice at home.', ar: 'مثلًا، الطالب يقدر يشوف الدرس مرتين في البيت.' },
      { k: 'مثال', en: 'Take my school as an example: we use a smart board every day.', ar: 'خد مدرستي مثال: بنستخدم السبورة الذكية كل يوم.' },
      { k: 'تعارض', en: 'However, it also has disadvantages.', ar: 'لكن، فيه كمان عيوب.' },
      { k: 'شرح', en: 'Some students waste hours on games instead of studying.', ar: 'فيه طلبة بيضيعوا ساعات على الألعاب بدل المذاكرة.' },
      { k: 'رد', en: 'Nevertheless, the problem is the way we use it, not the tool itself.', ar: 'مع كل دا، المشكلة في طريقة استخدامنا، مش في الأداة نفسها.' },
      { k: 'رأي', en: 'In my opinion, every student should learn how to use it wisely.', ar: 'في رأيي، كل طالب لازم يتعلم يستخدمها بحكمة.' },
      { k: 'نتيجة', en: 'As a result, technology can be a friend or an enemy.', ar: 'نتيجة لكده، التكنولوجيا تقدر تكون صاحب أو عدو.' },
      { k: 'ختام', en: 'To conclude, technology is a tool, not a teacher.', ar: 'في الختام، التكنولوجيا أداة مش مدرس.' },
    ],
  },
  {
    t: 'الصحة',
    icon: '🥗',
    parts: [
      { k: 'بداية', en: 'There is no doubt that health is the real wealth.', ar: 'مفيش شك إن الصحة هي الثروة الحقيقية.' },
      { k: 'شرح', en: 'A healthy student learns faster and complains less.', ar: 'الطالب الصحيح بيتعلم أسرع وبيشتكي أقل.' },
      { k: 'شرح', en: 'Health depends on food, sleep and movement.', ar: 'الصحة بتعتمد على الأكل والنوم والحركة.' },
      { k: 'سبب', en: 'The main reason behind this is that the body and the mind work together.', ar: 'السبب الأساسي ورا دا إن الجسم والعقل بيشتغلوا مع بعض.' },
      { k: 'مثال', en: 'For example, I sleep early before exam days and I remember more.', ar: 'مثلًا، بنام بدري قبل أيام الامتحان وبفتكر أكتر.' },
      { k: 'تعارض', en: 'However, many students depend on coffee and late nights.', ar: 'لكن، طلبة كتير بيعتمدوا على القهوة والسهر.' },
      { k: 'رد', en: 'Nevertheless, this habit gives quick energy and long damage.', ar: 'مع كل دا، العادة دي بتدي طاقة سريعة وضرر طويل.' },
      { k: 'رأي', en: 'I strongly believe that sport should be part of the school day.', ar: 'أنا مؤمن إيمان قوي إن الرياضة لازم تكون جزء من يوم المدرسة.' },
      { k: 'نتيجة', en: 'As a result, I play football twice a week with my friends.', ar: 'نتيجة لكده، بلعب كورة مرتين في الأسبوع مع صحابي.' },
      { k: 'ختام', en: 'To sum up, a healthy body makes a healthy mind.', ar: 'باختصار، الجسم السليم بيعمل عقل سليم.' },
    ],
  },
];

const TIERS: Record<Stage, { bank: Fun[]; link: LinkW[]; tpls: Tpl[]; label: string }> = {
  'تمهيدي': { bank: BANK_BASIC, link: LINK_BASIC, tpls: TPL_KG, label: 'رياض الأطفال: ٣ جمل قصيرة' },
  'ابتدائي': { bank: BANK_BASIC, link: LINK_BASIC, tpls: TPL_PRI, label: 'الابتدائي: ٥ جمل بسيطة' },
  'إعدادي': { bank: BANK_MID, link: LINK_MID, tpls: TPL_MID, label: 'الإعدادي: ٨ جمل بالوصلات' },
  'ثانوي': { bank: BANK_ADV, link: LINK_ADV, tpls: TPL_SEC, label: 'الثانوي: ١٠ إلى ١٤ جملة بالرأي' },
};

const CHECK: { t: string; d: string }[] = [
  { t: 'كتبت جملة بداية؟', d: 'أول جملة تقول الموضوع بوضوح، من غير «I will talk about» مكررة أكتر من مرة.' },
  { t: 'عدد الجمل مناسب؟', d: 'راجع عدد جمل مرحلتك فوق. النقص بيلغي درجات، والزيادة بترهق المصحح.' },
  { t: 'كل جملة فيها فعل؟', d: 'اقرا كل جملة لوحدها: فين الفعل؟ لو مفيش، زوّده (is / are / have / like).' },
  { t: 'في وصلة من كل نوع؟', d: 'على الأقل: because للسبب، و For example للمثال، و However أو but للتعارض.' },
  { t: 'في رأي واضح؟', d: 'جملة واحدة بـ In my opinion أو I believe، ومكتوب فيها انت شايف إيه.' },
  { t: 'مفيش تكرار؟', d: 'لو جملة بتقول نفس اللي قبلها بكلمات تانية، اشطبها أو حوّلها لمثال.' },
  { t: 'كله عن الموضوع؟', d: 'كل جملة تسأل نفسك: دي بتخدم العنوان؟ لو لأ، اشطبها.' },
  { t: 'حروف كبيرة ونقط؟', d: 'أول الجملة، والأسماء، والبلاد، واللغات، وأيام الأسبوع بحرف كبير، وفي آخر كل جملة نقطة.' },
  { t: 'قرأته بصوت عالي؟', d: 'لو وقفت في نص جملة وعايز تاخد نفس، الجملة طويلة، قسّمها.' },
];

const SLUG: Record<string, string> = {
  'بداية': 'open',
  'شرح': 'body',
  'رأي': 'opin',
  'سبب': 'why',
  'مثال': 'ex',
  'مقارنة': 'cmp',
  'تعارض': 'but',
  'رد': 'answer',
  'نتيجة': 'result',
  'ختام': 'end',
};

const ar = (n: number) => n.toLocaleString('ar-EG');

function PartTag({ k }: { k: string }) {
  return <span className={`pg-tag pg-tag-${SLUG[k] || 'body'}`}>{k}</span>;
}

function TplView({ tpl }: { tpl: Tpl }) {
  const [copied, setCopied] = useState(false);
  const text = tpl.parts.map((p) => p.en).join(' ');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };
  return (
    <div className="pg-tpl">
      <div className="pg-tpl-h">
        <b>{tpl.icon} {tpl.t}</b>
        <span>{ar(tpl.parts.length)} جمل</span>
      </div>
      <ol className="pg-lines">
        {tpl.parts.map((p, i) => (
          <li key={i}>
            <PartTag k={p.k} />
            <span className="pg-en" dir="ltr">{p.en}</span>
            <span className="pg-ar">{p.ar}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="pg-copy" onClick={copy}>
        {copied ? '✅ اتنسخ' : '📋 انسخ البراجراف كله'}
      </button>
      <p className="pg-note">غيّر الاسم والمكان والتفاصيل اللي بينك وبين نفسك، وسيب الجمل والوصلات زي ما هي.</p>
    </div>
  );
}

export function Paragraf({ stage, onBack }: { stage: Stage; onBack: () => void }) {
  const m = METHOD[stage];
  const tier = TIERS[stage];

  const steps = () => (
    <div className="pg-body">
      <p className="pg-lead">{m.note}</p>
      <div className="pg-steps">
        {m.steps.map((s, i) => (
          <article className="pg-step" key={i}>
            <b>{s.t}</b>
            <p className="pg-d">{s.d}</p>
            <span className="pg-en" dir="ltr">{s.en}</span>
            <span className="pg-ar">{s.ar}</span>
          </article>
        ))}
      </div>
      <div className="pg-ex">
        <b>{m.ex.t}</b>
        <ol className="pg-lines">
          {m.ex.parts.map((p, i) => (
            <li key={i}>
              <PartTag k={p.k} />
              <span className="pg-en" dir="ltr">{p.en}</span>
              <span className="pg-ar">{p.ar}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );

  const bank = () => (
    <div className="pg-body">
      <p className="pg-lead">
        الجمل دي تنفع مع أي موضوع. اختار جملة من كل خانة وركّبها: بداية، وبعدها شرح بسبب أو مثال، وبعدها ختام.
      </p>
      {tier.bank.map((f) => (
        <section className="pg-grp" key={f.k}>
          <h3>
            <span aria-hidden="true">{f.icon}</span> {f.k}
            <em>{f.hint}</em>
          </h3>
          <ul className="pg-sent">
            {f.lines.map((l, i) => (
              <li key={i}>
                <span className="pg-en" dir="ltr">{l.en}</span>
                <span className="pg-ar">{l.ar}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  const links = () => (
    <div className="pg-body">
      <p className="pg-lead">الوصلة هي اللي بتربط الجملة اللي بعدها باللي قبلها. من غيرها البراجراف بيبان جمل مقطوعة.</p>
      {tier.link.map((g) => (
        <section className="pg-grp" key={g.k}>
          <h3>
            <span aria-hidden="true">{g.icon}</span> {g.k}
          </h3>
          <ul className="pg-link">
            {g.lines.map((l, i) => (
              <li key={i}>
                <span className="pg-w" dir="ltr">{l.w}</span>
                <span className="pg-en" dir="ltr">{l.en}</span>
                <span className="pg-ar">{l.ar}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );

  const tpls = () => (
    <SectionGrid
      secs={tier.tpls.map((t, i) => ({
        id: `pg-tpl-${i}`,
        label: t.t,
        icon: t.icon,
        hint: `${ar(t.parts.length)} جمل`,
        render: () => <TplView tpl={t} />,
      }))}
    />
  );

  const mistakes = () => (
    <div className="pg-body">
      <p className="pg-lead">الغلطات دي بتتكرر في أوراق كتير، وأغلبها بيتصلح في دقيقة لو عرفتها.</p>
      {MISTAKES.map((x, i) => (
        <article className="pg-mis" key={i}>
          <b>{i + 1}. {x.t}</b>
          <span className="pg-bad" dir="ltr">✗ {x.bad}</span>
          <span className="pg-good" dir="ltr">✓ {x.good}</span>
          <p className="pg-d">{x.why}</p>
        </article>
      ))}
    </div>
  );

  const check = () => (
    <div className="pg-body">
      <p className="pg-lead">قبل ما تسلّم الورقة، عدّي على البنود دي واحد واحد. لو بند مش متأكد منه، متسلّمش قبل ما تظبطه.</p>
      <ul className="pg-check">
        {CHECK.map((c, i) => (
          <li key={i}>
            <b>⬜ {c.t}</b>
            <span>{c.d}</span>
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="pg">
      <button type="button" className="pg-back" onClick={onBack}>← رجوع للصف</button>
      <h2 className="section-title">✍️ براجراف</h2>
      <p className="pg-sum">
        {tier.label} · جمل جاهزة تنفع أي موضوع، وطريقة بناء خطوة خطوة
      </p>
      <SectionGrid
        secs={[
          { id: 'pg-steps', label: 'الطريقة', icon: '🧱', hint: m.n, render: steps },
          { id: 'pg-bank', label: 'جمل جاهزة', icon: '💬', hint: 'لأي موضوع', render: bank },
          { id: 'pg-link', label: 'الوصلات', icon: '🔗', hint: 'تربط الجمل', render: links },
          { id: 'pg-cre', label: 'مبدع', icon: '✨', hint: 'جمل تفرّق في الدرجة', render: () => <ParagrafCreative stage={stage} /> },
          { id: 'pg-gen', label: 'جمل عامة', icon: '🧩', hint: 'توصيل وتكميل لأي موضوع', render: () => <ParagrafGeneral stage={stage} /> },
          { id: 'pg-tpl', label: 'قوالب', icon: '📝', hint: `${ar(tier.tpls.length)} مواضيع`, render: tpls },
          { id: 'pg-mis', label: 'أخطاء شائعة', icon: '⚠️', hint: `${ar(MISTAKES.length)} غلطة`, render: mistakes },
          { id: 'pg-check', label: 'قبل التسليم', icon: '✅', hint: 'راجع نفسك', render: check },
        ]}
      />
      <style>{PG_STYLE}</style>
    </div>
  );
}

const PG_STYLE = `
  .pg { display: grid; gap: 6px; }
  .pg-back { justify-self: start; margin: 2px 0 4px; padding: 8px 14px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.1); color: #f1d77a; font-family: inherit; font-size: 13px; }
  .pg-sum { text-align: center; font-size: 12.5px; opacity: .82; margin: 0 0 10px; }
  .pg-body { display: grid; gap: 12px; }
  .pg-lead { font-size: 13.5px; line-height: 1.95; color: #f7ebc1; background: rgba(232,194,90,.07); border: 1px solid rgba(232,194,90,.22); border-radius: 14px; padding: 10px 13px; margin: 0; }
  .pg-steps { display: grid; gap: 9px; }
  .pg-step { display: grid; gap: 4px; padding: 11px 13px; border-radius: 14px; border: 1px solid rgba(232,194,90,.3); background: rgba(232,194,90,.06); }
  .pg-step b { color: #f1d77a; font-size: 14.5px; }
  .pg-d { margin: 0; font-size: 12.5px; line-height: 1.85; opacity: .88; }
  .pg-en { display: block; direction: ltr; text-align: left; font-size: 14px; line-height: 1.75; color: #fff3cf; font-weight: 600; }
  .pg-ar { display: block; font-size: 12.5px; line-height: 1.8; opacity: .78; }
  .pg-ex { display: grid; gap: 8px; padding: 12px; border-radius: 16px; border: 1.5px solid rgba(232,194,90,.5); background: rgba(232,194,90,.1); }
  .pg-ex > b { color: #f1d77a; font-size: 14.5px; }
  .pg-lines { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .pg-lines li { display: grid; gap: 3px; padding: 9px 11px; border-radius: 12px; background: rgba(0,0,0,.22); border: 1px solid rgba(232,194,90,.16); }
  .pg-tag { justify-self: start; font-size: 11px; padding: 2px 8px; border-radius: 8px; border: 1px solid rgba(232,194,90,.45); color: #ffe9aa; background: rgba(232,194,90,.14); }
  .pg-tag-open { border-color: rgba(120,200,255,.5); color: #bfe6ff; background: rgba(120,200,255,.12); }
  .pg-tag-opin { border-color: rgba(200,160,255,.5); color: #ddc7ff; background: rgba(200,160,255,.12); }
  .pg-tag-why { border-color: rgba(255,180,120,.5); color: #ffd6a8; background: rgba(255,180,120,.12); }
  .pg-tag-ex { border-color: rgba(140,230,160,.5); color: #c2f0cd; background: rgba(140,230,160,.12); }
  .pg-tag-but, .pg-tag-answer { border-color: rgba(255,140,140,.5); color: #ffc9c9; background: rgba(255,140,140,.12); }
  .pg-tag-end, .pg-tag-result { border-color: rgba(255,215,120,.6); color: #ffe9aa; background: rgba(255,215,120,.16); }
  .pg-tag-cmp { border-color: rgba(150,220,220,.5); color: #c6eeee; background: rgba(150,220,220,.12); }
  .pg-tpl { display: grid; gap: 10px; }
  .pg-tpl-h { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
  .pg-tpl-h b { color: #f1d77a; font-size: 16px; }
  .pg-tpl-h span { font-size: 12px; opacity: .7; }
  .pg-copy { justify-self: start; padding: 9px 14px; border-radius: 12px; border: 1px solid rgba(232,194,90,.55); background: rgba(232,194,90,.16); color: #f1d77a; font-family: inherit; font-size: 13px; }
  .pg-note { font-size: 12px; opacity: .72; line-height: 1.8; margin: 0; }
  .pg-grp { display: grid; gap: 8px; }
  .pg-grp h3 { display: flex; align-items: center; gap: 7px; margin: 0; font-size: 15px; color: #f1d77a; }
  .pg-grp h3 em { font-style: normal; font-size: 11.5px; opacity: .65; font-weight: 400; }
  .pg-sent { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
  .pg-sent li { display: grid; gap: 2px; padding: 9px 11px; border-radius: 12px; background: rgba(0,0,0,.2); border: 1px solid rgba(232,194,90,.18); }
  .pg-link { list-style: none; margin: 0; padding: 0; display: grid; gap: 7px; }
  .pg-link li { display: grid; gap: 3px; padding: 9px 11px; border-radius: 12px; background: rgba(0,0,0,.2); border: 1px solid rgba(232,194,90,.18); }
  .pg-w { justify-self: start; direction: ltr; font-size: 12.5px; font-weight: 700; color: #1d050c; background: #e8c25a; border-radius: 8px; padding: 2px 9px; }
  .pg-mis { display: grid; gap: 5px; padding: 11px 13px; border-radius: 14px; border: 1px solid rgba(232,194,90,.28); background: rgba(232,194,90,.05); }
  .pg-mis > b { color: #f1d77a; font-size: 14.5px; }
  .pg-bad { direction: ltr; text-align: left; font-size: 13px; line-height: 1.7; color: #ffb3b3; }
  .pg-good { direction: ltr; text-align: left; font-size: 13px; line-height: 1.7; color: #b6f0c4; }
  .pg-check { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .pg-check li { display: grid; gap: 3px; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); background: rgba(232,194,90,.05); }
  .pg-check li b { color: #f1d77a; font-size: 13.5px; }
  .pg-check li span { font-size: 12.5px; line-height: 1.8; opacity: .85; }
`;

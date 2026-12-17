// الصفوف الأزهرية وموادها وكتبها لعام ٢٠٢٦/٢٠٢٧م (١٤٤٨هـ).
// أسماء المواد والكتب مكتوبة كما تنشرها بوابة قطاع المعاهد الأزهرية (mtrl.azhar.gov.eg)، بلا تصحيح ولا ترتيب.
// المادة التي لا كتاب لها على البوابة تبقى بلا رابط، وتكتب الصفحة مكان الرابط: الكتاب غير منشور على بوابة الأزهر.
export type Book = { t: string; u: string; k?: 'none' | 'general' };
export type Subject = { n: string; g?: string; h?: string; b?: Book[] };
export type Stage = 'تمهيدي' | 'ابتدائي' | 'إعدادي' | 'ثانوي';
export type Grade = { id: string; stage: Stage; name: string; short: string; note?: string; subjects: Subject[] };

const BASE = 'https://mtrl.azhar.gov.eg/education/';
const bk = (t: string, path: string): Book => ({ t, u: BASE + path });

export const MISSING = 'الكتاب غير منشور على بوابة الأزهر';

export const GRADES: Grade[] = [
  {
    id: 'kg1', stage: 'تمهيدي', name: 'المستوى الأول — رياض الأطفال', short: 'المستوى الأول',
    note: 'القرآن الكريم واللغة العربية والرياضيات تُنشر خططها لا كتبها، وملف مقررات رياض الأطفال أسفل الصفحة.',
    subjects: [
      { n: "القرآن الكريم", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "", k: 'none' }] },
      { n: 'اللغة الإنجليزية', b: [bk('كتاب الطالب - مستوى 1', 'sb/KG%2001_SB_Term_1_17-9-2025.pdf'), bk('دليل المعلم - مستوى 1', 'KG1_T1_TG.pdf'), bk('كتاب الطالب ت2 - مستوى 1', 'KG_01_SB_Term2_13-11-2025.pdf'), bk('دليل المعلم ت2 - مستوى 1', 'newsc_2/KG1_Term2_TG.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('رياض الأطفال (المستوى الأول)', 'Rays%20of%20Wisdom%20KG%201.pdf')] },
    ],
  },
  {
    id: 'kg2', stage: 'تمهيدي', name: 'المستوى الثاني — رياض الأطفال', short: 'المستوى الثاني',
    note: 'القرآن الكريم واللغة العربية والرياضيات تُنشر خططها لا كتبها، وملف مقررات رياض الأطفال أسفل الصفحة.',
    subjects: [
      { n: "القرآن الكريم", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "", k: 'none' }] },
      { n: 'اللغة الإنجليزية', b: [bk('كتاب الطالب - مستوى 2', 'sb/kg%2002_term1_17-9-2025.pdf'), bk('دليل المعلم - مستوى 2', 'KG2_T1_TG.pdf'), bk('كتاب الطالب ت2 - مستوى 2', 'newsc_2/kg%202_term2_SB.pdf'), bk('دليل المعلم ت2 - مستوى 2', 'newsc_2/KG2_Term2_%20TG.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('رياض الأطفال (المستوى الثاني)', 'Rays%20of%20Wisdom%20KG%202.pdf')] },
    ],
  },
  {
    id: 'p1', stage: 'ابتدائي', name: 'الصف الأول الابتدائي', short: 'أول ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: "التجويد", b: [{ t: "التجويد", u: "", k: 'none' }] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary1/Term1/StudentBook/Math_Ar_prim1_t1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('أول ابتدائي (طالب)', 'sb/G_01-SB-3-8-2025.pdf'), bk('أول ابتدائي (أنشطة)', 'practice_book/G01_PB_27-7-2025.pdf'), bk('أول ابتدائي (دليل معلم)', 'guide/g1.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الأول الابتدائي', 'rays/Rays%20of%20Wisdom%20Primary%201.pdf')] },
    ],
  },
  {
    id: 'p2', stage: 'ابتدائي', name: 'الصف الثاني الابتدائي', short: 'ثاني ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: 'التجويد', b: [bk('التجويد - الصف الثاني الابتدائي', 'books-2026/prim/التجويد-الصف%20الثاني%20الابتدائي.pdf')] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary2/Term1/StudentBook/Math_Ar_prim2_t1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('ثاني ابتدائي (طالب)', 'sb/G_02_SB_14-9-2025.pdf'), bk('ثاني ابتدائي (أنشطة)', 'practice_book/G02_PB_27-7-2025.pdf'), bk('ثاني ابتدائي (دليل معلم)', 'guide/g2.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الثاني الابتدائي', 'rays/Rays%20of%20Wisdom%20Primary%202.pdf')] },
    ],
  },
  {
    id: 'p3', stage: 'ابتدائي', name: 'الصف الثالث الابتدائي', short: 'ثالث ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: 'التجويد', b: [bk('التجويد - الصف الثالث الابتدائي', 'books-2026/prim/التجويد-الصف%20الثالث%20الابتدائي.pdf')] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary3/Term1/StudentBook/Math_Ar_prim3_t1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('ثالث ابتدائي (طالب)', 'sb/G_03-SB-3-8-2025.pdf'), bk('ثالث ابتدائي (أنشطة)', 'practice_book/G03_PB_2-8-2025.pdf'), bk('ثالث ابتدائي (دليل معلم)', 'guide/g3.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الثالث الابتدائي', 'rays/Rays%20of%20Wisdom%20Primary%203.pdf')] },
    ],
  },
  {
    id: 'p4', stage: 'ابتدائي', name: 'الصف الرابع الابتدائي', short: 'رابع ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: 'التجويد', b: [bk('التجويد - الصف الرابع الابتدائي', 'books-2026/prim/التجويد-الصف%20الرابع%20الابتدائي.pdf')] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary4/Term1/StudentBook/Math_Ar_prim4_t1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary4/Term1/StudentBook/Science_Ar_prim4_t1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary4/Term1/StudentBook/Social_studies_prim4_t1.pdf" }] },
      { n: "تكنولوجيا المعلومات والاتصالات", b: [{ t: "تكنولوجيا المعلومات والاتصالات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary4/Term1/StudentBook/ICT_ARABIC_Prim4_TR1.pdf" }] },
      { n: "اللغة الفرنسية", b: [{ t: "اللغة الفرنسية", u: "", k: 'none' }] },
      { n: 'اللغة الإنجليزية', b: [bk('رابع ابتدائي (طالب)', 'sb/G_04_SB_3-8-2025.pdf'), bk('رابع ابتدائي (أنشطة)', 'practice_book/G04_PB_30-7-2025.pdf'), bk('رابع ابتدائي (دليل معلم)', 'guide/g4.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الرابع الابتدائي', 'rays_p2/Rays%20of%20Wisdom%20Primary%204.pdf')] },
    ],
  },
  {
    id: 'p5', stage: 'ابتدائي', name: 'الصف الخامس الابتدائي', short: 'خامس ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: 'التجويد', b: [bk('التجويد - الصف الخامس الابتدائي', 'books-2026/prim/التجويد-الصف%20الخامس%20الابتدائي.pdf')] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary5/Term1/StudentBook/Math_Ar_prim5_t1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary5/Term1/StudentBook/Science_Ar_prim5_t1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary5/Term1/StudentBook/Social_studies_prim5_t1.pdf" }] },
      { n: "تكنولوجيا المعلومات والاتصالات", b: [{ t: "تكنولوجيا المعلومات والاتصالات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary5/Term1/StudentBook/ICT_ARABIC_Prim5_TR1.pdf" }] },
      { n: "اللغة الفرنسية", b: [{ t: "اللغة الفرنسية", u: "", k: 'none' }] },
      { n: 'اللغة الإنجليزية', b: [bk('خامس ابتدائي (طالب)', 'al/G_05_SB_3-8-2025.pdf'), bk('خامس ابتدائي (أنشطة)', 'practice_book/G05_PB_13-8-2025.pdf'), bk('خامس ابتدائي (دليل معلم)', 'guide/g5.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الخامس الابتدائي', 'rays_p2/Rays%20of%20Wisdom%20Primary%205.pdf')] },
    ],
  },
  {
    id: 'p6', stage: 'ابتدائي', name: 'الصف السادس الابتدائي', short: 'سادس ابتدائي',
    subjects: [
      { n: "القرآن الكريم وتجويده", b: [{ t: "القرآن الكريم وتجويده", u: "", k: 'none' }] },
      { n: 'التجويد', b: [bk('التجويد - الصف السادس الابتدائي', 'books-2026/prim/التجويد-الصف%20السادس%20الابتدائي.pdf')] },
      { n: "التربية الدينية الإسلامية", b: [{ t: "التربية الدينية الإسلامية", u: "", k: 'general' }] },
      { n: "اللغة العربية", b: [{ t: "اللغة العربية", u: "", k: 'general' }] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary6/Term1/StudentBook/Math_Primary6_T1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary6/Term1/StudentBook/Science_Primary6_T1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary6/Term1/StudentBook/Social_Studies_Primary6_T1.pdf" }] },
      { n: "تكنولوجيا المعلومات والاتصالات", b: [{ t: "تكنولوجيا المعلومات والاتصالات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Primary/Primary6/Term1/StudentBook/ICT_ARABIC_Prim6_TR1.pdf" }] },
      { n: "اللغة الفرنسية", b: [{ t: "اللغة الفرنسية", u: "", k: 'none' }] },
      { n: 'اللغة الإنجليزية', b: [bk('سادس ابتدائي (طالب)', 'al/G_06_SB_14-9-2025.pdf'), bk('سادس ابتدائي (أنشطة)', 'practice_book/G06_PB_31-7-2025.pdf'), bk('سادس ابتدائي (دليل معلم)', 'guide/g6.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف السادس الابتدائي', 'rays_p2/Rays%20of%20Wisdom%20Primary%206.pdf')] },
    ],
  },
  {
    id: 'm1', stage: 'إعدادي', name: 'الصف الأول الإعدادي', short: 'الأول إعدادي',
    subjects: [
      { n: 'أصول الدين', b: [bk('أصول الدين', 'books-2026/prep/اصول%20الدين%20-%20الصف%20الأول%20الاعدادي.pdf')] },
      { n: 'الفقه الحنفي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الحنفي', 'books-2026/prep/الفقه%20الحنفي%20-الصف%20الاول%20الاعدادي.pdf')] },
      { n: 'الفقه الشافعي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الشافعي', 'books-2026/prep/الفقه%20الشافعي%20-%20الصف%20الأول%20الاعدادي.pdf')] },
      { n: 'الفقه المالكي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه المالكي', 'books-2026/prep/الفقه%20المالكي%20-%20الصف%20الاول%20الاعدادي.pdf')] },
      { n: "القرآن الكريم", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: "التجويد", b: [{ t: "التجويد", u: "", k: 'none' }] },
      { n: "القراءات (للمكفوفين)", b: [{ t: "القراءات (للمكفوفين)", u: "", k: 'none' }] },
      { n: 'اللغة العربية - ت1', b: [bk('اللغة العربية - ت1', 'books-2026/prep/عربي%201ع%20-%201.pdf')] },
      { n: 'اللغة العربية - ت2', b: [bk('اللغة العربية - ت2', 'books-2026/prep/عربي1%20ع%20-ت2-.pdf')] },
      { n: 'بغية الطالبين', b: [bk('بغية الطالبين', 'books-2025/prep/prep1/بغية%20الطالبين.pdf')] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/StudentBook/Math_Prep1_T1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/StudentBook/Science_Prep1_T1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/StudentBook/Social_Studies_Prep1_T1.pdf" }] },
      { n: "الكمبيوتر وتكنولوجيا المعلومات", b: [{ t: "الكمبيوتر وتكنولوجيا المعلومات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory1/Term1/StudentBook/ICT_ARABIC_Prp1_TR1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('أول إعدادي (طالب)', 'sb/G_07_SB_3-8-2025.pdf'), bk('أول إعدادي (أنشطة)', 'practice_book/G07_PB_5-8-2025.pdf'), bk('أول إعدادي (دليل معلم)', 'tg/G7-TG.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الأول الإعدادي', 'raysofwisdom/prep/Rays%20of%20Wisdom%20Prep.1%20.pdf')] },
    ],
  },
  {
    id: 'm2', stage: 'إعدادي', name: 'الصف الثاني الإعدادي', short: 'الثاني إعدادي',
    subjects: [
      { n: 'أصول الدين', b: [bk('أصول الدين', 'books-2026/prep/اصول%20الدين%20-%20الصف%20الثاني%20الاعدادي.pdf')] },
      { n: 'الفقه الحنفي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الحنفي', 'books-2026/prep/الفقه%20الحنفي%20-الصف%20الثاني%20الاعدادي.pdf')] },
      { n: 'الفقه الشافعي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الشافعي', 'books-2026/prep/الفقه%20الشافعي%20-%20الصف%20الثاني%20الاعدادي.pdf')] },
      { n: 'الفقه المالكي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه المالكي', 'books-2026/prep/الفقه%20المالكي%20-%20الصف%20الثاني%20الاعدادي.pdf')] },
      { n: "القرآن الكريم", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: "التجويد", b: [{ t: "التجويد", u: "", k: 'none' }] },
      { n: "القراءات (للمكفوفين)", b: [{ t: "القراءات (للمكفوفين)", u: "", k: 'none' }] },
      { n: 'اللغة العربية - ت1', b: [bk('اللغة العربية - ت1', 'books-2026/prep/عربي2ع%20-%201.pdf')] },
      { n: 'اللغة العربية - ت2', b: [bk('اللغة العربية - ت2', 'books-2026/prep/عربي2%20ع%20-ت2-.pdf')] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory2/Term1/StudentBook/Math_Ar_prep2_t1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory2/Term1/StudentBook/Science_Ar_prep2_t1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory2/Term1/StudentBook/Social_studies_prep2_t1.pdf" }] },
      { n: "الكمبيوتر وتكنولوجيا المعلومات", b: [{ t: "الكمبيوتر وتكنولوجيا المعلومات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory2/Term1/StudentBook/ICT_ARABIC_Prp2_TR1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('ثاني إعدادي (طالب)', 'newsc_2/Grade%208%20SB.pdf'), bk('ثاني إعدادي (أنشطة)', 'practice_book/G08_PB_5-8-2025.pdf'), bk('ثاني إعدادي (دليل معلم)', 'tg/G8-TG.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الثاني الإعدادي', 'raysofwisdom/prep/Rays%20of%20Wisdom%20Prep.2%20.pdf')] },
    ],
  },
  {
    id: 'm3', stage: 'إعدادي', name: 'الصف الثالث الإعدادي', short: 'الثالث إعدادي',
    subjects: [
      { n: 'أصول الدين', b: [bk('أصول الدين', 'books-2026/prep/اصول%20الدين%20-%20الصف%20الثالث%20الاعدادي.pdf')] },
      { n: 'الفقه الحنفي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الحنفي', 'books-2026/prep/الفقه%20الحنفي%20-الصف%20الثالث%20الاعدادي.pdf')] },
      { n: 'الفقه الشافعي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه الشافعي', 'books-2026/prep/الفقه%20الشافعي%20-%20الصف%20الثالث%20الاعدادي.pdf')] },
      { n: 'الفقه المالكي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('الفقه المالكي', 'books-2026/prep/الفقه%20المالكي%20-%20الصف%20الثالث%20الاعدادي.pdf')] },
      { n: "القرآن الكريم", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: "التجويد", b: [{ t: "التجويد", u: "", k: 'none' }] },
      { n: 'اللغة العربية - ت1', b: [bk('اللغة العربية - ت1', 'books-2026/prep/عربي3ع%20-%201.pdf')] },
      { n: 'اللغة العربية - ت2', b: [bk('اللغة العربية - ت2', 'books-2026/prep/عربي3%20ع%20-ت2-.pdf')] },
      { n: 'الثقافة الإسلامية', b: [bk('الثقافة الإسلامية', 'books-2025/prep/prep3/الثقافة%20الإسلامية.pdf')] },
      { n: "الرياضيات", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory3/Term1/StudentBook/Math_Ar_prep3_t1.pdf" }] },
      { n: "العلوم", b: [{ t: "العلوم", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory3/Term1/StudentBook/Science_AR_Prp3_Tr1.pdf" }] },
      { n: "الدراسات الاجتماعية", b: [{ t: "الدراسات الاجتماعية", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory3/Term1/StudentBook/Social_studies_prep3_t1.pdf" }] },
      { n: "الكمبيوتر وتكنولوجيا المعلومات", b: [{ t: "الكمبيوتر وتكنولوجيا المعلومات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Prepratory/Prepratory3/Term1/StudentBook/ICT_ARABIC_Prp3_TR1.pdf" }] },
      { n: 'اللغة الإنجليزية', b: [bk('ثالث إعدادي (طالب)', 'sb/G_09_SB_7-9-2025.pdf'), bk('ثالث إعدادي (أنشطة)', 'practice_book/G09_PB_5-8-2025.pdf'), bk('ثالث إعدادي (دليل معلم)', 'G9%20Teacher%20Guide.pdf')] },
      { n: 'Rays of Wisdom', b: [bk('الصف الثالث الإعدادي', 'raysofwisdom/prep/Rays%20of%20Wisdom%20Prep.3%20.pdf')] },
    ],
  },
  {
    id: 's1', stage: 'ثانوي', name: 'الصف الأول الثانوي', short: 'أول ثانوي',
    note: 'هذه مواد الصف في خطة البكالوريا الأزهرية ٢٠٢٦/٢٠٢٧ بحصصها الأسبوعية: ٤١ حصة في الترم الأول و٤٢ في الثاني.',
    subjects: [
      { n: "القرآن الكريم", h: "حصتان أسبوعيًا", b: [{ t: "القرآن الكريم", u: "", k: 'none' }] },
      { n: 'الفقه', g: 'المواد الشرعية', h: 'ثلاث حصص أسبوعيًا', b: [bk('المختار من الاختيار فقه المالكي', 'books-2026/sec/1/الفقه%20المالكي%20-%20الصف%20اللأول%20الثانوي.pdf'), bk('المختار من الاختيار فقه حنفي', 'books-2026/sec/1/الفقه%20الحنفي%20-الصف%20الاول%20الثانوي.pdf'), bk('المختار من الاقناع الفقه الشافعي', 'books-2026/sec/1/الفقه%20الشافعي%20-%20الصف%20الأول%20%20الثانوي.pdf')] },
      { n: 'التفسير وعلوم القرآن', g: 'المواد الشرعية', h: 'حصتان أسبوعيًا', b: [bk('تفسير النسفي - الصف الأول الثانوي', 'books-2026/sec/1/تفسير%20النسفي%20-%20الصف%20الأول%20الثانوي.pdf')] },
      { n: 'الحديث وعلومه', g: 'المواد الشرعية', h: 'حصتان أسبوعيًا', b: [bk('الحديث - الصف الاول الثانوي', 'books-2026/sec/1/الحديث%20-%20الصف%20الاول%20الثانوي%20.pdf')] },
      { n: 'التوحيد والمنطق القديم', g: 'المواد الشرعية', h: 'حصتان أسبوعيًا', b: [bk('التوحيد - الصف الأول الثانوي', 'books-2026/sec/1/التوحيد%20-%20الصف%20الأول%20الثانوي.pdf'), bk('منطق - الصف الاول الثانوي', 'books-2026/sec/1/منطق%20-%20الصف%20الاول%20الثانوي.pdf')] },
      { n: 'الثقافة الإسلامية', g: 'المواد الشرعية', h: 'حصتان — الترم الأول فقط', b: [bk('الثقافة الإسلامية', 'replace/الثقافة%20الإسلامية%201ث.pdf')] },
      { n: 'النحو', g: 'المواد العربية', h: 'حصتان أسبوعيًا', b: [bk('شرح ابن عقيل على ألفية ابن مالك (نحو)', 'books-2026/sec/1/شرح%20ابن%20عقيل%201ث.pdf')] },
      { n: 'الصرف', g: 'المواد العربية', h: 'حصتان أسبوعيًا', b: [bk('الصرف الميسر', 'books-2026/sec/1/صرف%201ث.pdf')] },
      { n: 'البلاغة', g: 'المواد العربية', h: 'حصتان أسبوعيًا', b: [bk('بلاغة', 'books-2026/sec/1/بلاغة%201%20ث.pdf')] },
      { n: 'الأدب وفنون الكتابة', g: 'المواد العربية', h: 'ثلاث حصص أسبوعيًا', b: [bk('تاريخ الأدب', 'books-2026/sec/1/أدب%20-%201%20ث.pdf'), bk('المطالعة والإنشاء', 'books-2026/sec/1/مطالعة%20وإنشاء%201ث-.pdf')] },
      { n: "العلوم المتكاملة", h: "أربع حصص أسبوعيًا", b: [{ t: "العلوم المتكاملة", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/integratedscience_ARABIC_1_Secondary_TR1.pdf" }] },
      { n: "التاريخ المصري", h: "حصتان أسبوعيًا", b: [{ t: "التاريخ المصري", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/History_Sec1_Tr1.pdf" }] },
      { n: "الرياضيات", h: "أربع حصص أسبوعيًا", b: [{ t: "الرياضيات", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Mathematics_AR_Tr1_Secondary.pdf" }] },
      { n: "الفلسفة والمنطق", h: "حصتان أسبوعيًا", b: [{ t: "الفلسفة والمنطق", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Philosophy_and_Logic_Tr1_1sec.pdf" }] },
      { n: "اللغة الأجنبية الأولى", h: "أربع حصص أسبوعيًا", b: [{ t: "اللغة الأجنبية الأولى", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/English_1sec_t1.pdf" }] },
      { n: "اللغة الأجنبية الثانية", h: "ثلاث حصص — الترم الثاني فقط", b: [{ t: "اللغة الأجنبية الثانية — فرنساوي", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Une_deuxieme_langue_francaise_Sec1_Tr1.pdf" }, { t: "اللغة الأجنبية الثانية — ألماني", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Deutschl_anguage_Sec1_Tr1.pdf" }, { t: "اللغة الأجنبية الثانية — إسباني", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Espanol_language_Sec1_Tr1.pdf" }, { t: "اللغة الأجنبية الثانية — إيطالي", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/Italiano_language_Sec1_Tr1.pdf" }] },
      { n: "البرمجة والذكاء الاصطناعي", h: "حصتان — لا تُضاف للمجموع", b: [{ t: "البرمجة والذكاء الاصطناعي", u: "https://elearnningcontent.blob.core.windows.net/elearnningcontent/2026_2027/Secondry/Secondry1/Term1/StudentBook/ICT_AR__Sec1_Tr1.pdf" }] },
      { n: 'اللغة الإنجليزية (المستوى الرفيع)', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('أول ثانوي (طالب)', 'sb/G_10_SB_8-9-2025.pdf'), bk('أول ثانوي (أنشطة)', 'practice_book/G10_PB_5-7-2025.pdf'), bk('أول ثانوي (دليل معلم)', 'guide/g10.pdf')] },
      { n: 'Rays of Wisdom', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('الصف الأول الثانوي', 'raysofwisdom/sec/Rays%20of%20Wisdom%20Secondary%201%20.pdf')] },
      { n: 'A Glimpse of Revelation', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('كتاب الطالب', '2026/glimpse/A%20Glimpse%20of%20Revelation%20I.pdf'), bk('دليل المعلم', 'tg/T%20G%20-%20A%20Glimpse%20of%20Revelation%20I.pdf')] },
    ],
  },
  {
    id: 's2', stage: 'ثانوي', name: 'الصف الثاني الثانوي', short: 'ثاني ثانوي',
    note: 'المواد الثقافية (الرياضيات والعلوم والتاريخ وغيرها) لا كتب لها على بوابة الأزهر، وقائمة مواد هذا الصف الثقافية لم ترد في مصدر رسمي منشور، فلم تُذكر هنا.',
    subjects: [
      { n: 'التوحيد', g: 'المواد الشرعية', b: [bk('التوحيد - الصف الثاني الثانوي', 'books-2026/sec/2/التوحيد%20-%20الصف%20الثاني%20الثانوي.pdf')] },
      { n: 'الحديث', g: 'المواد الشرعية', b: [bk('الحديث - الصف الثاني الثانوي', 'books-2026/sec/2/الحديث%20-%20الصف%20الثاني%20الثانوي%20.pdf')] },
      { n: 'تفسير النسفي', g: 'المواد الشرعية', b: [bk('تفسير النسفي - الصف الثاني الثانوي', 'books-2026/sec/2/تفسير%20النسفي%20-%20الصف%20الثاني%20الثانوي.pdf')] },
      { n: 'مذكرة الفرق', g: 'المواد الشرعية', b: [bk('مذكرة الفرق', 'replace/مذكرة%20الفرق%202ث.pdf')] },
      { n: 'المنطق', g: 'المواد الشرعية', b: [bk('منطق - الصف الثاني الثانوي', 'books-2026/sec/2/منطق%20-%20الصف%20الثاني%20الثانوي.pdf')] },
      { n: 'المختار من الاختيار الفقه الحنفي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الاختيار الفقه الحنفي', 'books-2026/sec/2/الفقه%20الحنفي%20-الصف%20الثاني%20ثانوي.pdf')] },
      { n: 'المختار من الإقناع الفقه الشافعي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الإقناع الفقه الشافعي', 'books-2026/sec/2/الفقه%20الشافعي%20-%20الصف%20الثاني%20الثانوي.pdf')] },
      { n: 'المختار من الشرح الصغير-الفقه المالكي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الشرح الصغير-الفقه المالكي', 'books-2026/sec/2/الفقه%20المالكي%20-%20الصف%20الثاني%20الثانوي.pdf')] },
      { n: 'شرح بن عقيل علي ألفية بن مالك (النحو)', g: 'المواد العربية', b: [bk('شرح بن عقيل علي ألفية بن مالك (النحو)', 'books-2026/sec/2/شرح%20ابن%20عقيل%202ث.pdf')] },
      { n: 'الصرف الميسر', g: 'المواد العربية', b: [bk('الصرف الميسر', 'books-2026/sec/2/صرف%202ث.pdf')] },
      { n: 'البلاغة', g: 'المواد العربية', b: [bk('البلاغة', 'books-2026/sec/2/بلاغة%202%20ث.pdf')] },
      { n: 'العروض والقافية', g: 'المواد العربية', b: [bk('العروض والقافية', '2026/ث2/العروض%20والقافية%202ث%20(1).pdf')] },
      { n: 'تاريخ الأدب', g: 'المواد العربية', b: [bk('تاريخ الأدب', 'books-2026/sec/2/أدب%20-%202ث.pdf')] },
      { n: 'المطالعة', g: 'المواد العربية', b: [bk('المطالعة', 'books-2026/sec/2/مطالعة%20وإنشاء%202ث-.pdf')] },
      { n: 'اللغة الإنجليزية (المستوى الرفيع)', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('ثاني ثانوي (طالب)', 'sb/G_11_SB_9-9-2025.pdf'), bk('ثاني ثانوي (أنشطة)', 'practice_book/G11_PB_5-7-2025.pdf'), bk('ثاني ثانوي (دليل معلم)', 'guide/g11.pdf')] },
      { n: 'Rays of Wisdom', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('الصف الثاني الثانوي', 'raysofwisdom/sec/Rays%20of%20Wisdom%20Secondary%202%20.pdf')] },
      { n: 'A Glimpse of Revelation', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('كتاب الطالب', '2026/glimpse/A%20Glimpse%20of%20Revelation%20II.pdf'), bk('دليل المعلم', 'tg/T%20G%20-%20A%20Glimpse%20of%20Revelation%20II.pdf')] },
    ],
  },
  {
    id: 's3', stage: 'ثانوي', name: 'الصف الثالث الثانوي', short: 'ثالث ثانوي',
    note: 'المواد الثقافية (الرياضيات والعلوم والتاريخ وغيرها) لا كتب لها على بوابة الأزهر، وقائمة مواد هذا الصف الثقافية لم ترد في مصدر رسمي منشور، فلم تُذكر هنا.',
    subjects: [
      { n: 'تيسير تفسير النسفي', g: 'المواد الشرعية', b: [bk('تيسير تفسير النسفي', 'books-2026/sec/3/تفسير%20النسفي%20-%20الصف%20الثالث%20الثانوي.pdf')] },
      { n: 'تيسير شرح جوهرة التوحيد', g: 'المواد الشرعية', b: [bk('تيسير شرح جوهرة التوحيد', 'books-2026/sec/3/التوحيد%20-%20الصف%20الثالث%20الثانوي.pdf')] },
      { n: 'تيسير فتح المبدي بشرح مختصر الزبيدي', g: 'المواد الشرعية', b: [bk('تيسير فتح المبدي بشرح مختصر الزبيدي', 'books-2026/sec/3/الحديث%20-%20الصف%20الثالث%20الثانوي%20.pdf')] },
      { n: 'الوجيز فى الميراث', g: 'المواد الشرعية', b: [bk('الوجيز فى الميراث', 'replace/الوجيز%20فى%20الميراث%203%20ث%20-.pdf')] },
      { n: 'المختار من الاختيار لتعليل المختار فى الفقه الحنفي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الاختيار لتعليل المختار فى الفقه الحنفي', 'books-2026/sec/3/الفقه%20الحنفي%20-الصف%20الثالث%20الثانوي.pdf')] },
      { n: 'المختار من الإقناع فى حل ألفاظ أبي شجاع', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الإقناع فى حل ألفاظ أبي شجاع', 'books-2026/sec/3/الفقه%20الشافعي%20-%20الصف%20الثالث%20الثانوي.pdf')] },
      { n: 'المختار من الشرح الصغير فى الفقه المالكي', g: 'الفقه — كل طالب يدرس مذهب معهده', b: [bk('المختار من الشرح الصغير فى الفقه المالكي', 'books-2026/sec/3/الفقه%20المالكي%20-%20الصف%20الثالث%20الثانوي.pdf')] },
      { n: 'شرح ابن عقيل على ألفية ابن مالك', g: 'المواد العربية', b: [bk('شرح ابن عقيل على ألفية ابن مالك', 'books-2026/sec/3/شرح%20ابن%20عقيل%203ث.pdf')] },
      { n: 'الصرف الميسر', g: 'المواد العربية', b: [bk('الصرف الميسر', 'books-2026/sec/3/صرف%203ث.pdf')] },
      { n: 'البلاغة العربية', g: 'المواد العربية', b: [bk('البلاغة العربية', 'books-2026/sec/3/بلاغة%203%20ث.pdf')] },
      { n: 'تاريخ الأدب العربي ونصوصه', g: 'المواد العربية', b: [bk('تاريخ الأدب العربي ونصوصه', 'books-2026/sec/3/أدب%20-%203%20ث.pdf')] },
      { n: 'المطالعة والإنشاء', g: 'المواد العربية', b: [bk('المطالعة والإنشاء', 'books-2026/sec/3/مطالعة%20وإنشاء%203ث-.pdf')] },
      { n: "اللغة الإنجليزية (المستوى الرفيع)", b: [{ t: "اللغة الإنجليزية (المستوى الرفيع)", u: "", k: 'none' }] },
      { n: 'A Glimpse of Revelation', g: 'كتب معاهد اللغات والمستوى الرفيع', b: [bk('كتاب الطالب', '2026/glimpse/A%20Glimpse%20of%20Revelation%20III.pdf'), bk('دليل المعلم', 'tg/T%20G%20-%20A%20Glimpse%20of%20Revelation%20III.pdf')] },
    ],
  },
];

export const PORTAL = 'https://mtrl.azhar.gov.eg/education/';
const C = BASE + 'curr-2026/';
// ملفات المقررات الرسمية ٢٠٢٦/٢٠٢٧ لكل مرحلة
export const CURR: Record<Stage, { t: string; u: string }[]> = {
  تمهيدي: [{ t: 'مقررات رياض الأطفال', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%B1%D9%8A%D8%A7%D8%B6%20%D8%A7%D9%84%D8%A3%D8%B7%D9%81%D8%A7%D9%84.pdf' }],
  ابتدائي: [
    { t: 'مقررات ابتدائي (دفعة أولى)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A7%D8%A8%D8%AA%D8%AF%D8%A7%D8%A6%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%A3%D9%88%D9%84%D9%89).pdf' },
    { t: 'مقررات ابتدائي (دفعة ثانية)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A7%D8%A8%D8%AA%D8%AF%D8%A7%D8%A6%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%86%D9%8A%D8%A9).pdf' },
    { t: 'مقررات ابتدائي (دفعة ثالثة)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A7%D8%A8%D8%AA%D8%AF%D8%A7%D8%A6%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%84%D8%AB%D8%A9).pdf' },
    { t: 'مقرر القرآن الكريم وتجويده للمرحلة الابتدائية', u: C + '%D9%85%D9%82%D8%B1%D8%B1%20%D8%A7%D9%84%D9%82%D8%B1%D8%A2%D9%86%20%D8%A7%D9%84%D9%83%D8%B1%D9%8A%D9%85%20%D9%88%D8%AA%D8%AC%D9%88%D9%8A%D8%AF%D9%87%20%D9%84%D9%84%D9%85%D8%B1%D8%AD%D9%84%D8%A9%20%D8%A7%D9%84%D8%A7%D8%A8%D8%AA%D8%AF%D8%A7%D8%A6%D9%8A%D8%A9.pdf' },
  ],
  إعدادي: [
    { t: 'مقررات إعدادي (دفعة أولى)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A5%D8%B9%D8%AF%D8%A7%D8%AF%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%A3%D9%88%D9%84%D9%89).pdf' },
    { t: 'مقررات إعدادي (دفعة ثانية)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A5%D8%B9%D8%AF%D8%A7%D8%AF%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%86%D9%8A%D8%A9).pdf' },
    { t: 'مقررات إعدادي (دفعة ثالثة)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A5%D8%B9%D8%AF%D8%A7%D8%AF%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%84%D8%AB%D8%A9).pdf' },
    { t: 'مقررات إعدادي (دفعة رابعة)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%A5%D8%B9%D8%AF%D8%A7%D8%AF%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%B1%D8%A7%D8%A8%D8%B9%D8%A9).pdf' },
  ],
  ثانوي: [
    { t: 'أولى ثانوي بكالوريا', u: C + '%D8%A3%D9%88%D9%84%D9%89%20%D8%AB%D8%A7%D9%86%D9%88%D9%8A%20%D8%A8%D9%83%D8%A7%D9%84%D9%88%D8%B1%D9%8A%D8%A7.pdf' },
    { t: 'مقررات ثانوي (دفعة أولى)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%AB%D8%A7%D9%86%D9%88%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%A3%D9%88%D9%84%D9%89).pdf' },
    { t: 'مقررات ثانوي (دفعة ثانية)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%AB%D8%A7%D9%86%D9%88%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%86%D9%8A%D8%A9).pdf' },
    { t: 'مقررات ثانوي (دفعة ثالثة)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%AB%D8%A7%D9%86%D9%88%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%AB%D8%A7%D9%84%D8%AB%D8%A9).pdf' },
    { t: 'مقررات ثانوي (دفعة رابعة)', u: C + '%D9%85%D9%82%D8%B1%D8%B1%D8%A7%D8%AA%20%D8%AB%D8%A7%D9%86%D9%88%D9%8A%20(%D8%AF%D9%81%D8%B9%D8%A9%20%D8%B1%D8%A7%D8%A8%D8%B9%D8%A9).pdf' },
  ],
};

export const OFFICIAL: { t: string; u: string }[] = [
  { t: 'صفحة الكتب على بوابة الأزهر (وفيها بوكليت الثانوية: مواد ثقافية وعربية وشرعية)', u: 'https://www.azhar.eg/education/books' },
  { t: 'توزيع المناهج الأزهرية لكل صف', u: 'https://www.azhar.eg/education/curriculums' },
  { t: 'ركن الطالب — قطاع المعاهد الأزهرية', u: 'https://mtrl.azhar.gov.eg/education/' },
];

// نماذج الورقة الامتحانية — الصف الأول الثانوي (نظام البكالوريا)، الفصل الدراسي الأول
// المصدر: https://mtrl.azhar.gov.eg/education/expexams/index.htm — روابط مباشرة إلى ملفات البوابة، بلا نسخ ولا استضافة.
export type ExamModel = { n: string; u: string };
export type ExamSubject = { id: string; g: string; n: string; m: ExamModel[] };
export const EXAM_GROUPS: { id: string; label: string; icon: string }[] = [
  { id: 'شرعية', label: 'المواد الشرعية', icon: '📖' },
  { id: 'عربية', label: 'المواد العربية', icon: '🖋' },
  { id: 'لغات', label: 'اللغات', icon: '🌍' },
  { id: 'ثقافية', label: 'المواد الثقافية', icon: '🔬' },
];

export const EXAMS: ExamSubject[] = [
  { id: '20-20', g: 'شرعية', n: 'القرآن الكريم', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/القرآن%20الكريم/القرآن%20الكريم%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/القرآن%20الكريم/القرآن%20الكريم%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/القرآن%20الكريم/القرآن%20الكريم%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/القرآن%20الكريم/القرآن%20الكريم%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/القرآن%20الكريم/القرآن%20الكريم%20نموذج%205.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'الثقافة الإسلامية', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الثقافة%20الإسلامية/نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الثقافة%20الإسلامية/نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الثقافة%20الإسلامية/نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الثقافة%20الإسلامية/نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الثقافة%20الإسلامية/نموذج%205.pdf' }] },
  { id: '20', g: 'شرعية', n: 'التفسير', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التفسير/نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التفسير/نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التفسير/نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التفسير/نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التفسير/نموذج%205.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'التوحيد والمنطق', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التوحيد%20والمنطق/التوحيد%20والمنطق%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التوحيد%20والمنطق/التوحيد%20والمنطق%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التوحيد%20والمنطق/التوحيد%20والمنطق%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التوحيد%20والمنطق/التوحيد%20والمنطق%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/التوحيد%20والمنطق/التوحيد%20والمنطق%20نموذج%205.pdf' }] },
  { id: '20', g: 'شرعية', n: 'الحديث', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الحديث/نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الحديث/نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الحديث/نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الحديث/نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الحديث/نموذج%205.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'الفقه الشافعي', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الشافعي/نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الشافعي/نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الشافعي/نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الشافعي/نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الشافعي/نموذج%205.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'الفقه الحنفي', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنفي/الفقه%20الحنفي%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنفي/الفقه%20الحنفي%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنفي/الفقه%20الحنفي%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنفي/الفقه%20الحنفي%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنفي/الفقه%20الحنفي%20نموذج%205.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'الفقه الحنبلي', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنبلي/الفقه%20الحنبلي%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20الحنبلي/الفقه%20الحنبلي%20نموذج%202.pdf' }] },
  { id: '20-20', g: 'شرعية', n: 'الفقه المالكي', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20المالكي/الفقه%20المالكي%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20المالكي/الفقه%20المالكي%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20المالكي/الفقه%20المالكي%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20المالكي/الفقه%20المالكي%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20شرعية/الفقه%20المالكي/الفقه%20المالكي%20نموذج%205.pdf' }] },
  { id: '20', g: 'عربية', n: 'نحو', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/نحو/نحو%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/نحو/نحو%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/نحو/نحو%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/نحو/نحو%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/نحو/نحو%20نموذج%205.pdf' }] },
  { id: '20', g: 'عربية', n: 'أدب', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/أدب/أدب%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/أدب/أدب%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/أدب/أدب%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/أدب/أدب%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/أدب/أدب%20نموذج%205.pdf' }] },
  { id: '20', g: 'عربية', n: 'بلاغة', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/بلاغة/بلاغة%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/بلاغة/بلاغة%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/بلاغة/بلاغة%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/بلاغة/بلاغة%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/بلاغة/بلاغة%20نموذج%205.pdf' }] },
  { id: '20', g: 'عربية', n: 'صرف', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/صرف/صرف%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/صرف/صرف%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/صرف/صرف%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/صرف/صرف%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/مواد%20عربية/صرف/صرف%20نموذج%205.pdf' }] },
  { id: '20-direct', g: 'لغات', n: 'اللغة الإنجليزية', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/اللغة%20الانجليزية/لغة%20انجليزية%201ث%20تجريبي%20ترم%20أول%20ن1.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/اللغة%20الانجليزية/لغة%20انجليزية%201ث%20تجريبي%20ترم%20أول%20ن2.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/اللغة%20الانجليزية/لغة%20انجليزية%201ث%20تجريبي%20ترم%20أول%20ن3.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/اللغة%20الانجليزية/لغة%20انجليزية%201ث%20تجريبي%20ترم%20أول%20ن4.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/اللغة%20الانجليزية/لغة%20انجليزية%201ث%20تجريبي%20ترم%20أول%20ن5.pdf' }] },
  { id: 'direct', g: 'ثقافية', n: 'تاريخ', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/تاريخ/تاريخ%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/تاريخ/تاريخ%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/تاريخ/تاريخ%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/تاريخ/تاريخ%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/تاريخ/تاريخ%20نموذج%205.pdf' }] },
  { id: '20-direct', g: 'ثقافية', n: 'الفلسفة والمنطق', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/فلسفة%20ومنطق/فلسفة%20نموذج%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/فلسفة%20ومنطق/فلسفة%20نموذج%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/فلسفة%20ومنطق/فلسفة%20نموذج%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/فلسفة%20ومنطق/فلسفة%20نموذج%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/فلسفة%20ومنطق/فلسفة%20نموذج%205.pdf' }] },
  { id: '', g: 'ثقافية', n: 'الجبر', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الجبر/الجبر%20وحساب%20المثلثات%201ث%20تجريبي%20ترم%20أول%20ن1.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الجبر/لجبر%20وحساب%20المثلثات1ث%20تجريبي%20ترم%20أول%20ن2.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الجبر/لجبر%20وحساب%20المثلثات%201ث%20تجريبي%20ترم%20أول%20ن3.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الجبر/لجبر%20وحساب%20المثلثات1ث%20تجريبي%20ترم%20أول%20ن4.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الجبر/لجبر%20وحساب%20المثلثات%201ث%20تجريبي%20ترم%20أول%20ن5.pdf' }] },
  { id: '', g: 'ثقافية', n: 'الهندسة', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الهندسة/الهندسة%201ث%20تجريبي%20ترم%20أول%20ن1.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الهندسة/الهندسة%201ث%20تجريبي%20ترم%20أول%20ن2.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الهندسة/الهندسة%201ث%20تجريبي%20ترم%20أول%20ن3.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الهندسة/الهندسة%201ث%20تجريبي%20ترم%20أول%20ن4.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/الرياضيات/الهندسة/الهندسة%201ث%20تجريبي%20ترم%20أول%20ن5.pdf' }] },
  { id: '20-direct', g: 'ثقافية', n: 'العلوم المتكاملة', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/العلوم%20المتكاملة/علوم%20متكاملة%201ث%20تجريبي%20ترم%20أول%20ن1.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/العلوم%20المتكاملة/علوم%20متكاملة%201ث%20تجريبي%20ترم%20أول%20ن2.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/العلوم%20المتكاملة/علوم%20متكاملة%201ث%20تجريبي%20ترم%20أول%20ن3.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/العلوم%20المتكاملة/علوم%20متكاملة%201ث%20تجريبي%20ترم%20أول%20ن4.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/العلوم%20المتكاملة/علوم%20متكاملة%201ث%20تجريبي%20ترم%20أول%20ن5.pdf' }] },
  { id: '20-20-direct', g: 'ثقافية', n: 'البرمجة والذكاء الاصطناعي', m: [{ n: '١', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/البرمجة%20والذكاء%20الاصطناعي/البرمجة%20والذكاء%20الاصطناعي%20-%20النموذج%20التجريبي%201.pdf' }, { n: '٢', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/البرمجة%20والذكاء%20الاصطناعي/البرمجة%20والذكاء%20الاصطناعي%20%20-%20النموذج%20التجريبي%202.pdf' }, { n: '٣', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/البرمجة%20والذكاء%20الاصطناعي/البرمجة%20والذكاء%20الاصطناعي%20-%20النموذج%20التجريبي%203.pdf' }, { n: '٤', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/البرمجة%20والذكاء%20الاصطناعي/البرمجة%20والذكاء%20الاصطناعي%20%20-%20النموذج%20التجريبي%204.pdf' }, { n: '٥', u: 'https://mtrl.azhar.gov.eg/education/expexams/exp-exams/البرمجة%20والذكاء%20الاصطناعي/البرمجة%20والذكاء%20الاصطناعي%20%20-%20النموذج%20التجريبي%205.pdf' }] },
];

// البوكليت التجريبي للشهادة الثانوية الأزهرية 1447هـ / 2026م — الثالث الثانوي، القسمان العلمي والأدبي
// المصدر: https://www.azhar.eg/exams — روابط مباشرة إلى ملفاتهم، بلا نسخ ولا استضافة.
export const BOOKLET_GROUPS: { id: string; label: string; icon: string }[] = [
  { id: 'علمي', label: 'القسم العلمي', icon: '🔬' },
  { id: 'أدبي', label: 'القسم الأدبي', icon: '📚' },
];

export const BOOKLET: ExamSubject[] = [
  { id: '---0', g: 'علمي', n: 'اللغة العربية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/sc/1.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/sc/2.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/sc/3.pdf' }, { n: '٤', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/sc/4.pdf' }] },
  { id: '---1', g: 'علمي', n: 'المواد الشرعية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/1.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/2.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/3.pdf' }, { n: '٤', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/4.pdf' }, { n: '٥', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/5.pdf' }, { n: '٦', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/6.pdf' }, { n: '٧', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/7.pdf' }, { n: '٨', u: 'https://www.azhar.eg/exams/booklet-2026/shary/sc/8.pdf' }] },
  { id: '---2', g: 'علمي', n: 'اللغة الانجليزية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/english/eng_sc.pdf' }] },
  { id: '--3', g: 'علمي', n: 'الفرنساوي', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/french/fr.pdf' }] },
  { id: '--4', g: 'علمي', n: 'العلوم', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/science/2.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/%D9%81%D9%8A%D8%B2%D9%8A%D8%A7%D8%A1%20-%20%D9%85%D8%AD%D8%AF%D8%AB.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/science/1.pdf' }] },
  { id: '---5', g: 'علمي', n: 'العلوم (لغات)', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/science/02.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/science/03.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/science/01.pdf' }] },
  { id: '--6', g: 'علمي', n: 'الرياضيات', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/math/2.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/math/3.pdf' }] },
  { id: '---7', g: 'علمي', n: 'الرياضيات (لغات)', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/math/02.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/math/03.pdf' }] },
  { id: '---8', g: 'أدبي', n: 'اللغة العربية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/adaby/1.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/adaby/2.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/adaby/3.pdf' }, { n: '٤', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/adaby/4.pdf' }, { n: '٥', u: 'https://www.azhar.eg/exams/booklet-2026/arabic/adaby/5.pdf' }] },
  { id: '---9', g: 'أدبي', n: 'المواد الشرعية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/1.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/2.pdf' }, { n: '٣', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/3.pdf' }, { n: '٤', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/4.pdf' }, { n: '٥', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/5.pdf' }, { n: '٦', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/6.pdf' }, { n: '٧', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/7.pdf' }, { n: '٨', u: 'https://www.azhar.eg/exams/booklet-2026/shary/adaby/8.pdf' }] },
  { id: '---10', g: 'أدبي', n: 'اللغة الانجليزية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/english/eng_ad.pdf' }] },
  { id: '--11', g: 'أدبي', n: 'الفرنساوي', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/french/fr.pdf' }] },
  { id: '--12', g: 'أدبي', n: 'الاحصاء', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/math/1.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/math/01.pdf' }] },
  { id: '---13', g: 'أدبي', n: 'الدراسات الاجتماعية', m: [{ n: '١', u: 'https://www.azhar.eg/exams/booklet-2026/social/2.pdf' }, { n: '٢', u: 'https://www.azhar.eg/exams/booklet-2026/social/1.pdf' }] },
];

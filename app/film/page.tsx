import type { Metadata } from 'next';
import FilmPlayer from '@/components/film/FilmPlayer';

export const metadata: Metadata = {
  title: 'الهجرة — فيلم',
  description:
    'فيلم «الهجرة»: سيرةُ رجلٍ خرج من مكّة قبل الفجر حتى صار الطريقُ وطنًا. بصوت فصيح، وترجمة عربية وإنجليزية تتبدّل من المشغّل.',
  alternates: { canonical: '/film' },
  openGraph: {
    title: 'الهجرة — فيلم',
    description: 'سيرةُ رجلٍ خرج من مكّة قبل الفجر حتى صار الطريقُ وطنًا.',
    type: 'video.other',
  },
};

export default function FilmPage() {
  return (
    <main
      dir="rtl"
      style={{
        maxWidth: 960,
        margin: '0 auto',
        padding: '40px 20px 72px',
      }}
    >
      <header style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 34, lineHeight: 1.35, margin: '0 0 10px', color: 'var(--gold)' }}>الهجرة</h1>
        <p style={{ margin: 0, fontSize: 17, lineHeight: 1.9, color: 'var(--muted)' }}>
          سيرةُ رجلٍ خرج من مكّة قبل الفجر، حتى صار الطريقُ وطنًا والغريبُ أخًا. صوتٌ فصيح، وصورةٌ من عندنا،
          وترجمةٌ تختارها من المشغّل.
        </p>
      </header>

      <FilmPlayer />

      <section style={{ marginTop: 28, fontSize: 15, lineHeight: 1.9, color: 'var(--muted)' }}>
        <p style={{ margin: '0 0 8px' }}>
          المدة ٢:٢٨ · الترجمة: <strong style={{ color: 'var(--ink)' }}>العربية</strong> (افتراضي) ·{' '}
          <strong style={{ color: 'var(--ink)' }}>English</strong> · إطفاء.
        </p>
        <p style={{ margin: 0 }}>
          الفيلم من إنتاجنا: مبنيّ على مشاهد ثلاثية الأبعاد من داخل التطبيق، ولا يحتوي على أي صورة للنبي ﷺ ولا لأي
          شخصية من الصحابة.
        </p>
      </section>
    </main>
  );
}

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'التطبيقات والمتاجر | صلّي على النبي ﷺ',
  description: 'تطبيق صلّي على النبي ﷺ متاح للتحميل على متاجر التطبيقات. روابط التحميل وصفحة المتجر.',
  alternates: { canonical: 'https://salli-ala-nabi.vercel.app/apps' },
  robots: { index: true, follow: true },
};

export default function Apps() {
  return (
    <main dir="rtl" className="apps">
      <h1>تطبيق صلّي على النبي ﷺ</h1>
      <p>
        تطبيق صلّي على النبي ﷺ متاح للتحميل على متاجر التطبيقات. تقدر تلاقي صفحة التطبيق
        وروابط التحميل على المتاجر من هنا.
      </p>
      <p className="row">
        <a href="https://pwamart.com/apps/app-5" rel="noopener">صفحة التطبيق على PWAMart</a>
      </p>
      <p className="muted">
        لو الرابط مش بيفتح، اكتب العنوان ده في المتصفح: https://pwamart.com/apps/app-5
      </p>
      <style>{`
        body { background: #0b0806; }
        .apps { max-width: 720px; margin: 0 auto; padding: 32px 18px 60px; color: #fff1c4; font-family: var(--font-kufi), sans-serif; line-height: 2; }
        .apps h1 { font-family: var(--font-ruqaa), serif; color: #f3d77a; text-align: center; font-size: 28px; margin-bottom: 18px; }
        .apps p { margin: 10px 0; }
        .apps .row { text-align: center; margin: 26px 0; }
        .apps a { color: #0b0806; background: #f3d77a; border-radius: 12px; padding: 10px 18px; text-decoration: none; font-weight: 700; display: inline-block; }
        .apps .muted { color: #b9a878; font-size: 13px; text-align: center; }
      `}</style>
    </main>
  );
}

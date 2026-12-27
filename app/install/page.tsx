import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'ثبّت التطبيق على شاشتك',
  description: 'خطوات تثبيت «صلّي على النبي ﷺ» على الشاشة الرئيسية من كروم على أندرويد ومن سفاري على الآيفون، ونسخة APK تجريبية.',
  alternates: { canonical: '/install' },
};

const APK = 'https://github.com/drahmedalnhrawy142-cloud/salli-ala-nabi/releases/download/latest-apk/salli-ala-nabi.apk';

function Steps({ items }: { items: string[] }) {
  return (
    <ol className="in-steps">
      {items.map((t, i) => (
        <li key={i}>{t}</li>
      ))}
    </ol>
  );
}

export default function Install() {
  return (
    <main dir="rtl" className="in">
      <header className="in-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-512.png" alt="أيقونة التطبيق" width={96} height={96} />
        <h1>ثبّت التطبيق على شاشتك</h1>
        <p className="in-free">مجّانًا · بلا إعلانات</p>
        <p className="in-lead">
          التطبيق بيشتغل من المتصفح مباشرةً، وينفع يتحط على الشاشة الرئيسية زي أي تطبيق — من غير متجر تطبيقات.
        </p>
      </header>

      <section className="in-card">
        <h2>أندرويد — من متصفح كروم</h2>
        <Steps
          items={[
            'افتح الموقع في متصفح كروم.',
            'اضغط قائمة ⋮ في أعلى اليمين.',
            'اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».',
            'اضغط «تثبيت».',
          ]}
        />
      </section>

      <section className="in-card">
        <h2>آيفون — من سفاري</h2>
        <Steps
          items={[
            'افتح الموقع في متصفح سفاري.',
            'اضغط زرّ المشاركة (المربّع الذي فيه سهم لأعلى).',
            'اختر «إضافة إلى الشاشة الرئيسية».',
            'اضغط «إضافة».',
          ]}
        />
        <p className="in-note">
          لو مش لاقي «إضافة إلى الشاشة الرئيسية»، يبقى غالبًا فاتح الصفحة جوّه متصفح فيسبوك — افتحها في سفاري الأول.
        </p>
      </section>

      <section className="in-card in-apk">
        <h2>نسخة أندرويد (APK) — نسخة تجريبية غير موقّعة</h2>
        <ul className="in-list">
          <li>نسخة تجريبية غير موقّعة، ومش منشورة على Google Play.</li>
          <li>أندرويد ممكن يرفض التثبيت لو عندك نسخة أقدم متثبتة بمفتاح توقيع مختلف — لازم تشيل القديمة الأول.</li>
          <li>خد نسخة احتياطية من جوّه التطبيق قبل التثبيت.</li>
          <li>الأذان وتنبيهات المواقيت ما اتجربوش على جهاز أندرويد حقيقي.</li>
        </ul>
        <a className="in-btn" href={APK} rel="noopener">
          نزّل ملف APK
        </a>
        <h3>خطوات التثبيت</h3>
        <Steps
          items={[
            'نزّل الملف من الزرّ اللي فوق.',
            'افتحه من الإشعارات أو من مجلد «التنزيلات».',
            'لو ظهرت رسالة «التثبيت من مصادر غير معروفة»، اضغط «الإعدادات» واسمح للمتصفح اللي نزّلت منه.',
            'ارجع للشاشة اللي قبلها واضغط «تثبيت».',
            'لو ظهر تحذير Play Protect، اختر «تثبيت على أي حال».',
          ]}
        />
      </section>

      <p className="in-foot">
        <a href="/">افتح التطبيق</a>
      </p>

      <style>{`
        body { background: #0b0806; }
        .in { max-width: 680px; margin: 0 auto; padding: 28px 18px 64px; color: #fff1c4; font-family: var(--font-kufi), sans-serif; line-height: 1.95; }
        .in-head { text-align: center; padding: 8px 0 22px; }
        .in-head img { border-radius: 22px; box-shadow: 0 10px 30px #0008; }
        .in h1 { font-family: var(--font-ruqaa), serif; font-size: clamp(24px, 6vw, 34px); color: #e3c98b; margin: 14px 0 6px; }
        .in-free { margin: 0; font-size: 14px; color: #cfc4a8; letter-spacing: .3px; }
        .in-lead { margin: 12px auto 0; max-width: 560px; font-size: 14.5px; color: #b9b09a; }
        .in-card { background: rgba(255,241,196,.04); border: 1px solid rgba(227,201,139,.22); border-radius: 18px; padding: 18px 18px 16px; margin: 0 0 16px; }
        .in-card h2 { font-family: var(--font-ruqaa), serif; font-size: 19px; color: #e3c98b; margin: 0 0 10px; }
        .in-card h3 { font-size: 15px; color: #e3c98b; margin: 18px 0 6px; }
        .in-steps { margin: 0; padding-inline-start: 0; list-style: none; counter-reset: st; font-size: 14.5px; color: #efe6cf; }
        .in-steps li { margin: 8px 0; counter-increment: st; padding-inline-start: 30px; position: relative; }
        .in-steps li::before { content: counter(st); position: absolute; inset-inline-start: 0; top: 2px; width: 21px; height: 21px; border-radius: 50%; background: rgba(227,201,139,.16); border: 1px solid rgba(227,201,139,.45); color: #e3c98b; font-size: 12px; line-height: 21px; text-align: center; }
        .in-note { margin: 12px 0 0; font-size: 13px; color: #cfc4a8; background: rgba(255,200,120,.08); border-inline-start: 3px solid #e3c98b; border-radius: 8px; padding: 8px 12px; }
        .in-list { margin: 0; padding-inline-start: 0; list-style: none; font-size: 14px; color: #e6dcc4; }
        .in-list li { margin: 7px 0; padding-inline-start: 18px; position: relative; }
        .in-list li::before { content: '•'; position: absolute; inset-inline-start: 2px; color: #e3c98b; }
        .in-btn { display: block; text-align: center; margin: 16px 0 6px; padding: 13px 18px; border-radius: 14px; background: #e3c98b; color: #2a1e0c; font-weight: 700; text-decoration: none; font-size: 15.5px; }
        .in-btn:active { transform: translateY(1px); }
        .in-foot { text-align: center; margin-top: 22px; font-size: 14px; }
        .in-foot a { color: #e3c98b; }
      `}</style>
    </main>
  );
}

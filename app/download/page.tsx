import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'حمّل التطبيق | صلّي على النبي ﷺ' };

const APK = 'https://github.com/drahmedalnhrawy142-cloud/salli-ala-nabi/releases/download/latest-apk/salli-ala-nabi.apk';

const STEPS = [
  'اضغط «حمّل التطبيق» وانتظر انتهاء التنزيل.',
  'افتح الملف من إشعار التنزيل أو من تطبيق «الملفات».',
  'لو ظهرت رسالة «التثبيت من مصدر غير معروف» اضغط «الإعدادات» وفعّل «السماح من هذا المصدر» للمتصفح الذي نزّلت منه، ثم ارجع واضغط «تثبيت».',
  'افتح التطبيق. التحديثات القادمة تُثبَّت فوق النسخة الحالية ولا تفقد بياناتك.',
];

export default function Download() {
  return (
    <main dir="rtl" className="dl">
      <h1>صلّي على النبي ﷺ</h1>
      <p className="dl-sub">تطبيق أندرويد مجاني بلا إعلانات</p>
      <a className="dl-btn" href={APK} download>
        حمّل التطبيق (APK)
      </a>
      <p className="dl-note">نسخة تجريبية للأندرويد. للأندرويد الحديث. لا يعمل التثبيت على آيفون، ويمكنك استخدام الموقع نفسه.</p>
      <h2>طريقة التثبيت</h2>
      <ol>
        {STEPS.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <p className="dl-foot">
        <a href="/">فتح الموقع</a> · <a href="/privacy">سياسة الخصوصية</a>
      </p>
      <style>{`
        body { background: #0b0806; }
        .dl { max-width: 560px; margin: 0 auto; padding: 36px 18px 60px; text-align: center; color: #fff1c4; font-family: var(--font-kufi), sans-serif; line-height: 2; }
        .dl h1 { font-family: var(--font-ruqaa), serif; color: #f3d77a; font-size: 34px; margin: 0; text-shadow: 0 2px 6px rgba(0,0,0,.8); }
        .dl-sub { margin: 4px 0 22px; color: rgba(255,241,196,.75); }
        .dl-btn { display: inline-block; padding: 14px 34px; border-radius: 18px; border: 2px solid #d9ae3c; background: linear-gradient(180deg, #4a0e1e, #240610); color: #f3d77a; font-family: var(--font-ruqaa), serif; font-size: 22px; font-weight: 700; text-decoration: none; box-shadow: inset 0 0 0 3px #240610, inset 0 0 0 4px rgba(232,194,90,.45), 0 6px 14px rgba(0,0,0,.6); }
        .dl-note { font-size: 13px; color: rgba(255,241,196,.6); margin: 14px 0 26px; }
        .dl h2 { font-family: var(--font-ruqaa), serif; color: #e8c25a; font-size: 22px; }
        .dl ol { text-align: right; padding-right: 22px; }
        .dl li { margin: 8px 0; }
        .dl-foot { margin-top: 28px; font-size: 14px; }
        .dl a { color: #f3d77a; }
      `}</style>
    </main>
  );
}

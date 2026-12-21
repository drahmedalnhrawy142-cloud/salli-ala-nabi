import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'حمّل التطبيق',
  description:
    'حمّل تطبيق «صلّي على النبي ﷺ» للأندرويد: مجاني بلا إعلانات، عدّاد للصلاة على النبي، مصحف وتلاوات، أذكار، ومواقيت الصلاة — مع خطوات التثبيت.',
  alternates: { canonical: '/download' },
};

// رابط واحد ثابت: بيتحدّث تلقائيًا مع كل تحديث للموقع (GitHub Actions بيبني ويرفع آخر نسخة)
const APK = 'https://github.com/drahmedalnhrawy142-cloud/salli-ala-nabi/releases/download/latest-apk/salli-ala-nabi.apk';
const APK_CERT = '52:78:9C:D1:31:F3:13:67:F8:BC:84:F3:4F:68:EF:FE:6B:07:B7:11:48:67:18:F9:A4:80:29:65:2F:57:E7:13';

const STEPS = [
  'اضغط «حمّل التطبيق» وانتظر انتهاء التنزيل.',
  'افتح الملف من إشعار التنزيل أو من تطبيق «الملفات».',
  'لو ظهرت رسالة «التثبيت من مصدر غير معروف» اضغط «الإعدادات» وفعّل «السماح من هذا المصدر» للمتصفح الذي نزّلت منه، ثم ارجع واضغط «تثبيت».',
  'افتح التطبيق.',
];

export default function Download() {
  return (
    <main dir="rtl" className="dl">
      <h1>صلّي على النبي ﷺ</h1>
      <p className="dl-sub">تطبيق أندرويد مجاني بلا إعلانات</p>
      <a className="dl-btn" href={APK} download>
        حمّل التطبيق (APK)
      </a>
      <p className="dl-meta">
        نسخة تجريبية غير موقّعة للنشر على جوجل بلاي · الرابط ده بيتحدّث تلقائيًا بآخر نسخة مع كل تحديث للموقع
      </p>
      <p className="dl-warn">
        النسخة دي متوقّعة بمفتاح توقيع ثابت بقى، والنسخ اللي جاية من نفس خط البناء هتتسطّب فوقها من غير
        ما تفقد بياناتك. النسخ اللي اتبنت قبل النهاردة كانت بمفتاح مختلف، فأندرويد ممكن يرفض تثبيت النسخة
        دي فوقها. بياناتك (عداداتك وأورادك وإعداداتك) محفوظة على جهازك، فخد نسخة احتياطية من قسم
        «نسخة احتياطية» جوه التطبيق قبل أي تغيير، وابعتلنا لو احتجت مساعدة.
      </p>
      <p className="dl-warn">
        تنبيه الأذان ومواقيت الصلاة في النسخة دي اتبنوا، لكن ما اتجربوش على جهاز أندرويد حقيقي لحد الآن.
        جرّبهم وشوف، وابعتلنا اللي بيحصل.
      </p>
      <h2>الجديد في النسخة دي (الإصدار ٠٫٢٫٠)</h2>
      <ul className="dl-new">
        <li>محادثات الإنجليزية بقت ١٢٣ مشهد و١٤٧٦ جملة، كلها بصوت مسجّل بشري وتعمل بدون نت.</li>
        <li>الروسي والإسباني والألماني: ١٠٢ مشهد لكل لغة، بأسماء المتكلمين فوق السطور وبالصوت المسجّل.</li>
        <li>«تلاوات مختارة»: مقطع جديد للشيخ محمود محمد رمضان (آل عمران ٤٤–٤٥)، وملاحظات المقاطع بقت المدة والمنصة.</li>
        <li>ركن الصلاة: مواقيت لموقعك أو مدينتك، وأذان بخمسة أصوات مؤذنين، وتنبيه عند دخول الوقت.</li>
      </ul>
      <p className="dl-sha">بصمة شهادة التوقيع (SHA-256): <code>{APK_CERT}</code></p>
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
        .dl-warn { font-size: 12.5px; line-height: 1.9; color: rgba(255,214,150,.9); background: rgba(255,201,58,.08); border: 1px solid rgba(232,194,90,.3); border-radius: 12px; padding: 10px 12px; margin: 10px 0 0; text-align: right; }
        .dl-meta { font-size: 13px; color: rgba(255,241,196,.75); margin: 12px 0 0; }
        .dl-new { text-align: right; padding-right: 22px; margin: 6px 0 10px; }
        .dl-new li { margin: 6px 0; }
        .dl-sha { font-size: 11px; color: rgba(255,241,196,.45); word-break: break-all; }
        .dl-sha code { font-size: 10.5px; }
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

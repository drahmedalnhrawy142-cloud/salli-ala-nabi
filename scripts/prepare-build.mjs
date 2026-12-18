// نسخة أندرويد تُبنى static export ولا تقبل مسارات خادم، فنحذف app/api قبل بنائها.
// بناء الموقع (Vercel) لا يمسّ شيئًا.
import { rmSync } from 'node:fs';

if (process.env.BUILD_TARGET === 'mobile') {
  rmSync('app/api', { recursive: true, force: true });
  // ملف الـAPK المرفوع للتحميل ما يتحزمش جوه التطبيق نفسه
  rmSync('public/apk', { recursive: true, force: true });
  console.log('mobile build: removed app/api and public/apk');
}

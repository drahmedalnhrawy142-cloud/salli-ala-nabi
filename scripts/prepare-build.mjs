// نسخة أندرويد تُبنى static export ولا تقبل مسارات خادم، فنحذف app/api قبل بنائها.
// بناء الموقع (Vercel) لا يمسّ شيئًا.
import { rmSync, readFileSync, writeFileSync } from 'node:fs';

if (process.env.BUILD_TARGET === 'mobile') {
  rmSync('app/api', { recursive: true, force: true });
  // ملف الـAPK المرفوع للتحميل ما يتحزمش جوه التطبيق نفسه
  rmSync('public/apk', { recursive: true, force: true });
  console.log('mobile build: removed app/api and public/apk');
}

// رقم كاش خدمة العمل يتغيّر مع كل بناء: بدونه الجهاز اللي فتح التطبيق قبل التحديث
// يفضل يشوف ملفات البيانات القديمة من الكاش مهما نشرنا.
// رقم الالتزام على Vercel، وإلا وقت البناء نفسه.
const version = (
  process.env.VERCEL_GIT_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  Date.now().toString(36)
).slice(0, 12);
const swPath = 'public/sw.js';
const sw = readFileSync(swPath, 'utf8');
const stamped = sw.replace(/const V = '[^']*';/, `const V = 'sn-${version}';`);
if (stamped === sw) {
  console.warn('sw version: pattern not found, left unchanged');
} else {
  writeFileSync(swPath, stamped);
  console.log('sw version: sn-' + version);
}

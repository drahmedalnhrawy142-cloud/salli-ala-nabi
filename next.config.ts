import type { NextConfig } from 'next';

// البناء العادي (Vercel) لا يتغير. وضع التطبيق يُفعَّل فقط
// عند تشغيل البناء بالمتغير BUILD_TARGET=mobile.
const isMobileBuild = process.env.BUILD_TARGET === 'mobile';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // مسار الخادم /api/azhar موجود في بناء الموقع فقط: نسخة أندرويد تُبنى static export
  // ولا تقبل مسارات خادم، فتُستثنى بإضافة الامتداد 'api.ts' هنا فقط.
  pageExtensions: isMobileBuild ? ['tsx', 'ts'] : ['tsx', 'ts', 'api.ts'],
  ...(isMobileBuild
    ? {
        output: 'export' as const,
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : {}),
};

export default nextConfig;

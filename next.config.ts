import type { NextConfig } from 'next';

// البناء العادي (Vercel) لا يتغير. وضع التطبيق يُفعَّل فقط
// عند تشغيل البناء بالمتغير BUILD_TARGET=mobile.
const isMobileBuild = process.env.BUILD_TARGET === 'mobile';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(isMobileBuild
    ? {
        output: 'export' as const,
        images: { unoptimized: true },
        trailingSlash: true,
      }
    : {
        // تطبيق الأندرويد بيحمّل ملفات الصوت من الموقع، فمحتاجة CORS
        async headers() {
          return [
            { source: '/english/audio/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] },
            { source: '/lang/:l/audio/:path*', headers: [{ key: 'Access-Control-Allow-Origin', value: '*' }] },
          ];
        },
      }),
};

export default nextConfig;

import type { Metadata, Viewport } from 'next';
import './globals.css';
import { FONT_CLASSES } from './fonts';
import { PwaSetup } from '@/components/PwaSetup';

const SITE = 'https://salli-ala-nabi.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: 'صلي على النبي ﷺ | عدّاد الصلاة على النبي والقرآن والأذكار والمواقيت',
    template: '%s | صلي على النبي ﷺ',
  },
  description:
    'صلي على النبي ﷺ: موقع وتطبيق مجاني بلا إعلانات للصلاة على النبي محمد ﷺ بعدّاد، مع المصحف والتلاوات والأذكار ومواقيت الصلاة والأذان والتقويم الهجري والمكتبة الإسلامية.',
  keywords: [
    'صلي على النبي', 'صل على النبي', 'الصلاة على النبي', 'صلى الله عليه وسلم', 'عداد الصلاة على النبي',
    'القرآن الكريم', 'مواقيت الصلاة', 'الأذان', 'أذكار الصباح والمساء', 'التقويم الهجري', 'مكتبة إسلامية',
  ],
  applicationName: 'صلي على النبي ﷺ',
  alternates: { canonical: '/' },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    url: SITE,
    siteName: 'صلي على النبي ﷺ',
    locale: 'ar_EG',
    title: 'صلي على النبي ﷺ',
    description: 'عدّاد الصلاة على النبي ﷺ والقرآن والأذكار ومواقيت الصلاة، مجانًا وبلا إعلانات.',
    images: [{ url: '/icons/icon-512.png', width: 512, height: 512 }],
  },
  twitter: { card: 'summary', title: 'صلي على النبي ﷺ', description: 'عدّاد الصلاة على النبي ﷺ والقرآن والأذكار ومواقيت الصلاة.' },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'صلي على النبي ﷺ',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#090817',
};

// يطبّق الخط المختار قبل أول رسم للصفحة (لتفادي وميض الخط الافتراضي)
const FONT_BOOT = `try{var m={amiri:1,naskh:1,schehe:1,cairo:1,tajawal:1,almarai:1,plex:1,notokufi:1,messiri:1},r=document.documentElement.style,b=localStorage.getItem('ui_font_body')||'amiri',h=localStorage.getItem('ui_font_head')||'amiri';if(b&&m[b])r.setProperty('--font-ruqaa','var(--f-'+b+')');if(h&&m[h])r.setProperty('--font-kufi','var(--f-'+h+')')}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ar" dir="rtl" className={FONT_CLASSES} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: FONT_BOOT }} />
      </head>
      <body>
        {children}
        <PwaSetup />
      </body>
    </html>
  );
}

import type { Metadata } from 'next';

// صفحة داخلية لتطبيق أندرويد (آية عند فتح الهاتف) — محتواها بيتحمّل بالجافاسكريبت، فمش مفروض تتأرشف.
export const metadata: Metadata = {
  title: 'آية عند فتح الهاتف',
  robots: { index: false, follow: false },
};

export default function AyahCardLayout({ children }: { children: React.ReactNode }) {
  return children;
}

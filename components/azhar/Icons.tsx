'use client';

/**
 * أيقونات الرواق كـ SVG مضمّن بدل الإيموجي.
 * السبب: الإيموجي بيتوقف على فونت الجهاز، وبيفتح مربع فاضي على أجهزة كتير
 * (خصوصًا أندرويد القديم)، وده مش مقبول لصفحات بيقراها طلبة.
 * كل أيقونة بترسم بـ currentColor، فبتاخد لون النص اللي حواليها.
 */

type Name =
  | 'notebook'
  | 'book'
  | 'books'
  | 'file'
  | 'check'
  | 'box'
  | 'download'
  | 'pen'
  | 'calendar'
  | 'flame'
  | 'sparkle'
  | 'star'
  | 'kids'
  | 'sprout'
  | 'cap';

const P: Record<Name, React.ReactNode> = {
  notebook: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="M9 3v18" />
      <path d="M12 8h4M12 12h4M12 16h2" />
    </>
  ),
  book: (
    <>
      <path d="M12 6c-2-1.5-4.5-2-7-2v13c2.5 0 5 .5 7 2 2-1.5 4.5-2 7-2V4c-2.5 0-5 .5-7 2z" />
      <path d="M12 6v13" />
    </>
  ),
  books: (
    <>
      <rect x="3" y="6" width="5" height="14" rx="1.5" />
      <rect x="10" y="4" width="5" height="16" rx="1.5" />
      <path d="M17 7.5l3.2.9-2.6 11.6-2.6-.6" />
    </>
  ),
  file: (
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h4" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.4l2.6 2.6L16 9.6" />
    </>
  ),
  box: <rect x="4" y="4" width="16" height="16" rx="3" />,
  download: (
    <>
      <path d="M12 4v10" />
      <path d="M8 11l4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  pen: (
    <>
      <path d="M4 20l4-1 10-10-3-3L5 16l-1 4z" />
      <path d="M14 6l3 3" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="16" height="14" rx="2" />
      <path d="M8 3v4M16 3v4M4 11h16" />
    </>
  ),
  flame: (
    <path d="M12 3c3 4 5 6 5 9a5 5 0 0 1-10 0c0-2 1-3.5 2.5-5 .3 1.2 1 2 2 2.5C12 7.5 12 5 12 3z" />
  ),
  sparkle: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />,
  star: <path d="M12 4l2.4 5 5.6.7-4.1 3.9 1 5.4-4.9-2.7-4.9 2.7 1-5.4L4 9.7 9.6 9z" />,
  kids: (
    <>
      <circle cx="12" cy="13" r="6" />
      <circle cx="7" cy="6" r="2" />
      <circle cx="17" cy="6" r="2" />
      <circle cx="10" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="14" cy="12" r="0.9" fill="currentColor" stroke="none" />
      <path d="M10.5 15.5c.9.7 2.1.7 3 0" />
    </>
  ),
  sprout: (
    <>
      <path d="M12 21v-8" />
      <path d="M12 13c-4 0-6-2-6-5 4 0 6 2 6 5z" />
      <path d="M12 13c4 0 6-2 6-5-4 0-6 2-6 5z" />
    </>
  ),
  cap: (
    <>
      <path d="M3 9l9-4 9 4-9 4-9-4z" />
      <path d="M7 11v4c0 1.5 2.2 3 5 3s5-1.5 5-3v-4" />
    </>
  ),
};

export function Ic({ n, size = '1em', style }: { n: Name; size?: number | string; style?: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'inline-block', verticalAlign: '-0.15em', flex: 'none', ...style }}
    >
      {P[n]}
    </svg>
  );
}

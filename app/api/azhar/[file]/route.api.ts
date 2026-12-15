import { BOOK_SOURCES } from '@/components/azhar/bookSources';

/**
 * مسار جلب كتب الصفوف: يقرأ الكتاب من بوابة الأزهر على الخادم ويعيده من نطاق
 * التطبيق نفسه، فلا يخرج الطالب إلى موقع آخر ولا يحتاج المتصفح إلى CORS من عندهم.
 * يمرّر Range في الاتجاهين، فيقلّب القارئ صفحات الكتاب واحدة واحدة بدل تنزيله كله.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function cors(h: Headers) {
  h.set('access-control-allow-origin', '*');
  h.set('access-control-allow-methods', 'GET, HEAD, OPTIONS');
  h.set('access-control-allow-headers', 'Range');
  h.set('access-control-expose-headers', 'Content-Length, Content-Range, Accept-Ranges, ETag');
  return h;
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: cors(new Headers()) });
}

async function proxy(req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const key = decodeURIComponent(file || '');
  const src = BOOK_SOURCES[key];
  if (!src) {
    return new Response('هذا الكتاب غير متاح داخل التطبيق.', {
      status: 404,
      headers: cors(new Headers({ 'content-type': 'text/plain; charset=utf-8' })),
    });
  }

  const reqHeaders: Record<string, string> = { 'user-agent': UA };
  const range = req.headers.get('range');
  if (range) reqHeaders.range = range;

  let up: Response;
  try {
    up = await fetch(src, { headers: reqHeaders, cache: 'no-store', redirect: 'follow' });
  } catch {
    return new Response('تعذّر الوصول إلى الكتاب الآن. أعد المحاولة بعد قليل.', {
      status: 502,
      headers: cors(new Headers({ 'content-type': 'text/plain; charset=utf-8' })),
    });
  }

  if (!up.ok && up.status !== 206) {
    return new Response('الكتاب غير متاح من مصدره الآن. أعد المحاولة بعد قليل.', {
      status: 502,
      headers: cors(new Headers({ 'content-type': 'text/plain; charset=utf-8' })),
    });
  }

  const out = new Headers();
  out.set('content-type', up.headers.get('content-type') || 'application/pdf');
  const cl = up.headers.get('content-length');
  if (cl) out.set('content-length', cl);
  const cr = up.headers.get('content-range');
  if (cr) out.set('content-range', cr);
  const etag = up.headers.get('etag');
  if (etag) out.set('etag', etag);
  out.set('accept-ranges', 'bytes');
  out.set('cache-control', 'public, max-age=3600, s-maxage=86400');
  cors(out);

  return new Response(req.method === 'HEAD' ? null : up.body, { status: up.status, headers: out });
}

export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }) {
  return proxy(req, ctx);
}

export async function HEAD(req: Request, ctx: { params: Promise<{ file: string }> }) {
  return proxy(req, ctx);
}

export const dynamic = 'force-static';

export function GET() {
  return new Response('3cf2a7f868a429e124179f5f0ab3eb24\n', {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=0, must-revalidate',
    },
  });
}

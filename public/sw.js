/* خدمة عمل بسيطة للنسخة المثبّتة على الشاشة الرئيسية (PWA): تسرّع الفتح وتتيح ما فُتح سابقًا بلا نت. */
const V = 'sn-my8n42qi';
const STATIC = /^\/(_next\/static|fonts|images|icons)\//;
const DATA = /^\/(quran|library|fiqh|hadith|sahih|sira|tafsir|ulum|adhkar|saadi|lugha|gharib|arkan|audio|english)\/|^\/(qudsi|tuhfa)\.json$/;

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(V)
      .then((c) => c.add('/').catch(() => {}))
      // نسخّر صفحات الكراسة والفهرس وقت التثبيت عشان تشتغل أوفلاين من أول مرة
      .then(() =>
        fetch('/riwaq/index.json')
          .then((r) => (r.ok ? r.json() : null))
          .then((d) => {
            if (!d || !d.books) return;
            const urls = ['/riwaq/index.json'];
            for (const b of d.books) for (const u of b.units || []) for (const p of u.pages || []) urls.push('/riwaq/' + p.f);
            return Promise.all(urls.map((x) => c.add(x).catch(() => {})));
          })
          .catch(() => {}),
      )
      .then(() => self.skipWaiting()),
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(
    // نحذف كاش القشرة القديم فقط، ونترك كاش الصوت (salli-audio) حتى لا تُفقد التلاوات المحمّلة للاستماع بلا نت
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== V && !k.startsWith('salli-')).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});
self.addEventListener('fetch', (e) => {
  const r = e.request;
  if (r.method !== 'GET' || r.headers.has('range')) return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  // كراسات الرواق: صفحات HTML مستقلة — تتخزّن وتُقدَّم من الكاش (بتشتغل أوفلاين حتى لو اتفتحت في تاب جديد)
  if (u.pathname.startsWith('/riwaq/')) {
    e.respondWith(
      caches.open(V).then((c) =>
        c.match(r).then((m) => {
          const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m);
          return m || net;
        }),
      ),
    );
    return;
  }
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).then((res) => {
        if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put('/', cp)); }
        return res;
      }).catch(() => caches.match('/').then((m) => m || Response.error())),
    );
    return;
  }
  if (STATIC.test(u.pathname)) {
    e.respondWith(caches.match(r).then((m) => m || fetch(r).then((res) => { if (res.ok) { const cp = res.clone(); caches.open(V).then((c) => c.put(r, cp)); } return res; })));
    return;
  }
  // فهرس الصوت بيتغيّر مع كل دفعة تسجيلات، ولو اتخزّن هنا بيقدم يوم كامل — نسيبه للشبكة، والتطبيق بيخزّنه بنفسه للاستخدام بدون نت
  if (u.pathname === '/english/audio.json') return;
  if (DATA.test(u.pathname)) {
    e.respondWith(
      caches.open(V).then((c) =>
        c.match(r).then((m) => {
          const net = fetch(r).then((res) => { if (res.ok) c.put(r, res.clone()); return res; }).catch(() => m);
          return m || net;
        }),
      ),
    );
  }
});

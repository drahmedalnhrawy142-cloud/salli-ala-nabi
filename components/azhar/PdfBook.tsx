'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * قارئ كتب الصفوف داخل التطبيق: يفتح ملف الكتاب نفسه (PDF) ويقلّب صفحاته هنا،
 * بلا فتح تبويب خارجي ولا موقع آخر. زر «حفظ على الجهاز» ينزّل الملف مرة واحدة
 * ويحفظه في ذاكرة التطبيق فيفتح بعدها بلا إنترنت.
 */
const CACHE = 'az-books-v1';

/**
 * طابور رسم: صفحات الكتب المصوّرة ثقيلة، ورسم عشر صفحات معًا يُجمّد الشاشة.
 * نرسم صفحة واحدة في كل مرة، فتبقى الصفحة الظاهرة سريعة والبقية تنتظر دورها.
 */
let drawing = 0;
const waiting: (() => void)[] = [];
function takeTurn(): Promise<void> {
  return new Promise((resolve) => {
    const start = () => {
      drawing += 1;
      resolve();
    };
    if (drawing < 1) start();
    else waiting.push(start);
  });
}
function endTurn() {
  drawing = Math.max(0, drawing - 1);
  const next = waiting.shift();
  if (next) next();
}

type Props = { src: string; title: string; onBack: () => void; backLabel?: string };

type PdfJsModule = {
  GlobalWorkerOptions: { workerSrc: string };
  PDFDataRangeTransport: new (length: number, initialData: Uint8Array) => PdfRangeTransport;
  getDocument: (o: {
    url?: string;
    data?: ArrayBuffer;
    range?: PdfRangeTransport;
    rangeChunkSize?: number;
    disableAutoFetch?: boolean;
    cMapUrl?: string;
    cMapPacked?: boolean;
    standardFontDataUrl?: string;
    disableFontFace?: boolean;
  }) => { promise: Promise<unknown>; onProgress?: (p: { loaded: number; total: number }) => void };
};

/** ناقل النطاقات: يجعل القارئ يطلب من الكتاب صفحاته وحدها بدل تنزيله كله. */
type PdfRangeTransport = {
  requestDataRange: (begin: number, end: number) => void;
  onDataRange: (begin: number, chunk: Uint8Array) => void;
};

type PdfDoc = { numPages: number; getPage: (n: number) => Promise<PdfPage> };
type PdfPage = { getViewport: (o: { scale: number }) => { width: number; height: number }; render: (o: { canvasContext: CanvasRenderingContext2D; viewport: unknown }) => { promise: Promise<void>; cancel: () => void } };

export function PdfBook({ src, title, onBack, backLabel = '← رجوع' }: Props) {
  const [doc, setDoc] = useState<PdfDoc | null>(null);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [progress, setProgress] = useState(0);
  const [width, setWidth] = useState(0);
  const [page, setPage] = useState(1);
  const [nonce, setNonce] = useState(0);
  const hostRef = useRef<HTMLDivElement>(null);
  // مرجع ثابت لآخر صفحة ظهرت: بدونه يتجدّد مراقب كل صفحة مع كل إعادة رسم،
  // فتدخل الصفحات في حلقة «ظهرت ← غيّر الصفحة ← أعد الرسم» تتجمّد معها الشاشة.
  const seen = useCallback((i: number) => {
    setPage((prev) => (prev === i + 1 ? prev : i + 1));
  }, []);

  // عرض الصفحة يتبع عرض الشاشة
  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const set = () => setWidth(Math.min(el.clientWidth, 820));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // تحميل الملف: من ذاكرة الجهاز إن كان محفوظًا، وإلا من الشبكة
  useEffect(() => {
    let alive = true;
    setErr('');
    setDoc(null);
    setPage(1);
    (async () => {
      try {
        // pdf.js يُحمَّل وقت التشغيل من ملفات ثابتة داخل التطبيق، بلا اعتماد على حزمة npm
        const load = new Function('u', 'return import(u)') as (u: string) => Promise<PdfJsModule>;
        const pdfjs = await load('/pdfjs/pdf.min.js');
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.js';
        let data: ArrayBuffer | undefined;
        if (typeof caches !== 'undefined') {
          const cache = await caches.open(CACHE);
          const hit = await cache.match(src);
          if (hit) {
            data = await hit.arrayBuffer();
            if (alive) setSaved(true);
          }
        }
        // خرائط الحروف والخطوط القياسية تُقدَّم من داخل التطبيق: بدونها يظهر العربي
        // غير موصول ومقلوبًا في ملفات PDF التي تعتمد على خطوطها المدمجة.
        const opts = {
          cMapUrl: '/pdfjs/cmaps/',
          cMapPacked: true,
          standardFontDataUrl: '/pdfjs/standard_fonts/',
          rangeChunkSize: 262144,
          // بعض كتب الأزهر خطوطها مدمجة ولا تُحمَّل كـ FontFace في المتصفح، فيظهر العربي
          // مقطّعًا. الرسم بمسارات الخط المدمج نفسه يعطي الشكل الصحيح دائمًا.
          disableFontFace: true,
        };
        // الكتب المصوّرة الكبيرة (مئات الميجابايت) لا تنفع معها خطوة «نزّل الملف كله ثم اقرأه»:
        // نعرف حجم الكتاب من طلب بايت واحد، ثم نعطي القارئ ناقل نطاقات يطلب به ما يحتاجه فقط.
        let range: PdfRangeTransport | undefined;
        let total = 0;
        if (!data) {
          try {
            const probe = await fetch(src, { headers: { Range: 'bytes=0-0' } });
            const cr = probe.headers.get('content-range') || '';
            const m = /\/(\d+)\s*$/.exec(cr);
            total = m ? Number(m[1]) : 0;
            if (probe.status !== 206 || !total) total = 0;
          } catch {
            total = 0;
          }
          if (total > 0) {
            const head = Math.min(total, 524288);
            const first = await fetch(src, { headers: { Range: `bytes=0-${head - 1}` } });
            const initial = new Uint8Array(await first.arrayBuffer());
            const t = new pdfjs.PDFDataRangeTransport(total, initial);
            const rz: string[] = ((window as unknown as { __rz?: string[] }).__rz ||= []);
            t.requestDataRange = (begin: number, end: number) => {
              rz.push('ask ' + begin + '-' + end);
              fetch(src, { headers: { Range: `bytes=${begin}-${end - 1}` } })
                .then((r) => {
                  if (!r.ok) throw new Error('range ' + begin + '-' + end + ' -> ' + r.status);
                  return r.arrayBuffer();
                })
                .then((buf) => {
                  if (buf.byteLength !== end - begin) console.error('azhar range short', begin, end, buf.byteLength);
                  rz.push('got ' + begin + ' len ' + buf.byteLength);
                  t.onDataRange(begin, new Uint8Array(buf));
                })
                .catch((e) => console.error('azhar range failed', e));
            };
            range = t;
          }
        }
        const task = data
          ? pdfjs.getDocument({ data, ...opts })
          : range
            ? pdfjs.getDocument({ range, disableAutoFetch: true, ...opts })
            : pdfjs.getDocument({ url: src, ...opts });
        task.onProgress = (p: { loaded: number; total: number }) => {
          if (alive && p.total) setProgress(Math.round((p.loaded / p.total) * 100));
        };
        const d = (await task.promise) as unknown as PdfDoc;
        if (alive) setDoc(d);
      } catch (e) {
        if (alive) setErr('تعذّر فتح الكتاب الآن. تحقّق من الاتصال ثم أعد المحاولة.');
      }
    })();
    return () => {
      alive = false;
    };
  }, [src, nonce]);

  const save = useCallback(async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      const res = await fetch(src);
      if (!res.ok) throw new Error(String(res.status));
      const cache = await caches.open(CACHE);
      await cache.put(src, res.clone());
      setSaved(true);
    } catch {
      setErr('تعذّر حفظ الكتاب على الجهاز. الكتاب يفتح مع الاتصال فقط.');
    } finally {
      setSaving(false);
    }
  }, [saved, saving, src]);

  const pages = doc ? doc.numPages : 0;

  return (
    <div className="pdfb">
      <PdfBookStyles />
      <div className="pdfb-top">
        <button type="button" className="pdfb-back" onClick={onBack}>
          {backLabel}
        </button>
        <b className="pdfb-title">{title}</b>
      </div>
      <div className="pdfb-bar">
        {pages > 0 && (
          <span className="pdfb-count">
            صفحة {page} من {pages}
          </span>
        )}
        {!saved ? (
          <button type="button" className="pdfb-save" onClick={save} disabled={saving}>
            {saving ? 'جاري الحفظ…' : 'حفظ على الجهاز'}
          </button>
        ) : (
          <span className="pdfb-saved">محفوظ على جهازك ✓</span>
        )}
        {!doc && !err && <span className="pdfb-load">جاري التحميل… {progress}%</span>}
      </div>
      {err && (
        <div className="pdfb-errbox">
          <p className="pdfb-err">{err}</p>
          <button type="button" className="pdfb-retry" onClick={() => { setErr(''); setProgress(0); setNonce((n) => n + 1); }}>
            أعد المحاولة
          </button>
        </div>
      )}
      {!doc && !err && (
        <p className="pdfb-wait">
          جاري تحميل صفحات الكتاب… قد يستغرق أول صفحة ثانية أو ثانيتين على الشبكة البطيئة.
        </p>
      )}
      <div className="pdfb-pages" ref={hostRef}>
        {doc &&
          width > 0 &&
          Array.from({ length: pages }, (_, i) => (
            <PdfPageView key={i} doc={doc} n={i + 1} width={width} index={i} onSeen={seen} />
          ))}
      </div>
    </div>
  );
}

function PdfPageView({
  doc,
  n,
  width,
  index,
  onSeen,
}: {
  doc: PdfDoc;
  n: number;
  width: number;
  index: number;
  onSeen: (i: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ratio, setRatio] = useState(1.414);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            onSeen(index);
          } else {
            // صفحة خرجت من الشاشة: لا نضيّع دورها في الطابور على رسم لا يراه أحد
            setShown(false);
          }
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [onSeen, index]);

  useEffect(() => {
    if (!shown) return;
    let cancelled = false;
    let render: { promise: Promise<void>; cancel: () => void } | null = null;
    (async () => {
      await takeTurn();
      if (cancelled) {
        endTurn();
        return;
      }
      const p = await doc.getPage(n);
      const base = p.getViewport({ scale: 1 });
      if (cancelled) {
        endTurn();
        return;
      }
      setRatio(base.height / base.width);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = p.getViewport({ scale: (width / base.width) * dpr });
      const c = canvas.current;
      if (!c) {
        endTurn();
        return;
      }
      c.width = Math.floor(vp.width);
      c.height = Math.floor(vp.height);
      c.style.width = '100%';
      c.style.height = 'auto';
      const ctx = c.getContext('2d');
      if (!ctx) {
        endTurn();
        return;
      }
      render = p.render({ canvasContext: ctx, viewport: vp });
      try {
        await render.promise;
      } finally {
        endTurn();
      }
    })().catch((e) => {
      console.error('azhar page render', n, e);
      endTurn();
    });
    return () => {
      cancelled = true;
      render?.cancel();
    };
  }, [doc, n, shown, width]);

  return (
    <div className="pdfb-page" ref={box} style={{ aspectRatio: shown ? undefined : `1 / ${ratio}` }}>
      <canvas ref={canvas} />
    </div>
  );
}

export function PdfBookStyles() {
  return (
    <style>{`
      .pdfb { display: flex; flex-direction: column; gap: 8px; }
      .pdfb-top { display: flex; align-items: center; gap: 10px; }
      .pdfb-back { background: none; border: 0; color: #f1d77a; font: inherit; cursor: pointer; padding: 4px 2px; }
      .pdfb-title { flex: 1; font-size: 14px; line-height: 1.5; }
      .pdfb-bar { display: flex; align-items: center; gap: 10px; font-size: 12.5px; opacity: .9; flex-wrap: wrap; }
      .pdfb-count { opacity: .8; }
      .pdfb-save { background: #1d3a2a; color: #d8f0e0; border: 1px solid #2f5c44; border-radius: 8px; padding: 5px 10px; font: inherit; font-size: 12.5px; cursor: pointer; }
      .pdfb-save:disabled { opacity: .6; }
      .pdfb-saved { color: #8fd6a8; }
      .pdfb-load { opacity: .7; }
      .pdfb-err { color: #ffb4a8; font-size: 13px; }
      .pdfb-errbox { display: grid; gap: 8px; justify-items: start; }
      .pdfb-retry { background: rgba(232,194,90,.14); border: 1px solid rgba(232,194,90,.45); color: #f1d77a; border-radius: 10px; padding: 7px 12px; font: inherit; font-size: 13px; cursor: pointer; }
      .pdfb-wait { font-size: 12.5px; opacity: .75; line-height: 1.8; }
      .pdfb-pages { display: flex; flex-direction: column; gap: 10px; }
      .pdfb-page { width: 100%; background: #fff; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 6px rgba(0,0,0,.35); }
      .pdfb-page canvas { display: block; width: 100%; height: auto; }
    `}</style>
  );
}

'use client';

import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent as RMouseEvent, type ReactNode, type TouchEvent as RTouchEvent } from 'react';
import { createPortal } from 'react-dom';
import { AyahPlayer } from './AyahPlayer';
import { fsActive, fsEnter, fsExit, fsSupported } from '@/components/fullscreen';
import { noteMushafPage } from '@/components/autoTrack';
import { BASMALA, RIWAYAT, loadRiwaya, loadAudioMap, loadAsbab, type AsbabData, loadQiraat, loadTajweed, loadTafsir, loadSaadi, loadGharib, loadGharibIndex, type TJ, lsGet, lsSet, pageAyas, toAr, type QData, type QV } from './data';
import { VerseShare } from './VerseShare';
import { QuranSearch } from './QuranSearch';
import { WordCard } from './WordCard';
import { TajweedMotion } from './TajweedMotion';

type Theme = 'night' | 'paper';

// رمز الحكم -> [مجموعة اللون، الاسم]
const TJ_INFO: Record<string, [string, string]> = {
  ghunnah: ['g', 'غنّة'],
  ikhfa: ['k', 'إخفاء'],
  ikhfa_shafawi: ['k', 'إخفاء شفوي'],
  idghaam_ghunnah: ['i', 'إدغام بغنّة'],
  idghaam_shafawi: ['i', 'إدغام شفوي'],
  idghaam_mutajanisayn: ['i', 'إدغام متجانسين'],
  idghaam_mutaqaribayn: ['i', 'إدغام متقاربين'],
  idghaam_no_ghunnah: ['n', 'إدغام بلا غنّة'],
  iqlab: ['q', 'إقلاب'],
  qalqalah: ['l', 'قلقلة'],
  madd_2: ['m2', 'مدّ طبيعي (حركتان)'],
  madd_246: ['m4', 'مدّ عارض للسكون / لين (٢ أو ٤ أو ٦)'],
  madd_muttasil: ['m5', 'مدّ متصل (٤–٥ حركات)'],
  madd_munfasil: ['m5', 'مدّ منفصل (٤–٥ حركات)'],
  madd_6: ['m6', 'مدّ لازم (٦ حركات)'],
  hamzat_wasl: ['s', 'همزة وصل'],
  lam_shamsiyyah: ['s', 'لام شمسية'],
  silent: ['s', 'حرف لا يُنطق'],
};
// خطوط المصحف المتاحة (كلها مضمَّنة في التطبيق فتعمل بلا نت)
const MFONTS: { id: string; name: string; css: string }[] = [
  { id: 'hafs', name: 'العثماني — مجمع الملك فهد (الأصلي)', css: "'KFGQPC Hafs', 'Aref Ruqaa', serif" },
  { id: 'naskh', name: 'عثمان طه نسخ — مجمع الملك فهد', css: "'KFGQPC Naskh', 'KFGQPC Hafs', serif" },
  { id: 'amiriq', name: 'أميري قرآن', css: "var(--f-amiriq), 'Amiri Quran', 'KFGQPC Hafs', serif" },
  { id: 'schehe', name: 'شهرزاد الجديد', css: "var(--f-schehe), 'Scheherazade New', 'KFGQPC Hafs', serif" },
];
const TJ_LEGEND: [string, string][] = [
  ['g', 'غنّة'], ['k', 'إخفاء'], ['i', 'إدغام بغنّة'], ['n', 'إدغام بلا غنّة'], ['q', 'إقلاب'], ['l', 'قلقلة'],
  ['m2', 'مدّ طبيعي'], ['m4', 'مدّ عارض/لين'], ['m5', 'مدّ متصل/منفصل'], ['m6', 'مدّ لازم'], ['s', 'لا يُنطق'],
];

export function MushafReader({
  data: hdata,
  page,
  setPage,
  focus,
  setFocus,
  marks,
  toggleMark,
  onSection,
}: {
  data: QData;
  page: number;
  setPage: (p: number) => void;
  focus: number | null;
  setFocus?: (i: number | null) => void;
  marks: number[];
  toggleMark: (i: number) => void;
  /** فتح قسم آخر من ركن القرآن (الفهرس/علاماتي…) من داخل القارئ */
  onSection?: (id: string) => void;
}) {
  useEffect(() => { noteMushafPage(page); }, [page]);
  const [rw, setRw] = useState<string>(() => String(lsGet('quran_riwaya', 'hafs')));
  const [rdata, setRdata] = useState<{ id: string; d: QData } | null>(null);
  const [rerr, setRerr] = useState(false);
  const [fs, setFs] = useState<number>(() => lsGet('quran_fs', 25));
  const [theme, setTheme] = useState<Theme>(() => lsGet<Theme>('quran_theme', 'paper'));
  const [sel, setSel] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [shareIdx, setShareIdx] = useState<number | null>(null);
  const [showQ, setShowQ] = useState<boolean>(() => lsGet('quran_showq', true));
  const [qv, setQv] = useState<QV[]>([]);
  const [qSel, setQSel] = useState<number | null>(null);
  const [showT, setShowT] = useState<boolean>(() => lsGet('quran_showt', false));
  const [tj, setTj] = useState<TJ | null>(null);
  const [tjName, setTjName] = useState('');
  const [tafOpen, setTafOpen] = useState(false);
  const [asb, setAsb] = useState<AsbabData | null>(null);
  const [asbOpen, setAsbOpen] = useState(false);
  const [ghIdx, setGhIdx] = useState<Record<string, number[]> | null>(null);
  const [ghOpen, setGhOpen] = useState(false);
  const [gh, setGh] = useState<string[] | null>(null);
  useEffect(() => {
    let live = true;
    loadGharibIndex().then((d) => live && setGhIdx(d)).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    if (sel == null || asb) return;
    let live = true;
    loadAsbab().then((d) => live && setAsb(d)).catch(() => {});
    return () => {
      live = false;
    };
  }, [sel, asb]);
  useEffect(() => {
    if (sel == null) return;
    setTab('taf');
    setTafOpen(true);
    setGhOpen(false);
    setAsbOpen(false);
  }, [sel]);
  const [mfont, setMfont] = useState<string>(() => String(lsGet('quran_mfont', 'hafs')));
  const [fontsOpen, setFontsOpen] = useState(false);
  const [tgrp, setTgrp] = useState<'nav' | 'view' | 'read'>(() => (lsGet<string>('mr.tgrp', 'nav') as 'nav' | 'view' | 'read'));
  const [playIdx, setPlayIdx] = useState<number | null>(null);
  const [taf, setTaf] = useState<string | null>(null);
  const [tafSrc, setTafSrc] = useState<'mu' | 'sa'>(() => lsGet<'mu' | 'sa'>('mr.tafsrc', 'mu'));
  const [tafRange, setTafRange] = useState<[number, number] | null>(null);
  const [jump, setJump] = useState('');
  const [srch, setSrch] = useState(false);
  const [tmo, setTmo] = useState(false);
  const [auto, setAuto] = useState(false);
  const [autoSec, setAutoSec] = useState<number>(() => Number(lsGet('mr.autosec', 25)) || 25);
  const [scrub, setScrub] = useState<number | null>(null);
  // القراءة تبدأ دائمًا على ملء الشاشة: لا نقرأ قيمة قديمة محفوظة من نسخة سابقة
  const [fit, setFit] = useState<boolean>(true);
  const [bar, setBar] = useState(false);
  // تلميح يظهر مرة واحدة فقط عند أول فتح للمصحف
  const [hint, setHint] = useState<boolean>(() => !lsGet<boolean>('mr.hint', false));
  const hTouch = useRef(0);
  // تكبير/تصغير داخل ملء الشاشة: نكبّر الخط المحسوب للصفحة نفسها
  const [zScale, setZScale] = useState<number>(() => Number(lsGet('quran_zscale', 1)) || 1);
  // سحب نافذة الآية للأسفل لإغلاقها
  const [sheetDy, setSheetDy] = useState(0);
  const sheetDrag = useRef(0);
  // إزاحة الصفحة لأعلى حتى تبقى الآية المختارة ظاهرة فوق النافذة
  const [shift, setShift] = useState(0);
  // التفسير يبدأ مفتوحًا؛ وبقية الأقسام تابات تبدّل المتن في مكانه
  const [tab, setTab] = useState<'taf' | 'gh' | 'asb' | 'tj' | 'q' | 'wd'>('taf');
  const [wSel, setWSel] = useState<number | null>(null);
  const swiped = useRef(0);
  // القراءة تملأ الشاشة: نعلّم الصفحة أن المصحف مفتوح حتى يخفي رأس التبويب الكبير
  useEffect(() => {
    document.body.dataset.mr = '1';
    return () => {
      delete document.body.dataset.mr;
    };
  }, []);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const footRef = useRef<HTMLDivElement | null>(null);
  // نص الرواية المختارة (حفص هو الأساس، وبقية الروايات تُحمَّل عند الاختيار وتُخزَّن للاستخدام بلا نت)
  const data: QData = rw === 'hafs' || rdata?.id !== rw ? hdata : rdata.d;
  const isH = data === hdata;
  const rinfo = RIWAYAT.find((r) => r.id === rw) || RIWAYAT[0];
  useEffect(() => {
    setRerr(false);
    let live = true;
    if (rw !== 'hafs')
      loadRiwaya(rw)
        .then((d) => live && setRdata({ id: rw, d }))
        .catch(() => live && setRerr(true));
    return () => {
      live = false;
    };
  }, [rw]);
  const [amap, setAmap] = useState<{ id: string; m: Record<string, [number, number]> } | null>(null);
  useEffect(() => {
    if (rw === 'hafs' || playIdx == null || amap?.id === rw) return;
    let live = true;
    loadAudioMap(rw).then((m) => live && setAmap({ id: rw, m })).catch(() => live && setPlayIdx(null));
    return () => {
      live = false;
    };
  }, [rw, playIdx]); // eslint-disable-line react-hooks/exhaustive-deps
  const touch = useRef<{ x: number; y: number } | null>(null);
  const focusRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!showQ || qv.length) return;
    let live = true;
    loadQiraat()
      .then((d) => live && setQv(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [showQ, qv.length]);

  useEffect(() => {
    if (!showT || tj) return;
    let live = true;
    loadTajweed()
      .then((d) => live && setTj(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [showT, tj]);

  useEffect(() => {
    setTaf(null);
    if (!tafOpen || sel == null) return;
    const a = data.ayas[sel];
    let live = true;
    setTafRange(null);
    const fail = () => live && setTaf('تعذّر تحميل التفسير. تأكد من الاتصال وأعد المحاولة.');
    if (tafSrc === 'sa') {
      loadSaadi(a[0])
        .then((d) => {
          if (!live) return;
          const g = d.find((x) => a[1] >= x[0] && a[1] <= x[1]);
          setTaf(g ? g[2] : 'لا يوجد تفسير لهذه الآية في المصدر.');
          setTafRange(g && g[0] !== g[1] ? [g[0], g[1]] : null);
        })
        .catch(fail);
    } else {
      loadTafsir(a[0])
        .then((d) => live && setTaf(d[a[1] - 1] || 'لا يوجد تفسير لهذه الآية في المصدر.'))
        .catch(fail);
    }
    return () => {
      live = false;
    };
  }, [tafOpen, sel, data, tafSrc]);

  useEffect(() => {
    setGh(null);
    if (!ghOpen || sel == null) return;
    const a = hdata.ayas[sel];
    let live = true;
    loadGharib(a[0])
      .then((d) => live && setGh(d[String(a[1])] || []))
      .catch(() => live && setGh([]));
    return () => {
      live = false;
    };
  }, [ghOpen, sel, hdata]);

  // آية -> مواضع الاختلاف
  const qmap = useMemo(() => {
    const m = new Map<number, number[]>();
    qv.forEach((e, k) => {
      const l = m.get(e.a);
      if (l) l.push(k);
      else m.set(e.a, [k]);
    });
    return m;
  }, [qv]);

  const idxs = useMemo(() => pageAyas(data, page), [data, page]);
  const juz = idxs.length ? data.ayas[idxs[0]][3] : 1;

  // تسخين هادئ: نحمّل تفسير سور هذه الصفحة والتي بعدها وقت الفراغ حتى تفتح الآية فورًا بلا انتظار
  useEffect(() => {
    const ric: (f: () => void) => number = (window as any).requestIdleCallback ? (f) => (window as any).requestIdleCallback(f, { timeout: 2500 }) : (f) => window.setTimeout(f, 600);
    const cic = (id: number) => ((window as any).cancelIdleCallback ? (window as any).cancelIdleCallback(id) : clearTimeout(id));
    const h = ric(() => {
      try {
        const s = new Set<number>();
        if (idxs.length) {
          s.add(data.ayas[idxs[0]][0]);
          s.add(data.ayas[idxs[idxs.length - 1]][0]);
        }
        const nx = pageAyas(data, page + 1);
        if (nx.length) s.add(data.ayas[nx[0]][0]);
        s.forEach((n) => {
          if (n < 1 || n > 114) return;
          (tafSrc === 'sa' ? loadSaadi(n) : loadTafsir(n)).catch(() => {});
        });
      } catch {}
    });
    return () => cic(h);
  }, [page, tafSrc, data, idxs]);

  useEffect(() => {
    setSel(null);
    if (focus != null) {
      const t = setTimeout(() => {
        focusRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }, 120);
      return () => clearTimeout(t);
    }
    if (!fit) {
      try {
        window.scrollTo({ top: 0 });
      } catch {}
    }
  }, [page, focus, fit]);

  // وضع ملء الشاشة: أكبر خط تتسع له الصفحة كاملةً بلا تمرير، ثم تُوزَّع المسافات بين الأسطر لتملأ الارتفاع
  useLayoutEffect(() => {
    const el = textRef.current;
    const pg = pageRef.current;
    if (!fit || !el || !pg) return;
    const prevOv = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const run = () => {
      const cs = getComputedStyle(pg);
      const avail = pg.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - (headRef.current?.offsetHeight ?? 0) - (footRef.current?.offsetHeight ?? 0) - 10;
      el.style.lineHeight = '2.05';
      let lo = 12;
      let hi = 46;
      for (let k = 0; k < 9; k++) {
        const mid = (lo + hi) / 2;
        el.style.fontSize = `${mid}px`;
        if (el.scrollHeight <= avail) lo = mid;
        else hi = mid;
      }
      let fs = Math.floor(lo * zScale);
      el.style.fontSize = `${fs}px`;
      el.style.overflowY = zScale > 1.001 ? 'auto' : 'hidden';
      el.style.maxHeight = `${avail}px`;
      if (zScale <= 1.001) {
        el.style.lineHeight = '2.05';
        while (el.scrollHeight > avail + 1 && fs > 11) {
          fs -= 1;
          el.style.fontSize = `${fs}px`;
        }
      }
      const h = el.scrollHeight;
      if (h > 0) {
        const lh = Math.min(2.9, Math.max(1.6, (2.05 * avail) / h));
        el.style.lineHeight = String(lh);
        if (el.scrollHeight > avail) el.style.lineHeight = '2.05';
      }
    };
    run();
    try {
      document.fonts?.ready.then(run);
    } catch {}
    window.addEventListener('resize', run);
    return () => {
      window.removeEventListener('resize', run);
      document.body.style.overflow = prevOv;
      el.style.fontSize = '';
      el.style.lineHeight = '';
      el.style.overflowY = '';
      el.style.maxHeight = '';
    };
  }, [fit, page, rw, data, rdata, mfont, showT, showQ, zScale]);
  // شريط الأدوات يظهر بلمسة ويختفي وحده بعد سبع ثوانٍ أو بلمسة أخرى
  useEffect(() => {
    if (!fit || !bar) return;
    const t = setTimeout(() => setBar(false), 7000);
    return () => clearTimeout(t);
  }, [fit, bar, page, scrub]);

  useLayoutEffect(() => {
    if (sel == null || !fit) {
      setShift(0);
      return;
    }
    const el = document.querySelector('.qa-sel') as HTMLElement | null;
    const sheet = document.querySelector('.mr-sheet') as HTMLElement | null;
    if (!el || !sheet) return;
    const measure = () => {
      const need = Math.ceil(el.getBoundingClientRect().bottom + 14 - sheet.getBoundingClientRect().top);
      setShift((prev) => (need > 0 ? Math.min(prev + need, 300) : 0));
    };
    measure();
    // النافذة تتحرك لأعلى عند ظهورها، فنعيد القياس بعد استقرارها
    const t = setTimeout(measure, 280);
    return () => clearTimeout(t);
  }, [sel, fit]);

  function toggleFit() {
    const n = !fit;
    setFit(n);
    lsSet('quran_fit', n);
    // في المتصفح: نخفي شريطه أيضًا (بلمسة المستخدم هذه). في التطبيق يتولاه MainActivity.
    try {
      if (n && fsSupported() && !fsActive()) fsEnter();
      else if (!n && fsActive()) fsExit();
    } catch {}
  }

  function changeFs(d: number) {
    if (fit) {
      const s = Math.min(1.6, Math.max(0.85, Math.round((zScale + d * 0.08) * 100) / 100));
      setZScale(s);
      lsSet('quran_zscale', s);
      return;
    }
    const n = Math.max(18, Math.min(42, fs + d));
    setFs(n);
    lsSet('quran_fs', n);
  }
  function changeTheme() {
    const n: Theme = theme === 'night' ? 'paper' : 'night';
    setTheme(n);
    lsSet('quran_theme', n);
  }
  function go(p: number) {
    if (p < 1 || p > 604) return;
    setPage(p);
  }
  function pickTab(t: 'taf' | 'gh' | 'asb' | 'tj' | 'q' | 'wd') {
    setTab(t);
    setTafOpen(t === 'taf');
    setGhOpen(t === 'gh');
    setAsbOpen(t === 'asb');
  }

  function say(m: string) {
    setToast(m);
    setTimeout(() => setToast(''), 1600);
  }

  function onTap(e: RMouseEvent<HTMLDivElement>) {
    if (Date.now() - swiped.current < 450) return; // لمسة نتيجة السحب ليست نقرة
    const el = (e.target as HTMLElement).closest('[data-i]') as HTMLElement | null;
    if (!el) {
      setSel(null);
      setBar((b) => !b);
      if (hint) {
        setHint(false);
        lsSet('mr.hint', true);
      }
      return;
    }
    const i = Number(el.dataset.i);
    const te = (e.target as HTMLElement).closest('[data-tj]') as HTMLElement | null;
    setBar(false);
    setTjName(te ? te.dataset.tj || '' : '');
    const qe = (e.target as HTMLElement).closest('[data-q]') as HTMLElement | null;
    setQSel(qe ? Number(qe.dataset.q) : null);
    const we = isH ? ((e.target as HTMLElement).closest('[data-w]') as HTMLElement | null) : null;
    if (we) {
      // المس كلمة: تفتح بطاقة الكلمة (معنى / إعراب / تصريف)، ولمس كلمة تانية في نفس الآية ما يقفلش اللوحة
      setWSel(Number(we.dataset.w));
      pickTab('wd');
      setSel(i);
      return;
    }
    if (tab === 'wd' && sel === i) setWSel(null);
    setSel((cur) => (cur === i && !qe ? null : i));
  }

  function onTouchStart(e: RTouchEvent) {
    const t = e.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  }
  function onTouchEnd(e: RTouchEvent) {
    const s = touch.current;
    touch.current = null;
    if (!s) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - s.x;
    const dy = t.clientY - s.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) {
      // المصحف يُقلّب من اليسار لليمين: السحب لليمين = الصفحة التالية
      swiped.current = Date.now();
      go(dx > 0 ? page + 1 : page - 1);
    }
  }

  async function copyAya(i: number) {
    const a = data.ayas[i];
    const s = data.suras[a[0] - 1];
    const txt = `﴿${a[4]}﴾ [${s.name}: ${toAr(a[1])}]`;
    try {
      await navigator.clipboard.writeText(txt);
      say('تم نسخ الآية');
    } catch {
      say('تعذّر النسخ');
    }
  }

  // هل آية الفاتحة الأولى في هذه الرواية هي البسملة؟ (حفص وشعبة نعم، وغيرهما تُعدّ البسملة غير آية)
  const hasBas = data.ayas[0][4].replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').startsWith('بسم');
  const rows: ReactNode[] = [];
  for (const i of idxs) {
    const a = data.ayas[i];
    if (a[1] === 1) {
      const s = data.suras[a[0] - 1];
      rows.push(
        <div className="q-sura" key={`h${i}`}>
          <span>سورة {s.name}</span>
        </div>
      );
      if (a[0] !== 9 && (a[0] !== 1 || !hasBas)) {
        rows.push(
          <div className="q-basmala" key={`b${i}`}>
            {BASMALA}
          </div>
        );
      }
    }
    const words = a[4].split(' ');
    const qs = isH && showQ ? qmap.get(i) : undefined;
    rows.push(
      <span
        key={i}
        data-i={i}
        ref={isH && focus === i ? focusRef : undefined}
        className={`qa${sel === i ? ' qa-sel' : ''}${playIdx === i ? ' qa-play' : ''}${isH && focus === i ? ' qa-focus' : ''}${isH && marks.includes(i) ? ' qa-mark' : ''}`}
      >
        {(() => {
          const marks2 = isH && showT && tj ? tj.a[i] || [] : [];
          let off = 0;
          return words.map((w, k) => {
            const wb = off;
            off += w.length + 1;
            const k2 = qs?.find((q) => k >= qv[q].f && k < qv[q].t);
            let inner: ReactNode = w;
            if (marks2.length) {
              const parts: ReactNode[] = [];
              let pos = 0;
              for (let m = 0; m < marks2.length; m += 3) {
                const b = Math.max(marks2[m + 1], wb) - wb;
                const e = Math.min(marks2[m + 2], wb + w.length) - wb;
                if (e <= b || b < pos) continue;
                const info = TJ_INFO[tj!.rules[marks2[m]]];
                if (!info) continue;
                if (b > pos) parts.push(w.slice(pos, b));
                parts.push(
                  <span key={m} className={`tj tj-${info[0]}`} data-tj={info[1]}>
                    {w.slice(b, e)}
                  </span>
                );
                pos = e;
              }
              if (parts.length) {
                if (pos < w.length) parts.push(w.slice(pos));
                inner = parts;
              }
            }
            return (
              <Fragment key={k}>
                {k2 != null ? (
                  <span className={`qw qw-q${sel === i && wSel === k ? ' qw-sel' : ''}`} data-q={k2} data-w={k}>
                    {inner}
                  </span>
                ) : (
                  <span className={`qw${sel === i && wSel === k && tab === 'wd' ? ' qw-sel' : ''}`} data-w={k}>{inner}</span>
                )}{' '}
              </Fragment>
            );
          });
        })()}
        <span className="qa-n" data-l={String(a[1]).length}>{toAr(a[1])}</span>{' '}
      </span>
    );
  }

  const suraNames = Array.from(new Set(idxs.map((i) => data.ayas[i][0])))
    .map((n) => data.suras[n - 1].name)
    .join(' • ');

  // تمرير تلقائي: ينتقل للصفحة التالية كل بضع ثوانٍ، ويتوقف عند آخر صفحة
  useEffect(() => {
    if (!auto) return;
    const t = setInterval(() => {
      if (page >= 604) setAuto(false);
      else go(page + 1);
    }, autoSec * 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, autoSec, page]);
  const pageSura = useMemo(() => {
    const m: string[] = [];
    for (let p = 1; p <= 604; p++) {
      const a = data.ayas[data.pageIndex[p]];
      m[p] = a ? `${a[0]}. سورة ${data.suras[a[0] - 1].name}` : '';
    }
    return m;
  }, [data]);

  const toolsPanel = (
    <>
      <div className="mr-tools">
        <div className="mr-where" aria-live="polite">
          {suraNames} · الجزء {toAr(juz)} · صفحة {toAr(page)} من ٦٠٤
        </div>
        <div className="mr-nav">
          <button type="button" className="mr-btn" onClick={() => go(page - 1)} disabled={page <= 1} aria-label="الصفحة السابقة">
            ›
          </button>
          <form
            className="mr-jump"
            onSubmit={(e) => {
              e.preventDefault();
              const n = Number(jump.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))));
              if (n >= 1 && n <= 604) go(n);
              setJump('');
            }}
          >
            <input
              inputMode="numeric"
              value={jump}
              onChange={(e) => setJump(e.target.value)}
              placeholder={`صفحة ${toAr(page)} من ٦٠٤`}
              aria-label="اذهب إلى صفحة"
            />
          </form>
          <button type="button" className="mr-btn" onClick={() => go(page + 1)} disabled={page >= 604} aria-label="الصفحة التالية">
            ‹
          </button>
          <button type="button" className="mr-btn mr-fitb" onClick={toggleFit} aria-label="ملء الشاشة بالصفحة">
            {fit ? 'عادي' : 'ملء الشاشة'}
          </button>
        </div>
        <div className="mr-scrub">
          {scrub != null && (
            <div className="mr-bub" style={{ right: `${((scrub - 1) / 603) * 100}%` }}>
              {pageSura[scrub]}
              <small>ص {toAr(scrub)}</small>
            </div>
          )}
          <input
            type="range"
            min={1}
            max={604}
            value={scrub ?? page}
            dir="rtl"
            aria-label="التنقل السريع بين الصفحات"
            onChange={(e) => setScrub(Number(e.target.value))}
            onPointerUp={() => {
              if (scrub != null) go(scrub);
              setScrub(null);
            }}
            onTouchEnd={() => {
              if (scrub != null) go(scrub);
              setScrub(null);
            }}
          />
        </div>
        {auto && (
          <label className="mr-autosp">
            كل {toAr(autoSec)} ثانية
            <input
              type="range"
              min={5}
              max={90}
              step={5}
              value={autoSec}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAutoSec(v);
                lsSet('mr.autosec', v);
              }}
            />
          </label>
        )}
        <div className="mr-gtabs" role="tablist" aria-label="أقسام الأدوات">
          {([['nav', '🧭 تنقّل'], ['view', '🎨 العرض'], ['read', '📖 القراءة']] as const).map(([id, t]) => (
            <button key={id} type="button" role="tab" aria-selected={tgrp === id} className={tgrp === id ? 'on' : ''} onClick={() => { setTgrp(id); lsSet('mr.tgrp', id); }}>
              {t}
            </button>
          ))}
        </div>
        <div className="mr-grp" hidden={tgrp !== 'nav'}>
          <div className="mr-acts">
          <button type="button" className="mr-act" onClick={() => setSrch(true)} aria-label="ابحث عن آية">
            <b>🔎</b>
            <small>بحث</small>
          </button>
          {onSection && (
            <button type="button" className="mr-act" onClick={() => { if (fit) toggleFit(); onSection('index'); }} aria-label="فهرس السور والأجزاء">
              <b>🗂️</b>
              <small>الفهرس</small>
            </button>
          )}
          {onSection && (
            <button type="button" className="mr-act" onClick={() => { if (fit) toggleFit(); onSection('marks'); }} aria-label="علاماتي">
              <b>🔖</b>
              <small>علاماتي{marks.length ? ` ${toAr(marks.length)}` : ''}</small>
            </button>
          )}
          </div>
        </div>
        <div className="mr-grp" hidden={tgrp !== 'view'}>
          <div className="mr-acts">
          <button type="button" className="mr-act" onClick={() => changeFs(-1)} aria-label="تصغير الخط">
            <b>أ−</b>
            <small>تصغير</small>
          </button>
          <button type="button" className="mr-act" onClick={() => changeFs(1)} aria-label="تكبير الخط">
            <b>أ+</b>
            <small>تكبير</small>
          </button>
          <button type="button" className="mr-act" onClick={changeTheme} aria-label="تغيير الخلفية">
            <b>{theme === 'night' ? '☀' : '☾'}</b>
            <small>الخلفية</small>
          </button>
          <button type="button" className={`mr-act${fontsOpen ? ' mr-on' : ''}`} onClick={() => setFontsOpen((o) => !o)} aria-label="الرواية وخط المصحف">
            <b>⚙</b>
            <small>الرواية</small>
          </button>
          </div>
        </div>
        <div className="mr-grp" hidden={tgrp !== 'read'}>
          <div className="mr-acts">
          <button type="button" className={`mr-act${auto ? ' mr-on' : ''}`} onClick={() => setAuto(!auto)} aria-label="تمرير تلقائي">
            <b>⏬</b>
            <small>{auto ? 'إيقاف' : 'تلقائي'}</small>
          </button>
          {isH && (
            <button type="button" className="mr-act" onClick={() => setTmo(true)} aria-label="تجويد متحرك">
              <b>🎬</b>
              <small>متحرك</small>
            </button>
          )}
          {isH && (
            <>
              <button
                type="button"
                className={`mr-act${showT ? ' mr-on' : ''}`}
                onClick={() => {
                  const n = !showT;
                  setShowT(n);
                  setTjName('');
                  lsSet('quran_showt', n);
                }}
                aria-label="تلوين أحكام التجويد"
              >
                <b>ت</b>
                <small>التجويد</small>
              </button>
              <button
                type="button"
                className={`mr-act${showQ ? ' mr-on' : ''}`}
                onClick={() => {
                  const n = !showQ;
                  setShowQ(n);
                  lsSet('quran_showq', n);
                }}
                aria-label="علامات اختلاف القراءات"
              >
                <b>ق</b>
                <small>القراءات</small>
              </button>
            </>
          )}
          </div>
        </div>
      </div>

      {fontsOpen && (
        <div className="mr-fonts">
          <div className="mr-rw">
            {RIWAYAT.map((r) => (
              <button
                key={r.id}
                type="button"
                className={rw === r.id ? 'on' : ''}
                onClick={() => {
                  setRw(r.id);
                  lsSet('quran_riwaya', r.id);
                  setSel(null);
                  setPlayIdx(null);
                  setTafOpen(false);
                }}
              >
                {r.name}
              </button>
            ))}
          </div>
          {rerr && <div className="mr-q-n">تعذّر تحميل هذه الرواية. تأكد من الاتصال وأعد المحاولة (تُحفظ بعدها على جهازك).</div>}
          {rw !== 'hafs' && !rerr && !rdata && <div className="mr-q-n">جارٍ تحميل الرواية…</div>}
          {rw === 'hafs' && MFONTS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={mfont === f.id ? 'on' : ''}
              onClick={() => {
                setMfont(f.id);
                lsSet('quran_mfont', f.id);
              }}
            >
              <span style={{ fontFamily: f.css }}>بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ</span>
              <small>{f.name}</small>
            </button>
          ))}
        </div>
      )}

      {showT && (
        <div className="mr-leg">
          {TJ_LEGEND.map(([c, n]) => (
            <span key={c}>
              <i className={`tj-${c}`} />
              {n}
            </span>
          ))}
        </div>
      )}
    </>
  );

  const ui = (
    <div className={`mr mr-${theme}`}>
      {!fit && toolsPanel}

      {(() => {
        const pageEl = (
          <>
      <div className={`mr-page${fit ? ' mr-fit' : ''}`} ref={pageRef} onClick={onTap} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        {fit && (
          <button
            type="button"
            className="mr-home"
            onClick={(e) => {
              e.stopPropagation();
              toggleFit();
            }}
            aria-label="الرجوع إلى التطبيق"
          >
            ⌂ التطبيق
          </button>
        )}
        <div className="mr-head" ref={headRef}>
          <span>{suraNames}</span>
          <span>الجزء {toAr(juz)}</span>
        </div>
        <div className="mr-text" ref={textRef} style={{ ...(fit ? (shift ? { transform: `translateY(-${shift}px)` } : {}) : { fontSize: `${fs}px` }), fontFamily: isH && rw === 'hafs' ? (MFONTS.find((f) => f.id === mfont) || MFONTS[0]).css : `'${rinfo.font}', serif` }}>
          {rows}
        </div>
        <div className="mr-foot" ref={footRef}>
          <span className="mr-pn">{toAr(page)}</span>
        </div>
      </div>
      {fit && !bar && (
        <>
          {hint && (
            <div className="mr-hint" role="status">
              كل الأدوات هنا: بحث وتكبير وتجويد وروايات — المس الصفحة أو اسحب المقبض من تحت
            </div>
          )}
          <button
            type="button"
            className="mr-handle"
            onClick={() => {
              setBar(true);
              setHint(false);
              lsSet('mr.hint', true);
            }}
            onTouchStart={(e) => {
              hTouch.current = e.touches[0].clientY;
            }}
            onTouchEnd={(e) => {
              if (hTouch.current - e.changedTouches[0].clientY > 8) setBar(true);
            }}
            aria-label="أدوات المصحف: بحث وتكبير وتجويد وروايات"
          >
            <i />
          </button>
        </>
      )}
      {fit && bar && (
        <div className="mr-panel" role="toolbar" aria-label="أدوات المصحف">
          {toolsPanel}
        </div>
      )}
          </>
        );
        // وضع الصفحة الكاملة يُرسم في جذر المستند ليعلو شريط التنقل السفلي مهما كان سياق التكديس
        return fit && typeof document !== 'undefined' ? createPortal(<div className={`mr-${theme}`}>{pageEl}</div>, document.body) : pageEl;
      })()}

      {sel != null && (
        <div
          className="mr-sheet"
          role="dialog"
          aria-label="خيارات الآية"
          style={sheetDy ? { transform: `translateY(${sheetDy}px)`, animation: 'none' } : undefined}
          onTouchStart={(e) => {
            sheetDrag.current = e.touches[0].clientY;
          }}
          onTouchMove={(e) => {
            const d = e.touches[0].clientY - sheetDrag.current;
            if (d > 0) setSheetDy(Math.min(d, 240));
          }}
          onTouchEnd={() => {
            if (sheetDy > 90) setSel(null);
            setSheetDy(0);
          }}
        >
          <div className="mr-sheet-grip" aria-hidden="true" />
          <div className="mr-sheet-head">
            <span className="mr-sheet-ref">
              {data.suras[data.ayas[sel][0] - 1].name} • آية {toAr(data.ayas[sel][1])}
            </span>
            <button type="button" className="mr-sheet-x" onClick={() => setSel(null)} aria-label="إغلاق">
              ✕
            </button>
          </div>
          <div className="mr-sheet-tabs" role="tablist" aria-label="أقسام الآية">
            {isH && (
              <button type="button" className={tab === 'wd' ? 'on' : ''} onClick={() => pickTab('wd')}>
                الكلمة
              </button>
            )}
            {isH && (
              <button type="button" className={tab === 'taf' ? 'on' : ''} onClick={() => pickTab('taf')}>
                التفسير
              </button>
            )}
            {isH && sel != null && ghIdx?.[String(data.ayas[sel][0])]?.includes(data.ayas[sel][1]) && (
              <button type="button" className={tab === 'gh' ? 'on' : ''} onClick={() => pickTab('gh')}>
                غريب
              </button>
            )}
            {isH && sel != null && asb?.a[`${data.ayas[sel][0]}:${data.ayas[sel][1]}`] && (
              <button type="button" className={tab === 'asb' ? 'on' : ''} onClick={() => pickTab('asb')}>
                سبب النزول
              </button>
            )}
            {showT && (
              <button type="button" className={tab === 'tj' ? 'on' : ''} onClick={() => pickTab('tj')}>
                التجويد
              </button>
            )}
            {qSel != null && qv[qSel] && (
              <button type="button" className={tab === 'q' ? 'on' : ''} onClick={() => pickTab('q')}>
                القراءات
              </button>
            )}
          </div>
          {tab === 'tj' && (
            <div className="mr-taf">
              <div className="mr-taf-t">حكم التجويد</div>
              <div className="mr-taf-b">{tjName || 'لا حكم تجويد مرتبط بهذه الكلمة. المس كلمة ملوّنة لمعرفة حكمها.'}</div>
            </div>
          )}
          {tab === 'q' && qSel != null && qv[qSel] && (
            <div className="mr-q">
              <div className="mr-q-t">اختلاف في قراءة هذه الكلمة</div>
              <div className="mr-q-r">
                <span>حفص عن عاصم</span>
                <b className="mr-q-h">{data.ayas[qv[qSel].a][4].split(' ').slice(qv[qSel].f, qv[qSel].t).join(' ')}</b>
              </div>
              <div className="mr-q-r">
                <span>شعبة عن عاصم</span>
                <b className="mr-q-s">{qv[qSel].v}</b>
              </div>
              <div className="mr-q-n">من نصوص مجمع الملك فهد الرسمية للروايتين.</div>
            </div>
          )}
          {isH && asbOpen && sel != null && asb && (
            <div className="mr-taf">
              <div className="mr-taf-t">ما ورد عن نزولها في الصحيحين</div>
              <div className="mr-taf-b">
                {(asb.a[`${data.ayas[sel][0]}:${data.ayas[sel][1]}`] || []).map((i) => (
                  <div key={i} style={{ marginBottom: 12 }}>
                    <div style={{ color: '#e8c25a', fontSize: 13 }}>{asb.h[i].b} — {asb.h[i].c} (حديث {toAr(Number(asb.h[i].n) || 0)})</div>
                    <div>{asb.h[i].t}</div>
                  </div>
                ))}
              </div>
              <div className="mr-q-n">أحاديث من البخاري ومسلم ذُكر فيها نزول الآية، رُبطت بها بمطابقة نص الآية. قد يكون المذكور سببًا أو وقتَ نزول، فاقرأ الحديث كاملًا.</div>
            </div>
          )}
          {isH && tab === 'wd' && sel != null && (
            <div className="mr-taf">
              <WordCard
                sura={data.ayas[sel][0]}
                ayah={data.ayas[sel][1]}
                words={data.ayas[sel][4].split(' ')}
                wi={wSel}
                onPick={(k) => setWSel(k)}
              />
            </div>
          )}
          {isH && ghOpen && (
            <div className="mr-taf">
              <div className="mr-taf-t">غريب القرآن</div>
              <div className="mr-taf-b">
                {gh == null ? 'جارٍ التحميل…' : gh.map((t, i) => (
                  <p key={i} style={{ margin: '0 0 8px' }}>{t}</p>
                ))}
              </div>
            </div>
          )}
          {isH && tafOpen && (
            <div className="mr-taf">
              <div className="mr-taf-t">
                <button type="button" className={tafSrc === 'mu' ? 'mr-on' : ''} onClick={() => { setTafSrc('mu'); lsSet('mr.tafsrc', 'mu'); }}>الميسّر</button>
                <button type="button" className={tafSrc === 'sa' ? 'mr-on' : ''} onClick={() => { setTafSrc('sa'); lsSet('mr.tafsrc', 'sa'); }}>السعدي</button>
              </div>
              {tafSrc === 'sa' && tafRange && (
                <div className="mr-q-n">تفسير مجموعة الآيات {toAr(tafRange[0])}–{toAr(tafRange[1])} معًا كما في الكتاب.</div>
              )}
              <div className="mr-taf-b">{taf ?? 'جارٍ التحميل…'}</div>
            </div>
          )}
          <div className="mr-sheet-btns">
            <button type="button" onClick={() => { setPlayIdx(sel); setSel(null); }}>
              ▶ استماع
            </button>
            <button type="button" onClick={() => copyAya(sel)}>
              نسخ
            </button>
            {isH && (
              <>
            <button
              type="button"
              onClick={() => {
                toggleMark(sel);
                say(marks.includes(sel) ? 'أُزيلت العلامة' : 'تمت إضافة علامة');
              }}
            >
              {marks.includes(sel) ? 'إزالة العلامة' : 'علامة 🔖'}
            </button>
            <button type="button" onClick={() => setShareIdx(sel)}>
              مشاركة 🎴
            </button>
              </>
            )}
            <button type="button" onClick={() => setSel(null)}>
              إغلاق
            </button>
          </div>
        </div>
      )}
      {playIdx != null && (rw === 'hafs' || amap?.id === rw) && (
        <AyahPlayer data={data} amap={rw === 'hafs' ? null : amap!.m} hsuras={hdata.suras} rwName={rw} idx={playIdx} setIdx={setPlayIdx} goPage={(p) => setPage(p)} onClose={() => setPlayIdx(null)} />
      )}
      {tmo && isH && (
        <TajweedMotion data={data} startIdx={sel ?? pageAyas(data, page)[0] ?? 0} onClose={() => setTmo(false)} />
      )}
      {srch && (
        <div className="mr-srch" role="dialog" aria-label="بحث في القرآن">
          <div className="mr-srch-in">
            <div className="mr-srch-top">
              <b>ابحث عن آية</b>
              <button type="button" onClick={() => setSrch(false)} aria-label="إغلاق">✕</button>
            </div>
            <QuranSearch
              data={hdata}
              onGo={(p, i) => {
                setPage(p);
                setFocus?.(i);
                setSrch(false);
              }}
            />
          </div>
        </div>
      )}
      {toast && <div className="mr-toast">{toast}</div>}
      {shareIdx != null && <VerseShare data={data} idx={shareIdx} onClose={() => setShareIdx(null)} />}

      <style>{`
        .mr { position: relative; }
        .mr-tools {
          display: flex; flex-direction: column; gap: 8px; margin: 0 0 12px; padding: 8px;
          position: sticky; top: 64px; z-index: 5;
          border-radius: 20px; background: linear-gradient(180deg, rgba(24,20,9,.97), rgba(12,10,5,.97));
          border: 1px solid rgba(232,194,90,.35); box-shadow: 0 6px 18px rgba(0,0,0,.45), inset 0 0 0 3px rgba(232,194,90,.05);
        }
        .mr-nav { display: grid; grid-template-columns: 52px 1fr 52px 52px; gap: 8px; align-items: center; }
        .mr-srch { position: fixed; inset: 0; z-index: 70; background: rgba(0,0,0,.86); overflow-y: auto; padding: 12px; }
        .mr-srch-in { max-width: 520px; margin: 0 auto; padding: 12px; border-radius: 20px; background: #14110a; border: 1px solid rgba(232,194,90,.45); }
        .mr-srch-top { display: flex; justify-content: space-between; align-items: center; color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 17px; margin-bottom: 10px; }
        .mr-srch-top button { width: 38px; height: 38px; border-radius: 50%; border: 1px solid rgba(232,194,90,.4); background: transparent; color: #f1d77a; }
        .mr-page.mr-fit {
          position: fixed; inset: 0; z-index: 60; margin: 0; border-radius: 0; box-shadow: none; overflow: hidden;
          display: flex; flex-direction: column; box-sizing: border-box;
          padding: calc(env(safe-area-inset-top, 0px) + 6px) 14px calc(env(safe-area-inset-bottom, 0px) + 30px);
        }
        .mr-page.mr-fit::before, .mr-page.mr-fit::after { display: none; }
        .mr-night .mr-page.mr-fit { background: #000; }
        .mr-fit .mr-head { padding-bottom: 4px; }
        .mr-fit .mr-foot { margin-top: auto; padding: 4px 0 0; }
        .mr-home { position: fixed; top: calc(6px + env(safe-area-inset-top, 0px)); left: 50%; transform: translateX(-50%); z-index: 60; padding: 5px 14px; border-radius: 999px; border: 1px solid rgba(232,194,90,.45); background: rgba(20,12,4,.72); color: rgba(247,223,160,.95); font-family: var(--font-kufi), sans-serif; font-size: 12.5px; -webkit-tap-highlight-color: transparent; backdrop-filter: blur(4px); }
        .mr-paper .mr-home { background: rgba(255,248,226,.85); color: #7a5814; border-color: rgba(160,122,34,.5); }
        .mr-handle {
          position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 5px); transform: translateX(-50%);
          z-index: 61; display: flex; align-items: center; justify-content: center;
          width: 58px; height: 20px; padding: 0; border-radius: 999px;
          border: 1px solid rgba(232,194,90,.32); background: rgba(232,194,90,.09);
          color: rgba(241,215,122,.75); cursor: pointer;
        }
        .mr-handle i {
          width: 9px; height: 9px; margin-top: 3px;
          border-left: 1.6px solid currentColor; border-top: 1.6px solid currentColor;
          transform: rotate(45deg); display: block;
        }
        .mr-paper .mr-handle { border-color: rgba(160,122,34,.4); background: rgba(160,122,34,.10); color: rgba(122,88,20,.8); }
        .mr-hint {
          position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 34px); transform: translateX(-50%);
          z-index: 61; max-width: min(88vw, 340px); padding: 9px 12px; border-radius: 14px;
          background: rgba(18,14,7,.93); border: 1px solid rgba(232,194,90,.45);
          color: #f7ebc1; font-family: var(--font-kufi), sans-serif; font-size: 12.5px; line-height: 1.6;
          text-align: center; box-shadow: 0 8px 20px rgba(0,0,0,.45); direction: rtl;
        }
        .mr-paper .mr-hint { background: rgba(248,238,214,.96); color: #5a3d12; border-color: rgba(160,122,34,.45); }
        .mr-panel {
          position: fixed; left: 0; right: 0; bottom: 0; z-index: 62;
          max-height: 66vh; overflow-y: auto; overscroll-behavior: contain;
          padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
          background: linear-gradient(180deg, rgba(24,18,9,.97), rgba(12,9,4,.99));
          border-top: 1px solid rgba(232,194,90,.5);
          box-shadow: 0 -10px 28px rgba(0,0,0,.55);
          animation: mr-panel-up .16s ease-out;
        }
        @keyframes mr-panel-up { from { transform: translateY(14px); opacity: 0; } to { transform: none; opacity: 1; } }
        .mr-panel .mr-tools { position: static; top: auto; margin: 0; padding: 0; }
        .mr-panel .mr-leg { margin: 8px 0 0; }
        body:has(.mr-fit) .mr-sheet { z-index: 65; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); }
        body:has(.mr-fit) .ap { z-index: 64; bottom: 10px; }
        .mr-scrub { position: relative; padding: 14px 4px 0; }
        .mr-scrub input { width: 100%; accent-color: #e8c25a; }
        .mr-bub { position: absolute; top: -34px; transform: translateX(50%); padding: 4px 10px; border-radius: 10px; background: #e8c25a; color: #1a1204; font-family: var(--font-kufi), sans-serif; font-size: 13px; white-space: nowrap; text-align: center; pointer-events: none; }
        .mr-bub small { display: block; font-size: 11px; opacity: .75; }
        .mr-autosp { display: flex; align-items: center; gap: 8px; color: #f7ebc1; font-family: var(--font-kufi), sans-serif; font-size: 12.5px; }
        .mr-autosp input { flex: 1; accent-color: #e8c25a; }
        .mr-where { font-family: var(--font-kufi), sans-serif; font-size: 12.5px; color: #f7ebc1; text-align: center; padding: 2px 4px 0; }
        .mr-gtabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; padding: 3px; border-radius: 14px; background: rgba(232,194,90,.08); border: 1px solid rgba(232,194,90,.22); }
        .mr-gtabs button { border: 0; border-radius: 11px; padding: 8px 2px; background: transparent; color: rgba(255,241,196,.75); font-family: var(--font-kufi), sans-serif; font-size: 13px; cursor: pointer; }
        .mr-gtabs button.on { background: linear-gradient(180deg, rgba(232,194,90,.42), rgba(232,194,90,.2)); color: #fff1c4; }
        .mr-grp[hidden] { display: none; }
        .mr-grp { display: grid; gap: 4px; }
        .mr-gl { font-family: var(--font-kufi), sans-serif; font-size: 10.5px; color: rgba(255,241,196,.55); padding-inline-start: 4px; }
        .mr-acts { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; }
        .mr-btn {
          height: 42px; border-radius: 14px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.1);
          color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 24px; line-height: 1; cursor: pointer;
        }
        .mr-btn:disabled { opacity: .35; }
        .mr-btn.mr-fitb { width: auto; padding: 0 10px; font-family: var(--font-kufi), sans-serif; font-size: 15px; }
        .mr-act {
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-width: 0;
          padding: 7px 2px 6px; border-radius: 14px; border: 1px solid rgba(232,194,90,.28);
          background: rgba(232,194,90,.06); color: #f1d77a; cursor: pointer;
        }
        .mr-act b { font-family: var(--font-kufi), sans-serif; font-size: 18px; line-height: 1.1; font-weight: 400; }
        .mr-act small { font-family: var(--font-kufi), sans-serif; font-size: 9.5px; color: rgba(255,241,196,.7); white-space: nowrap; }
        .mr-act.mr-on { background: linear-gradient(180deg, rgba(232,194,90,.38), rgba(232,194,90,.16)); border-color: #f1d77a; }
        .mr-act.mr-on small { color: #fff1c4; }
        .mr-on { background: rgba(232,194,90,.32); border-color: #e8c25a; }
        .tj-g { color: #2f8f74; } .tj-k { color: #b07a2a; } .tj-i { color: #2e8fa0; } .tj-n { color: #8b8f95; }
        .tj-q { color: #8a5bb0; } .tj-l { color: #4a72b8; } .tj-m2 { color: #b0605f; } .tj-m4 { color: #a8527c; }
        .tj-m5 { color: #bd6a33; } .tj-m6 { color: #a83a3f; } .tj-s { color: #8f96a0; }
.mr-fonts { display: flex; flex-direction: column; gap: 6px; margin: 0 0 8px; padding: 8px; border-radius: 14px; border: 1px solid rgba(232,194,90,.3); background: rgba(42,9,21,.9); }
.mr-rw { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
        .mr-rw button { flex: 0 1 auto; padding: 6px 10px; font-family: var(--font-kufi), sans-serif; font-size: 12.5px; }
        .mr-fonts button { display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px; border-radius: 12px; border: 1px solid rgba(232,194,90,.25); background: transparent; color: #fff1c4; }
        .mr-fonts button.on { border-color: #f1d77a; background: rgba(232,194,90,.18); }
        .mr-fonts span { font-size: 22px; direction: rtl; }
        .mr-fonts small { font-family: var(--font-kufi), sans-serif; font-size: 11.5px; color: #f1d77a; }
        .mr-leg { display: flex; flex-wrap: wrap; gap: 6px 12px; justify-content: center; margin: 0 0 8px; padding: 8px; border-radius: 12px; background: rgba(232,194,90,.06); font-family: var(--font-kufi), sans-serif; font-size: 11.5px; color: rgba(255,241,196,.75); }
        .mr-leg span { display: inline-flex; align-items: center; gap: 4px; }
        .mr-leg i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; display: inline-block; }
        .mr-tjn { text-align: center; margin: 0 0 8px; color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 14px; }
        .qw-q { text-decoration: underline dotted #4fc3a1; text-decoration-thickness: 2px; text-underline-offset: 8px; cursor: pointer; }
        .mr-q { margin: 0 0 10px; padding: 10px; border-radius: 14px; border: 1px solid rgba(79,195,161,.5); background: rgba(79,195,161,.08); }
        .mr-q-t { text-align: center; color: #7fe0c0; font-family: var(--font-kufi), sans-serif; font-size: 13px; margin: 0 0 6px; }
        .mr-q-r { display: flex; justify-content: space-between; align-items: center; gap: 10px; padding: 4px 0; color: rgba(255,241,196,.75); font-family: var(--font-kufi), sans-serif; font-size: 12.5px; }
        .mr-q-h { font-family: 'KFGQPC Hafs', serif; font-size: 24px; color: #fff1c4; font-weight: 400; direction: rtl; }
        .mr-q-s { font-family: 'KFGQPC Shouba', serif; font-size: 24px; color: #fff1c4; font-weight: 400; direction: rtl; }
        .mr-q-n { text-align: center; font-size: 11.5px; color: rgba(255,241,196,.5); font-family: var(--font-ruqaa), serif; margin-top: 4px; }
        .mr-jump { min-width: 0; }
        .mr-jump input {
          width: 100%; height: 42px; text-align: center; border-radius: 14px; border: 1px solid rgba(232,194,90,.3);
          background: rgba(0,0,0,.4); color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 14px;
        }
        .mr-page {
          position: relative; border-radius: 8px; padding: 16px 14px 12px; border: 0;
          user-select: none; -webkit-user-select: none;
          box-shadow: 0 10px 22px rgba(0,0,0,.32);
        }
        /* الإطار المزخرف: خط ذهبي خارجي وخط أخضر داخلي كما في المصاحف المطبوعة */
        .mr-page::before {
          content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          border: 1px solid rgba(184,146,58,.42);
        }
        /* ظلّ كعب الكتاب على جهة التجليد (اليمين) وتقوّس الورق */
        .mr-page::after {
          content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: linear-gradient(270deg, rgba(0,0,0,.28), rgba(0,0,0,.05) 9%, transparent 22%), linear-gradient(90deg, rgba(0,0,0,.12), transparent 8%);
        }
        .mr-night .mr-page {
          background: radial-gradient(ellipse at 50% 30%, rgba(48,38,14,.5), transparent 70%), linear-gradient(180deg, #17120a, #0c0905); color: #f7ebc1;
        }
        .mr-paper .mr-page {
          color: #2b1d0b;
          background-color: #f5e7c6;
          background-image: radial-gradient(ellipse at 50% 40%, rgba(255,255,255,.55), transparent 70%), url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .45  0 0 0 0 .34  0 0 0 0 .12  0 0 0 .13 0'/></filter><rect width='180' height='180' filter='url(%23n)'/></svg>");
        }
        .mr-paper .mr-page::before { border-color: #a07a22; }
        .mr-head, .mr-foot {
          display: flex; justify-content: space-between; align-items: center;
          font-family: var(--font-kufi), sans-serif; font-size: 13px; opacity: .75; padding: 0 4px 8px;
        }
        .mr-night .mr-head { color: #e8c25a; }
        .mr-paper .mr-head { color: #7a5a14; }
        .mr-foot { justify-content: center; padding: 10px 0 0; }
        .mr-pn {
          display: inline-grid; place-items: center; min-width: 38px; height: 28px; padding: 0 10px;
          border: 1.5px solid #b8923a; outline: 1.5px solid #1f6a55; outline-offset: 2px; border-radius: 999px; font-size: 14px;
        }
        .mr-text {
          font-family: 'KFGQPC Hafs', 'Aref Ruqaa', serif;
          direction: rtl; text-align: justify; text-align-last: center; line-height: 2.05; word-spacing: .04em;
        }
        .q-sura {
          position: relative; display: block; margin: 14px 0 8px; padding: 8px 0; text-align: center;
          font-family: var(--font-kufi), sans-serif; font-weight: 700; font-size: 18px;
          border-radius: 6px; border: 1.5px solid #b8923a; outline: 1.5px solid #1f6a55; outline-offset: 2px;
          background: linear-gradient(90deg, rgba(31,106,85,.12), rgba(232,194,90,.3) 50%, rgba(31,106,85,.12));
          text-align-last: center;
        }
        .q-sura::before, .q-sura::after { content: '❖'; position: absolute; top: 50%; transform: translateY(-50%); font-size: 14px; color: #b8923a; }
        .q-sura::before { right: 10px; } .q-sura::after { left: 10px; }
        .mr-night .q-sura { color: #f1d77a; }
        .mr-paper .q-sura { color: #5b4208; }
        .q-basmala { display: block; text-align: center; text-align-last: center; margin: 4px 0 8px; }
        .qa { border-radius: 8px; transition: background .2s; }
        .qa-play { background: rgba(127,224,192,.22); }
        .qa-sel { background: rgba(232,194,90,.25); }
        .qa-focus { background: rgba(120,200,160,.25); }
        .qa-mark .qa-n { background: #e8c25a; color: #1c1405; }
        .qa-n {
          display: inline-grid; place-items: center; box-sizing: border-box; min-width: 1.6em; height: 1.6em; padding: 0 .2em; margin: 0 .15em; white-space: nowrap;
          border: 1.5px solid #c9a24a; border-radius: 50%; font-family: var(--font-kufi), sans-serif;
          box-shadow: 0 0 0 1.5px rgba(31,106,85,.55), inset 0 0 0 1px rgba(201,162,74,.35); background: radial-gradient(circle, rgba(232,194,90,.18), transparent 70%);
          font-size: .5em; line-height: 1; vertical-align: .3em; color: inherit;
        }
        .qa-n[data-l="3"] { font-size: .42em; min-width: 1.9em; }
        .mr-sheet {
          position: fixed; left: 12px; right: 12px; bottom: calc(92px + env(safe-area-inset-bottom, 0px)); z-index: 30;
          padding: 8px 12px 12px; border-radius: 22px; background: linear-gradient(180deg, rgba(40,10,21,.985), rgba(26,6,14,.99));
          border: 1px solid rgba(232,194,90,.45); box-shadow: 0 -12px 34px rgba(0,0,0,.6);
          max-height: 58vh; overflow-y: auto; overscroll-behavior: contain;
          animation: mr-sheet-up .26s cubic-bezier(.22,.9,.24,1); will-change: transform;
          transition: transform .18s ease-out;
        }
        @keyframes mr-sheet-up { from { transform: translateY(30px); opacity: .35; } to { transform: none; opacity: 1; } }
        body:has(.mr-fit) .mr-sheet { left: 0; right: 0; bottom: 0; border-radius: 22px 22px 0 0; max-height: 60vh; padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px)); }
        .qw-sel { background: rgba(124,196,255,.28); border-radius: 6px; }
        .mr-sheet-grip { width: 44px; height: 4px; border-radius: 999px; margin: 2px auto 10px; background: rgba(232,194,90,.38); }
        .mr-sheet-head { display: flex; align-items: center; gap: 8px; margin: 0 0 10px; }
        .mr-sheet-x { margin-inline-start: auto; width: 32px; height: 32px; flex: 0 0 auto; border-radius: 50%; border: 1px solid rgba(232,194,90,.4); background: transparent; color: #f1d77a; font-size: 14px; }
        .mr-sheet-tabs { display: flex; gap: 6px; margin: 0 0 10px; overflow-x: auto; scrollbar-width: none; }
        .mr-sheet-tabs::-webkit-scrollbar { display: none; }
        .mr-sheet-tabs button {
          flex: 0 0 auto; padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(232,194,90,.3);
          background: rgba(232,194,90,.06); color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 12.5px;
        }
        .mr-sheet-tabs button.on { background: rgba(232,194,90,.3); border-color: #f1d77a; color: #fff1c4; }
        .mr-sheet-ref { flex: 1; text-align: start; font-family: var(--font-kufi), sans-serif; color: #f1d77a; font-size: 15px; }
        .mr-sheet-btns { display: flex; flex-wrap: wrap; gap: 6px; }
        .mr-sheet-btns button { flex: 1 1 28%; }
        .mr-taf { margin: 0 0 10px; padding: 10px 12px; border-radius: 14px; border: 1px solid rgba(232,194,90,.35); background: rgba(232,194,90,.06); }
        .mr-taf-t { display: flex; justify-content: center; gap: 8px; text-align: center; color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 13px; margin: 0 0 6px; }
        .mr-taf-t button { padding: 4px 14px; border-radius: 999px; border: 1px solid rgba(232,194,90,.4); background: transparent; color: #f1d77a; font-family: inherit; font-size: 13px; }
        .mr-taf-t button.mr-on { background: #e8c25a; color: #1a1409; }
        .mr-taf-b { max-height: 40vh; overflow-y: auto; white-space: pre-line; direction: rtl; text-align: justify; font-family: var(--font-ruqaa), serif; font-size: 18px; line-height: 2.1; color: #fff1c4; }
        .mr-sheet-btns button {
          flex: 1; padding: 11px 6px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4);
          background: rgba(232,194,90,.12); color: #f1d77a; font-family: var(--font-kufi), sans-serif; font-size: 14px;
        }
        .mr-toast {
          position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(170px + env(safe-area-inset-bottom, 0px)); z-index: 40;
          background: #f1d77a; color: #1c1405; padding: 8px 16px; border-radius: 999px; font-family: var(--font-kufi), sans-serif; font-size: 13px;
        }
      `}</style>
    </div>
  );

  // في ملء الشاشة نرسم القارئ كله في جذر المستند، فتبقى كل نوافذه فوق صفحة المصحف
  return fit && typeof document !== 'undefined' ? createPortal(ui, document.body) : ui;
}

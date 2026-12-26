'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useLang } from '@/components/i18n';
import registry from './places.json';
import type { Place, Registry, Well } from './types';
import { CityMap } from './CityMap';
import { PlanView } from './PlanView';
import { MD, MW, WH, WT, placeItems } from './geometry';
import { drawScene, facesOf, makeProjector, type Prim, type Cam, type RGB, type Label } from '@/components/scene3d/renderer';
import { WalkTour } from '@/components/scene3d/WalkTour';
import MasjidNabawi1 from './MasjidNabawi1';

type Box = { id: string; x: number; z: number; w: number; d: number; h: number; color: RGB; alpha: number; hatch?: boolean };

/** الصندوق القديم كما هو، وتحويله إلى شكل المحرّك المشترك عند الرسم والالتقاط */
const asPrim = (b: Box): Prim => ({ kind: 'box', ...b });

/** أقرب شكل تحت الإصبع: نفس منطق المنتقي القديم لكن على أي شكل، لا الصندوق وحده */
function pick(W: number, H: number, cam: Cam, boxes: Box[], px: number, py: number): string | null {
  const { eye, project } = makeProjector(cam, W, H);
  const hits: { id: string; z: number }[] = [];
  for (const f of facesOf(boxes.map(asPrim))) {
    const c = f.pts.reduce((a, p) => [a[0] + p[0] / f.pts.length, a[1] + p[1] / f.pts.length, a[2] + p[2] / f.pts.length], [0, 0, 0]);
    const v = [eye[0] - c[0], eye[1] - c[1], eye[2] - c[2]];
    if (f.n[0] * v[0] + f.n[1] * v[1] + f.n[2] * v[2] <= 0) continue;
    const proj = f.pts.map((p) => project(p));
    if (proj.some((p) => !p)) continue;
    let inside = false;
    for (let i = 0, j = proj.length - 1; i < proj.length; j = i++) {
      const a = proj[i]!;
      const b = proj[j]!;
      if (a.y > py !== b.y > py && px < ((b.x - a.x) * (py - a.y)) / (b.y - a.y) + a.x) inside = !inside;
    }
    if (!inside) continue;
    hits.push({ id: f.prim.id, z: Math.min(...proj.map((p) => p!.z)) });
  }
  hits.sort((a, b) => a.z - b.z);
  return hits[0]?.id ?? null;
}

/**
 * المدينة المنورة في السنة الأولى: المسجد النبوي وما حوله.
 *
 * كل بناء في المشهد مبنيّ من مدخل في السجل (places.json)، ولكل مدخل مصدره وصفحته
 * ودرجة ثقته. المواضع مأخوذة من المصادر، والأشكال ليست كذلك، والتنبيه ظاهر دائمًا.
 */

const REG = registry as unknown as Registry;

const COL = {
  wall: [201, 169, 126] as RGB,
  column: [143, 115, 80] as RGB,
  doc: [181, 133, 74] as RGB,
  inf: [158, 146, 128] as RGB,
  door: [47, 107, 85] as RGB,
  street: [214, 201, 174] as RGB,
};

function boxesFor(places: Place[]): Box[] {
  const out: Box[] = [];
  const wall = (x: number, z: number, w: number, d: number) =>
    out.push({ id: 'masjid', x, z, w, d, h: WH, color: COL.wall, alpha: 1 });
  wall(0, -MD / 2, MW, WT);
  wall(0, MD / 2, MW, WT);
  wall(-MW / 2, 0, WT, MD);
  wall(MW / 2, 0, WT, MD);
  // أرضية المسجد: هدف لمس يفتح بطاقة المسجد عند النقر على الصحن
  out.push({ id: 'masjid', x: 0, z: 0, w: MW - 2 * WT, d: MD - 2 * WT, h: 0.06, color: [247, 240, 224] as RGB, alpha: 1 });
  for (let r = 0; r < 3; r++)
    for (let i = 0; i < 7; i++)
      out.push({ id: 'masjid', x: -12 + i * 4, z: 11 - r * 7, w: 0.4, d: 0.4, h: WH, color: COL.column, alpha: 1 });

  for (const p of places) {
    if (p.id === 'masjid') continue;
    const isDoor = p.kind === 'باب' || p.kind === 'خوخة';
    const isStreet = p.kind === 'زقاق';
    const color = isDoor ? COL.door : isStreet ? COL.street : p.form === 'documented' ? COL.doc : COL.inf;
    for (const it of placeItems(p)) {
      out.push({
        id: p.id,
        x: it.x,
        z: it.z,
        w: it.w,
        d: it.d,
        h: p.geom?.h ?? 3,
        color,
        alpha: isStreet ? 0.95 : p.form === 'documented' || isDoor ? 1 : 0.5,
        hatch: !isDoor && !isStreet && p.form !== 'documented',
      });
    }
  }
  return out;
}

/** عالم جولة المشي: نفس مواضع السجل بأجسام مجسّمة (أعمدة جذوع نخل، دور طينية، أبواب تُعبَر) */
function walkWorld(boxes: Box[], places: Place[]) {
  const prims: Prim[] = [];
  const gates: { x: number; z: number; w: number; d: number }[] = [];
  const doorKey = COL.door.join(',');
  for (const b of boxes) {
    if (b.id === 'masjid' && b.w === 0.4 && b.d === 0.4) {
      prims.push({ kind: 'cyl', id: b.id, x: b.x, z: b.z, r: 0.24, h: b.h, seg: 10, color: [112, 80, 46] });
      continue;
    }
    if (b.color.join(',') === doorKey) gates.push({ x: b.x, z: b.z, w: Math.max(b.w, 1.6), d: Math.max(b.d, 1.6) });
    prims.push({ kind: 'box', id: b.id, x: b.x, z: b.z, w: b.w, d: b.d, h: b.h, color: b.hatch ? ([176, 160, 136] as RGB) : b.color, alpha: 1 });
  }
  const labels: Label[] = [];
  for (const p of places) {
    if (p.kind === 'زقاق') continue;
    const it = placeItems(p)[0];
    if (!it) continue;
    labels.push({ id: p.id, text: p.name_ar, x: it.x, y: (p.geom?.h ?? 3) + 1.5, z: it.z });
  }
  return { prims, labels, gates };
}

const TXT = {
  ar: {
    title: 'المدينة المنورة في السنة الأولى',
    sub: 'المسجد النبوي والحجرات والصفة ودور الصحابة رضي الله عنهم',
    year1: 'السنة الأولى',
    now: 'الآن',
    d3: 'ثلاثي الأبعاد',
    plan: 'مخطط',
    city: 'المدينة',
    archive: 'أرشيف الخرائط والرحلات',
    km: 'كيلومتر',
    anchor: 'بئر ثُبِّت موضعه من المصدر',
    unpinned: 'آبار لم يُحدَّد موضعها بالنسبة إلى معلم قائم، فلا تُرسم:',
    well: 'بئر',
    status: 'الحال',
    relation: 'الموضع في المصدر',
    doc: 'موثّق',
    inf: 'استنتاجي',
    door: 'باب',
    basis: 'الأساس',
    source: 'المصدر',
    today: 'ما فيه اليوم',
    drawing: 'عن الرسم',
    about: 'عن هذا الرسم ومصادره',
    close: 'إغلاق',
    allPlaces: 'كل المواضع',
    nowNote:
      'الآن: كل ما في هذا المشهد داخل المسجد النبوي بعد التوسعات. الخطوط الباهتة مواضع تقديرية، لا مبانٍ قائمة.',
  },
  en: {
    title: "Madinah in Year 1 AH",
    sub: "The Prophet's Mosque, the chambers, the Suffah and the houses of the Companions",
    year1: 'Year 1 AH',
    now: 'Now',
    d3: '3D',
    plan: 'Plan',
    city: 'City',
    archive: 'Map and travel archive',
    km: 'km',
    anchor: 'Well with a documented position',
    unpinned: 'Wells the sources do not locate against a standing landmark, so they are not drawn:',
    well: 'Well',
    status: 'Status',
    relation: 'Position in the source',
    doc: 'Documented',
    inf: 'Inferred',
    door: 'Door',
    basis: 'Basis',
    source: 'Source',
    today: 'On this spot today',
    drawing: 'About the drawing',
    about: 'About this reconstruction',
    close: 'Close',
    allPlaces: 'All places',
    nowNote: 'Now: everything here lies inside the mosque after its expansions. Faint outlines are approximate positions, not standing buildings.',
  },
};

export function MadinahOneAH() {
  const lang = useLang();
  const t = lang === 'ar' ? TXT.ar : TXT.en;

  const [era, setEra] = useState<'1' | 'now'>('1');
  const [view, setView] = useState<'3d' | 'plan' | 'city'>(() => {
    if (typeof navigator === 'undefined') return '3d';
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    const cores = navigator.hardwareConcurrency ?? 8;
    return mem <= 3 || cores <= 4 ? 'plan' : '3d';
  });
  const [selId, setSelId] = useState<string | null>(null);
  const [selWellId, setSelWellId] = useState<string | null>(null);
  const [about, setAbout] = useState(false);
  const [walk, setWalk] = useState(false);

  const places = REG.places;
  const boxes = useMemo(() => boxesFor(places), [places]);
  const walkW = useMemo(() => (walk ? walkWorld(boxes, places) : null), [walk, boxes, places]);
  const sel = selId ? places.find((p) => p.id === selId) ?? null : null;
  const wells = REG.wells ?? [];
  const selWell: Well | null = selWellId ? wells.find((w) => w.id === selWellId) ?? null : null;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const cam = useRef<Cam>({ theta: 0.62, phi: 0.66, r: 96, tx: 0, ty: 1.5, tz: 0 });

  const paint = useCallback(() => {
    const cv = canvasRef.current;
    const wrap = wrapRef.current;
    if (!cv || !wrap) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const drawBoxes = boxes.map((b) => (era === '1' ? b : { ...b, alpha: b.alpha * 0.12 }));
    drawScene(ctx, w, h, cam.current, drawBoxes.map(asPrim), era === '1' ? '#efe6d2' : '#d9dad5');
  }, [boxes, era]);

  useEffect(() => {
    if (view !== '3d') return;
    paint();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const ro = new ResizeObserver(() => paint());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [paint, view]);

  // تفاعل الإصبع: لفّ وتحريك وتقريب
  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || view !== '3d') return;
    let dragging = false;
    let moved = 0;
    let lx = 0;
    let ly = 0;
    let pinch: number | null = null;

    const down = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lx = e.clientX;
      ly = e.clientY;
      try {
        cv.setPointerCapture(e.pointerId);
      } catch {}
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lx;
      const dy = e.clientY - ly;
      lx = e.clientX;
      ly = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      cam.current.theta -= dx * 0.006;
      cam.current.phi = Math.min(1.45, Math.max(0.16, cam.current.phi - dy * 0.005));
      paint();
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (moved > 6) return;
      const r = cv.getBoundingClientRect();
      const id = pick(r.width, r.height, cam.current, boxes, e.clientX - r.left, e.clientY - r.top);
      if (id) {
        setSelWellId(null);
        setSelId(id);
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      cam.current.r = Math.min(220, Math.max(24, cam.current.r + e.deltaY * 0.06));
      paint();
    };
    const ts = (e: TouchEvent) => {
      if (e.touches.length === 2) pinch = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    };
    const tm = (e: TouchEvent) => {
      if (e.touches.length === 2 && pinch) {
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        cam.current.r = Math.min(220, Math.max(24, cam.current.r * (pinch / d)));
        pinch = d;
        paint();
      }
    };
    const te = () => {
      pinch = null;
    };

    cv.addEventListener('pointerdown', down);
    cv.addEventListener('pointermove', move);
    cv.addEventListener('pointerup', up);
    cv.addEventListener('wheel', wheel, { passive: false });
    cv.addEventListener('touchstart', ts, { passive: true });
    cv.addEventListener('touchmove', tm, { passive: true });
    cv.addEventListener('touchend', te);
    return () => {
      cv.removeEventListener('pointerdown', down);
      cv.removeEventListener('pointermove', move);
      cv.removeEventListener('pointerup', up);
      cv.removeEventListener('wheel', wheel);
      cv.removeEventListener('touchstart', ts);
      cv.removeEventListener('touchmove', tm);
      cv.removeEventListener('touchend', te);
    };
  }, [boxes, paint, view]);

  const chip = (label: string, tone: 'doc' | 'plain') => (
    <span
      style={{
        fontSize: 11,
        padding: '3px 8px',
        borderRadius: 20,
        background: tone === 'doc' ? '#e3efe6' : '#f0e7d5',
        color: tone === 'doc' ? '#1f5e4b' : '#5b4a33',
        border: `1px solid ${tone === 'doc' ? '#bcd8c6' : '#e2d6bd'}`,
        whiteSpace: 'nowrap',
      }}
    >
      {label}
    </span>
  );

  return (
    <div dir={lang === 'ar' ? 'rtl' : 'ltr'} style={{ position: 'relative', borderRadius: 14, overflow: 'hidden', background: '#efe6d2', border: '1px solid #e0d3b8' }}>
      <div style={{ padding: '12px 14px 8px' }}>
        {lang === 'ar' && (
          <button
            onClick={() => setWalk(true)}
            style={{ float: 'left', border: 0, background: '#1f5e4b', color: '#fff', borderRadius: 10, fontSize: 13, padding: '8px 12px', cursor: 'pointer' }}
          >
            🚶 امشِ في المدينة
          </button>
        )}
        <h2 style={{ margin: 0, fontSize: 17, color: '#2c2318' }}>{t.title}</h2>
        <p style={{ margin: '2px 0 0', fontSize: 12, color: '#6b5c46' }}>{t.sub}</p>
      </div>

      <div
        style={{
          margin: '0 10px',
          padding: '7px 10px',
          background: '#fffaf0',
          border: '1px solid #e5d9c0',
          borderRadius: 10,
          fontSize: 11.5,
          lineHeight: 1.5,
          color: '#5b4a33',
        }}
      >
        <b>{era === '1' ? 'هذا إعادة بناء.' : 'الآن:'}</b> {era === '1' ? REG.meta.notice_ar.replace(/^هذا إعادة بناء[:.]\s*/, '') : t.nowNote}
      </div>

      <div
        ref={wrapRef}
        style={{ position: 'relative', marginTop: 8, height: 'min(58vh, 430px)', minHeight: 280, background: '#efe6d2', touchAction: 'none' }}
      >
        {view === '3d' ? (
          era === '1' ? (
            // السنة الأولى: المشهد الجديد للمسجد النبوي وبنائه الأول
            <MasjidNabawi1 bare />
          ) : (
            <canvas
              ref={canvasRef}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }}
              aria-label={t.title}
              role="img"
            />
          )
        ) : view === 'city' ? (
          <div style={{ position: 'absolute', inset: 0, bottom: 56 }}>
          <CityMap
            anchors={REG.anchors ?? []}
            wells={wells}
            onPickWell={setSelWellId}
            labels={{ km: t.km, anchor: t.anchor, unpinned: t.unpinned }}
          />
          </div>
        ) : (
          <div style={{ position: 'absolute', inset: 0, bottom: 56 }}>
          <PlanView
            places={places}
            onPick={(id) => {
              setSelWellId(null);
              setSelId(id);
            }}
            dim={era === 'now'}
            labels={{ north: lang === 'ar' ? 'شمال' : 'N', east: lang === 'ar' ? 'شرق' : 'E', qibla: lang === 'ar' ? 'القبلة (جنوب)' : 'Qibla (S)' }}
          />
          </div>
        )}

        <div style={{ position: 'absolute', insetInline: 8, bottom: 8, display: 'flex', gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 3, background: '#fffaf0', border: '1px solid #e5d9c0', borderRadius: 11, padding: 3 }}>
            <button type="button" onClick={() => setEra('1')} aria-pressed={era === '1'} style={seg(era === '1')}>
              {t.year1}
            </button>
            <button type="button" onClick={() => setEra('now')} aria-pressed={era === 'now'} style={seg(era === 'now')}>
              {t.now}
            </button>
          </div>
          <div style={{ display: 'flex', gap: 3, background: '#fffaf0', border: '1px solid #e5d9c0', borderRadius: 11, padding: 3 }}>
            <button type="button" onClick={() => setView('3d')} aria-pressed={view === '3d'} style={seg(view === '3d')}>
              {t.d3}
            </button>
            <button type="button" onClick={() => setView('plan')} aria-pressed={view === 'plan'} style={seg(view === 'plan')}>
              {t.plan}
            </button>
            <button type="button" onClick={() => setView('city')} aria-pressed={view === 'city'} style={seg(view === 'city')}>
              {t.city}
            </button>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center', padding: '8px 10px 4px', fontSize: 11, color: '#5b4a33' }}>
        <span>
          <i style={{ ...sw, background: '#b5854a' }} />
          {t.doc}
        </span>
        <span>
          <i style={{ ...sw, background: 'rgba(162,145,122,0.62)', border: '1px dashed #6b5c46' }} />
          {t.inf}
        </span>
        <span>
          <i style={{ ...sw, background: '#2f6b55' }} />
          {t.door}
        </span>
      </div>

      <details style={{ margin: '2px 12px 10px', fontSize: 12, color: '#5b4a33' }} onToggle={(e) => setAbout((e.currentTarget as HTMLDetailsElement).open)}>
        <summary style={{ cursor: 'pointer', padding: '4px 0' }}>{t.about}</summary>
        <div style={{ lineHeight: 1.6 }}>
          <p style={{ margin: '6px 0' }}>{REG.meta.notice_ar}</p>
          {REG.meta.door_layout_note_ar && <p style={{ margin: '6px 0' }}>{REG.meta.door_layout_note_ar}</p>}
          <ul style={{ margin: '6px 0', paddingInlineStart: 18 }}>
            {REG.meta.read_status_ar.map((s, i) => (
              <li key={i} style={{ marginBottom: 3 }}>
                {s}
              </li>
            ))}
          </ul>
          <p style={{ margin: '6px 0', opacity: 0.8 }}>{REG.meta.coords_ar}</p>
        </div>
      </details>

      <details style={{ margin: '0 12px 14px', fontSize: 12, color: '#5b4a33' }}>
        <summary style={{ cursor: 'pointer', padding: '4px 0' }}>{t.allPlaces}</summary>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
          {places.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelWellId(null);
                setSelId(p.id);
              }}
              style={{
                font: 'inherit',
                fontSize: 11.5,
                padding: '5px 9px',
                borderRadius: 8,
                border: '1px solid #e0d3b8',
                background: '#fffdf7',
                color: '#43362a',
                cursor: 'pointer',
              }}
            >
              {p.name_ar}
            </button>
          ))}
        </div>
      </details>

      {(REG.archive ?? []).length > 0 && (
        <details style={{ margin: '0 12px 14px', fontSize: 12, color: '#5b4a33' }}>
          <summary style={{ cursor: 'pointer', padding: '4px 0' }}>{t.archive}</summary>
          <ul style={{ margin: '6px 0', paddingInlineStart: 18, lineHeight: 1.6 }}>
            {(REG.archive ?? []).map((a) => (
              <li key={a.id} style={{ marginBottom: 8 }}>
                <a href={a.url} target="_blank" rel="noopener noreferrer" style={{ color: '#1f5e4b' }}>
                  {a.title_ar}
                </a>
                <div style={{ fontSize: 11, color: '#6b5c46' }}>{a.holder_ar} · {a.ref}</div>
                <div style={{ fontSize: 11, opacity: 0.85 }}>{a.note_ar}</div>
              </li>
            ))}
          </ul>
        </details>
      )}

      {selWell && (
        <div
          role="dialog"
          aria-label={selWell.name_ar}
          style={{
            position: 'sticky',
            bottom: 0,
            background: '#fffdf7',
            borderTop: '1px solid #e5d9c0',
            borderRadius: '14px 14px 0 0',
            boxShadow: '0 -6px 20px rgba(0,0,0,0.08)',
            padding: '12px 14px 16px',
            // مساحة تحت المحتوى علشان شريط «صلّ على النبي» العايم ما يغطّيش آخر سطر
            paddingBottom: 96,
            color: '#43362a',
            maxHeight: '62vh',
            overflow: 'auto',
            scrollPaddingBottom: 96,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, color: '#2c2318' }}>{selWell.name_ar}</h3>
            <button
              type="button"
              onClick={() => setSelWellId(null)}
              aria-label={t.close}
              style={{ border: 0, background: '#f0e7d5', width: 28, height: 28, borderRadius: '50%', color: '#5b4a33', cursor: 'pointer', flex: '0 0 auto' }}
            >
              ✕
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '7px 0 9px' }}>
            {chip(t.well, 'plain')}
            {chip(selWell.map_mode === 'pin' ? t.anchor : t.unpinned.replace(/:$/, ''), selWell.map_mode === 'pin' ? 'doc' : 'plain')}
          </div>
          {selWell.quote_ar && (
            <blockquote
              style={{
                margin: '6px 0',
                padding: '8px 10px',
                borderInlineStart: '3px solid #d9c49a',
                background: '#faf5ea',
                borderRadius: '0 8px 8px 0',
                fontSize: 13,
                color: '#43362a',
                lineHeight: 1.65,
              }}
            >
              {selWell.quote_ar}
            </blockquote>
          )}
          <dl style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6 }}>
            <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.relation}</dt>
            <dd style={{ margin: 0 }}>{selWell.relation_ar}</dd>
            <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.status}</dt>
            <dd style={{ margin: 0 }}>{selWell.status_ar}</dd>
            <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.source}</dt>
            <dd style={{ margin: 0 }}>{selWell.sources.map((x) => `${x.work}${x.loc ? `، ${x.loc}` : ''}`).join(' · ')}</dd>
          </dl>
        </div>
      )}

      {sel && (
        <div
          role="dialog"
          aria-label={sel.name_ar}
          style={{
            position: 'sticky',
            bottom: 0,
            background: '#fffdf7',
            borderTop: '1px solid #e5d9c0',
            borderRadius: '14px 14px 0 0',
            boxShadow: '0 -6px 20px rgba(0,0,0,0.08)',
            padding: '12px 14px 16px',
            // مساحة تحت المحتوى علشان شريط «صلّ على النبي» العايم ما يغطّيش آخر سطر
            paddingBottom: 96,
            color: '#43362a',
            maxHeight: '62vh',
            overflow: 'auto',
            scrollPaddingBottom: 96,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <h3 style={{ margin: 0, fontSize: 15.5, color: '#2c2318' }}>{sel.name_ar}</h3>
            <button
              type="button"
              onClick={() => setSelId(null)}
              aria-label={t.close}
              style={{ border: 0, background: '#f0e7d5', width: 28, height: 28, borderRadius: '50%', color: '#5b4a33', cursor: 'pointer', flex: '0 0 auto' }}
            >
              ✕
            </button>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '7px 0 9px' }}>
            {chip(sel.confidence, sel.confidence === 'موثق' ? 'doc' : 'plain')}
            {sel.side_ar && chip(sel.side_ar, 'plain')}
            {sel.door_ar && chip(sel.door_ar, 'plain')}
          </div>
          {sel.quote_ar && (
            <blockquote
              style={{
                margin: '6px 0',
                padding: '8px 10px',
                borderInlineStart: '3px solid #d9c49a',
                background: '#faf5ea',
                borderRadius: '0 8px 8px 0',
                fontSize: 13,
                color: '#43362a',
                lineHeight: 1.65,
              }}
            >
              {sel.quote_ar}
            </blockquote>
          )}
          <dl style={{ margin: 0, fontSize: 12.5, lineHeight: 1.6 }}>
            <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.basis}</dt>
            <dd style={{ margin: 0 }}>{sel.basis_ar}</dd>
            <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.source}</dt>
            <dd style={{ margin: 0 }}>{sel.sources.map((s) => `${s.work}${s.loc ? `، ${s.loc}` : ''}`).join(' · ')}</dd>
            {sel.today_ar && (
              <>
                <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.today}</dt>
                <dd style={{ margin: 0 }}>{sel.today_ar}</dd>
              </>
            )}
            {sel.dims_note_ar && (
              <>
                <dt style={{ color: '#6b5c46', fontSize: 11, marginTop: 6 }}>{t.drawing}</dt>
                <dd style={{ margin: 0 }}>{sel.dims_note_ar}</dd>
              </>
            )}
          </dl>
        </div>
      )}
      {walk && walkW && (
        <WalkTour
          prims={walkW.prims}
          labels={walkW.labels}
          gates={walkW.gates}
          start={{ x: 2, z: 8, yaw: Math.PI / 2 }}
          title="المسجد النبوي في السنة الأولى"
          note="إعادة بناء: المواضع من المصادر والأشكال ليست كذلك • لا داخل للبيوت"
          onClose={() => setWalk(false)}
        />
      )}
    </div>
  );
}

const sw: CSSProperties = {
  display: 'inline-block',
  width: 10,
  height: 10,
  borderRadius: 2,
  marginInlineEnd: 4,
  verticalAlign: -1,
};

function seg(active: boolean): CSSProperties {
  return {
    font: 'inherit',
    fontSize: 12.5,
    border: 0,
    padding: '7px 11px',
    minHeight: 34,
    borderRadius: 8,
    cursor: 'pointer',
    background: active ? '#1f5e4b' : 'transparent',
    color: active ? '#fff' : '#6b5c46',
  };
}

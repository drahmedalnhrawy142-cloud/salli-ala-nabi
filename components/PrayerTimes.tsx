'use client';

import { memo as __memo } from 'react';
import { useEffect, useState } from 'react';

// [الاسم, خط العرض, خط الطول]
export const CITIES: [string, number, number][] = [
  ['القاهرة', 30.0444, 31.2357],
  ['الجيزة', 30.0131, 31.2089],
  ['الإسكندرية', 31.2001, 29.9187],
  ['المنصورة', 31.0409, 31.3785],
  ['طنطا', 30.7865, 31.0004],
  ['الزقازيق', 30.5877, 31.502],
  ['بنها', 30.4659, 31.1848],
  ['شبين الكوم', 30.5595, 31.0112],
  ['دمنهور', 31.0341, 30.4682],
  ['كفر الشيخ', 31.1107, 30.9388],
  ['دمياط', 31.4165, 31.8133],
  ['بورسعيد', 31.2653, 32.3019],
  ['الإسماعيلية', 30.5965, 32.2715],
  ['السويس', 29.9668, 32.5498],
  ['الفيوم', 29.3084, 30.8428],
  ['بني سويف', 29.0661, 31.0994],
  ['المنيا', 28.1099, 30.7503],
  ['أسيوط', 27.1783, 31.1859],
  ['سوهاج', 26.5569, 31.6948],
  ['قنا', 26.1551, 32.716],
  ['الأقصر', 25.6872, 32.6396],
  ['أسوان', 24.0889, 32.8998],
  ['الغردقة', 27.2579, 33.8116],
  ['شرم الشيخ', 27.9158, 34.33],
  ['مرسى مطروح', 31.3543, 27.2373],
  ['العريش', 31.1316, 33.7984],
  ['مكة المكرمة', 21.4225, 39.8262],
  ['المدينة المنورة', 24.4672, 39.6112],
  ['جدة', 21.4858, 39.1925],
  ['الرياض', 24.7136, 46.6753],
  ['دبي', 25.2048, 55.2708],
  ['الكويت', 29.3759, 47.9774],
  ['الدوحة', 25.2854, 51.531],
  ['عمّان', 31.9454, 35.9284],
  ['بغداد', 33.3152, 44.3661],
  ['الخرطوم', 15.5007, 32.5599],
  ['طرابلس', 32.8872, 13.1913],
  ['الجزائر', 36.7538, 3.0588],
  ['تونس', 36.8065, 10.1815],
  ['الرباط', 34.0209, -6.8416],
];

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** حساب المواقيت بزوايا الهيئة المصرية العامة للمساحة: الفجر ١٩٫٥° والعشاء ١٧٫٥° والعصر على ظل المثل، + دقيقة احتياطية للعصر. */
export function computeTimes(date: Date, lat: number, lng: number) {
  const tz = -date.getTimezoneOffset() / 60;
  const y = date.getFullYear();
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const a = Math.floor((14 - m) / 12);
  const yy = y + 4800 - a;
  const mm = m + 12 * a - 3;
  const jdn =
    d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  const n = jdn - 2451545; // عند منتصف النهار
  const L = (280.46 + 0.9856474 * n) % 360;
  const g = rad((357.528 + 0.9856003 * n) % 360);
  const lam = rad(L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const eps = rad(23.439 - 0.0000004 * n);
  const decl = Math.asin(Math.sin(eps) * Math.sin(lam));
  const ra = deg(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)));
  const eqt = (((L - ra + 540) % 360) - 180) * 4; // دقائق

  const noon = 12 + tz - lng / 15 - eqt / 60;
  const hourAngle = (angle: number) => {
    const c =
      (Math.sin(rad(-angle)) - Math.sin(rad(lat)) * Math.sin(decl)) / (Math.cos(rad(lat)) * Math.cos(decl));
    return deg(Math.acos(Math.max(-1, Math.min(1, c)))) / 15;
  };
  const asrAlt = deg(Math.atan(1 / (1 + Math.tan(Math.abs(rad(lat) - decl)))));
  const hAsr =
    deg(
      Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (Math.sin(rad(asrAlt)) - Math.sin(rad(lat)) * Math.sin(decl)) / (Math.cos(rad(lat)) * Math.cos(decl)),
          ),
        ),
      ),
    ) / 15;

  const at = (h: number) => {
    const t = new Date(y, m - 1, d, 0, 0, 0, 0);
    t.setMilliseconds(Math.round(h * 3600_000));
    return t;
  };
  return {
    fajr: at(noon - hourAngle(19.5)),
    sunrise: at(noon - hourAngle(0.833)),
    dhuhr: at(noon + 2 / 60),
    asr: at(noon + hAsr + 1 / 60),
    maghrib: at(noon + hourAngle(0.833)),
    isha: at(noon + hourAngle(17.5)),
  };
}

export function qiblaBearing(lat: number, lng: number) {
  const kl = rad(21.4225);
  const kg = rad(39.8262);
  const p = rad(lat);
  const dl = kg - rad(lng);
  const y = Math.sin(dl);
  const x = Math.cos(p) * Math.tan(kl) - Math.sin(p) * Math.cos(dl);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const NAMES: [keyof ReturnType<typeof computeTimes>, string][] = [
  ['fajr', 'الفجر'],
  ['sunrise', 'الشروق'],
  ['dhuhr', 'الظهر'],
  ['asr', 'العصر'],
  ['maghrib', 'المغرب'],
  ['isha', 'العشاء'],
];

/** أصوات الأذان المتاحة: تسجيلات مجانية من مجموعة AlAdhan (cdn.aladhan.com)، تُشغَّل من التطبيق بلا إنترنت. */
export const ADHANS: { id: string; name: string; file: string }[] = [
  { id: 'nafees', name: 'أحمد النفيس', file: '/adhan/nafees.mp3' },
  { id: 'alafasy', name: 'مشاري راشد العفاسي — أذان دبي', file: '/adhan/alafasy.mp3' },
  { id: 'zahrani', name: 'منصور الزهراني', file: '/adhan/zahrani.mp3' },
  { id: 'ozcan', name: 'حافظ مصطفى أوزجان — تركيا', file: '/adhan/ozcan.mp3' },
  { id: 'alafasy2', name: 'مشاري راشد العفاسي — أذان آخر', file: '/adhan/alafasy2.mp3' },
];

type Cap = {
  isNativePlatform?: () => boolean;
  Plugins?: Record<string, Record<string, (o?: unknown) => Promise<{ on?: boolean }>> | undefined>;
};
function nativeFp() {
  const c = (window as unknown as { Capacitor?: Cap }).Capacitor;
  if (!c?.isNativePlatform?.()) return null;
  const fp = c.Plugins?.FloatingButton;
  return fp && fp.prayerAfterSet ? fp : null;
}

const OFFSET_MIN = 10;
const DAY_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;

function fmt(d: Date) {
  return d.toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit' });
}

/** مفتاح اليوم لتفادي تكرار أذان واحد أكثر من مرة */
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

const AR_N = ['١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩', '١٠', '١١', '١٢'];
const ang12 = (d: Date) => ((d.getHours() % 12) + d.getMinutes() / 60) * 30;

/** ساعة حائط نحاسية بزجاج: عقارب حقيقية، وعلامات مضيئة عند أوقات الصلوات على محيط القرص، والصلاة القادمة أكبر وأسطع */
function WallClock({ now, marks, nextAt }: { now: Date; marks: Date[]; nextAt: Date }) {
  const h = ang12(now);
  const m = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const pt = (a: number, r: number) => [100 + r * Math.sin((a * Math.PI) / 180), 100 - r * Math.cos((a * Math.PI) / 180)];
  return (
    <svg className="pt-clock" viewBox="0 0 200 200" role="img" aria-label={`الساعة ${fmt(now)}`}>
      <defs>
        <linearGradient id="wc-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0b8" /><stop offset=".3" stopColor="#c99a2e" /><stop offset=".55" stopColor="#f6dc8a" /><stop offset=".8" stopColor="#8a5f12" /><stop offset="1" stopColor="#d9b04a" /></linearGradient>
        <radialGradient id="wc-dl" cx="45%" cy="38%" r="75%"><stop offset="0" stopColor="#fbf3dc" /><stop offset=".75" stopColor="#e3d3a4" /><stop offset="1" stopColor="#b9a26a" /></radialGradient>
        <radialGradient id="wc-gl" cx="30%" cy="22%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".5" stopColor="#fff" stopOpacity=".06" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <radialGradient id="wc-lp"><stop offset="0" stopColor="#fff2b0" /><stop offset=".5" stopColor="#ffc93a" stopOpacity=".9" /><stop offset="1" stopColor="#ffc93a" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="104" cy="108" r="96" fill="#000" opacity=".5" />
      <circle cx="100" cy="100" r="96" fill="url(#wc-br)" />
      <circle cx="100" cy="100" r="90" fill="#5a3a0c" />
      <circle cx="100" cy="100" r="87" fill="url(#wc-dl)" />
      <circle cx="100" cy="100" r="87" fill="none" stroke="#000" strokeOpacity=".35" strokeWidth="2" />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = pt(i * 6, i % 5 ? 80 : 76);
        const [x2, y2] = pt(i * 6, 84);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#3a2a10" strokeWidth={i % 5 ? 0.8 : 1.8} />;
      })}
      {AR_N.map((n, i) => {
        const [x, y] = pt((i + 1) * 30, 64);
        return <text key={i} x={x} y={y + 5} textAnchor="middle" fontSize="15" fill="#2a1a08" style={{ fontFamily: 'var(--font-kufi), sans-serif', fontWeight: 700 }}>{n}</text>;
      })}
      {marks.map((d, i) => {
        const [x, y] = pt(ang12(d), 50);
        const nx = Math.abs(d.getTime() - nextAt.getTime()) < 1000;
        return (
          <g key={i}>
            {nx && <circle cx={x} cy={y} r="11" fill="url(#wc-lp)" />}
            <circle cx={x} cy={y} r={nx ? 4.2 : 3} fill={nx ? '#e0a010' : '#0f6a4a'} stroke="#2a1a08" strokeWidth=".8" />
          </g>
        );
      })}
      <g style={{ transform: `rotate(${h}deg)`, transformOrigin: '100px 100px', transition: 'transform 1s' }}>
        <path d="M97.5 108 L100 54 L102.5 108 Z" fill="#1a1208" transform="translate(1.5 2)" opacity=".35" />
        <path d="M96.5 108 L100 52 L103.5 108 Z" fill="#1a1208" />
      </g>
      <g style={{ transform: `rotate(${m}deg)`, transformOrigin: '100px 100px', transition: 'transform 1s' }}>
        <path d="M98.4 112 L100 28 L101.6 112 Z" fill="#1a1208" transform="translate(1.5 2)" opacity=".35" />
        <path d="M98.6 112 L100 26 L101.4 112 Z" fill="#1a1208" />
      </g>
      <circle cx="100" cy="100" r="5.4" fill="url(#wc-br)" stroke="#3a2606" strokeWidth=".8" />
      <circle cx="100" cy="100" r="87" fill="url(#wc-gl)" />
      <path d="M32 62 A76 76 0 0 1 98 24" stroke="#fff" strokeOpacity=".4" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** بوصلة نحاسية: قرص يدور مع اتجاه الجهاز، وسهم ذهبي يشير إلى القبلة وفي رأسه الكعبة */
function BrassCompass({ rot, heading }: { rot: number; heading: number | null }) {
  const pt = (a: number, r: number) => [60 + r * Math.sin((a * Math.PI) / 180), 60 - r * Math.cos((a * Math.PI) / 180)];
  return (
    <svg className="pt-comp" viewBox="0 0 120 120" role="img" aria-label="اتجاه القبلة">
      <defs>
        <linearGradient id="cp-br" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0b8" /><stop offset=".35" stopColor="#b98a24" /><stop offset=".6" stopColor="#f2d57c" /><stop offset="1" stopColor="#7a5410" /></linearGradient>
        <radialGradient id="cp-dl" cx="40%" cy="35%" r="75%"><stop offset="0" stopColor="#1f3a33" /><stop offset="1" stopColor="#0a1a16" /></radialGradient>
      </defs>
      <circle cx="63" cy="66" r="55" fill="#000" opacity=".5" />
      <circle cx="60" cy="60" r="56" fill="url(#cp-br)" />
      <circle cx="60" cy="60" r="51" fill="#3a2606" />
      <circle cx="60" cy="60" r="49" fill="url(#cp-dl)" />
      <g style={{ transform: `rotate(${heading === null ? 0 : -heading}deg)`, transformOrigin: '60px 60px', transition: 'transform .2s' }}>
        {Array.from({ length: 72 }, (_, i) => {
          const [x1, y1] = pt(i * 5, i % 9 ? 43 : 39);
          const [x2, y2] = pt(i * 5, 46);
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e8c25a" strokeOpacity={i % 9 ? 0.5 : 0.95} strokeWidth={i % 9 ? 0.6 : 1.2} />;
        })}
        {[['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]].map(([t, a]) => {
          const [x, y] = pt(a as number, 31);
          return <text key={t as string} x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fill={a === 0 ? '#ff6a5a' : '#f1d77a'} style={{ fontFamily: 'var(--font-kufi), sans-serif', fontWeight: 700 }}>{t as string}</text>;
        })}
      </g>
      <g style={{ transform: `rotate(${rot}deg)`, transformOrigin: '60px 60px', transition: 'transform .2s' }}>
        <path d="M60 14 L66 62 L60 56 L54 62 Z" fill="#e8c25a" stroke="#6a4a0c" strokeWidth=".6" />
        <path d="M60 106 L64.5 62 L60 66 L55.5 62 Z" fill="#8a8a90" opacity=".85" />
        <text x="60" y="13" textAnchor="middle" fontSize="12">🕋</text>
      </g>
      <circle cx="60" cy="60" r="4.2" fill="url(#cp-br)" stroke="#3a2606" strokeWidth=".6" />
      <path d="M22 38 A44 44 0 0 1 58 14" stroke="#fff" strokeOpacity=".35" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function PrayerTimes() {
  const [city, setCity] = useState(0);
  const [myLoc, setMyLoc] = useState<{ lat: number; lng: number } | null>(null);
  const [locMsg, setLocMsg] = useState('');
  const [now, setNow] = useState<Date | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [after, setAfter] = useState(false);
  const [native, setNative] = useState(false);
  const [adhan, setAdhan] = useState(false);
  const [voice, setVoice] = useState(ADHANS[0].id);
  const [preview, setPreview] = useState<HTMLAudioElement | null>(null);
  const [rang, setRang] = useState<string | null>(null);

  useEffect(() => {
    try {
      const v = Number(localStorage.getItem('pt_city'));
      if (Number.isFinite(v) && v >= 0 && v < CITIES.length) setCity(v);
      const l = localStorage.getItem('pt_loc');
      if (l) {
        const o = JSON.parse(l) as { lat: number; lng: number };
        if (Number.isFinite(o.lat) && Number.isFinite(o.lng)) setMyLoc({ lat: o.lat, lng: o.lng });
      }
      setAdhan(localStorage.getItem('pt_adhan') === '1');
      const vv = localStorage.getItem('pt_voice');
      if (vv && ADHANS.some((a) => a.id === vv)) setVoice(vv);
    } catch {}
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20_000);
    const fp = nativeFp();
    if (fp) {
      setNative(true);
      fp.prayerAfterStatus?.().then((r) => setAfter(!!r.on)).catch(() => {});
    }
    return () => {
      clearInterval(t);
      setPreview((p) => {
        if (p) p.pause();
        return null;
      });
    };
  }, []);

  // بوصلة القبلة (لو الجهاز بيدّي اتجاه)
  useEffect(() => {
    function onOri(e: Event) {
      const ev = e as DeviceOrientationEvent & { webkitCompassHeading?: number };
      if (typeof ev.webkitCompassHeading === 'number') setHeading(ev.webkitCompassHeading);
      else if (typeof ev.alpha === 'number') setHeading((360 - ev.alpha) % 360);
    }
    window.addEventListener('deviceorientationabsolute', onOri as EventListener, true);
    return () => window.removeEventListener('deviceorientationabsolute', onOri as EventListener, true);
  }, []);

  const place: [string, number, number] = myLoc ? ['موقعي', myLoc.lat, myLoc.lng] : CITIES[city];
  const [cn, lat, lng] = place;

  // مزامنة تذكير ما بعد الصلاة (٥ أيام قدّام)
  useEffect(() => {
    const fp = nativeFp();
    if (!fp) return;
    const items: string[] = [];
    for (let i = 0; i < 5; i++) {
      const day = new Date();
      day.setDate(day.getDate() + i);
      const tm = computeTimes(day, lat, lng);
      for (const [k, name] of NAMES) {
        if (k === 'sunrise') continue;
        items.push(`${tm[k].getTime() + OFFSET_MIN * 60_000}|${name}`);
      }
    }
    fp.prayerAfterSet?.({ on: after, list: items.join(';') }).catch(() => {});
  }, [after, lat, lng, now?.toDateString()]);

  // تنبيه عند دخول وقت الصلاة: أندرويد يشغّل صوت الأذان نفسه ولو التطبيق مقفول (٧ أيام قدّام)
  useEffect(() => {
    const fp = nativeFp();
    if (!fp) return;
    const items: { at: number; title: string; text: string; tone: string }[] = [];
    if (adhan) {
      for (let i = 0; i < 7; i++) {
        const day = new Date();
        day.setDate(day.getDate() + i);
        const tm = computeTimes(day, lat, lng);
        for (const [k, name] of NAMES) {
          if (k === 'sunrise') continue;
          items.push({ at: tm[k].getTime(), title: `حان وقت صلاة ${name}`, text: `أذان ${ADHANS.find((a) => a.id === voice)?.name ?? ''} — مواقيت ${cn}. حيّ على الصلاة.`, tone: `adhan:${voice}` });
        }
      }
    }
    (fp as unknown as { eventsSet?: (o: unknown) => Promise<void> }).eventsSet?.({ group: 'adhan', items })?.catch?.(() => {});
  }, [adhan, lat, lng, cn, voice, now?.toDateString()]);

  // في المتصفح: أذان وإشعار وقت دخول الصلاة والتطبيق مفتوح
  useEffect(() => {
    if (native || !adhan || !now) return;
    const today = computeTimes(now, lat, lng);
    for (const k of DAY_KEYS) {
      const at = today[k];
      const diff = now.getTime() - at.getTime();
      if (diff < 0 || diff > 90_000) continue;
      const mark = `pt_rang_${dayKey(now)}_${k}`;
      try {
        if (localStorage.getItem(mark) === '1') return;
        localStorage.setItem(mark, '1');
      } catch {}
      const name = NAMES.find(([kk]) => kk === k)?.[1] ?? '';
      const a = new Audio(ADHANS.find((x) => x.id === voice)?.file ?? ADHANS[0].file);
      a.play().catch(() => {});
      setRang(name);
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification(`حان وقت صلاة ${name}`, { body: `مواقيت ${cn}`, icon: '/icons/icon-192.png' });
        }
      } catch {}
      return;
    }
  }, [now, adhan, native, lat, lng, cn, voice]);

  if (!now) return null;
  const today = computeTimes(now, lat, lng);
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const tmr = computeTimes(tomorrow, lat, lng);
  const upcoming = NAMES.filter(([k]) => k !== 'sunrise').find(([k]) => today[k] > now);
  const next = upcoming ? { name: upcoming[1], at: today[upcoming[0]] } : { name: 'الفجر', at: tmr.fajr };
  const mins = Math.max(0, Math.round((next.at.getTime() - now.getTime()) / 60000));
  const left = `${Math.floor(mins / 60).toLocaleString('ar-EG')} ساعة و${(mins % 60).toLocaleString('ar-EG')} دقيقة`;
  const q = qiblaBearing(lat, lng);
  const rot = heading === null ? q : q - heading;

  function useMyLocation() {
    setLocMsg('بنجيب موقعك…');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocMsg('جهازك مش بيدّي الموقع. اختار مدينتك من القائمة.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const o = { lat: p.coords.latitude, lng: p.coords.longitude };
        setMyLoc(o);
        setLocMsg('');
        try {
          localStorage.setItem('pt_loc', JSON.stringify(o));
        } catch {}
      },
      () => setLocMsg('مش قادر أجيب موقعك. اختار مدينتك من القائمة.'),
      { enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
    );
  }

  function toggleAdhan() {
    const v = !adhan;
    setAdhan(v);
    if (v) {
      (nativeFp() as unknown as { reminderRequestPermission?: () => Promise<void> } | null)?.reminderRequestPermission?.()?.catch?.(() => {});
      try {
        if (!native && typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission().catch(() => {});
      } catch {}
    }
    try {
      localStorage.setItem('pt_adhan', v ? '1' : '0');
    } catch {}
  }

  function pickVoice(id: string) {
    setVoice(id);
    try {
      localStorage.setItem('pt_voice', id);
    } catch {}
    const a = new Audio(ADHANS.find((x) => x.id === id)?.file ?? ADHANS[0].file);
    preview?.pause();
    setPreview(a);
    a.play().catch(() => {});
    window.setTimeout(() => a.pause(), 12_000);
  }

  return (
    <section className="content-card pt" id="s-times">
      <h2 className="section-title">مواقيت الصلاة والأذان</h2>

      <label className="pt-city">
        <span>المكان</span>
        <select
          value={myLoc ? -1 : city}
          onChange={(e) => {
            const v = Number(e.target.value);
            if (v === -1) {
              useMyLocation();
              return;
            }
            setMyLoc(null);
            setLocMsg('');
            setCity(v);
            try {
              localStorage.removeItem('pt_loc');
              localStorage.setItem('pt_city', String(v));
            } catch {}
          }}
        >
          <option value={-1}>📍 موقعي الحالي (GPS)</option>
          {CITIES.map((c, i) => (
            <option key={c[0]} value={i}>
              {c[0]}
            </option>
          ))}
        </select>
      </label>
      {locMsg && <p className="pt-note">{locMsg}</p>}

      <p className="pt-next">
        الصلاة القادمة: <b>{next.name}</b> {fmt(next.at)} — باقي {left}
      </p>

      {rang && (
        <p className="pt-rang">
          🕌 حان الآن وقت صلاة {rang}
          <button type="button" onClick={() => setRang(null)}>
            تم
          </button>
        </p>
      )}

      <WallClock now={now} marks={NAMES.filter(([k]) => k !== 'sunrise').map(([k]) => today[k])} nextAt={next.at} />

      <div className="pt-board">
        <div className="pt-board-h">لوحة المواقيت · {cn}</div>
        {NAMES.map(([k, name]) => (
          <div key={k} className={'pt-line' + (name === next.name && k !== 'sunrise' ? ' pt-lit' : '') + (k === 'sunrise' ? ' pt-sun' : '')}>
            <i className="pt-lamp" />
            <span>{name}</span>
            <em />
            <b>{fmt(today[k])}</b>
          </div>
        ))}
      </div>
      <p className="pt-note">
        الحساب بطريقة الهيئة المصرية العامة للمساحة: الفجر ١٩٫٥° والعشاء ١٧٫٥° والعصر على ظل المثل، والظهر بعد الزوال بدقيقتين، والعصر بزيادة دقيقة احتياطًا. المواقيت تُحسب لحظة بلحظة لتاريخ اليوم نفسه لا من جدول محفوظ.
      </p>

      <div className="pt-qibla">
        <BrassCompass rot={rot} heading={heading} />
        <div>
          <b>القبلة من {cn}</b>
          <p>
            {Math.round(q).toLocaleString('ar-EG')}° من الشمال{' '}
            {heading === null
              ? '(حرّك الموبايل ليتحرك السهم، أو ثبّته على الشمال)'
              : '— وجّه السهم لأعلى الشاشة'}
          </p>
        </div>
      </div>

      <div className="pt-adhan">
        <div className="pt-adhan-h">🔊 الأذان</div>
        <div className="pt-voices">
          <span className="pt-voices-h">صوت المؤذن</span>
          {ADHANS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={'pt-voice' + (a.id === voice ? ' pt-voice-on' : '')}
              onClick={() => pickVoice(a.id)}
            >
              <i className="pt-voice-dot" />
              {a.name}
              {a.id === voice ? <b>✓</b> : null}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="pt-toggle"
          onClick={() => {
            const a = new Audio(ADHANS.find((x) => x.id === voice)?.file ?? ADHANS[0].file);
            preview?.pause();
            setPreview(a);
            a.play().catch(() => {});
            window.setTimeout(() => a.pause(), 15_000);
          }}
        >
          ▶ اسمع الأذان (١٥ ثانية)
        </button>
        <button type="button" className={'pt-toggle' + (adhan ? ' pt-toggle-on' : '')} onClick={toggleAdhan}>
          {adhan ? '✓ ' : ''}أذّن عند دخول وقت كل صلاة
        </button>
        <p className="pt-note">
          {native
            ? 'في التطبيق يشتغل الأذان بصوت المؤذن المختار ولو التطبيق مقفول، بشرط السماح بالإشعارات والمنبّهات.'
            : 'في المتصفح يشتغل الأذان والإشعار والتطبيق مفتوح. ثبّت التطبيق على الموبايل علشان يشتغل وهو مقفول.'}
        </p>
      </div>

      {native && (
        <button type="button" className={'pt-toggle' + (after ? ' pt-toggle-on' : '')} onClick={() => setAfter(!after)}>
          {after ? '✓ ' : ''}ذكّرني بالصلاة على النبي ﷺ بعد كل صلاة بـ{OFFSET_MIN.toLocaleString('ar-EG')} دقايق
        </button>
      )}

      <style>{`
        /* آخر سطر في الركن كان بينزل تحت شريط التنقل السفلي */
        section.pt { padding-bottom: calc(104px + env(safe-area-inset-bottom, 0px)); }
        .pt-city { display:flex; align-items:center; justify-content:space-between; gap:10px; font-family: var(--font-kufi), sans-serif; color:#f1d77a; margin-bottom:10px; }
        .pt-city select { flex:1; max-width:62%; padding:10px; border-radius:12px; background:rgba(255,255,255,.06); color:#fff1c4; border:1px solid rgba(232,194,90,.4); font-family: inherit; }
        .pt-next { font-family: var(--font-kufi), sans-serif; text-align:center; color:#fff1c4; margin:8px 0 12px; }
        .pt-rang { display:flex; align-items:center; justify-content:center; gap:10px; font-family: var(--font-kufi), sans-serif; color:#0b2019; background:linear-gradient(180deg,#ffe9a8,#e8c25a); border-radius:12px; padding:10px; margin:0 0 12px; font-weight:700; }
        .pt-rang button { border:0; border-radius:8px; padding:6px 12px; background:#0b2019; color:#ffe9a8; font-family:inherit; }
        .pt-clock { display:block; width:210px; max-width:70%; margin:0 auto 14px; filter: drop-shadow(0 8px 10px rgba(0,0,0,.6)); }
        .pt-comp { flex:none; width:112px; height:112px; filter: drop-shadow(0 5px 6px rgba(0,0,0,.6)); }
        .pt-board { border-radius:16px; padding:10px 12px 8px; background: radial-gradient(ellipse at 50% 0, rgba(255,255,255,.07), transparent 60%), repeating-linear-gradient(115deg, #0e2a22 0 14px, #0b2019 14px 15px), #0d261e; border:3px solid #b98a24; box-shadow: 0 0 0 1px #3a2606, 0 8px 16px rgba(0,0,0,.65), inset 0 0 22px rgba(0,0,0,.6); }
        .pt-board-h { text-align:center; font-family: var(--font-ruqaa), serif; font-size:1.05rem; color:#f1d77a; padding-bottom:6px; margin-bottom:4px; border-bottom:1px solid rgba(232,194,90,.4); text-shadow:0 1px 0 #000; }
        .pt-line { display:flex; align-items:center; gap:10px; padding:7px 4px; font-family: var(--font-kufi), sans-serif; color:#e8dcb8; border-radius:8px; }
        .pt-line span { font-size:1rem; }
        .pt-line em { flex:1; border-bottom:2px dotted rgba(232,194,90,.35); height:0; margin-top:8px; }
        .pt-line b { font-size:1.1rem; color:#f1d77a; text-shadow:0 1px 0 #000; font-variant-numeric: tabular-nums; }
        .pt-lamp { width:9px; height:9px; border-radius:50%; background:#2a3a33; box-shadow: inset 0 1px 2px #000; flex:none; }
        .pt-sun { opacity:.78; }
        .pt-lit { background: linear-gradient(90deg, rgba(255,201,58,.22), rgba(255,201,58,.06)); box-shadow: 0 0 14px rgba(255,201,58,.25); }
        .pt-lit .pt-lamp { background: radial-gradient(circle at 40% 35%, #fff5c0, #ffc93a 60%, #b8860b); box-shadow: 0 0 10px 2px rgba(255,201,58,.85); animation: pt-pulse 2.2s ease-in-out infinite; }
        .pt-lit b, .pt-lit span { color:#fff4c4; }
        @keyframes pt-pulse { 0%,100% { opacity:1 } 50% { opacity:.65 } }
        .pt-note { font-size:.9rem; opacity:.85; margin:12px 0; line-height:1.85; }
        .pt-qibla { display:flex; align-items:center; gap:14px; padding:12px; border-radius:14px; background:rgba(255,255,255,.04); margin-bottom:12px; }
        .pt-qibla p { margin:4px 0 0; font-size:.8rem; opacity:.8; }
        .pt-adhan { display:grid; gap:10px; padding:14px; border-radius:16px; background:rgba(255,255,255,.04); border:1px solid rgba(232,194,90,.25); margin-bottom:12px; }
        .pt-voices { display:grid; gap:8px; }
        .pt-voices-h { font-family: var(--font-kufi), sans-serif; color:#f1d77a; font-size:.95rem; }
        .pt-voice { display:flex; align-items:center; gap:10px; width:100%; text-align:right; padding:12px 14px; border-radius:12px; border:1px solid rgba(232,194,90,.35); background:rgba(255,255,255,.03); color:#fff1c4; font-family: var(--font-kufi), sans-serif; font-size:.95rem; cursor:pointer; }
        .pt-voice b { margin-inline-start:auto; color:#e8c25a; }
        .pt-voice-dot { width:9px; height:9px; border-radius:50%; background:#2a3a33; flex:none; }
        .pt-voice-on { background:rgba(232,194,90,.16); border-color:#e8c25a; }
        .pt-voice-on .pt-voice-dot { background: radial-gradient(circle at 40% 35%, #fff5c0, #ffc93a 60%, #b8860b); box-shadow:0 0 8px 1px rgba(255,201,58,.7); }
        .pt-adhan-h { font-family: var(--font-ruqaa), serif; color:#f1d77a; font-size:1.05rem; }
        .pt-toggle { width:100%; padding:12px; border-radius:14px; border:1px solid rgba(232,194,90,.4); background:transparent; color:#fff1c4; font-family: var(--font-kufi), sans-serif; cursor:pointer; }
        .pt-toggle-on { background:rgba(232,194,90,.18); border-color:#e8c25a; }
      `}</style>
    </section>
  );
}

const PrayerTimesMemo = __memo(PrayerTimes);
export { PrayerTimesMemo as PrayerTimes };

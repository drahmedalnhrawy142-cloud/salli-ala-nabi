'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { loadTajweed, toAr, type QData, type TJ } from './data';

// تجويد متحرك: مؤشر يمشي على الآيات بإيقاع التلاوة، وكل حكم يُرسم بحركة:
// المد يتطاول بعدد حركاته، والغنّة تنبض، والقلقلة ترتدّ، والتفخيم يكبّر الحرف، والإخفاء والإدغام يذوبان.
// أماكن الأحكام من بيانات التجويد المضمّنة في التطبيق (tajweed.json)، والتفخيم من حروف الاستعلاء السبعة (خُصَّ ضغطٍ قِظ).

type Kind = 'madd' | 'ghunnah' | 'qalqalah' | 'blend' | 'silent' | 'heavy' | 'plain';
type Seg = { t: string; kind: Kind; beats: number; label: string; word: number };

const RULE: Record<string, { kind: Kind; beats: number; label: string }> = {
  ghunnah: { kind: 'ghunnah', beats: 2, label: 'غنّة — حركتان' },
  ikhfa: { kind: 'blend', beats: 2, label: 'إخفاء — يُخفى النون بغنّة' },
  ikhfa_shafawi: { kind: 'blend', beats: 2, label: 'إخفاء شفوي' },
  idghaam_ghunnah: { kind: 'blend', beats: 2, label: 'إدغام بغنّة' },
  idghaam_shafawi: { kind: 'blend', beats: 2, label: 'إدغام شفوي' },
  idghaam_mutajanisayn: { kind: 'blend', beats: 1, label: 'إدغام متجانسين' },
  idghaam_mutaqaribayn: { kind: 'blend', beats: 1, label: 'إدغام متقاربين' },
  idghaam_no_ghunnah: { kind: 'blend', beats: 1, label: 'إدغام بلا غنّة' },
  iqlab: { kind: 'blend', beats: 2, label: 'إقلاب' },
  qalqalah: { kind: 'qalqalah', beats: 1.5, label: 'قلقلة — اضطراب الصوت' },
  madd_2: { kind: 'madd', beats: 2, label: 'مدّ طبيعي — حركتان' },
  madd_246: { kind: 'madd', beats: 4, label: 'مدّ عارض/لين — ٢ أو ٤ أو ٦' },
  madd_muttasil: { kind: 'madd', beats: 5, label: 'مدّ متصل — ٤ إلى ٥ حركات' },
  madd_munfasil: { kind: 'madd', beats: 5, label: 'مدّ منفصل — ٤ إلى ٥ حركات' },
  madd_6: { kind: 'madd', beats: 6, label: 'مدّ لازم — ٦ حركات' },
  hamzat_wasl: { kind: 'silent', beats: 0.3, label: 'همزة وصل — لا تُنطق' },
  lam_shamsiyyah: { kind: 'silent', beats: 0.3, label: 'لام شمسية — لا تُنطق' },
  silent: { kind: 'silent', beats: 0.3, label: 'حرف لا يُنطق' },
};
const HEAVY = 'خصضغطقظ';
const MARK = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/;

function buildSegs(text: string, marks: number[], rules: string[]): Seg[] {
  const out: Seg[] = [];
  const spans: { b: number; e: number; r: (typeof RULE)[string] }[] = [];
  for (let m = 0; m < marks.length; m += 3) {
    const r = RULE[rules[marks[m]]];
    if (r) spans.push({ r, b: marks[m + 1], e: marks[m + 2] });
  }
  spans.sort((x, y) => x.b - y.b);
  let word = 0;
  let pos = 0;
  const pushPlain = (from: number, to: number) => {
    // نقسّم النص العادي كلمةً كلمة، ونفرد حروف التفخيم
    let buf = '';
    let bw = word;
    const flush = () => {
      if (buf) out.push({ t: buf, kind: 'plain', beats: 0, label: '', word: bw });
      buf = '';
    };
    for (let i = from; i < to; i++) {
      const ch = text[i];
      if (ch === ' ') {
        flush();
        word++;
        out.push({ t: ' ', kind: 'plain', beats: 0, label: '', word });
        bw = word;
        continue;
      }
      if (HEAVY.includes(ch)) {
        flush();
        // الحرف مع علاماته
        let j = i + 1;
        let g = ch;
        while (j < to && MARK.test(text[j])) g += text[j++];
        out.push({ t: g, kind: 'heavy', beats: 0.6, label: 'تفخيم — حرف استعلاء', word });
        i = j - 1;
        bw = word;
        continue;
      }
      buf += ch;
    }
    flush();
  };
  for (const s of spans) {
    if (s.b < pos || s.e <= s.b) continue;
    if (s.b > pos) pushPlain(pos, s.b);
    // الحكم قد يقطع كلمة: نحسب الكلمات داخله
    out.push({ t: text.slice(s.b, s.e), kind: s.r.kind, beats: s.r.beats, label: s.r.label, word });
    for (let i = s.b; i < s.e; i++) if (text[i] === ' ') word++;
    pos = s.e;
  }
  if (pos < text.length) pushPlain(pos, text.length);
  return out;
}

const BEAT = 0.3; // ثانية للحركة الواحدة عند السرعة ١

export function TajweedMotion({ data, startIdx, onClose }: { data: QData; startIdx: number; onClose: () => void }) {
  const [tj, setTj] = useState<TJ | null>(null);
  const [ai, setAi] = useState(startIdx);
  const [cur, setCur] = useState(-1);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    loadTajweed().then(setTj).catch(() => {});
  }, []);

  const aya = data.ayas[ai];
  const segs = useMemo(() => (tj && aya ? buildSegs(aya[4], tj.a[ai] || [], tj.rules) : []), [tj, aya, ai]);

  // الآية الجديدة تبدأ من أولها
  useEffect(() => {
    setCur(-1);
  }, [ai]);

  // مدة الجزء الحالي بالثواني
  function dur(s: Seg): number {
    if (s.t === ' ') return 0.04;
    if (s.kind === 'plain') return Math.max(0.12, s.t.replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, '').length * 0.1);
    return Math.max(0.2, s.beats * BEAT);
  }

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    if (!playing || !segs.length) return;
    const next = cur + 1;
    if (next >= segs.length) {
      timer.current = setTimeout(() => {
        if (ai + 1 < data.ayas.length) setAi(ai + 1);
        else setPlaying(false);
      }, 700 / speed);
      return;
    }
    const wait = cur < 0 ? 400 : dur(segs[cur]) * 1000;
    timer.current = setTimeout(() => setCur(next), wait / speed);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, cur, segs, speed, ai]);

  const act = cur >= 0 ? segs[cur] : null;
  const curWord = act ? act.word : -1;
  const sura = aya ? data.suras[aya[0] - 1] : null;

  const style = (s: Seg, i: number): React.CSSProperties => {
    const on = i === cur;
    const past = i < cur;
    const d = dur(s) / speed;
    const base: React.CSSProperties = { display: 'inline', ['--d' as string]: `${d}s` };
    if (s.kind === 'plain') return base;
    if (!on) return base;
    return { ...base, display: 'inline-block' };
  };

  return (
    <div className="tm" dir="rtl">
      <div className="tm-top">
        <button type="button" className="tm-x" onClick={onClose} aria-label="إغلاق">
          ✕
        </button>
        <b>تجويد متحرك</b>
        <select
          className="tm-sel"
          value={aya ? aya[0] : 1}
          onChange={(e) => {
            const n = Number(e.target.value);
            const i = data.ayas.findIndex((a) => a[0] === n);
            if (i >= 0) setAi(i);
          }}
          aria-label="السورة"
        >
          {data.suras.map((s, i) => (
            <option key={i} value={i + 1}>
              {i + 1}. {s.name}
            </option>
          ))}
        </select>
      </div>

      <div className="tm-stage">
        {!tj && <p className="tm-load">جارٍ التحميل…</p>}
        <div className="tm-text">
          {(() => {
            const groups: { w: number; items: number[] }[] = [];
            segs.forEach((s, i) => {
              if (s.t === ' ') {
                groups.push({ w: -1, items: [i] });
                return;
              }
              const g = groups[groups.length - 1];
              if (g && g.w === s.word) g.items.push(i);
              else groups.push({ w: s.word, items: [i] });
            });
            return groups.map((g, gi) =>
              g.w < 0 ? (
                ' '
              ) : (
                <span key={gi} className="tm-wd">
                  {g.items.map((i) => {
                    const s = segs[i];
                    const on = i === cur;
                    const past = i < cur;
                    const cls = `tm-s tm-${s.kind}${on ? ' on' : ''}${past ? ' past' : ''}${s.word === curWord ? ' w' : ''}`;
                    const st = style(s, i);
                    if (s.kind === 'madd') (st as Record<string, string>)['--sx'] = String(1 + Math.min(1.3, s.beats * 0.2));
                    return (
                      <span key={i} className={cls} style={st}>
                        {s.t}
                      </span>
                    );
                  })}
                </span>
              )
            );
          })()}
          <span className="tm-n">﴿{toAr(aya ? aya[1] : 1)}﴾</span>
        </div>
        <div className="tm-cap">{act && act.label ? act.label : '\u00a0'}</div>
        <div className="tm-sub">
          {sura ? `سورة ${sura.name}` : ''} • آية {toAr(aya ? aya[1] : 1)}
        </div>
      </div>

      <div className="tm-ctl">
        <button type="button" onClick={() => setAi(Math.max(0, ai - 1))} aria-label="الآية السابقة">
          ›
        </button>
        <button type="button" className="tm-play" onClick={() => setPlaying(!playing)} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>
          {playing ? '❚❚' : '▶'}
        </button>
        <button type="button" onClick={() => setAi(Math.min(data.ayas.length - 1, ai + 1))} aria-label="الآية التالية">
          ‹
        </button>
        <label className="tm-sp">
          السرعة
          <input type="range" min={0.5} max={1.8} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
          <span>{speed.toFixed(1)}×</span>
        </label>
      </div>
      <p className="tm-note">الحركة توضيحية لأماكن الأحكام وأزمنتها التقريبية، وليست بديلًا عن التلقّي من مقرئ متقن.</p>

      <style jsx global>{`
        .tm { position: fixed; inset: 0; z-index: 200; display: flex; flex-direction: column; background: radial-gradient(ellipse at 50% 30%, #1d1608, #060403 75%); color: #f7ebc1; font-family: var(--font-kufi), sans-serif; padding-top: env(safe-area-inset-top, 0px); }
        .tm-top { display: flex; align-items: center; gap: 10px; padding: 10px 12px; color: #f1d77a; }
        .tm-top b { flex: 1; font-size: 17px; }
        .tm-x { width: 38px; height: 38px; border-radius: 12px; border: 1px solid rgba(232,194,90,.4); background: rgba(40,28,8,.7); color: #f1d77a; font-size: 18px; }
        .tm-sel { max-width: 46%; background: #120d05; color: #f7ebc1; border: 1px solid rgba(232,194,90,.4); border-radius: 10px; padding: 8px; font-size: 14px; }
        .tm-stage { flex: 1; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 8px 16px; overflow: hidden; }
        .tm-text { font-family: 'KFGQPC Hafs', 'Amiri Quran', serif; font-size: clamp(30px, 8.2vw, 46px); line-height: 2.5; text-align: center; color: #e9dcae; max-height: 62vh; overflow-y: auto; }
        .tm-wd { white-space: nowrap; }
        .tm-s { transition: color .25s, opacity .25s, text-shadow .25s; }
        .tm-s.w { color: #fff6d2; }
        .tm-n { color: #c9a24a; font-size: .7em; margin-inline-start: 6px; }
        .tm-madd.past { color: #e0746f; } .tm-ghunnah.past { color: #5fc4a3; } .tm-qalqalah.past { color: #6f9be0; }
        .tm-blend.past { color: #62b9cc; } .tm-silent.past { color: #77797f; } .tm-heavy.past { color: #e0a14a; }
        .tm-madd.on { color: #ff8a84; text-shadow: 0 0 14px rgba(255,138,132,.7); transform-origin: center; animation: tmMadd var(--d) ease-out forwards; }
        .tm-ghunnah.on { color: #6ee0bb; animation: tmPulse calc(var(--d) / 2) ease-in-out 2; }
        .tm-qalqalah.on { color: #8db4ff; animation: tmBounce var(--d) ease-out; }
        .tm-blend.on { color: #7fd6e8; animation: tmFade var(--d) ease-in-out forwards; }
        .tm-silent.on { color: #8a8c92; opacity: .45; }
        .tm-heavy.on { color: #ffb95a; text-shadow: 0 0 16px rgba(255,185,90,.65); animation: tmHeavy var(--d) ease-out forwards; }
        @keyframes tmMadd { from { transform: scaleX(1); } to { transform: scaleX(var(--sx)); } }
        @keyframes tmPulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.22); text-shadow: 0 0 18px rgba(110,224,187,.8); } }
        @keyframes tmBounce { 0% { transform: translateY(0); } 25% { transform: translateY(-14px); } 50% { transform: translateY(0); } 70% { transform: translateY(-6px); } 100% { transform: translateY(0); } }
        @keyframes tmFade { 0% { opacity: 1; filter: blur(0); } 70% { opacity: .55; filter: blur(1.5px); } 100% { opacity: .8; filter: blur(0); } }
        @keyframes tmHeavy { from { transform: scale(1); } to { transform: scale(1.35); } }
        .tm-cap { min-height: 28px; margin-top: 10px; font-size: 17px; color: #f1d77a; }
        .tm-sub { margin-top: 4px; font-size: 12.5px; color: rgba(247,235,193,.6); }
        .tm-ctl { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 10px 12px; flex-wrap: wrap; }
        .tm-ctl button { width: 48px; height: 48px; border-radius: 14px; border: 1px solid rgba(232,194,90,.4); background: rgba(40,28,8,.7); color: #f1d77a; font-size: 22px; }
        .tm-ctl .tm-play { width: 64px; background: linear-gradient(180deg,#c9a24a,#8a6a1f); color: #1a1204; }
        .tm-sp { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #f7ebc1; }
        .tm-sp input { width: 120px; }
        .tm-note { text-align: center; font-size: 11.5px; color: rgba(247,235,193,.5); margin: 0; padding: 0 16px calc(12px + env(safe-area-inset-bottom, 0px)); }
        .tm-load { color: #f1d77a; }
      `}</style>
    </div>
  );
}

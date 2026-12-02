'use client';

import { gardenAdd } from '@/components/garden/store';
import { memo as __memo } from 'react';
import { useEffect, useState } from 'react';
import { autoMark } from '@/components/autoTrack';
import { V } from '@/components/quran/verses';
import { QuranText } from '@/components/quran/QuranText';
import { WAKING } from '@/components/adhkarWaking';
import { HISN, type HisnItem } from '@/components/adhkarHisn';

type Item = { id: string; text: string; count: number; source: string; quran?: boolean };

const KURSI = V.KURSI;

const SURAS = [V.IKHLAS, V.FALAQ, V.NAS].join('\n');

const BAQARA_END = V.BAQARA_END;

const QMAP = { KURSI, SURAS, BAQARA: BAQARA_END } as const;
function fromHisn(arr: HisnItem[], over: Record<string, string> = {}): Item[] {
  return arr.map((h) => ({
    id: h.id,
    count: h.count,
    source: over[h.id] || h.source,
    ...(h.q ? { text: QMAP[h.q], quran: true } : { text: h.text || '' }),
  }));
}

// الصباح والمساء: القائمة كاملة من «حصن المسلم»؛ كل وقت بصيغته فقط (صيغة المساء من إشارات الكتاب نفسه).
const MORNING: Item[] = fromHisn(HISN.MS.filter((h) => h.only !== 'e'));
const EVENING: Item[] = fromHisn(HISN.MS.filter((h) => h.only !== 'm').map((h) => (h.te ? { ...h, text: h.te } : h)));

const AFTER_PRAYER: Item[] = [
  { id: 'istighfar', text: 'أستغفر الله', count: 3, source: 'ثلاثًا بعد السلام — رواه مسلم' },
  { id: 'salam', text: 'اللهم أنت السلام ومنك السلام، تباركت يا ذا الجلال والإكرام', count: 1, source: 'رواه مسلم' },
  { id: 'la', text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير، اللهم لا مانع لما أعطيت، ولا معطي لما منعت، ولا ينفع ذا الجَدِّ منك الجَدُّ', count: 1, source: 'رواه البخاري ومسلم' },
  { id: 'sub33', text: 'سبحان الله', count: 33, source: 'رواه مسلم' },
  { id: 'ham33', text: 'الحمد لله', count: 33, source: 'رواه مسلم' },
  { id: 'akb33', text: 'الله أكبر', count: 33, source: 'رواه مسلم' },
  { id: 'tamam', text: 'لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير', count: 1, source: 'تمام المائة — رواه مسلم' },
  { id: 'kursi', text: KURSI, quran: true, count: 1, source: 'آية الكرسي دبر كل صلاة — رواه النسائي في الكبرى وصححه الألباني' },
  { id: 'suras', text: SURAS, quran: true, count: 1, source: 'المعوذات دبر كل صلاة — رواه أبو داود والترمذي وصححه الألباني' },
  ...fromHisn(HISN.AP),
];

const SLEEP: Item[] = fromHisn(HISN.SL, {
  sl0: 'حصن المسلم — أذكار النوم: يجمع كفّيه ثم ينفث فيهما ويقرأ المعوّذات، ثم يمسح بهما ما استطاع من جسده، ثلاث مرات',
});

type Period = 'm' | 'e' | 'p' | 's' | 'w';

function dayStr() {
  return new Date().toLocaleDateString('en-CA');
}
function nowPeriod(): Period {
  return new Date().getHours() < 14 ? 'm' : 'e';
}

function AdhkarCard() {
  const [period, setPeriod] = useState<Period>('m');
  const [done, setDone] = useState<Record<string, number>>({});
  const items =
    period === 'm' ? MORNING : period === 'e' ? EVENING : period === 'p' ? AFTER_PRAYER : period === 'w' ? (WAKING as Item[]) : SLEEP;
  const key = `adhkar_${dayStr()}_${period}`;

  useEffect(() => {
    setPeriod(nowPeriod());
    const onPeriod = (e: Event) => {
      const v = (e as CustomEvent<string>).detail;
      if (v === 'm' || v === 'e') setPeriod(v);
    };
    window.addEventListener('adhkar-period', onPeriod);
    return () => window.removeEventListener('adhkar-period', onPeriod);
  }, []);

  useEffect(() => {
    try {
      setDone(JSON.parse(localStorage.getItem(key) || '{}') || {});
    } catch {
      setDone({});
    }
  }, [key]);

  function tap(it: Item) {
    const cur = done[it.id] || 0;
    if (cur >= it.count) return;
    gardenAdd(1);
    const next = { ...done, [it.id]: cur + 1 };
    setDone(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      if (cur + 1 === it.count && navigator.vibrate) navigator.vibrate(30);
      if (items.every((x) => (next[x.id] || 0) >= x.count)) {
        const id = ({ m: 'morning', e: 'evening', p: 'afterp', s: 'sleep' } as Record<string, string>)[period];
        if (id) autoMark(id);
      }
    } catch {}
  }

  const finished = items.filter((it) => (done[it.id] || 0) >= it.count).length;
  const n = (v: number) => v.toLocaleString('ar-EG');

  return (
    <section className="content-card adhkar">
      <h2 className="section-title">أذكار اليوم</h2>

      <div className="ad-tabs">
        {(
          [
            ['m', 'الصباح'],
            ['e', 'المساء'],
            ['p', 'بعد الصلاة'],
            ['s', 'النوم'],
            ['w', 'الاستيقاظ'],
          ] as [Period, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={period === id ? 'ad-tab ad-on' : 'ad-tab'}
            onClick={() => setPeriod(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <p className="ad-progress">
        أتممت {n(finished)} من {n(items.length)}
      </p>

      {items.map((it) => {
        const c = done[it.id] || 0;
        const ok = c >= it.count;
        return (
          <button
            type="button"
            key={it.id}
            className={ok ? 'ad-item ad-done' : 'ad-item'}
            onClick={() => tap(it)}
          >
            <span className="ad-text">{it.quran ? <QuranText text={it.text} /> : it.text}</span>
            <span className="ad-source">{it.source}</span>
            <span className="ad-count">
              {ok ? '✓ تم' : `${n(c)} / ${n(it.count)}`}
            </span>
          </button>
        );
      })}
      <p className="ad-note">اضغط على الذكر في كل مرة تقوله.</p>

      <style>{`
        .ad-tabs { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin-bottom: 10px; }
        .ad-tab { font-family: var(--font-ruqaa), var(--font-kufi), serif; font-size: 16px; font-weight: 700; padding: 7px 16px; border-radius: 12px; border: 1.5px solid #c9a032; background: linear-gradient(180deg, #3d0b19, #1d050c); color: #e8c25a; cursor: pointer; box-shadow: inset 0 0 0 2px #260711, inset 0 0 0 3px rgba(232,194,90,.35); }
        .ad-on { background: linear-gradient(180deg, #e8c25a, #b8902f); color: #2a0610; text-shadow: 0 1px 0 rgba(255,240,184,.5); box-shadow: 0 0 10px rgba(232,194,90,.45), inset 0 1px 0 #fff0b8; }
        .ad-progress { font-family: var(--font-ruqaa), serif; font-size: 17px; color: #f3d77a; margin: 6px 0 12px; }
        .ad-item { position: relative; display: block; width: 100%; text-align: center; margin-bottom: 14px; padding: 20px 16px 16px; border-radius: 18px; border: 1.5px solid #c9a032; background: radial-gradient(120% 70% at 50% 0%, rgba(150,38,58,.4), transparent 70%), repeating-linear-gradient(45deg, rgba(255,255,255,.03) 0 2px, transparent 2px 5px), linear-gradient(180deg, #34091a, #1a050b); box-shadow: inset 0 0 0 3px #260711, inset 0 0 0 4px rgba(232,194,90,.4), 0 5px 12px rgba(0,0,0,.5); color: #fff1c4; cursor: pointer; }
        .ad-item::before { content: ''; position: absolute; top: -9px; left: 50%; width: 20px; height: 20px; transform: translateX(-50%) rotate(-20deg); background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23e8c25a' d='M15.5 3.2A9 9 0 1 0 20.8 15 7.2 7.2 0 0 1 15.5 3.2z'/%3E%3C/svg%3E") center/contain no-repeat; filter: drop-shadow(0 0 3px rgba(232,194,90,.6)); }
        .ad-item:active { transform: scale(.99); }
        .ad-done { opacity: .6; border-color: #fff0b8; }
        .ad-text { display: block; white-space: pre-line; font-family: var(--font-ruqaa), serif; font-size: 1.25rem; line-height: 2.2; }
        .ad-source { display: block; margin-top: 10px; padding-top: 8px; border-top: 1px dashed rgba(232,194,90,.35); font-family: var(--font-ruqaa), serif; font-size: .9rem; color: #c9a24a; line-height: 1.8; }
        .ad-count { display: inline-block; margin-top: 10px; padding: 4px 18px; border-radius: 999px; border: 1.5px solid #d9ae3c; background: radial-gradient(circle at 35% 28%, #5a1424, #1d050c 80%); font-family: var(--font-kufi), sans-serif; font-weight: 700; color: #f3d77a; box-shadow: inset 0 2px 5px rgba(0,0,0,.6); }
        .ad-note { font-family: var(--font-ruqaa), serif; opacity: .65; margin: 4px 0 0; }
      `}</style>
    </section>
  );
}

const AdhkarCardMemo = __memo(AdhkarCard);
export { AdhkarCardMemo as AdhkarCard };

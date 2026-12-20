'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { audioSrc, clipDownloaded, downloadClip, deleteClip } from './audio';
import { lsGet, lsSet, toAr } from './data';

/**
 * «الابتهالات»: ابتهالات مصرية مشهورة — لكل مبتهل مقطعه اللي الناس بتعرفه.
 * كل مقطع ملف واحد قصير (٣–٨ دقايق) محفوظ في الريبو، فبيتحمّل على الجهاز ويشتغل بلا نت.
 */

type Clip = { id: string; t: string; note: string; file: string; mins: number };

type Munshed = { id: string; name: string; clips: Clip[] };

const BASE = 'https://raw.githubusercontent.com/drahmedalnhrawy142-cloud/salli-ala-nabi/feature/arabic-frontend/';

const MUNSHEDS: Munshed[] = [
  {
    id: 'naqshabandi',
    name: 'سيد النقشبندي',
    clips: [
      {
        id: 'naqsh-dhunub',
        t: 'يا رب إن عظمت ذنوبي كثرة',
        note: '٤:٣٤ · أشهر ابتهالاته · ساوند كلاود',
        file: BASE + 'naqshabandi.mp3',
        mins: 5,
      },
      {
        id: 'naqsh-aghib',
        t: 'أغيب وذو اللطائف لا يغيب',
        note: '٣:٣٧ · ابتهال · ساوند كلاود',
        file: BASE + 'naqsh_aghib.mp3',
        mins: 4,
      },
      {
        id: 'naqsh-mawlay',
        t: 'مولاي إني ببابك',
        note: '٦:١٢ · ابتهال · ساوند كلاود',
        file: BASE + 'naqsh_mawlay.mp3',
        mins: 6,
      },
    ],
  },
  {
    id: 'bahtimi',
    name: 'كامل يوسف البهتيمي',
    clips: [
      {
        id: 'bahtimi-wajd',
        t: 'فؤادي غدا من شدة الوجد في ظمأ',
        note: '٧:٣٩ · ابتهال · ساوند كلاود',
        file: BASE + 'bahtimi_ibt.mp3',
        mins: 8,
      },
    ],
  },
  {
    id: 'rifat',
    name: 'محمد رفعت',
    clips: [
      {
        id: 'rifat-umri',
        t: 'عمري عليك تشوقا قضيته',
        note: '٢:٠٢ · ابتهال · ساوند كلاود',
        file: BASE + 'rifat_ibt.mp3',
        mins: 2,
      },
    ],
  },
  {
    id: 'toubar',
    name: 'نصر الدين طوبار',
    clips: [
      {
        id: 'toubar-duha',
        t: 'الضحى ما غاب عني',
        note: '٧:٢٢ · ابتهال · ساوند كلاود',
        file: BASE + 'toubar.mp3',
        mins: 7,
      },
    ],
  },
  {
    id: 'fayoumi',
    name: 'محمد الفيومي',
    clips: [
      {
        id: 'fayoumi-ilahi',
        t: 'إلهي يا سميع ويا بصير',
        note: '٧:١٥ · ابتهال · ساوند كلاود',
        file: BASE + 'fayoumi_ibt.mp3',
        mins: 7,
      },
    ],
  },
  {
    id: 'fashni',
    name: 'طه الفشني',
    clips: [
      {
        id: 'fashni-humum',
        t: 'كن عن همومك معرضا',
        note: '٤:٠٣ · ابتهال · ساوند كلاود',
        file: BASE + 'fashni_ibt.mp3',
        mins: 4,
      },
    ],
  },
  {
    id: 'omran',
    name: 'محمد عمران',
    clips: [
      {
        id: 'omran-lutf',
        t: 'فكم لله من لطف خفي',
        note: '٤:٢١ · ابتهال · ساوند كلاود',
        file: BASE + 'omran_ibt.mp3',
        mins: 4,
      },
      {
        id: 'omran-antalladhi',
        t: 'أنت الذي لما رفعت إلى السماء',
        note: '٥:١٦ · ابتهال · ساوند كلاود',
        file: BASE + 'omran_antalladhi.mp3',
        mins: 5,
      },
    ],
  },
];

export function EgyptianIbtihalat() {
  const [mid, setMid] = useState<string>(() => lsGet('ibt_munshid', MUNSHEDS[0]?.id ?? 'naqshabandi'));
  const m = MUNSHEDS.find((x) => x.id === mid) ?? MUNSHEDS[0];
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [prog, setProg] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState('');
  const [now, setNow] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const stops = useRef<Record<string, { v: boolean }>>({});
  const url = useRef<string>('');

  const refresh = useCallback(async () => {
    const next: Record<string, boolean> = {};
    for (const c of m.clips) next[c.id] = await clipDownloaded(c.file);
    setHave(next);
  }, [m]);
  useEffect(() => { refresh(); }, [refresh]);

  useEffect(() => {
    const a = new Audio();
    a.preload = 'none';
    a.addEventListener('ended', () => setPlaying(false));
    a.addEventListener('pause', () => setPlaying(false));
    a.addEventListener('play', () => setPlaying(true));
    audio.current = a;
    return () => {
      a.pause();
      if (url.current) URL.revokeObjectURL(url.current);
      audio.current = null;
    };
  }, []);

  function stopAll() {
    audio.current?.pause();
    setPlaying(false);
    setNow(null);
  }

  const pick = (id: string) => {
    setMid(id);
    lsSet('ibt_munshid', id);
    stopAll();
  };

  async function play(c: Clip) {
    const a = audio.current;
    if (!a) return;
    if (now === c.id) {
      if (playing) a.pause();
      else a.play();
      return;
    }
    setMsg('');
    if (url.current) {
      URL.revokeObjectURL(url.current);
      url.current = '';
    }
    const r = await audioSrc(c.file);
    if (r.local) url.current = r.src;
    a.src = r.src;
    setNow(c.id);
    try {
      await a.play();
    } catch {
      setMsg('تعذّر التشغيل، جرّب تاني.');
    }
  }

  async function download(c: Clip) {
    const stop = { v: false };
    stops.current[c.id] = stop;
    setProg((x) => ({ ...x, [c.id]: 0 }));
    setMsg('');
    const res = await downloadClip(c.file, (pct) => setProg((x) => ({ ...x, [c.id]: pct })), stop);
    setProg((x) => {
      const n = { ...x };
      delete n[c.id];
      return n;
    });
    if (res === 'fail') setMsg('تعذّر التحميل، تأكد من النت وجرّب تاني.');
    refresh();
  }

  async function remove(c: Clip) {
    await deleteClip(c.file);
    if (now === c.id) stopAll();
    refresh();
  }

  const doneCount = m.clips.filter((c) => have[c.id]).length;
  const cur = m.clips.find((c) => c.id === now);

  return (
    <div className="ibt">
      <p className="ibt-lead">
        ابتهالات مصرية بأصوات مبتهليها المشهورين — لكل واحد ابتهاله اللي الناس بتعرفه. حمّل أي ابتهال مرة واحدة
        وهيشتغل بلا نت.
      </p>
      <div className="ibt-chips">
        {MUNSHEDS.map((x) => (
          <button key={x.id} type="button" className={x.id === m.id ? 'on' : ''} onClick={() => pick(x.id)}>
            {x.name}
          </button>
        ))}
      </div>
      <div className="ibt-bar">
        <span>تم التنزيل: {toAr(doneCount)} من {toAr(m.clips.length)}</span>
      </div>
      {msg && <p className="ibt-msg">{msg}</p>}

      {cur && (
        <div className="ibt-now">
          <b>{cur.t}</b>
          <span>{m.name}</span>
          <div className="ibt-ctl">
            <button type="button" onClick={() => play(cur)}>{playing ? '⏸ إيقاف مؤقت' : '▶ كمّل'}</button>
            <button type="button" onClick={stopAll}>⏹ إيقاف</button>
          </div>
        </div>
      )}

      <ul className="ibt-list">
        {m.clips.map((c) => {
          const busy = prog[c.id] !== undefined;
          return (
            <li key={c.id} className={now === c.id ? 'act' : ''}>
              <button type="button" className="ibt-play" onClick={() => play(c)} aria-label={`استمع ${c.t}`}>
                {now === c.id && playing ? '⏸' : '▶'}
              </button>
              <div className="ibt-info">
                <b>{c.t}</b>
                <span>{c.note} · {toAr(c.mins)} دقيقة</span>
              </div>
              {busy ? (
                <button type="button" className="ibt-dl" onClick={() => { stops.current[c.id].v = true; }}>
                  {toAr(prog[c.id])}٪ ✕
                </button>
              ) : have[c.id] ? (
                <button type="button" className="ibt-dl ok" onClick={() => remove(c)} title="احذف من الجهاز">✅ جاهز</button>
              ) : (
                <button type="button" className="ibt-dl" onClick={() => download(c)}>⬇ تحميل</button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="ibt-note">حقوق الابتهالات لأصحابها. التطبيق مجاني بلا إعلانات.</p>
      <style>{`
        .ibt { display: grid; gap: 10px; }
        .ibt-lead { margin: 0; font-size: 13.5px; line-height: 1.95; color: #f7ebc1; background: rgba(232,194,90,.07); border: 1px solid rgba(232,194,90,.22); border-radius: 14px; padding: 10px 13px; }
        .ibt-chips { display: flex; flex-wrap: wrap; gap: 6px; }
        .ibt-chips button { padding: 7px 12px; border-radius: 999px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: inherit; font-size: 12.5px; }
        .ibt-chips button.on { background: #e8c25a; color: #1d050c; font-weight: 700; }
        .ibt-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 12.5px; opacity: .9; }
        .ibt-msg { margin: 0; color: #ffb3b3; font-size: 12.5px; }
        .ibt-now { display: grid; gap: 4px; padding: 12px; border-radius: 16px; border: 1.5px solid rgba(232,194,90,.55); background: linear-gradient(180deg, rgba(74,14,30,.7), rgba(36,6,16,.8)); position: sticky; top: 4px; z-index: 3; }
        .ibt-now > b { color: #f1d77a; font-size: 16px; }
        .ibt-now > span { font-size: 12px; opacity: .75; }
        .ibt-ctl { display: flex; gap: 8px; }
        .ibt-ctl button { padding: 8px 12px; border-radius: 12px; border: 1px solid rgba(232,194,90,.5); background: rgba(232,194,90,.14); color: #f1d77a; font-family: inherit; font-size: 12.5px; }
        .ibt-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
        .ibt-list li { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: 14px; background: rgba(0,0,0,.22); border: 1px solid rgba(232,194,90,.18); }
        .ibt-list li.act { border-color: #e8c25a; background: rgba(232,194,90,.1); }
        .ibt-play { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 2px solid #d9ae3c; background: linear-gradient(180deg, #4a0e1e, #240610); color: #f3d77a; font-size: 17px; }
        .ibt-info { flex: 1; display: grid; gap: 1px; min-width: 0; }
        .ibt-info b { color: #f1d77a; font-size: 14.5px; }
        .ibt-info span { font-size: 11.5px; opacity: .7; }
        .ibt-dl { flex: none; padding: 7px 10px; border-radius: 10px; border: 1px solid rgba(232,194,90,.4); background: rgba(232,194,90,.08); color: #f1d77a; font-family: inherit; font-size: 12px; }
        .ibt-dl.ok { border-color: rgba(140,230,160,.5); color: #c2f0cd; }
        .ibt-note { margin: 0; font-size: 11.5px; opacity: .65; line-height: 1.8; }
      `}</style>
    </div>
  );
}

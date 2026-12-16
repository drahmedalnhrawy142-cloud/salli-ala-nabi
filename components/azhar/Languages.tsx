'use client';

import { useEffect, useState } from 'react';
import { SectionGrid } from '@/components/SectionGrid';
import { lsGet, lsSet } from '@/components/quran/data';
import DATA_RAW from './langContent.json';
import { LNG_STYLE } from './langStyle';

type Step = { n: string; t: string; d?: string };
type Sec = { h: string; p?: string; bullets?: string[]; steps?: Step[]; tip?: string; warn?: string };
type Skill = { id: string; no: string; title: string; sub: string; icon: string; mins: number; level: string; sections: Sec[] };
type Line = { who: 'them' | 'me'; en: string; ar: string; say?: string };
type Convo = {
  id: string;
  no: string;
  title: string;
  sub: string;
  icon: string;
  where: string;
  mins: number;
  level: string;
  cast: { me: string; them: string };
  lines: Line[];
  chunks: { en: string; ar: string; when: string }[];
  quiz: { q: string; opts: string[]; ok: number; why: string }[];
};
type Data = {
  languages: { id: string; label: string; ar: string; flag: string; state: string }[];
  method: { title: string; lead: string; rules: { n: string; t: string; d: string }[]; tip: string };
  next: string[];
  skills: Skill[];
  convos: Convo[];
};
const DATA = DATA_RAW as unknown as Data;

// ===== تقدّم الطالب: محفوظ في جهازه =====
function useLangDone(): [string[], (id: string) => void] {
  const [done, setDone] = useState<string[]>([]);
  useEffect(() => setDone(lsGet<string[]>('az.lang.done', [])), []);
  const toggle = (id: string) =>
    setDone((d) => {
      const nd = d.includes(id) ? d.filter((x) => x !== id) : [...d, id];
      lsSet('az.lang.done', nd);
      return nd;
    });
  return [done, toggle];
}

// ===== النطق: صوت الجهاز نفسه (مفيش ملفات صوت تُنزَّل) =====
function useSpeech() {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    try {
      setOk(typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined');
    } catch {
      setOk(false);
    }
  }, []);
  const say = (text: string, rate = 0.88) => {
    try {
      const s = window.speechSynthesis;
      if (!s) return;
      s.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-US';
      u.rate = rate;
      const v = s.getVoices().find((x) => /^en(-|_)/i.test(x.lang));
      if (v) u.voice = v;
      s.speak(u);
    } catch {}
  };
  return { ok, say };
}

function Done({ id, done, toggle, label }: { id: string; done: string[]; toggle: (id: string) => void; label: string }) {
  const on = done.includes(id);
  return (
    <button type="button" className="lng-done" onClick={() => toggle(id)} aria-pressed={on}>
      {on ? `✅ ${label} — تم` : `⬜ علّمها كمنتهية`}
    </button>
  );
}

// ===== مهارة كاملة =====
function SkillView({ s, done, toggle }: { s: Skill; done: string[]; toggle: (id: string) => void }) {
  return (
    <div className="lng">
      <div className="lng-lead">
        <b>
          مهارة {s.no} · {s.title}
        </b>
        <p>{s.sub}</p>
        <div className="lng-meta">
          <span>{s.mins} دقيقة</span>
          <span>المستوى: {s.level}</span>
          <span>{s.sections.length} أجزاء</span>
        </div>
      </div>
      {s.sections.map((sec, i) => (
        <section key={sec.h} className="lng-sec">
          <h3>
            {sec.h} <i>{i + 1}/{s.sections.length}</i>
          </h3>
          {sec.p && <p>{sec.p}</p>}
          {sec.bullets && (
            <ul>
              {sec.bullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
          {sec.steps && (
            <div className="lng-steps">
              {sec.steps.map((st) => (
                <div key={st.n} className="lng-step">
                  <i>{st.n}</i>
                  <div>
                    <b>{st.t}</b>
                    {st.d && <span>{st.d}</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
          {sec.tip && <p className="lng-tip"><b>نصيحة:</b> {sec.tip}</p>}
          {sec.warn && <p className="lng-warn"><b>خد بالك:</b> {sec.warn}</p>}
        </section>
      ))}
      <Done id={s.id} done={done} toggle={toggle} label="المهارة" />
      <style>{LNG_STYLE}</style>
    </div>
  );
}

// ===== محادثة كاملة =====
function ConvoView({ c, done, toggle }: { c: Convo; done: string[]; toggle: (id: string) => void }) {
  const { ok, say } = useSpeech();
  const [hideAr, setHideAr] = useState(false);
  const [role, setRole] = useState(false);
  const [shown, setShown] = useState<Record<number, boolean>>({});
  const [pick, setPick] = useState<Record<number, number>>({});

  const reveal = (i: number) => setShown((s) => ({ ...s, [i]: !s[i] }));

  return (
    <div className="lng">
      <div className="lng-lead">
        <b>
          محادثة {c.no} · {c.title}
        </b>
        <p>{c.sub}</p>
        <div className="lng-meta">
          <span>{c.where}</span>
          <span>{c.mins} دقايق</span>
          <span>{c.lines.length} سطر</span>
        </div>
      </div>

      <div className="lng-bar">
        <button type="button" className={`lng-btn ${hideAr ? 'on' : ''}`} onClick={() => setHideAr((v) => !v)}>
          {hideAr ? 'الترجمة مخفية — اضغط السطر يظهر' : 'اختبر نفسك: اخفِ الترجمة'}
        </button>
        <button type="button" className={`lng-btn ${role ? 'on' : ''}`} onClick={() => setRole((v) => !v)}>
          {role ? 'دورك: سطورك مخفية' : 'العب دورك'}
        </button>
        {ok && (
          <button type="button" className="lng-btn" onClick={() => say(c.lines.map((l) => l.en).join(' '), 0.85)}>
            ▶ اسمع المحادثة
          </button>
        )}
      </div>

      <div className="lng">
        {c.lines.map((l, i) => {
          const mine = l.who === 'me';
          const hidden = (hideAr && !shown[i]) || (role && mine && !shown[i]);
          return (
            <div key={i} className={`lng-line ${mine ? 'me' : ''}`}>
              <span className="lng-who">{mine ? c.cast.me : c.cast.them}</span>
              <div className="lng-en">
                <span>{l.en}</span>
                {ok && (
                  <button type="button" className="lng-spk" aria-label="اسمع الجملة" onClick={() => say(l.en)}>
                    ▶
                  </button>
                )}
              </div>
              {hidden ? (
                <button type="button" className="lng-hide" onClick={() => reveal(i)}>
                  {role && mine ? 'قول إنت الجملة… دوس تشوف' : 'دوس تشوف الترجمة'}
                </button>
              ) : (
                <>
                  <span className="lng-ar">{l.ar}</span>
                  {l.say && <span className="lng-say">انطقها: {l.say}</span>}
                </>
              )}
            </div>
          );
        })}
      </div>

      <section className="lng-sec">
        <h3>جمل جاهزة تخرج من المحادثة</h3>
        <p>احفظ الجملة كاملة، وبدّل اللي بين القوسين على مزاجك.</p>
        <div className="lng">
          {c.chunks.map((k) => (
            <div key={k.en} className="lng-chunk">
              <b>{k.en}</b>
              <span>{k.ar}</span>
              <em>{k.when}</em>
            </div>
          ))}
        </div>
      </section>

      <section className="lng-sec">
        <h3>اختبر فهمك</h3>
        <div className="lng">
          {c.quiz.map((q, i) => (
            <div key={q.q} className="lng-q">
              <p>
                {i + 1}. {q.q}
              </p>
              {q.opts.map((o, j) => {
                const chosen = pick[i];
                const cls = chosen === undefined ? '' : j === q.ok ? 'good' : j === chosen ? 'bad' : '';
                return (
                  <button
                    key={o}
                    type="button"
                    className={`lng-opt ${cls}`}
                    onClick={() => setPick((p) => ({ ...p, [i]: j }))}
                    aria-pressed={chosen === j}
                  >
                    {o}
                  </button>
                );
              })}
              {pick[i] !== undefined && <span className="lng-why">{pick[i] === q.ok ? '✅ صح. ' : '❌ لأ. '}{q.why}</span>}
            </div>
          ))}
        </div>
      </section>

      <Done id={c.id} done={done} toggle={toggle} label="المحادثة" />
      <style>{LNG_STYLE}</style>
    </div>
  );
}

export function AzharLanguages() {
  const [done, toggle] = useLangDone();
  const M = DATA.method;
  return (
    <div className="lng">
      <div className="lng-lead">
        <b>اللغات في الرواق</b>
        <p>تعلّم اللغة زي ما الدماغ بتتعلّمها: اسمع، خد جمل جاهزة، كرّر بمسافات، واتكلم من أول يوم. كل مهارة درس كامل، وكل محادثة تدريب حقيقي على اللي اتعلمته.</p>
        <div className="lng-chips">
          {DATA.languages.map((l) => (
            <span key={l.id} className={`lng-chip ${l.state === 'مفتوح' ? 'on' : ''}`}>
              {l.label} <em>· {l.state}</em>
            </span>
          ))}
        </div>
      </div>

      <section className="lng-sec">
        <h3>{M.title}</h3>
        <p>{M.lead}</p>
        <div className="lng-rules">
          {M.rules.map((r) => (
            <div key={r.n} className="lng-rule">
              <i>{r.n}</i>
              <b>{r.t}</b>
              <span>{r.d}</span>
            </div>
          ))}
        </div>
        <p className="lng-tip"><b>نصيحة:</b> {M.tip}</p>
      </section>

      <SectionGrid
        groupOrder={['مهارات التعلّم', 'المحادثات']}
        secs={[
          ...DATA.skills.map((s) => ({
            id: s.id,
            group: 'مهارات التعلّم',
            label: s.title,
            icon: s.icon,
            hint: `مهارة ${s.no} — ${s.mins} دقايق`,
            render: () => <SkillView s={s} done={done} toggle={toggle} />,
          })),
          ...DATA.convos.map((c) => ({
            id: c.id,
            group: 'المحادثات',
            label: c.title,
            icon: c.icon,
            hint: `محادثة ${c.no} — ${c.lines.length} سطر مع النطق`,
            render: () => <ConvoView c={c} done={done} toggle={toggle} />,
          })),
        ]}
      />

      <section className="lng-sec">
        <h3>اللي جاي بنفس الطريقة</h3>
        <ul className="lng-next">
          {DATA.next.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p className="lng-tip"><b>قاعدة الشغل:</b> كل حاجة بتتعرض عليك عيّنة كاملة الأول، وبعد موافقتك بتتعمم.</p>
      </section>

      <style>{LNG_STYLE}</style>
    </div>
  );
}

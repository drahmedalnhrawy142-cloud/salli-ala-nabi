'use client';

import { memo as __memo } from 'react';
import { LANGS, setLang, useLang } from '@/components/i18n';

function LangSwitch() {
  const lang = useLang();
  return (
    <section className="content-card" id="s-lang">
      <h2 className="section-title">اللغة · Language</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
        {LANGS.filter((l) => !l.soon).map((l) => (
          <button
            key={l.code}
            type="button"
            className={`haptic-toggle rem-main${lang === l.code ? ' rem-on' : ''}`}
            onClick={() => setLang(l.code)}
            lang={l.code}
          >
            {l.name}
          </button>
        ))}
      </div>
      <style>{`
        html:not([lang='ar']) [data-en]::after {
          content: attr(data-en);
          display: block;
          margin-top: 8px;
          font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
          font-weight: 400;
          font-size: 0.82rem;
          line-height: 1.55;
          letter-spacing: 0;
          direction: ltr;
          text-align: left;
          color: rgba(255, 241, 196, 0.85);
        }
        html:not([lang='ar']) .celebration-message { direction: ltr; }
        html:not([lang='ar']) .pq-question,
        html:not([lang='ar']) .pq-option,
        html:not([lang='ar']) .rem-field { text-align: left; }
      `}</style>
    </section>
  );
}

const LangSwitchMemo = __memo(LangSwitch);
export { LangSwitchMemo as LangSwitch };

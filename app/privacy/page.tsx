import fs from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'سياسة الخصوصية',
  description: 'سياسة الخصوصية الكاملة لتطبيق «صلّي على النبي ﷺ» بالعربية والإنجليزية: ما يُحفظ على جهازك وما لا نجمعه.',
  alternates: { canonical: '/privacy' },
};

function inline(t: string) {
  const parts = t.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g);
  return parts.map((x, i) =>
    x.startsWith('**') ? <strong key={i}>{x.slice(2, -2)}</strong> : /^https?:/.test(x) ? <a key={i} href={x}>{x}</a> : x
  );
}

export default function Privacy() {
  const md = fs.readFileSync(path.join(process.cwd(), 'PRIVACY.md'), 'utf-8');
  const en = md.indexOf('# Privacy Policy');
  const blocks = (en > 0 ? md.slice(0, en) : md).split('\n');
  const enText = en > 0 ? md.slice(en).split('\n').slice(1).join(' ').trim() : '';
  return (
    <main dir="rtl" className="pv">
      {blocks.map((l, i) => {
        if (!l.trim() || l.trim() === '---') return null;
        if (l.startsWith('# ')) return <h1 key={i}>{l.slice(2)}</h1>;
        if (l.startsWith('## ')) return <h2 key={i}>{l.slice(3)}</h2>;
        if (l.startsWith('- ')) return <li key={i}>{inline(l.slice(2))}</li>;
        return <p key={i}>{inline(l)}</p>;
      })}
      {enText && (
        <section dir="ltr" className="pv-en">
          <h2>Privacy Policy — “Salli Ala Nabi”</h2>
          <p>{enText}</p>
        </section>
      )}
      <style>{`
        body { background: #0b0806; }
        .pv { max-width: 720px; margin: 0 auto; padding: 24px 18px 60px; color: #fff1c4; font-family: var(--font-kufi), sans-serif; line-height: 2; }
        .pv h1 { font-family: var(--font-ruqaa), serif; color: #f3d77a; text-align: center; font-size: 28px; }
        .pv h2 { font-family: var(--font-ruqaa), serif; color: #e8c25a; font-size: 21px; margin-top: 26px; }
        .pv li { margin: 6px 22px 6px 0; }
        .pv a { color: #f3d77a; word-break: break-all; }
        .pv-en { margin-top: 36px; padding-top: 18px; border-top: 1px solid rgba(232,194,90,.3); }
      `}</style>
    </main>
  );
}

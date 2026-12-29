#!/usr/bin/env node
// يحقن ملفات كروت الجداول (CSS+JS) في كل صفحات الرواق
import { readFileSync, writeFileSync } from 'node:fs';
import { globSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const LINK = '<link rel="stylesheet" href="/riwaq/riwaq-cards.css">';
const SCRIPT = '<script src="/riwaq/riwaq-cards.js" defer></script>';

export function injectCards(html) {
  let out = html;
  if (!out.includes('riwaq-cards.css') && out.includes('</head>')) {
    out = out.replace('</head>', LINK + '\n</head>');
  }
  if (!out.includes('riwaq-cards.js') && out.includes('</body>')) {
    out = out.replace('</body>', SCRIPT + '\n</body>');
  }
  return out;
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const files = globSync(join(ROOT, 'public/riwaq/*/*.html'));
  let changed = 0;
  for (const f of files) {
    const before = readFileSync(f, 'utf8');
    const after = injectCards(before);
    if (after !== before) { writeFileSync(f, after, 'utf8'); changed++; }
  }
  console.log('injected:', changed, '/', files.length);
}

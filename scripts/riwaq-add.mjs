#!/usr/bin/env node
// إضافة صفحة كراسة للرواق: نسخ الملف + تصحيح <title> + تحديث فهرس /riwaq/index.json
//
//   node scripts/riwaq-add.mjs --src /downloads/riwaq-hanafi1-f2-xxxx.html \
//     --book hanafi1 --id f2 --unit "الطهارة" --t "كتاب الطهارة — الوضوء" --p "ص ٩–٢٢" --o 20
//
// لو الوحدة مش موجودة في الفهرس بتتعمل. لو الصفحة موجودة بتتحدّث.
import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const args = {};
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, '');
  args[k] = process.argv[i + 1];
}
const need = ['src', 'book', 'id'];
for (const k of need) if (!args[k]) {
  console.error('missing --' + k);
  process.exit(1);
}
if (!existsSync(args.src)) {
  console.error('source not found: ' + args.src);
  process.exit(1);
}

const root = process.cwd();
const idxPath = join(root, 'public/riwaq/index.json');
const idx = JSON.parse(readFileSync(idxPath, 'utf8'));
let book = (idx.books || []).find((b) => b.id === args.book);
if (!book) {
  // كتاب جديد (مادة جديدة أو صف جديد): لازم --grade (id الصف في data.ts) و--subject (اسم المادة زي ما هو في data.ts)
  if (!args.grade || !args.subject) {
    console.error('unknown book: ' + args.book + ' — add --grade <gradeId> --subject <subject name> to create it');
    process.exit(1);
  }
  book = {
    id: args.book,
    grade: args['grade-label'] || '',
    gradeId: args.grade,
    subject: args.subject,
    title: args['book-title'] || args.subject,
    sub: 'النص وتحته الشرح بالمصري',
    units: [],
  };
  idx.books = [...(idx.books || []), book];
  console.log('new book: ' + args.book + ' -> ' + args.grade + ' | ' + args.subject);
}

// 1) الملف
const dir = join(root, 'public/riwaq', args.book);
mkdirSync(dir, { recursive: true });
const dest = join(dir, args.id + '.html');
copyFileSync(args.src, dest);

// 2) العنوان: من h1 + sub جوه الصفحة نفسها (أدق من أي حاجة نكتبها من بره)
let html = readFileSync(dest, 'utf8');
const h1 = (html.match(/<h1[^>]*>([^<]*)</) || [])[1] || '';
const sub = (html.match(/class="sub"[^>]*>([^<]*)</) || [])[1] || '';
const bookName = h1.trim().replace(/\s*·\s*كراسة مشروحة\s*$/,'').trim();
const title = [bookName, sub.trim()].filter(Boolean).join(' · ') + ' · كراسة مشروحة';
html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>' + title + '</title>');
// كروت الجداول على الموبايل
if (!html.includes('riwaq-cards.css')) html = html.replace('</head>', '<link rel="stylesheet" href="/riwaq/riwaq-cards.css">\n</head>');
if (!html.includes('riwaq-cards.js')) html = html.replace('</body>', '<script src="/riwaq/riwaq-cards.js" defer></script>\n</body>');
writeFileSync(dest, html, 'utf8');

// 3) الفهرس
const unitName = args.unit || 'عام';
let unit = (book.units || []).find((u) => u.name === unitName);
if (!unit) {
  unit = { id: 'u' + (book.units || []).length, name: unitName, pages: [] };
  book.units = [...(book.units || []), unit];
}
const page = {
  o: args.o ? Number(args.o) : 999,
  id: args.id,
  t: args.t || sub.trim() || args.id,
  ...(args.p ? { p: args.p } : {}),
  f: args.book + '/' + args.id + '.html',
};
if (args.n) page.n = Number(args.n);
if (args.done) page.done = args.done;
const at = unit.pages.findIndex((p) => p.id === args.id);
if (at >= 0) unit.pages[at] = page;
else unit.pages.push(page);
unit.pages.sort((a, b) => a.o - b.o);
writeFileSync(idxPath, JSON.stringify(idx, null, 2) + '\n', 'utf8');

console.log('ok ' + dest + ' | title: ' + title);

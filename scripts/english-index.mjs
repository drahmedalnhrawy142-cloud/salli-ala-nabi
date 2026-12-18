// يبني public/english/index.json من ملفات المشاهد. شغّله بعد أي تعديل على المشاهد:
//   node scripts/english-index.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'public/english';
// ترتيب العرض: المستوى الأول ثم الثاني ثم الثالث، وكل مستوى بترتيب المشاهد المقصود
const ORDER = [
  'greet', 'intro', 'cafe', 'market', 'airport', 'taxi', 'hotel', 'pharmacy',
  'restaurant', 'direction', 'phone', 'weather', 'shop', 'gym', 'school', 'family',
  'interview', 'jobstart', 'meeting', 'doctor', 'bank', 'rent', 'online', 'train',
  'emergency', 'police', 'workshop', 'barber', 'university', 'mosque', 'stadium', 'trip',
  'neighbor', 'ramadan',
  'salary', 'contract', 'court', 'startup', 'techinterview', 'ethics', 'hospital',
  'customs', 'conference', 'landlord2', 'crisis', 'mentor', 'imam', 'audit', 'podcast', 'loan',
];

const files = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'index.json');
const scenes = files.map((f) => {
  const d = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  const id = d.id || f.replace(/\.json$/, '');
  return { id, t: d.t, ic: d.ic || '🎬', n: (d.l || []).length, lv: d.lv || 1, k: d.k || '' };
});
const rank = (s) => {
  const i = ORDER.indexOf(s.id);
  return [s.lv || 1, i === -1 ? 999 : i, s.id];
};
scenes.sort((a, b) => {
  const ra = rank(a), rb = rank(b);
  return ra[0] - rb[0] || ra[1] - rb[1] || String(ra[2]).localeCompare(String(rb[2]));
});
writeFileSync(join(DIR, 'index.json'), JSON.stringify(scenes));
const lines = scenes.reduce((a, s) => a + s.n, 0);
console.log(`مشاهد: ${scenes.length} · جمل: ${lines}`);

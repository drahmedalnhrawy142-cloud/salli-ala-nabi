/**
 * تسجيل العبادات تلقائيًا في «جدول عباداتك» من استخدام التطبيق نفسه.
 * نخزّنه في مفتاح مستقل عن علامات المستخدم اليدوية، والجدول يدمج الاثنين.
 */
export const AUTO_KEY = 'wt.auto.v1';
export const AUTO_IDS = ['quran', 'morning', 'evening', 'afterp', 'sleep', 'salawat'];

const pad = (n: number) => String(n).padStart(2, '0');
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export function readAuto(): Record<string, string[]> {
  try {
    const s = JSON.parse(localStorage.getItem(AUTO_KEY) || '{}');
    return s && typeof s === 'object' ? s : {};
  } catch {
    return {};
  }
}

export function autoMark(id: string) {
  try {
    const all = readAuto();
    const k = todayKey();
    const cur = all[k] || [];
    if (cur.includes(id)) return;
    all[k] = [...cur, id];
    const keys = Object.keys(all).sort();
    while (keys.length > 120) delete all[keys.shift() as string];
    localStorage.setItem(AUTO_KEY, JSON.stringify(all));
    window.dispatchEvent(new Event('wt-auto'));
  } catch {}
}

/** صفحات المصحف التي قرأها اليوم؛ عند ٣ صفحات مختلفة فأكثر يُسجَّل ورد القرآن */
export function noteMushafPage(p: number) {
  try {
    const k = `wt.pg.${todayKey()}`;
    const arr: number[] = JSON.parse(localStorage.getItem(k) || '[]');
    if (!arr.includes(p)) {
      arr.push(p);
      localStorage.setItem(k, JSON.stringify(arr));
    }
    if (arr.length >= 3) autoMark('quran');
  } catch {}
}

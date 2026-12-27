// وضع «الفيلم»: لقطات كاميرا سينمائية تُولَّد من بيانات الغزوة نفسها (البطاقات الموثّقة)،
// فلا نصّ هنا خارج ما له مصدر في battles. الكاميرا تتحرك وحدها والمشاهد لا يتحرك.

import type { Battle } from './battles';

export type FilmCam = { theta: number; phi: number; r: number; tx: number; ty: number; tz: number };
export type Shot = { from: FilmCam; to: FilmCam; dur: number; title: string; text: string; src?: string };

/** أول فقرة من النص، مقطوعة عند نهاية جملة قبل ٢٦٠ حرفًا؛ بلا سطر «المرسوم» الاستنتاجي. */
function lead(t: string): string {
  const p = t.split('\n').find((x) => x.trim() && !x.startsWith('المرسوم')) ?? t;
  if (p.length <= 260) return p;
  const cut = p.slice(0, 260);
  const i = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('،'), cut.lastIndexOf('؛'));
  return (i > 120 ? cut.slice(0, i) : cut) + '…';
}
const dur = (s: string) => Math.max(7000, Math.min(15000, 5500 + s.length * 40));

export function buildShots(b: Battle): Shot[] {
  const all = b.cams[0].cam;
  const near = (b.cams[1] ?? b.cams[0]).cam;
  const top = (b.cams[b.cams.length - 1] ?? b.cams[0]).cam;
  const shots: Shot[] = [
    { from: { ...all, r: all.r * 1.35, theta: all.theta - 0.5, phi: Math.max(0.5, all.phi - 0.25) }, to: all, dur: 8500, title: b.name, text: `${b.when}\n${b.ratio}` },
  ];
  b.notes.forEach((n, k) => {
    const text = lead(n.text);
    const r = Math.max(45, n.r * 1.9);
    const sign = k % 2 ? -1 : 1;
    shots.push({
      from: { theta: near.theta - 0.5 * sign, phi: 1.28, r: r * 1.35, tx: n.x, ty: 3, tz: n.z },
      to: { theta: near.theta + 0.45 * sign, phi: 1.2, r, tx: n.x, ty: 3, tz: n.z },
      dur: dur(text), title: n.title, text, src: n.src,
    });
  });
  shots.push({ from: { ...top, phi: 0.5, r: top.r * 0.8 }, to: top, dur: 8000, title: 'الميدان من فوق', text: `${b.ratio}\nالأرقام ومصادرها في الأسفل.` });
  return shots;
}

const ease = (t: number) => t * t * (3 - 2 * t);
export function lerpCam(a: FilmCam, c: FilmCam, t: number): FilmCam {
  const e = ease(Math.min(1, Math.max(0, t)));
  const m = (x: number, y: number) => x + (y - x) * e;
  return { theta: m(a.theta, c.theta), phi: m(a.phi, c.phi), r: m(a.r, c.r), tx: m(a.tx, c.tx), ty: m(a.ty, c.ty), tz: m(a.tz, c.tz) };
}

// وضع «الفيلم»: لقطات كاميرا سينمائية تُولَّد من بيانات الغزوة نفسها (البطاقات الموثّقة)،
// فلا نصّ هنا خارج ما له مصدر في battles. الكاميرا تتحرك وحدها والمشاهد لا يتحرك.

import type { Battle } from './battles';
import { buildStory, offsetAt, storyGroups } from './story';

export type FilmCam = { theta: number; phi: number; r: number; tx: number; ty: number; tz: number };
export type Shot = { from: FilmCam; to: FilmCam; dur: number; title: string; text: string; src?: string; pov?: boolean };

/** سطور النص بلا «المرسوم» الاستنتاجي، مقطوعة عند نهاية جملة قبل ٣٢٠ حرفًا. */
function lead(t: string): string {
  const p = t.split('\n').filter((x) => x.trim() && !x.startsWith('المرسوم')).join('\n');
  if (p.length <= 320) return p;
  const cut = p.slice(0, 320);
  const i = Math.max(cut.lastIndexOf('.'), cut.lastIndexOf('،'), cut.lastIndexOf('؛'), cut.lastIndexOf('\n'));
  return (i > 140 ? cut.slice(0, i) : cut) + '…';
}
const dur = (s: string) => Math.max(7000, Math.min(15000, 5500 + s.length * 40));

export function buildShots(b: Battle): Shot[] {
  const st = buildStory(b);
  const all = b.cams[0].cam;
  const near = (b.cams[1] ?? b.cams[0]).cam;
  const top = (b.cams[b.cams.length - 1] ?? b.cams[0]).cam;
  const shots: Shot[] = [
    { from: { ...all, r: all.r * 1.35, theta: all.theta - 0.5, phi: Math.max(0.5, all.phi - 0.25) }, to: all, dur: 8500, title: b.name, text: `${b.when}\n${b.ratio}` },
  ];
  const centroid = (prefix: string, shot: number): [number, number] | null => {
    let sx = 0, sz = 0, n = 0;
    for (const g of storyGroups(st).filter((x) => x.startsWith(prefix))) {
      const o = offsetAt(st, g, shot, 0);
      for (const p of b.prims) {
        if (p.kind === 'prism' || !String(p.id).startsWith(`animg_${g}_`)) continue;
        sx += p.x + o[0];
        sz += p.z + o[1];
        n++;
      }
    }
    return n ? [sx / n, sz / n] : null;
  };
  st.chapters.forEach((ch, k) => {
    if (ch.pov) {
      const me = centroid('m', k + 1);
      const en = centroid('q', k + 1);
      if (me && en) {
        const dx = en[0] - me[0], dz = en[1] - me[1];
        const L = Math.hypot(dx, dz) || 1;
        const f: [number, number] = [dx / L, dz / L];
        const a: [number, number] = [me[0] + f[0] * 4, me[1] + f[1] * 4];
        const adv = Math.min(45, L * 0.4);
        const e: [number, number] = [a[0] + f[0] * adv, a[1] + f[1] * adv];
        const R = 6;
        const th = Math.atan2(-f[0], -f[1]);
        const mk = (p: [number, number]): FilmCam => ({ theta: th, phi: 1.5, r: R, tx: p[0] + f[0] * R, ty: 1.65 - R * Math.cos(1.5), tz: p[1] + f[1] * R });
        shots.push({ from: mk(a), to: mk(e), dur: 13000, title: ch.title, text: ch.text, src: ch.src, pov: true });
        return;
      }
    }
    const n = { x: ch.at[0], z: ch.at[1], r: ch.at[2], title: ch.title, src: ch.src };
    const text = lead(ch.text);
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

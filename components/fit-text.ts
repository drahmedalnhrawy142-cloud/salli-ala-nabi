'use client';

/**
 * تصغير خط العنوان لما النص المترجم يبقى أطول من خانته (روسي/ألماني/فرنسي/إسباني).
 * الفكرة: نقيس أطول كلمة في النص ونحسب المقاس اللي يخليها تدخل في العرض المتاح،
 * فالكلام يلف عند المسافات بس ومفيش كلمة بتتقطع في نصها.
 * لو حتى أصغر مقاس مسموح مش كافي، بنحط نقطة قطع عند حد مقطع صوتي (شرطة ناعمة)
 * علشان اللف يحصل بشرطة ظاهرة زي «Биб-лиотека».
 */

const VOW = /[aeiouyäöüàâéèêëîïôûùçñáíóúæøåAEIOUYÄÖÜÀÂÉÈÊËÎÏÔÛÙÇÑÁÍÓÚÆØÅаеёиоуыэюяіїєАЕЁИОУЫЭЮЯІЇЄ]/;

let ctx: CanvasRenderingContext2D | null = null;

/** عرض أطول كلمة في العنصر لكل 1px من مقاس الخط. */
function widestWord(el: HTMLElement): number {
  const cs = getComputedStyle(el);
  if (!ctx) ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return 0;
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`;
  let w = 0;
  for (const t of (el.textContent || '').trim().split(/\s+/)) {
    if (!t) continue;
    const m = ctx.measureText(t).width;
    if (m > w) w = m;
  }
  return w / 100;
}

/** نقطة قطع عند آخر حرف متحرك قبل النص، بشرطة ناعمة. */
function softHyphen(text: string): string {
  return text
    .split(/(\s+)/)
    .map((t) => {
      if (t.length < 8 || /^\s+$/.test(t) || t.includes('\u00AD')) return t;
      const mid = t.length / 2;
      let best = -1;
      let bestD = 99;
      for (let i = 2; i < t.length - 2; i++) {
        if (VOW.test(t[i]) && !VOW.test(t[i + 1])) {
          const d = Math.abs(i + 1 - mid);
          if (d < bestD) {
            bestD = d;
            best = i + 1;
          }
        }
      }
      if (best < 0) return t;
      return t.slice(0, best) + '\u00AD' + t.slice(best);
    })
    .join('');
}

/** يظبط مقاس خط العنصر علشان أطول كلمة تدخل في العرض المتاح. */
export function fitLabel(el: Element | null, minPx: number, allowShy = true) {
  const node = el as HTMLElement | null;
  if (!node) return;
  const avail = node.clientWidth;
  if (!avail) return;
  const base = Number(node.dataset.fitBase) || parseFloat(getComputedStyle(node).fontSize) || 16;
  node.dataset.fitBase = String(base);
  const per = widestWord(node);
  if (!per) return;
  const need = avail / per; // المقاس اللي يخلي أطول كلمة تدخل بالظبط
  const px = Math.min(base, Math.max(minPx, need));
  node.style.fontSize = `${px.toFixed(2)}px`;
  if (allowShy && need < minPx && !node.dataset.shy) {
    node.dataset.shy = '1';
    node.textContent = softHyphen(node.textContent || '');
  }
}

/** يشغّل الضبط على حاويات ويعيد تشغيله لو اتغير عرضها (دوران الشاشة، تبديل تبويب). */
export function watchFit(
  root: HTMLElement | null,
  containerSel: string,
  targets: { sel: string; min: number; shy?: boolean }[],
): () => void {
  if (!root) return () => {};
  const fit = () => {
    root.querySelectorAll(containerSel).forEach((box) => {
      for (const t of targets) fitLabel(box.querySelector(t.sel), t.min, t.shy !== false);
    });
  };
  fit();
  const ro = new ResizeObserver(fit);
  root.querySelectorAll(containerSel).forEach((box) => ro.observe(box));
  return () => ro.disconnect();
}

/** يزحزح عنصرًا مطلقًا (بنص translateX(-50%)) علشان ما يخرجش عن حدود الشاشة. */
export function clampToViewport(el: Element | null, margin = 8) {
  const node = el as HTMLElement | null;
  if (!node) return;
  node.style.transform = 'translateX(-50%)';
  const r = node.getBoundingClientRect();
  const vw = document.documentElement.clientWidth || window.innerWidth;
  let dx = 0;
  if (r.right > vw - margin) dx = vw - margin - r.right;
  if (r.left + dx < margin) dx = margin - r.left;
  if (Math.round(dx) !== 0) node.style.transform = `translateX(calc(-50% + ${Math.round(dx)}px))`;
}

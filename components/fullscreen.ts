/** ملء الشاشة في المتصفح (في تطبيق الأندرويد يتولاه MainActivity). يحتاج لمسة من المستخدم في كل فتح للصفحة. */
const KEY = 'fs_auto';
export const fsSupported = () => typeof document !== 'undefined' && !!document.documentElement.requestFullscreen;
export const fsOn = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } };
export const fsSet = (v: boolean) => { try { localStorage.setItem(KEY, v ? '1' : '0'); } catch {} };
export const fsActive = () => typeof document !== 'undefined' && !!document.fullscreenElement;
export function fsEnter() { try { return document.documentElement.requestFullscreen({ navigationUI: 'hide' } as FullscreenOptions).catch(() => {}); } catch { return Promise.resolve(); } }
export function fsExit() { try { if (document.fullscreenElement) return document.exitFullscreen().catch(() => {}); } catch {} return Promise.resolve(); }
/** عند التفعيل: أول لمسة بعد فتح الصفحة تدخل ملء الشاشة. */
export function initAutoFullscreen(): () => void {
  if (!fsSupported() || !fsOn()) return () => {};
  const h = () => { if (!fsActive() && fsOn()) fsEnter(); };
  window.addEventListener('pointerup', h, { once: true });
  return () => window.removeEventListener('pointerup', h);
}

import { ayahUrl, RECITERS } from './audio';
import { GaplessPlayer, type Segment } from './gapless';

/**
 * تلاوة سورة كاملة متصلة بلا سكتات بين الآيات (للألعاب): تستعمل المشغّل المتصل GaplessPlayer
 * وتعيد السورة من أولها عند نهايتها. واجهتها مقصودة بسيطة: play / pause / stop.
 */
export class SurahLoop {
  private gp: GaplessPlayer;
  private key = '';
  private onAyah?: (ayah: number) => void;

  constructor(onAyah?: (ayah: number) => void) {
    this.onAyah = onAyah;
    this.gp = new GaplessPlayer({
      onSegment: (i) => this.onAyah?.(i + 1),
      onEnd: () => {
        // نهاية السورة: نعيدها من أولها بلا توقف
        this.key = '';
        this.restart?.();
      },
    });
  }

  private restart?: () => void;

  /** يبدأ (أو يستأنف إن كانت نفس السورة والقارئ) */
  play(recId: string, sura: number, count: number) {
    const k = `${recId}:${sura}:${count}`;
    if (k === this.key && this.gp.segmentIndex >= 0) {
      this.gp.play();
      return;
    }
    this.begin(recId, sura, count);
  }

  private begin(recId: string, sura: number, count: number) {
    const r = RECITERS.find((x) => x.id === recId) ?? RECITERS[0];
    const segs: Segment[] = [];
    for (let a = 1; a <= count; a++) segs.push({ url: ayahUrl(r, sura, a), ai: a, part: 0 });
    this.key = `${recId}:${sura}:${count}`;
    this.restart = () => this.begin(recId, sura, count);
    this.gp.load(segs, 0);
    this.gp.play();
  }

  pause() {
    this.gp.pause();
  }

  /** إيقاف كامل: التشغيل التالي يبدأ من الآية الأولى */
  stop() {
    this.key = '';
    this.gp.reset();
    this.gp.pause();
  }

  destroy() {
    this.gp.destroy();
  }
}

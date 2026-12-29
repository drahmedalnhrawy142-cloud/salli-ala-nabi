// مسار كاميرا سينمائي: مفاتيح موقوتة، والكاميرا بتمشي لوحدها وتاخد المشاهد في الرحلة.
// الموضع بيتحرّك بمنحنى ناعم (هيرميت بمساس محدود: مفيش تجاوز ولا رجوع)،
// والزوايا بتتحرّك بـsmootherstep عشان كل مفتاح يبقى «علامة» الكاميرا بتهدى عندها.
// القطع (cut) بيوقف الاستمرار: مفيش أي مزج بين اللي قبله واللي بعده، والتعتيم بيغطيه.

export type CineKey = {
  /** الثانية في المسار */
  t: number;
  x: number;
  z: number;
  /** راديان: atan2(dx, dz) من الكاميرا للنقطة اللي بتبص عليها */
  yaw: number;
  pitch?: number;
  /** ارتفاع العين بالمتر (افتراضي ١٫٦٥) */
  eye?: number;
  /** قطع حادّ عند المفتاح ده بدل استمرار الحركة */
  cut?: boolean;
};

export type CinePath = {
  keys: CineKey[];
  /** أسماء اللقطات (للعناوين اللي تظهر تحت الكادر) */
  shots?: { t: number; name: string }[];
};

export type CineSample = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
  eye: number;
  /** ٠..١ تعتيم أسود (بيغطي القطع) */
  fade: number;
  /** المسار خلص */
  done: boolean;
};

const EYE = 1.65;
const CUT_FADE = 0.34;

const clamp01 = (u: number) => (u < 0 ? 0 : u > 1 ? 1 : u);
const smoother = (u: number) => {
  u = clamp01(u);
  return u * u * u * (u * (u * 6 - 15) + 10);
};

/** مساس هيرميت لكل مفتاح من فروق مركزية، مقطوعة عند أي cut، ومحدودة عشان ما تتجاوزش. */
function slopes(v: number[], t: number[], cut: boolean[]): number[] {
  const n = v.length;
  const m = new Array<number>(n).fill(0);
  for (let i = 0; i < n; i++) {
    const hasPrev = i > 0 && !cut[i];
    const hasNext = i < n - 1 && !cut[i + 1];
    if (hasPrev && hasNext) m[i] = (v[i + 1] - v[i - 1]) / (t[i + 1] - t[i - 1]);
    else if (hasNext) m[i] = (v[i + 1] - v[i]) / (t[i + 1] - t[i]);
    else if (hasPrev) m[i] = (v[i] - v[i - 1]) / (t[i] - t[i - 1]);
    else m[i] = 0;
  }
  // حدّ التجاوز: مِيل الطرف ما يبقاش أكتر من ٣ أضعاف ميل المقطع
  for (let i = 0; i < n - 1; i++) {
    const d = (v[i + 1] - v[i]) / (t[i + 1] - t[i]);
    for (const j of [i, i + 1]) {
      if (d === 0) m[j] = 0;
      else if (m[j] * d < 0) m[j] = 0;
      else if (Math.abs(m[j]) > Math.abs(3 * d)) m[j] = 3 * d;
    }
  }
  return m;
}

function hermite(p0: number, p1: number, m0: number, m1: number, dt: number, u: number): number {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * dt * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * dt * m1
  );
}

export function makeCine(path: CinePath) {
  const keys = path.keys;
  const n = keys.length;
  const t = keys.map((k) => k.t);
  const cut = keys.map((k) => !!k.cut);
  const x = keys.map((k) => k.x);
  const z = keys.map((k) => k.z);
  const eye = keys.map((k) => k.eye ?? EYE);
  const pitch = keys.map((k) => k.pitch ?? 0);
  // فكّ لفّ الزاوية: كل خطوة تاخد أقصر طريق، فالحركة تبقى مستمرة من غير قفزة ٣٦٠°
  const yaw: number[] = [];
  keys.forEach((k, i) => {
    if (i === 0) return void yaw.push(k.yaw);
    const d = k.yaw - keys[i - 1].yaw;
    const short = (((d + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
    yaw.push(yaw[i - 1] + (cut[i] ? d : short));
  });
  const mx = slopes(x, t, cut);
  const mz = slopes(z, t, cut);
  const me = slopes(eye, t, cut);
  const cutTimes = keys.filter((k) => k.cut).map((k) => k.t);

  return {
    duration: n ? t[n - 1] : 0,
    cuts: cutTimes,
    at(time: number): CineSample {
      if (!n) return { x: 0, z: 0, yaw: 0, pitch: 0, eye: EYE, fade: 0, done: true };
      const tt = Math.max(t[0], time);
      const done = time >= t[n - 1];
      let i = 0;
      while (i < n - 2 && tt > t[i + 1]) i++;
      const dt = Math.max(1e-4, t[i + 1] - t[i]);
      // المقطع اللي بينتهي بقطع: الكاميرا تثبت عند المفتاح اللي قبله، وبعدين تقطع
      const u = cut[i + 1] ? 0 : clamp01((tt - t[i]) / dt);
      const su = smoother(u);
      let fade = 0;
      for (const c of cutTimes) {
        const d = Math.abs(tt - c);
        if (d < CUT_FADE) fade = Math.max(fade, 1 - d / CUT_FADE);
      }
      return {
        x: hermite(x[i], x[i + 1], mx[i], mx[i + 1], dt, u),
        z: hermite(z[i], z[i + 1], mz[i], mz[i + 1], dt, u),
        eye: hermite(eye[i], eye[i + 1], me[i], me[i + 1], dt, u),
        yaw: yaw[i] + (yaw[i + 1] - yaw[i]) * su,
        pitch: pitch[i] + (pitch[i + 1] - pitch[i]) * su,
        fade,
        done,
      };
    },
  };
}

export type Cine = ReturnType<typeof makeCine>;

/** زاوية النظر من موضع لموضع — نفس اصطلاح الكاميرا: forward = (sin yaw, -cos yaw) */
export function lookAt(fx: number, fz: number, tx: number, tz: number): number {
  return Math.atan2(tx - fx, fz - tz);
}

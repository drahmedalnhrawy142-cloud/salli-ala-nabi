// مشهد مكة بـ three.js — يُحمَّل بالطلب فقط (dynamic import) حتى لا يدخل في حزمة الصفحة.
// لو فشل تحميل three أو مفيش WebGL، بيرجع null والمشهد يرجع للمحرّك ثنائي الأبعاد.

import type { Cam, Prim } from '@/components/scene3d/renderer';

export type Handle = {
  /** يحرّك جسمًا معرّفه يبدأ بـ anim_ (يُستثنى من الدمج) */
  move?: (id: string, x: number, z: number) => void;
  setCam: (cam: Cam, instant?: boolean) => void;
  /** يحوّل نقطة في العالم إلى بكسل داخل اللوحة بالكاميرا الفعلية (لربط اللافتات بأماكنها) */
  project?: (x: number, y: number, z: number) => { x: number; y: number; on: boolean };
  dispose: () => void;
};

type Opts = {
  onReady?: () => void;
  /** تقدّم تحميل موديلات GLB: (اللي وصل، الإجمالي، خلص؟) — لشاشة «بنجهّز المشهد» */
  onAssets?: (loaded: number, total: number, done: boolean, failed: number) => void;
  interactive?: boolean;
  /** ضبط الإضاءة لمشهد بعينه من غير أن يتغيّر غيره */
  light?: {
    exposure?: number;
    hemi?: number;
    sun?: number;
    sunPos?: [number, number, number];
    /** ألوان ضوء الشمس/السماء: ليل = بارد خفيف */
    sunColor?: number;
    hemiSky?: number;
    hemiGround?: number;
    /** فوانيس: نقاط ضوء دافية في المكان (مصدر الدفء الوحيد في مشهد الليل) */
    lanterns?: { x: number; z: number; y?: number; color?: number; intensity?: number; distance?: number }[];
  };
  /** هواء المشهد: ضباب أدنى وأدفأ، أفق أنعم، وغبار معلّق */
  /** يدمج الأجسام ذات الخامة الواحدة في جسم واحد: عدد رسمات أقل بكثير، للجولات على الموبايل */
  merge?: boolean;
  /** نماذج GLB حقيقية تُحمَّل فوق المشهد (تُتجاهل بصمت إن لم يوجد الملف) */
  props?: { url: string; x: number; z: number; rot?: number; scale?: number; y?: number; anim?: string; animSpeed?: number; tint?: number; paint?: number }[];
  /** سقف دقة البكسل (للسلاسة على الأجهزة الضعيفة) */
  maxPixelRatio?: number;
  /** خامات مصوّرة حقيقية من مكتبة CC0 بدل الخامات المرسومة بالكود */
  pbr?: boolean;
  /** خامة الرمل على الأرض الواسعة (افتراضيًا مفعّلة؛ تتقفل لو المشهد عايز أرضه بلونها) */
  groundSand?: boolean;
  /** خريطة بيئة HDR (CC0) تضيء المشهد من كل جهة بدل الضوء المسطّح */
  env?: string;
  air?: { fogNear?: number; fogFar?: number; fogColor?: number; horizon?: number; dust?: number; overlay?: boolean; damp?: boolean; skyTop?: number; skyBot?: number; haze?: number; hazeMix?: number; stars?: number; moon?: [number, number, number] };
};

// ألوان مأخوذة من فريم «أنا المدينة» (i.ytimg.com/vi/1_ogxP-qmtc/maxresdefault.jpg):
// السماء فاتحة قليلة التشبّع (#b4c2ca–#b3c8d5)، والأفق ضباب دافي فاتح مش برتقالي.
const SKY_TOP = 0x9dbdd8;
const SKY_BOT = 0xd7d1c1;

function tex(draw: (g: CanvasRenderingContext2D, S: number) => void, S = 512) {
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;
  draw(g, S);
  return c;
}

function textures(THREE: typeof import('three')) {
  const brick = tex((g, S) => {
    // بلاطة واحدة = ٤ لبنات عرضًا (١٫٨٤ م) × ٨ مدامك (٠٫٨٨ م)
    g.fillStyle = '#b3a894';
    g.fillRect(0, 0, S, S);
    const cols = 4;
    const rows = 8;
    const bw = S / cols;
    const bh = S / rows;
    for (let r = 0; r < rows; r++) {
      const courseTint = 168 + Math.floor(Math.random() * 26);
      for (let c = 0; c < cols; c++) {
        const off = r % 2 ? bw / 2 : 0;
        const x = ((c * bw + off) % S + S) % S;
        const jitter = courseTint + Math.floor(Math.random() * 14) - 7;
        g.fillStyle = `rgb(${jitter},${jitter - 12},${jitter - 34})`;
        g.fillRect(x + 1, r * bh + 1, bw - 2, bh - 2);
        if (x + bw > S) g.fillRect(x - S + 1, r * bh + 1, bw - 2, bh - 2);
      }
      g.fillStyle = 'rgba(96,82,62,.35)';
      g.fillRect(0, r * bh, S, 1.5);
    }
  });
  const palm = tex((g, S) => {
    g.fillStyle = '#9a8350';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 26; i++) {
      const y = (i * S) / 26;
      g.strokeStyle = i % 2 ? 'rgba(64,52,24,.5)' : 'rgba(198,180,116,.4)';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(S, y + 2);
      g.stroke();
    }
  });
  const sand = tex((g, S) => {
    g.fillStyle = '#dcc79c';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 1400; i++) {
      const v = 190 + Math.random() * 46;
      g.fillStyle = `rgba(${v},${v - 16},${v - 60},.4)`;
      g.fillRect(Math.random() * S, Math.random() * S, 2, 2);
    }
  });
  const stone = tex((g, S) => {
    g.fillStyle = '#b3a894';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 70; i++) {
      const v = 140 + Math.random() * 46;
      g.fillStyle = `rgba(${v},${v - 4},${v - 12},.45)`;
      g.fillRect(Math.random() * S, Math.random() * S, 14, 10);
    }
  });
  const mk = (cv: HTMLCanvasElement, rx = 2, ry = 2) => {
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  /** أربع نسخ بإزاحة مختلفة: تكسر تكرار البلاطة على الجدران */
  // طين ملبَّن ملس: خامة شبه بيضاء ببقع خفيفة، تتلوّن بلون كل بناء
  // طين ملبَّن بمدامك حقيقية: اللبنة ٠٫٤٦ × ٠٫١١ م (نفس مقاس الوثيقة)، والبلاطة ١٫٨٤ × ٠٫٨٨ م
  // = أربع لبنات عرضًا وثماني مدامك طولًا. قبل كده كانت الدورة ٠٫٢٧ م فكانت الحيط بتتقرأ خشب.
  const plaster = tex((g, S) => {
    g.fillStyle = '#d3bd9a';
    g.fillRect(0, 0, S, S);
    const COLS = 4;
    const ROWS = 8;
    const bw = S / COLS;
    const bh = S / ROWS;
    // ملاط: خلفية أفتح قليلًا تبان في اللحامات
    g.fillStyle = '#dcc9a8';
    g.fillRect(0, 0, S, S);
    let seed = 7717;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    for (let r = 0; r < ROWS; r++) {
      // ارتفاعات المدامك متفاوتة قليلًا، والصفوف مزحوفة نصف لبنة
      const y0 = r * bh;
      const hh = bh - (1.5 + rnd() * 2.2);
      const off = r % 2 ? bw / 2 : 0;
      for (let c = -1; c < COLS + 1; c++) {
        const x0 = c * bw + off;
        const ww = bw - (1.5 + rnd() * 2.6);
        const v = rnd();
        const base = 196 + Math.floor(rnd() * 26);
        g.fillStyle = `rgb(${base},${base - 18 - Math.floor(v * 10)},${base - 46 - Math.floor(v * 14)})`;
        g.fillRect(x0 + 0.8, y0 + 0.8, ww, hh);
        // لبنة مشطوبة أو مرمّمة هنا وهناك
        if (rnd() < 0.1) {
          g.fillStyle = `rgba(${172 + Math.floor(rnd() * 30)},${152 + Math.floor(rnd() * 26)},${120 + Math.floor(rnd() * 22)},0.9)`;
          g.fillRect(x0 + 0.8 + ww * 0.15, y0 + 0.8, ww * (0.3 + rnd() * 0.4), hh * 0.8);
        }
        // بقع ملح وطين جاف
        if (rnd() < 0.22) {
          g.fillStyle = `rgba(226,214,190,${0.10 + rnd() * 0.18})`;
          g.beginPath();
          g.ellipse(x0 + ww * rnd(), y0 + hh * rnd(), 2 + rnd() * 9, 1.5 + rnd() * 5, rnd() * 3, 0, Math.PI * 2);
          g.fill();
        }
        // ظل أسفل اللحام
        g.fillStyle = 'rgba(92,74,52,0.20)';
        g.fillRect(x0 + 0.8, y0 + hh - 0.5, ww, 1.6);
      }
      // لحام أفقي غير مستقيم
      g.strokeStyle = 'rgba(88,70,48,0.34)';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, y0);
      g.bezierCurveTo(S * 0.3, y0 + (rnd() - 0.5) * 2, S * 0.7, y0 + (rnd() - 0.5) * 2, S, y0 + (rnd() - 0.5) * 1.5);
      g.stroke();
    }
    // طبقة طين تغطّي المدامك في مواضع: الحيط الطينية مش شبكة لبِن مكشوفة
    for (let i = 0; i < 22; i++) {
      const cx = rnd() * S;
      const cyy = rnd() * S;
      const rw = 40 + rnd() * 190;
      const rh = 22 + rnd() * 110;
      const g2 = g.createRadialGradient(cx, cyy, 2, cx, cyy, Math.max(rw, rh) / 2);
      const v = 190 + Math.floor(rnd() * 24);
      g2.addColorStop(0, `rgba(${v},${v - 22},${v - 56},0.92)`);
      g2.addColorStop(1, `rgba(${v},${v - 22},${v - 56},0)`);
      g.fillStyle = g2;
      g.beginPath();
      g.ellipse(cx, cyy, rw / 2, rh / 2, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // حصى مطموس في الطين، زي اللي في الحيطان القديمة
    for (let i = 0; i < 120; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const r = 1.2 + rnd() * 4.2;
      const v = 132 + Math.floor(rnd() * 60);
      g.fillStyle = `rgba(${v},${v - 6},${v - 18},${0.35 + rnd() * 0.35})`;
      g.beginPath();
      g.ellipse(x, y, r, r * (0.6 + rnd() * 0.5), rnd() * 3, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(72,58,40,0.18)';
      g.fillRect(x - r * 0.8, y + r * 0.5, r * 1.6, 1.2);
    }
    // خطوط سيلان المطر: طولية لا أفقية
    for (let i = 0; i < 26; i++) {
      const x = rnd() * S;
      const w = 3 + rnd() * 16;
      const gg = g.createLinearGradient(0, 0, 0, S);
      gg.addColorStop(0, 'rgba(96,78,56,0.14)');
      gg.addColorStop(0.6, 'rgba(96,78,56,0.07)');
      gg.addColorStop(1, 'rgba(96,78,56,0)');
      g.fillStyle = gg;
      g.fillRect(x, rnd() * S * 0.4, w, S * (0.4 + rnd() * 0.6));
    }
    // تعرية: مواضع سقطت منها الطينة فبان اللبن
    for (let i = 0; i < 16; i++) {
      const x = rnd() * S;
      const y = rnd() * S;
      const w = 8 + rnd() * 46;
      const h = 4 + rnd() * 18;
      g.fillStyle = `rgba(${132 + Math.floor(rnd() * 26)},${112 + Math.floor(rnd() * 22)},${86 + Math.floor(rnd() * 18)},${0.25 + rnd() * 0.35})`;
      g.beginPath();
      g.ellipse(x, y, w / 2, h / 2, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // غبار ناعم يوحّد السطح
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(214,198,170,0.06)' : 'rgba(120,100,74,0.05)';
      g.fillRect(rnd() * S, rnd() * S, 1 + rnd() * 2, 1 + rnd() * 2);
    }
  });
  const variants = (base: import('three').Texture, n = 4) => {
    const out = [base];
    for (let i = 1; i < n; i++) {
      const c = base.clone();
      c.needsUpdate = true;
      c.offset.set((i * 0.37) % 1, (i * 0.61) % 1);
      c.repeat.set(base.repeat.x * (1 + i * 0.05), base.repeat.y * (1 + i * 0.05));
      out.push(c);
    }
    return out;
  };
  // طبقة تانية كبيرة فوق الرمل: تكسر تكرار البلاطة عند مستوى العين
  const blotch = tex((g, S) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 90; i++) {
      const r = 30 + Math.random() * 90;
      const x = Math.random() * S;
      const y = Math.random() * S;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      const dark = Math.random() > 0.5;
      grd.addColorStop(0, dark ? 'rgba(112,88,52,.30)' : 'rgba(255,248,228,.20)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd;
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });
  // جذع نخل: آثار قواعد السعف (معينات) وألياف طولية، لا حلقات منتظمة
  const trunk = tex((g, S) => {
    g.fillStyle = '#b9a888';
    g.fillRect(0, 0, S, S);
    let seed = 3311;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    // ألياف طولية
    for (let i = 0; i < 620; i++) {
      const x = rnd() * S;
      g.strokeStyle = rnd() < 0.5 ? `rgba(120,104,78,${0.06 + rnd() * 0.12})` : `rgba(226,212,184,${0.05 + rnd() * 0.1})`;
      g.lineWidth = 0.6 + rnd() * 1.6;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (rnd() - 0.5) * 6, S * 0.35, x + (rnd() - 0.5) * 6, S * 0.7, x + (rnd() - 0.5) * 4, S);
      g.stroke();
    }
    // قواعد السعف: صفوف معينات متعرّجة، كل واحدة أغمق من تحتها
    const rowsN = 14;
    for (let r = 0; r < rowsN; r++) {
      const y = (r + 0.5) * (S / rowsN) + (rnd() - 0.5) * 6;
      const n = 9 + Math.floor(rnd() * 4);
      for (let i = 0; i < n; i++) {
        const x = ((i + (r % 2 ? 0.5 : 0)) / n) * S + (rnd() - 0.5) * 4;
        const w = S / n * (0.4 + rnd() * 0.3);
        const h = (S / rowsN) * (0.35 + rnd() * 0.25);
        g.fillStyle = `rgba(${112 + Math.floor(rnd() * 24)},${96 + Math.floor(rnd() * 20)},${74 + Math.floor(rnd() * 14)},${0.1 + rnd() * 0.14})`;
        g.beginPath();
        g.moveTo(x - w / 2, y);
        g.lineTo(x, y - h / 2);
        g.lineTo(x + w / 2, y);
        g.lineTo(x, y + h / 2);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(226,212,184,0.10)';
        g.lineWidth = 1;
        g.stroke();
      }
    }
    // بقع وتشقّقات
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(96,82,60,0.10)' : 'rgba(232,220,196,0.10)';
      g.beginPath();
      g.ellipse(rnd() * S, rnd() * S, 2 + rnd() * 12, 1 + rnd() * 6, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
  });
  const brickT = mk(brick);
  return {
    brick: brickT,
    plaster: mk(plaster),
    brickV: variants(brickT),
    palm: mk(palm, 1, 1),
    sand: mk(sand, 14, 14),
    stone: mk(stone),
    blotch: mk(blotch, 9, 9),
    trunk: mk(trunk, 1, 1),
  };
}

export async function mountMakkah3D(canvas: HTMLCanvasElement, prims: Prim[], cam0: Cam, opts: Opts = {}): Promise<Handle | null> {
  let THREE: typeof import('three');
  try {
    THREE = await import('three');
  } catch {
    return null;
  }
  let renderer: import('three').WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !(window as unknown as { __noAA?: boolean }).__noAA, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(opts.maxPixelRatio ?? 2, window.devicePixelRatio || 1));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !(window as unknown as { __noShadow?: boolean }).__noShadow;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.light?.exposure ?? 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  // غبار معلّق: نقاط دقيقة تلمع في الضوء وتنجرف ببطء
  let dust: import('three').Points | null = null;
  if (opts.air?.dust) {
    const n = opts.air.dust;
    const pos = new Float32Array(n * 3);
    let sd = 991;
    const rnd = () => {
      sd = (sd * 1103515245 + 12345) % 2147483648;
      return sd / 2147483648;
    };
    for (let i = 0; i < n; i++) {
      pos[i * 3] = (rnd() - 0.5) * 150;
      pos[i * 3 + 1] = 0.15 + rnd() * rnd() * 9;
      pos[i * 3 + 2] = (rnd() - 0.5) * 150;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.PointsMaterial({ color: 0xfff2d8, size: 0.26, sizeAttenuation: true, transparent: true, opacity: 0.32, depthWrite: false });
    dust = new THREE.Points(g, m);
    scene.add(dust);
  }
  scene.fog = new THREE.Fog(opts.air?.fogColor ?? SKY_BOT, opts.air?.fogNear ?? 55, opts.air?.fogFar ?? 380);

  // زاوية أوسع: على شاشة طولية تكون الزاوية الأفقية ضيقة جدًا عند ٤٢
  const camera = new THREE.PerspectiveCamera(56, 1, 0.4, 9000);

  // سماء متدرّجة: قبة كبيرة بمادة بسيطة
  const skyGeo = new THREE.SphereGeometry(4000, 32, 18);
  const sunDirV = new THREE.Vector3(...(opts.light?.sunPos ?? [-92, 58, 72])).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      top: { value: new THREE.Color(opts.air?.skyTop ?? SKY_TOP) },
      bot: { value: new THREE.Color(opts.air?.skyBot ?? SKY_BOT) },
      hz: { value: opts.air?.horizon ?? 0.42 },
      haze: { value: new THREE.Color(opts.air?.haze ?? 0xe4dfd1) },
      sunDir: { value: sunDirV },
      sunCol: { value: new THREE.Color(0xffdca8) },
      moonDir: { value: new THREE.Vector3(...(opts.air?.moon ?? [0.25, 0.5, 0.83])).normalize() },
      moonAmt: { value: opts.air?.moon ? 1.0 : 0.0 },
    },
    vertexShader:
      'varying float h; varying vec3 vd; void main(){ vd = normalize(position); h = vd.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader:
      'uniform vec3 top; uniform vec3 bot; uniform vec3 haze; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 moonDir; uniform float moonAmt; uniform float hz; varying float h; varying vec3 vd;' +
      'void main(){' +
      ' float t = smoothstep(0.0, hz, h);' +
      ' vec3 col = mix(bot, top, t);' +
      // دخان يثقل قرب الأرض ويرقّى فوق: الأفق ما بيمشيش خطًا حادًا
      ' float thick = 1.0 - smoothstep(0.0, 0.34, h);' +
      ' col = mix(col, haze, thick * 0.45);' +
      ' float sd = max(0.0, dot(vd, normalize(sunDir)));' +
      ' col += sunCol * pow(sd, 9.0) * 0.03;' +
      // قمر: قرص حاد + هالة خفيفة حواليه
      ' float mang = acos(clamp(dot(normalize(vd), normalize(moonDir)), -1.0, 1.0));' +
      ' col = mix(col, vec3(1.0, 0.975, 0.92), (1.0 - smoothstep(0.021, 0.024, mang)) * moonAmt);' +
      ' col += vec3(0.26, 0.32, 0.50) * exp(-mang * mang / 0.030) * 0.55 * moonAmt;' +
      ' gl_FragColor = vec4(col, 1.0);' +
      '}',
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // نجوم: نقاط على قبة نصف قطرها 3000، من غير ضباب
  let starField: import('three').Points | null = null;
  const starCount = opts.air?.stars ?? 0;
  if (starCount > 0) {
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    let ss = 7717;
    const sr = () => {
      ss = (ss * 1103515245 + 12345) & 0x7fffffff;
      return ss / 0x7fffffff;
    };
    for (let i = 0; i < starCount; i++) {
      const u = sr() * Math.PI * 2;
      const v = Math.acos(1 - sr() * 0.9);
      const R = 3000;
      pos[i * 3] = Math.sin(v) * Math.cos(u) * R;
      pos[i * 3 + 1] = Math.cos(v) * R;
      pos[i * 3 + 2] = Math.sin(v) * Math.sin(u) * R;
      const b = 0.35 + sr() * 0.65;
      col[i * 3] = b;
      col[i * 3 + 1] = b * (0.94 + sr() * 0.06);
      col[i * 3 + 2] = Math.min(1, b * 1.05);
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sg.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const sm = new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, fog: false, transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false });
    starField = new THREE.Points(sg, sm);
    starField.frustumCulled = false;
    starField.renderOrder = -1;
    scene.add(starField);
  }

  // إضاءة
  const hemi = new THREE.HemisphereLight(opts.light?.hemiSky ?? 0xe9e2d4, opts.light?.hemiGround ?? 0xd6b98c, opts.light?.hemi ?? 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(opts.light?.sunColor ?? 0xfff6e8, opts.light?.sun ?? 1.3);
  sun.position.set(...(opts.light?.sunPos ?? [-92, 58, 72]));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -140;
  sun.shadow.camera.right = 140;
  sun.shadow.camera.top = 140;
  sun.shadow.camera.bottom = -140;
  sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.06;
  (sun.shadow as unknown as { intensity: number }).intensity = 0.9;
  scene.add(sun);
  // فوانيس: كل فانوس نقطة ضوء دافية — مش موسيقى ولا صوت، إضاءة بس
  for (const L of opts.light?.lanterns ?? []) {
    const pl = new THREE.PointLight(L.color ?? 0xffb877, L.intensity ?? 6, L.distance ?? 9, 2);
    pl.position.set(L.x, L.y ?? 1.7, L.z);
    scene.add(pl);
  }
  const ambient = new THREE.AmbientLight(0xfff3dd, 0.35);
  scene.add(ambient);

  // بيئة HDR: سماء حقيقية تضيء المشهد، ومعها يخفّ الضوء المسطّح
  let envOn = false;
  if (opts.env) {
    try {
      const { RGBELoader } = await import('three/examples/jsm/loaders/RGBELoader.js');
      const hdr = await new RGBELoader().loadAsync(opts.env);
      const pmrem = new THREE.PMREMGenerator(renderer);
      pmrem.compileEquirectangularShader();
      const rt = pmrem.fromEquirectangular(hdr);
      scene.environment = rt.texture;
      hdr.dispose();
      pmrem.dispose();
      // الـHDR يضيّء المشهد، لكن الخلفية تفضل قبّة السماء المدرّجة (ضباب + هالة شمس)
      sky.visible = true;
      envOn = true;
    } catch {
      /* بلا HDR نمشي على الإضاءة القديمة */
    }
  }
  if (envOn) {
    hemi.intensity = (opts.light?.hemi ?? 1.15) * 0.35;
    ambient.intensity = 0.12;
  }

  const T = textures(THREE);

  // ===== خامات مصوّرة حقيقية (CC0 من Poly Haven) =====
  // المصدر والترخيص مكتوبان في public/tex/SOURCES.md
  type PbrKey = 'mud' | 'earth' | 'sand' | 'trunk' | 'reed' | 'wood' | 'cloth';
  const PBR_FILES: Record<PbrKey, [string, string, string]> = {
    mud: ['/tex/mud_diff.jpg', '/tex/mud_nor.jpg', '/tex/mud_rough.jpg'],
    earth: ['/tex/earth_diff.jpg', '/tex/earth_nor.jpg', '/tex/earth_rough.jpg'],
    sand: ['/tex/sand_diff.jpg', '/tex/sand_nor.jpg', '/tex/sand_rough.jpg'],
    trunk: ['/tex/trunk_diff.jpg', '/tex/trunk_nor.jpg', '/tex/trunk_rough.jpg'],
    reed: ['/tex/reed_diff.jpg', '/tex/reed_nor.jpg', '/tex/reed_rough.jpg'],
    wood: ['/tex/wood_diff.jpg', '/tex/wood_nor.jpg', '/tex/wood_rough.jpg'],
    cloth: ['/tex/cloth_diff.jpg', '/tex/cloth_nor.jpg', '/tex/cloth_rough.jpg'],
  };
  type PbrSet = { map: import('three').Texture; nor: import('three').Texture; rough: import('three').Texture };
  const pbrSets: Partial<Record<PbrKey, PbrSet>> = {};
  let frondTex: import('three').Texture | null = null;
  if (opts.pbr !== false) {
    const tl = new THREE.TextureLoader();
    const one = (url: string, srgb: boolean) =>
      new Promise<import('three').Texture>((res, rej) => {
        tl.load(
          url,
          (t) => {
            t.wrapS = THREE.RepeatWrapping;
            t.wrapT = THREE.RepeatWrapping;
            if (srgb) t.colorSpace = THREE.SRGBColorSpace;
            t.anisotropy = 8;
            res(t);
          },
          undefined,
          rej,
        );
      });
    await Promise.all(
      (Object.keys(PBR_FILES) as PbrKey[]).map(async (k) => {
        const [d, n, r] = PBR_FILES[k];
        try {
          const map = await one(d, true);
          const nor = await one(n, false);
          const rough = await one(r, false);
          pbrSets[k] = { map, nor, rough };
          if (k === 'mud') {
            // كارت السعف: صورة بسعف نخلة بألفا، مرسومة في المستودع (public/tex/frond.png)
            try {
              frondTex = await one('/tex/frond.png', true);
            } catch {
              frondTex = null;
            }
          }
        } catch {
          /* خامة ناقصة: نرجع للخامة المرسومة */
        }
      }),
    );
  }

  // أرض
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const allTex = Object.values(T).flatMap((v) => (Array.isArray(v) ? v : [v]));
  for (const tx of allTex) tx.anisotropy = maxAniso;
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshStandardMaterial({ map: T.sand, color: 0xe8d6b4, roughness: 0.97, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.06;
  ground.receiveShadow = true;
  scene.add(ground);
  // أرض قريبة متعرّجة: مدكات ومسايل، مسطّحة عند المسجد وترتفع/تنخفض برّه
  {
    const nearGeo = new THREE.PlaneGeometry(340, 340, 150, 150);
    const pa = nearGeo.attributes.position;
    for (let i = 0; i < pa.count; i++) {
      const x = pa.getX(i);
      const y = pa.getY(i);
      const r = Math.hypot(x, y);
      const fade = Math.min(1, Math.max(0, (r - 46) / 40)) * Math.min(1, Math.max(0, (168 - r) / 40));
      const n =
        Math.sin(x * 0.055) * Math.cos(y * 0.047) * 0.55 +
        Math.sin(x * 0.013 + 1.7) * Math.cos(y * 0.017 - 0.6) * 1.0 +
        Math.sin(x * 0.19 + y * 0.11) * 0.12;
      // مدكات ومسايل: 16 سم خارج المسجد بدل 5.5، فالأرض ما بقتش مسطّحة زي ورقة
      pa.setZ(i, (n * 0.16 + Math.sin(x * 0.007 - 0.4) * Math.cos(y * 0.006 + 1.1) * 0.55) * fade);
    }
    nearGeo.computeVertexNormals();
    const near = new THREE.Mesh(nearGeo, ground.material);
    near.rotation.x = -Math.PI / 2;
    near.receiveShadow = true;
    scene.add(near);
  }
  // ===== تفاصيل الأرض: حصى وأعشاب وبقع رطبة — الشيء اللي تحت رجلك =====
  {
    let seed = 20260806;
    const rnd = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    const stoneGeo = new THREE.IcosahedronGeometry(0.14, 0);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xa89b86, roughness: 0.95, metalness: 0 });
    const stones = new THREE.InstancedMesh(stoneGeo, stoneMat, 900);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3();
    for (let i = 0; i < 900; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 4 + rnd() * 92;
      v.set(Math.cos(a) * rr, 0.03 + rnd() * 0.05, Math.sin(a) * rr);
      e.set(rnd() * 3, rnd() * 3, rnd() * 3);
      q.setFromEuler(e);
      const s = 0.22 + rnd() * 0.75;
      sc.set(s, s * (0.5 + rnd() * 0.5), s);
      m4.compose(v, q, sc);
      stones.setMatrixAt(i, m4);
    }
    stones.castShadow = true;
    stones.receiveShadow = true;
    scene.add(stones);

    const weedGeo = new THREE.ConeGeometry(0.028, 0.24, 3);
    const weedMat = new THREE.MeshStandardMaterial({ color: 0x9a9460, roughness: 1, metalness: 0 });
    const weeds = new THREE.InstancedMesh(weedGeo, weedMat, 2100);
    for (let i = 0; i < 700; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 5 + rnd() * 90;
      const cx = Math.cos(a) * rr;
      const cz = Math.sin(a) * rr;
      // خصلة من ٣ ورقات بميل مختلف
      for (let b = 0; b < 3; b++) {
        v.set(cx + (rnd() - 0.5) * 0.22, 0.11, cz + (rnd() - 0.5) * 0.22);
        e.set((rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5);
        q.setFromEuler(e);
        const s = 0.4 + rnd() * 0.55;
        sc.set(s, s, s);
        m4.compose(v, q, sc);
        weeds.setMatrixAt(i * 3 + b, m4);
      }
    }
    weeds.castShadow = true;
    scene.add(weeds);

    // حصى ناعم منتشر
    const gravelGeo = new THREE.IcosahedronGeometry(0.045, 0);
    const gravelMat = new THREE.MeshStandardMaterial({ color: 0x9d9280, roughness: 1, metalness: 0 });
    const gravel = new THREE.InstancedMesh(gravelGeo, gravelMat, 2600);
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 2 + rnd() * 95;
      v.set(Math.cos(a) * rr, 0.015 + rnd() * 0.02, Math.sin(a) * rr);
      e.set(rnd() * 3, rnd() * 3, rnd() * 3);
      q.setFromEuler(e);
      const s = 0.5 + rnd() * 1.4;
      sc.set(s, s * 0.5, s);
      m4.compose(v, q, sc);
      gravel.setMatrixAt(i, m4);
    }
    gravel.receiveShadow = true;
    scene.add(gravel);

    // بقع رطبة داكنة
    const dampMat = new THREE.MeshStandardMaterial({ color: 0x5d4a30, transparent: true, opacity: 0.5, roughness: 1, metalness: 0, depthWrite: false });
    const dampCount = opts.air?.damp === false ? 0 : 22;
    for (let i = 0; i < dampCount; i++) {
      const a = rnd() * Math.PI * 2;
      const rr = 6 + rnd() * 55;
      const w = 3 + rnd() * 6;
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(w, w * (0.5 + rnd() * 0.8)), dampMat);
      patch.rotation.x = -Math.PI / 2;
      patch.rotation.z = rnd() * 3;
      patch.position.set(Math.cos(a) * rr, 0.035, Math.sin(a) * rr);
      scene.add(patch);
    }
  }

  // طبقة تنويع كبيرة فوق الأرض: تمنع العين من التقاط دورة البلاطة
  const groundOverlay = new THREE.Mesh(
    new THREE.PlaneGeometry(4000, 4000),
    new THREE.MeshStandardMaterial({ map: T.blotch, transparent: true, opacity: 0.55, roughness: 1, metalness: 0, depthWrite: false }),
  );
  groundOverlay.rotation.x = -Math.PI / 2;
  groundOverlay.position.y = 0.02;
  // طبقة التنويع تُطفأ للمشاهد التي لها أرضها المفروشة (المسجد): كانت تُرسم فوق أرضية الصحن
  if (opts.air?.overlay !== false) scene.add(groundOverlay);

  const matCache = new Map<string, import('three').MeshStandardMaterial>();
  // بلاطة الطوب = ١٫٨٤ × ٠٫٨٨ م، فالتكرار يحسب من مقاس الجسم نفسه
  const brickCache = new Map<string, import('three').MeshStandardMaterial>();
  const brickMat = (hex: number, w: number, h: number, d: number) => {
    const face = Math.max(w, d);
    const rx = Math.max(1, Math.round((face / 1.84) * 2) / 2);
    const ry = Math.max(1, Math.round((h / 0.88) * 2) / 2);
    const k = `${hex}:${rx}:${ry}`;
    let m = brickCache.get(k);
    if (!m) {
      const map = T.brickV[brickCache.size % 4];
      const c = map.clone();
      c.needsUpdate = true;
      c.repeat.set(rx, ry);
      m = new THREE.MeshStandardMaterial({ color: hex, map: c, roughness: 0.93, metalness: 0 });
      brickCache.set(k, m);
    }
    return m;
  };
  let matSeq = 0;
  const plasterCache = new Map<string, import('three').MeshStandardMaterial>();
  // أربع نسخ من بلاطة الطين بإزاحات مختلفة: تكسر تكرار الـ١٫٨٤ م على حيط ٣٠ م
  const plasterV: import('three').Texture[] = [T.plaster];
  for (let i = 1; i < 4; i++) {
    const c = T.plaster.clone();
    c.wrapS = c.wrapT = THREE.RepeatWrapping;
    c.needsUpdate = true;
    c.offset.set((i * 0.31) % 1, (i * 0.47) % 1);
    plasterV.push(c);
  }
  const plasterMat = (hex: number, w: number, h: number) => {
    const rx = Math.max(1, Math.round((w / 1.84) * 2) / 2);
    const ry = Math.max(1, Math.round((h / 0.88) * 2) / 2);
    const v = matSeq++ % 4;
    const k = `${hex}|${rx}|${ry}|${v}`;
    let m = plasterCache.get(k);
    if (!m) {
      const map = plasterV[v].clone();
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(rx, ry);
      map.needsUpdate = true;
      m = new THREE.MeshStandardMaterial({ color: hex, map, roughness: 0.95, metalness: 0 });
      plasterCache.set(k, m);
    }
    return m;
  };
  const matFor = (hex: number, mapKey: 'brick' | 'palm' | 'stone') => {
    const v = mapKey === 'brick' ? matSeq++ % 4 : 0;
    const k = `${hex}:${mapKey}:${v}`;
    let m = matCache.get(k);
    if (!m) {
      const map = mapKey === 'brick' ? T.brickV[v] : T[mapKey];
      m = new THREE.MeshStandardMaterial({ color: hex, map, roughness: 0.93, metalness: 0 });
      matCache.set(k, m);
    }
    return m;
  };

  const trunkCache = new Map<string, import('three').MeshStandardMaterial>();
  const trunkMat = (hex: number, h: number) => {
    const k = `${hex}:${Math.round(h * 2)}`;
    let m = trunkCache.get(k);
    if (!m) {
      const map = T.trunk.clone();
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(1, Math.max(1, Math.round(h / 2.2)));
      m = new THREE.MeshStandardMaterial({ color: hex, map, roughness: 0.97, metalness: 0 });
      trunkCache.set(k, m);
    }
    return m;
  };
  const pbrCache = new Map<string, import('three').MeshStandardMaterial>();
  const pbrMat = (key: PbrKey, hex: number, tileM: number, w: number, h: number, roughAdj: number, d?: number) => {
    const set = pbrSets[key];
    if (!set) return flatMat(hex, 0.95);
    const rx = Math.max(1, Math.round(Math.max(0.2, w) / tileM));
    // الوجه اللي بنشوفه على الأرض المسطّحة هو العرض × العمق، مش العرض × الارتفاع.
    // قبل كده كان التكرار الرأسي محسوب من السماكة (0.12 م) فكان بيطلع 1، فالخامة كانت
    // بتتمدّد على 34 متر وتتقري ألواح خشب. الارتفاع بيفضل صح للحيطان (1.8 > 0.69).
    const ry = Math.max(1, Math.round(Math.max(0.2, Math.max(h, d ?? 0)) / tileM));
    const ck = `${key}:${hex}:${rx}:${ry}:${roughAdj}`;
    let m = pbrCache.get(ck);
    if (!m) {
      const map = set.map.clone();
      map.needsUpdate = true;
      map.repeat.set(rx, ry);
      const nor = set.nor.clone();
      nor.needsUpdate = true;
      nor.repeat.set(rx, ry);
      const rough = set.rough.clone();
      rough.needsUpdate = true;
      rough.repeat.set(rx, ry);
      m = new THREE.MeshStandardMaterial({
        color: hex,
        map,
        normalMap: nor,
        roughnessMap: rough,
        roughness: roughAdj,
        metalness: 0,
      });
      pbrCache.set(ck, m);
    }
    return m;
  };
  // الأرض الواسعة تاخد خامة الرمل الحقيقية بعد ما تكون محمّلة
  if (pbrSets.sand && opts.groundSand !== false) ground.material = pbrMat('sand', 0xf2e6cc, 3.5, 60, 60, 1);
  // خامة الكارت: alphaTest فالحواف ما تبقاش مستطيلات رمادية على السما
  const cardCache = new Map<number, import('three').MeshStandardMaterial>();
  const cardMat = (hex: number) => {
    let m = cardCache.get(hex);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color: hex,
        map: frondTex ?? null,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        roughness: 0.82,
        metalness: 0,
      });
      cardCache.set(hex, m);
    }
    return m;
  };
  const glowCache = new Map<string, import('three').MeshStandardMaterial>();
  const glowMat = (hex: number, k: number) => {
    const key = `${hex}:glow:${k}`;
    let m = glowCache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: k, roughness: 1, metalness: 0 });
      glowCache.set(key, m);
    }
    return m;
  };
  const flatMat = (hex: number, rough = 0.9) => {
    const k = `${hex}:flat:${rough}`;
    let m = matCache.get(k);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0 });
      matCache.set(k, m);
    }
    return m;
  };
  const group = new THREE.Group();
  const movers = new Map<string, import('three').Mesh>();
  const gmovers = new Map<string, import('three').Group>();
  for (const pr of prims) {
    const hex = ((pr.color[0] << 16) | (pr.color[1] << 8) | pr.color[2]) >>> 0;
    const alpha = pr.alpha ?? 1;
    if (alpha < 0.35) continue;
    let mesh: import('three').Mesh | null = null;
    if (pr.kind === 'box' && pr.card) {
      // كارت السعف: مستطيل مفرود أفقيًا وبيتلف حول محوره فالسعفة بتتقرأ منحنية
      const g = new THREE.PlaneGeometry(pr.w, pr.d);
      mesh = new THREE.Mesh(g, cardMat(hex));
      mesh.position.set(pr.x, pr.y ?? 0, pr.z);
      mesh.rotation.order = 'YXZ';
      mesh.rotation.set(-Math.PI / 2 + ((pr.tilt ?? 0) * Math.PI) / 180, (-(pr.rot ?? 0) * Math.PI) / 180, 0);
    } else if (pr.kind === 'box') {
      const g = new THREE.BoxGeometry(pr.w, pr.h, pr.d);
      mesh = new THREE.Mesh(g, pr.tex === 'plaster' ? plasterMat(hex, pr.w, pr.h) : brickMat(hex, pr.w, pr.h, pr.d));
      mesh.position.set(pr.x, (pr.y ?? 0) + pr.h / 2, pr.z);
      if (pr.glow) mesh.material = glowMat(hex, pr.glow);
      if (pr.rot) mesh.rotation.y = (-pr.rot * Math.PI) / 180;
    } else if (pr.kind === 'cyl') {
      const g = new THREE.CylinderGeometry(pr.r, pr.r, pr.h, Math.min(24, pr.seg ?? 14));
      mesh = new THREE.Mesh(g, pr.tex === 'plaster' ? plasterMat(hex, pr.h, pr.r * 4) : pr.tex === 'trunk' ? trunkMat(hex, pr.h) : matFor(hex, 'brick'));
      mesh.position.set(pr.x, (pr.y ?? 0) + pr.h / 2, pr.z);
    } else if (pr.kind === 'cone') {
      const g = new THREE.ConeGeometry(pr.r, pr.h, Math.min(24, pr.seg ?? 16));
      mesh = new THREE.Mesh(g, matFor(hex, 'stone'));
      mesh.position.set(pr.x, (pr.y ?? 0) + pr.h / 2, pr.z);
    } else if (pr.kind === 'prism') {
      const shape = new THREE.Shape();
      pr.pts.forEach((p, i) => (i ? shape.lineTo(p[0], p[1]) : shape.moveTo(p[0], p[1])));
      shape.closePath();
      const g = new THREE.ExtrudeGeometry(shape, { depth: pr.h, bevelEnabled: false });
      g.rotateX(Math.PI / 2);
      mesh = new THREE.Mesh(g, matFor(hex, 'palm'));
      mesh.position.y = (pr.y ?? 0) + pr.h;
    }
    if (!mesh) continue;
    mesh.userData.id = pr.id;
    if (pr.flat) mesh.material = flatMat(hex, pr.rough ?? 0.9);
    if (pr.pbr && pbrSets[pr.pbr]) {
      const prAny = pr as unknown as { w?: number; d?: number; r?: number; h?: number };
      const wMetres = pr.kind === 'cyl' ? Math.PI * 2 * (prAny.r ?? 0.3) : Math.max(prAny.w ?? 1, prAny.d ?? 1);
      const hMetres = prAny.h ?? 1;
      mesh.material = pbrMat(pr.pbr, hex, pr.tile ?? 1.4, wMetres, hMetres, pr.rough ?? 1, prAny.d);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (String(pr.id).startsWith('anim_')) movers.set(String(pr.id), mesh);
    // مجموعات متحركة مدموجة: ids بصيغة animg_<اسم>_… تتجمّع في جسم واحد لكل خامة ويُزاح كلها بـ move('animg_<اسم>', dx, dz)
    const gm = /^animg_([a-z0-9]+)_/.exec(String(pr.id));
    if (gm) mesh.userData.gname = gm[1];
  }
  if (opts.merge) {
    movers.forEach((m) => {
      group.remove(m);
      scene.add(m);
    });
    try {
      // نجمع الأجسام حسب الخامة: كل خامة جسم واحد بدل مئات الأجسام
      const buckets = new Map<string, { mat: import('three').Material; pos: number[]; nor: number[]; uv: number[]; src: import('three').Mesh[]; gn: string }>();
      for (const ch of group.children) {
        const m = ch as import('three').Mesh;
        const mat = m.material as import('three').Material;
        const gn = (m.userData.gname as string | undefined) ?? '';
        const key = `${gn}|${mat.uuid}`;
        let b = buckets.get(key);
        if (!b) {
          b = { mat, pos: [], nor: [], uv: [], src: [], gn };
          buckets.set(key, b);
        }
        m.updateMatrix();
        const g0 = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
        g0.applyMatrix4(m.matrix);
        const pa = g0.attributes.position.array as ArrayLike<number>;
        const na = g0.attributes.normal.array as ArrayLike<number>;
        const ua = g0.attributes.uv ? (g0.attributes.uv.array as ArrayLike<number>) : null;
        for (let i = 0; i < pa.length; i++) {
          b.pos.push(pa[i]);
          b.nor.push(na[i]);
        }
        const n = pa.length / 3;
        for (let i = 0; i < n * 2; i++) b.uv.push(ua ? ua[i] : 0);
        b.src.push(m);
        g0.dispose();
      }
      const merged = new THREE.Group();
      buckets.forEach((b) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b.pos), 3));
        g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(b.nor), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(b.uv), 2));
        g.computeBoundingSphere();
        const mm = new THREE.Mesh(g, b.mat);
        mm.castShadow = true;
        mm.receiveShadow = true;
        if (b.gn) {
          let gg = gmovers.get(b.gn);
          if (!gg) {
            gg = new THREE.Group();
            gmovers.set(b.gn, gg);
            scene.add(gg);
          }
          gg.add(mm);
        } else merged.add(mm);
      });
      group.children.forEach((c) => (c as import('three').Mesh).geometry.dispose());
      scene.add(merged);
    } catch {
      scene.add(group);
    }
  } else {
    scene.add(group);
  }
  // علم الإغلاق: يُرفَع قبل تحميل الـprops عشان اللودر يعرف يوقف لو المشهد اتقفل
  let disposed = false;
  const propMixers: import('three').AnimationMixer[] = [];
  if (opts.props?.length) {
    // تحميل GLB بلا إيقاف المشهد: الملف المفقود أو التالف يُتجاهل
    (async () => {
      try {
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
        const loader = new GLTFLoader();
        type Loaded = { scene: import('three').Object3D; animations: import('three').AnimationClip[] };
        const cache = new Map<string, Promise<Loaded | null>>();
        const get = (url: string) => {
          let pr = cache.get(url);
          if (!pr) {
            pr = fetch(url, { method: 'HEAD' })
              .then((r) => (r.ok ? loader.loadAsync(url) : null))
              .then((g) => (g ? { scene: g.scene, animations: g.animations } : null))
              .catch(() => null);
            cache.set(url, pr);
          }
          return pr;
        };
        // كل الملفات بالتوازي: التحميل المتسلسل بيخلي كل موديل يستنى اللي قبله
        const urls = Array.from(new Set((opts.props ?? []).map((p) => p.url)));
        const total = urls.length;
        let loaded = 0;
        let failed = 0;
        opts.onAssets?.(0, total, false, 0);
        const track = (u: string) =>
          get(u).then((r) => {
            loaded += 1;
            if (!r) failed += 1;
            opts.onAssets?.(loaded, total, false, failed);
            return r;
          });
        await Promise.all(urls.map(track));
        opts.onAssets?.(total, total, true, failed);
        // SkeletonUtils.clone: الموديلات اللي فيها هيكل عظمي (الجمل) لازم تتبني بـskinning
        // جديد، وإلا الميش بيرسم على مكان الهيكل الأصلي (نقطة الصفر) ويلغي المكان اللي في الكود
        const { clone: skClone } = await import('three/examples/jsm/utils/SkeletonUtils.js');
        await Promise.all((opts.props ?? []).map(async (pr) => {
          const src = await get(pr.url);
          if (!src || disposed) return;
          const o = skClone(src.scene) as import('three').Object3D;
          o.userData.prop = pr.url.split('/').pop();
          // التحويل بيتحط على Group حاوية: بعض الموديلات فيها إزاحة مدمجة على الجذر
          // (الجمل مثلًا) فكانت بتلغي المكان والدوران والحجم اللي في الكود
          const holder = new THREE.Group();
          holder.userData.prop = o.userData.prop;
          holder.position.set(pr.x, pr.y ?? 0, pr.z);
          holder.rotation.y = ((pr.rot ?? 0) * Math.PI) / 180;
          holder.scale.setScalar(pr.scale ?? 1);
          holder.add(o);
          o.traverse((n) => {
            const m = n as import('three').Mesh;
            if (m.isMesh) {
              m.castShadow = true;
              m.receiveShadow = true;
              // ميش متحرك (skinned): الـbounding box مش بيتحدّث مع الأنيميشن، فبيتقصّ
              // لما الكاميرا تقرب منه — الشكل كان بيختفي من قريب
              m.frustumCulled = false;
              // تغميق/تلوين خامة النموذج نفسه (مش الإضاءة بس) — مثلًا طين محروق بدل وردي فاتح
              if (pr.tint) {
                const mats = Array.isArray(m.material) ? m.material : [m.material];
                for (const mm of mats) {
                  const st = mm as import('three').MeshStandardMaterial;
                  if (st && st.color) st.color.multiply(new THREE.Color(pr.tint));
                }
              }
              // paint: يحطّ اللون مباشرة بدل ما يضربه في خامة غامقة (القماش لازم يفضل مقروء بالليل)
              if (pr.paint) {
                // نسخة خامة لكل ميش: الخامات مشتركة بين الـclones، فكان آخر لون هو اللي
                // بيكسب وكل الأشخاص بيطلعوا نفس اللون مهما اختلف الـpaint
                m.material = Array.isArray(m.material)
                  ? m.material.map((x) => x.clone())
                  : m.material.clone();
                const mats = Array.isArray(m.material) ? m.material : [m.material];
                for (const mm of mats) {
                  const st = mm as import('three').MeshStandardMaterial;
                  if (st && st.color) st.color.setHex(pr.paint);
                }
              }
            }
          });
          // أنيميشن النموذج (مثلًا هوا النخل أو مشي الجمل): يعمل في مكانه
          if (pr.anim && src.animations.length) {
            const raw = src.animations.find((a) => a.name === pr.anim) ?? src.animations[0];
            if (raw) {
              // بنشيل مسارات الإزاحة (root motion) من الكليب: كانت بتنقل الموديل بعيد عن مكانه
              const clip = raw.clone();
              clip.tracks = clip.tracks.filter((t) => !t.name.endsWith('.position'));
              const mixer = new THREE.AnimationMixer(o);
              const act = mixer.clipAction(clip);
              act.setLoop(THREE.LoopRepeat, Infinity);
              act.timeScale = pr.animSpeed ?? 1;
              act.play();
              propMixers.push(mixer);
            }
          }
          scene.add(holder);
        }));
      } catch {}
    })();
  }
  if (typeof location !== 'undefined' && /mk3d=1/.test(location.search)) {
    const sc = sun.shadow.camera;
    console.log(
      'MK3DSHADOW ' +
        JSON.stringify({
          mapSize: [sun.shadow.mapSize.x, sun.shadow.mapSize.y],
          left: sc.left,
          right: sc.right,
          top: sc.top,
          bottom: sc.bottom,
          near: sc.near,
          far: sc.far,
          light: [sun.position.x, sun.position.y, sun.position.z],
          lane: [40, -40],
          laneDistance: Math.hypot(40, -40),
        }),
    );
    const rows: unknown[] = [];
    group.traverse((o) => {
      const m = o as import('three').Mesh;
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      const bb = m.geometry.boundingBox!;
      const mat = m.material as import('three').MeshLambertMaterial;
      rows.push({
        id: m.userData.id ?? '?',
        col: '#' + mat.color.getHexString(),
        pos: [+m.position.x.toFixed(1), +m.position.y.toFixed(1), +m.position.z.toFixed(1)],
        size: [+(bb.max.x - bb.min.x).toFixed(1), +(bb.max.y - bb.min.y).toFixed(1), +(bb.max.z - bb.min.z).toFixed(1)],
      });
    });
    console.log('MK3D ' + JSON.stringify(rows));
  }

  // كاميرا + دوران
  const state = { theta: cam0.theta, phi: cam0.phi, r: cam0.r, tx: cam0.tx, ty: cam0.ty, tz: cam0.tz };
  const goal = { ...state };
  const applyCam = () => {
    camera.position.set(
      state.tx + state.r * Math.sin(state.phi) * Math.sin(state.theta),
      state.ty + state.r * Math.cos(state.phi),
      state.tz + state.r * Math.sin(state.phi) * Math.cos(state.theta),
    );
    camera.lookAt(state.tx, state.ty, state.tz);
  };
  applyCam();

  let dragging = false;
  let lx = 0;
  let ly = 0;
  const onDown = (e: PointerEvent) => {
    dragging = true;
    lx = e.clientX;
    ly = e.clientY;
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging) return;
    const dx = e.clientX - lx;
    const dy = e.clientY - ly;
    lx = e.clientX;
    ly = e.clientY;
    goal.theta -= dx * 0.006;
    goal.phi = Math.max(0.12, Math.min(1.52, goal.phi - dy * 0.005));
  };
  const onUp = () => {
    dragging = false;
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    goal.r = Math.max(14, Math.min(900, goal.r * (1 + Math.sign(e.deltaY) * 0.08)));
  };
  let pinch = 0;
  const onTouch = (e: TouchEvent) => {
    if (e.touches.length !== 2) return;
    const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    if (pinch) goal.r = Math.max(14, Math.min(900, goal.r * (pinch / d)));
    pinch = d;
  };
  if (opts.interactive !== false) {
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('touchmove', onTouch, { passive: true });
  }

  // تشخيص مؤقت: مواضع الموديلات مقابل موضع الكاميرا
  if (typeof location !== 'undefined' && /dbg=1/.test(location.search)) {
    setTimeout(() => {
      const rows: unknown[] = [];
      const v = new THREE.Vector3();
      scene.traverse((o) => {
        if (o.userData?.prop) {
          o.getWorldPosition(v);
          rows.push([o.userData.prop, +v.x.toFixed(2), +v.z.toFixed(2), +o.scale.x.toFixed(2)]);
        }
      });
      const rect = canvas.getBoundingClientRect();
      const proj = (x: number, y: number, z: number) => {
        const v = new THREE.Vector3(x, y, z).project(camera);
        return [Math.round((v.x * 0.5 + 0.5) * rect.width), Math.round((-v.y * 0.5 + 0.5) * rect.height)];
      };
      console.log(
        'PROPSDBG ' +
          JSON.stringify({
            cam: [+camera.position.x.toFixed(2), +camera.position.y.toFixed(2), +camera.position.z.toFixed(2)],
            door: proj(0.35, 1.2, 8.0),
            palmScreen: proj(-1.9, 3, 6.6),
            camelScreen: proj(2.6, 1.2, 3.6),
            props: rows,
          }),
      );
    }, 25000);
  }
  let raf = 0;
  let lastT = performance.now();
  const loop = () => {
    if (disposed) return;
    const nowT = performance.now();
    const dt = Math.min(0.1, (nowT - lastT) / 1000);
    lastT = nowT;
    for (const mx of propMixers) mx.update(dt);
    state.theta += (goal.theta - state.theta) * 0.18;
    state.phi += (goal.phi - state.phi) * 0.18;
    state.r += (goal.r - state.r) * 0.18;
    applyCam();
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(2, Math.round(rect.width));
    const h = Math.max(2, Math.round(rect.height));
    if (canvas.width !== w * renderer.getPixelRatio() || canvas.height !== h * renderer.getPixelRatio()) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    sky.position.copy(camera.position);
    if (starField) starField.position.copy(camera.position);
    if (dust) {
      dust.rotation.y += 0.00012;
      dust.position.y = Math.sin(performance.now() * 0.00007) * 0.15;
    }
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  loop();
  opts.onReady?.();

  return {
    move(id, x, z) {
      const gg = gmovers.get(id.replace(/^animg_/, ''));
      if (gg) {
        gg.position.x = x;
        gg.position.z = z;
        return;
      }
      const m = movers.get(id);
      if (m) {
        m.position.x = x;
        m.position.z = z;
      }
    },
    setCam(cam, instant) {
      goal.theta = cam.theta;
      goal.phi = cam.phi;
      goal.r = cam.r;
      goal.tx = cam.tx;
      goal.ty = cam.ty;
      goal.tz = cam.tz;
      state.tx = cam.tx;
      state.ty = cam.ty;
      state.tz = cam.tz;
      if (instant) {
        state.theta = cam.theta;
        state.phi = cam.phi;
        state.r = cam.r;
      }
    },
    project(x, y, z) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(opts.maxPixelRatio ?? 2, window.devicePixelRatio || 1);
      const v = new THREE.Vector3(x, y, z).project(camera);
      return {
        x: (v.x * 0.5 + 0.5) * rect.width * dpr,
        y: (-v.y * 0.5 + 0.5) * rect.height * dpr,
        on: v.z > -1 && v.z < 1,
      };
    },
    dispose() {
      disposed = true;
      propMixers.length = 0;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('touchmove', onTouch);
      scene.traverse((o) => {
        const m = o as import('three').Mesh;
        if (m.geometry) m.geometry.dispose();
      });
      matCache.forEach((m) => m.dispose());
      Object.values(T).flatMap((v) => (Array.isArray(v) ? v : [v])).forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}

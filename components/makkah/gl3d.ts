// مشهد مكة بـ three.js — يُحمَّل بالطلب فقط (dynamic import) حتى لا يدخل في حزمة الصفحة.
// لو فشل تحميل three أو مفيش WebGL، بيرجع null والمشهد يرجع للمحرّك ثنائي الأبعاد.

import type { Cam, Prim } from '@/components/scene3d/renderer';

export type Handle = {
  setCam: (cam: Cam) => void;
  dispose: () => void;
};

type Opts = {
  onReady?: () => void;
  interactive?: boolean;
};

const SKY_TOP = 0x6b9ed0;
const SKY_BOT = 0xf0e3c8;

function tex(draw: (g: CanvasRenderingContext2D, S: number) => void, S = 256) {
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const g = c.getContext('2d')!;
  draw(g, S);
  return c;
}

function textures(THREE: typeof import('three')) {
  const brick = tex((g, S) => {
    g.fillStyle = '#b98d5f';
    g.fillRect(0, 0, S, S);
    const rows = 8;
    for (let r = 0; r < rows; r++) {
      const y = (r * S) / rows;
      const off = r % 2 ? S / 12 : 0;
      for (let c = 0; c < 6; c++) {
        const x = (c * S) / 6 + off;
        const v = 150 + Math.round(Math.random() * 26);
        g.fillStyle = `rgb(${v + 20},${v - 16},${v - 60})`;
        g.fillRect(x + 1, y + 1, S / 6 - 2, S / rows - 2);
      }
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
    return t;
  };
  return { brick: mk(brick), palm: mk(palm, 1, 1), sand: mk(sand, 24, 24), stone: mk(stone) };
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
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY_BOT, 150, 900);

  const camera = new THREE.PerspectiveCamera(42, 1, 0.4, 9000);

  // سماء متدرّجة: قبة كبيرة بمادة بسيطة
  const skyGeo = new THREE.SphereGeometry(4000, 32, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: { top: { value: new THREE.Color(SKY_TOP) }, bot: { value: new THREE.Color(SKY_BOT) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ float t = clamp(h, 0.0, 1.0); gl_FragColor = vec4(mix(bot, top, pow(t, 0.65)), 1.0); }',
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  scene.add(sky);

  // إضاءة
  const hemi = new THREE.HemisphereLight(0xeaf2ff, 0xd8bb92, 3.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffeccb, 1.45);
  sun.position.set(70, 120, 60);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -110;
  sun.shadow.camera.right = 110;
  sun.shadow.camera.top = 110;
  sun.shadow.camera.bottom = -110;
  sun.shadow.camera.far = 400;
  sun.shadow.bias = -0.0008;
  (sun.shadow as unknown as { intensity: number }).intensity = 0.55;
  scene.add(sun);
  scene.add(new THREE.AmbientLight(0xfff3dd, 0.75));

  const T = textures(THREE);

  // أرض
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshLambertMaterial({ map: T.sand, color: 0xffffff }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const matCache = new Map<string, import('three').MeshLambertMaterial>();
  const matFor = (hex: number, mapKey: 'brick' | 'palm' | 'stone') => {
    const k = `${hex}:${mapKey}`;
    let m = matCache.get(k);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: hex, map: T[mapKey] });
      matCache.set(k, m);
    }
    return m;
  };

  const flatMat = (hex: number) => {
    const k = `${hex}:flat`;
    let m = matCache.get(k);
    if (!m) {
      m = new THREE.MeshLambertMaterial({ color: hex });
      matCache.set(k, m);
    }
    return m;
  };
  const group = new THREE.Group();
  for (const pr of prims) {
    const hex = ((pr.color[0] << 16) | (pr.color[1] << 8) | pr.color[2]) >>> 0;
    const alpha = pr.alpha ?? 1;
    if (alpha < 0.35) continue;
    let mesh: import('three').Mesh | null = null;
    if (pr.kind === 'box') {
      const g = new THREE.BoxGeometry(pr.w, pr.h, pr.d);
      mesh = new THREE.Mesh(g, matFor(hex, 'brick'));
      mesh.position.set(pr.x, pr.h / 2, pr.z);
      if (pr.rot) mesh.rotation.y = (-pr.rot * Math.PI) / 180;
    } else if (pr.kind === 'cyl') {
      const g = new THREE.CylinderGeometry(pr.r, pr.r, pr.h, Math.min(24, pr.seg ?? 14));
      mesh = new THREE.Mesh(g, matFor(hex, 'brick'));
      mesh.position.set(pr.x, pr.h / 2, pr.z);
    } else if (pr.kind === 'cone') {
      const g = new THREE.ConeGeometry(pr.r, pr.h, Math.min(24, pr.seg ?? 16));
      mesh = new THREE.Mesh(g, matFor(hex, 'stone'));
      mesh.position.set(pr.x, pr.h / 2, pr.z);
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
    if (pr.flat) mesh.material = flatMat(hex);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  scene.add(group);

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

  let raf = 0;
  let disposed = false;
  const loop = () => {
    if (disposed) return;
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
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  };
  loop();
  opts.onReady?.();

  return {
    setCam(cam) {
      goal.theta = cam.theta;
      goal.phi = cam.phi;
      goal.r = cam.r;
      goal.tx = cam.tx;
      goal.ty = cam.ty;
      goal.tz = cam.tz;
      state.tx = cam.tx;
      state.ty = cam.ty;
      state.tz = cam.tz;
    },
    dispose() {
      disposed = true;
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
      Object.values(T).forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
}

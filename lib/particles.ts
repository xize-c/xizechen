// 字符粒子场：漂浮的数字、符号和数学变量，带景深、轻微旋转和鼠标避让。
// 与框架无关，React 组件只负责挂载和卸载。

export type ParticleFieldOptions = {
  /** 每 1 万平方像素大约几个粒子，默认 1.1 */
  density?: number;
  /** 粒子数量上限，默认 150（手机上自动减半） */
  max?: number;
  /** 是否响应鼠标，默认 true */
  interactive?: boolean;
  /** 只画一帧静止画面（减少动态效果时） */
  still?: boolean;
};

type P = {
  ch: string;
  italic: boolean;
  x: number; y: number;      // 0–1 归一化位置
  vx: number; vy: number;    // 每秒移动的归一化距离
  z: number;                 // 0.15（远）– 1（近）
  rot: number; spin: number;
  phase: number;
  warm: boolean;
  ox: number; oy: number;    // 鼠标推开的偏移（像素，带缓动）
};

const SYMBOLS = "0123456789#{}[]<>/*+=".split("");
const VARS = ["x", "y", "z", "λ", "∂", "∑", "π"];

// 远处偏蓝、近处偏白
const BLUE = [145, 184, 217];   // #91B8D9
const WHITE = [230, 234, 240];  // #E6EAF0
const WARM = [199, 187, 165];   // #C7BBA5

export function createParticleField(canvas: HTMLCanvasElement, opts: ParticleFieldOptions = {}) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { destroy() {} };
  const c2d = ctx;

  const { density = 1.1, max = 150, interactive = true, still = false } = opts;
  let w = 0, h = 0, raf = 0, prev = 0, t = 0;
  let visible = true;
  let particles: P[] = [];
  const mouse = { x: -9999, y: -9999, px: 0, py: 0, active: false };

  const rnd = (a: number, b: number) => a + Math.random() * (b - a);

  function make(n: number) {
    particles = Array.from({ length: n }, () => {
      const z = Math.pow(Math.random(), 1.6) * 0.85 + 0.15; // 远处的多一些
      const isVar = Math.random() < 0.16;
      return {
        ch: isVar ? VARS[(Math.random() * VARS.length) | 0] : SYMBOLS[(Math.random() * SYMBOLS.length) | 0],
        italic: isVar,
        x: Math.random(), y: Math.random(),
        vx: rnd(-0.006, 0.006) * (0.4 + z), vy: rnd(-0.004, 0.002) * (0.4 + z),
        z,
        rot: rnd(-0.4, 0.4), spin: rnd(-0.08, 0.08),
        phase: rnd(0, Math.PI * 2),
        warm: Math.random() < 0.05,
        ox: 0, oy: 0,
      };
    }).sort((a, b) => a.z - b.z);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    c2d.setTransform(ratio, 0, 0, ratio, 0, 0);
    const mobile = w < 640;
    const n = Math.round(Math.min((w * h) / 10000 * density, mobile ? max / 2 : max));
    if (Math.abs(n - particles.length) > 8 || !particles.length) make(n);
    draw(0);
  }

  function draw(dt: number) {
    c2d.clearRect(0, 0, w, h);
    // 视差：鼠标偏离中心时，近处的粒子移动得更多
    mouse.px += ((mouse.active ? (mouse.x / w - 0.5) : 0) - mouse.px) * Math.min(1, dt * 2);
    mouse.py += ((mouse.active ? (mouse.y / h - 0.5) : 0) - mouse.py) * Math.min(1, dt * 2);

    for (const p of particles) {
      if (dt) {
        p.x += (p.vx + Math.sin(t * 0.07 + p.phase) * 0.0012) * dt;
        p.y += (p.vy + Math.cos(t * 0.05 + p.phase * 1.3) * 0.001) * dt;
        p.rot += p.spin * dt;
        if (p.x < -0.05) p.x += 1.1; else if (p.x > 1.05) p.x -= 1.1;
        if (p.y < -0.05) p.y += 1.1; else if (p.y > 1.05) p.y -= 1.1;
      }

      let sx = p.x * w - mouse.px * 26 * p.z;
      let sy = p.y * h - mouse.py * 18 * p.z;

      // 鼠标附近轻轻推开
      if (interactive && mouse.active && dt) {
        const dx = sx - mouse.x, dy = sy - mouse.y;
        const d2 = dx * dx + dy * dy;
        const R = 140;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) || 1;
          const f = (1 - d / R) ** 2 * 34 * p.z;
          p.ox += ((dx / d) * f - p.ox) * Math.min(1, dt * 3);
          p.oy += ((dy / d) * f - p.oy) * Math.min(1, dt * 3);
        } else {
          p.ox *= 1 - Math.min(1, dt * 1.5);
          p.oy *= 1 - Math.min(1, dt * 1.5);
        }
      }
      sx += p.ox;
      sy += p.oy;

      const twinkle = 0.85 + 0.15 * Math.sin(t * 0.6 + p.phase * 3);
      const alpha = (0.07 + p.z * 0.4) * twinkle;
      const base = p.warm ? WARM : BLUE;
      const k = p.warm ? 0.2 : p.z;
      const r = Math.round(base[0] + (WHITE[0] - base[0]) * k);
      const g = Math.round(base[1] + (WHITE[1] - base[1]) * k);
      const b = Math.round(base[2] + (WHITE[2] - base[2]) * k);
      const size = 8 + p.z * 15;

      c2d.save();
      c2d.translate(sx, sy);
      c2d.rotate(p.rot * (0.3 + p.z * 0.4));
      c2d.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      c2d.font = p.italic
        ? `italic ${size.toFixed(1)}px "Cormorant Garamond", Georgia, serif`
        : `${(size * 0.82).toFixed(1)}px ui-monospace, Menlo, Consolas, monospace`;
      c2d.fillText(p.ch, 0, 0);
      c2d.restore();
    }
  }

  function tick(now: number) {
    const dt = prev ? Math.min((now - prev) / 1000, 0.05) : 0;
    prev = now;
    t += dt;
    draw(dt);
    raf = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(raf);
    prev = 0;
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    mouse.active = mouse.y >= 0 && mouse.y <= rect.height;
  };
  const onLeave = () => { mouse.active = false; };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  // 滚出视野就停下，省电
  const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  io.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (interactive && !still) {
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
  }

  resize();
  sync();

  return {
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    },
  };
}

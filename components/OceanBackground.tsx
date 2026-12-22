"use client";
import { useEffect, useRef } from "react";

// 盲文点阵小鱼背景：鱼的轮廓先采样成点，再按 2×4 的点位拼进盲文字符（U+2800–U+28FF）。
// 视觉灵感来自 AI-Academic-Compass / character-ocean，代码为本站独立实现。

type Dot = { x: number; y: number };
type Swimmer = {
  dots: Dot[];
  x: number;     // 起始横向位置（占屏宽比例）
  y: number;     // 纵向位置（占屏高比例）
  size: number;  // 相对大小
  dir: 1 | -1;   // 游动方向
  speed: number; // 像素/秒
  tilt: number;  // 身体倾角
  phase: number;
};

// 盲文点位：DOT[行][列]，每个字符 2 列 × 4 行
const DOT = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

// 鱼头朝 +x，坐标大约落在 x∈[-1.6, 1]，y∈[-0.7, 0.7]
function inFish(x: number, y: number) {
  const ay = Math.abs(y);
  // 身体：前圆后尖的纺锤形
  if (x >= -1 && x <= 1) {
    const half = 0.32 * Math.sqrt(1 - x * x) * (1 + 0.2 * x);
    if (ay <= half) {
      // 眼睛留空
      const ex = x - 0.64, ey = y - 0.07;
      return ex * ex + ey * ey > 0.004;
    }
  }
  // 叉形尾鳍
  if (x < -0.88 && x > -1.42) {
    const t = -0.88 - x;               // 0 → 0.54
    const outer = 0.05 + t * 0.62;
    const notch = Math.max(0, (t - 0.22) * 0.75);
    if (ay <= outer && ay >= notch) return true;
  }
  // 背鳍：从身体中段后掠的小三角
  if (y > 0 && x > -0.35 && x < 0.2) {
    const top = 0.3 + (0.2 - x) * 0.28;
    if (y <= top && y <= 0.3 + (x + 0.35) * 0.9) return true;
  }
  // 腹鳍
  if (y < 0 && x > -0.05 && x < 0.18) {
    if (-y <= 0.3 + (0.18 - x) * 0.35) return true;
  }
  return false;
}

function sampleFish(seed: number): Dot[] {
  const r = rng(seed);
  const dots: Dot[] = [];
  const step = 0.034;
  for (let x = -1.45; x <= 1; x += step) {
    for (let y = -0.7; y <= 0.7; y += step) {
      if (!inFish(x, y)) continue;
      // 随机挖掉一部分点，做出颗粒感
      if (r() < 0.22) continue;
      dots.push({ x: x + (r() - 0.5) * 0.02, y: y + (r() - 0.5) * 0.02 });
    }
  }
  return dots;
}

export default function OceanBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const swimmers: Swimmer[] = [
      { dots: sampleFish(11), x: 0.15, y: 0.2, size: 1.25, dir: 1, speed: 12, tilt: -0.2, phase: 0 },
      { dots: sampleFish(29), x: 0.78, y: 0.47, size: 1.0, dir: -1, speed: 9, tilt: 0.25, phase: 1.7 },
      { dots: sampleFish(53), x: 0.35, y: 0.82, size: 0.85, dir: 1, speed: 14, tilt: -0.35, phase: 3.1 },
      { dots: sampleFish(97), x: 0.92, y: 0.9, size: 0.6, dir: -1, speed: 11, tilt: 0.1, phase: 4.4 },
    ];
    const r = rng(7);
    const bubbles = Array.from({ length: 36 }, () => ({
      x: r(), y: r(), v: 6 + r() * 10, s: 1 + r() * 1.6, w: r() * 6.28,
    }));

    let w = 0, h = 0, raf = 0, last = 0, prev = 0, t = 0;
    let fishColor = "", bubbleColor = "";

    const readColors = () => {
      const cs = getComputedStyle(document.documentElement);
      fishColor = cs.getPropertyValue("--fish").trim() || "rgba(40,100,150,.3)";
      bubbleColor = cs.getPropertyValue("--bubble").trim() || fishColor;
    };

    const CW = 7, CH = 12; // 一个盲文字符占的像素格

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const narrow = w < 640;
      const unit = Math.min(w * (narrow ? 0.24 : 0.13), 200);
      const cols = Math.ceil(w / CW);
      const cells = new Map<number, number>();

      for (const f of (narrow ? swimmers.slice(0, 3) : swimmers)) {
        const s = unit * f.size;
        const pad = s * 1.8;
        const lane = w + pad * 2;
        const ox = ((((f.x * w + t * f.speed * f.dir) % lane) + lane) % lane) - pad;
        const oy = f.y * h + Math.sin(t * 0.2 + f.phase) * 18;
        const a = f.tilt + Math.sin(t * 0.13 + f.phase) * 0.08;
        const c = Math.cos(a), sn = Math.sin(a);

        for (const d of f.dots) {
          // 尾部摆动更大
          const wag = Math.sin(t * 1.4 - d.x * 2.5 + f.phase) * 0.05 * Math.max(0, 0.3 - d.x);
          const lx = d.x * s * f.dir;
          const ly = -(d.y + wag) * s;
          const px = ox + lx * c - ly * sn;
          const py = oy + lx * sn + ly * c;
          if (px < 0 || py < 0 || px >= w || py >= h) continue;
          const col = Math.floor(px / CW), row = Math.floor(py / CH);
          const dc = (px - col * CW) < CW / 2 ? 0 : 1;
          const dr = Math.min(3, Math.floor((py - row * CH) / (CH / 4)));
          const key = row * cols + col;
          cells.set(key, (cells.get(key) ?? 0) | DOT[dr][dc]);
        }
      }

      ctx.fillStyle = fishColor;
      ctx.font = '12px Menlo, "Courier New", monospace';
      ctx.textBaseline = "top";
      for (const [key, bits] of cells) {
        ctx.fillText(String.fromCharCode(0x2800 + bits), (key % cols) * CW, Math.floor(key / cols) * CH);
      }

      // 慢慢上浮的小气泡
      ctx.fillStyle = bubbleColor;
      for (const b of (narrow ? bubbles.slice(0, 18) : bubbles)) {
        const y = ((((b.y * h - t * b.v) % (h + 20)) + h + 20) % (h + 20)) - 10;
        const x = b.x * w + Math.sin(t * 0.6 + b.w) * 6;
        ctx.beginPath();
        ctx.arc(x, y, b.s, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw();
    };

    const tick = (now: number) => {
      if (prev) t += Math.min((now - prev) / 1000, 0.1);
      prev = now;
      if (now - last >= (w < 640 ? 80 : 50)) { draw(); last = now; }
      raf = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      prev = 0;
      if (!document.hidden && !reduce.matches) raf = requestAnimationFrame(tick);
      else draw();
    };

    const onTheme = () => { readColors(); draw(); };
    const themeWatch = new MutationObserver(onTheme);
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    readColors();
    resize();
    sync();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", sync);
    reduce.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      themeWatch.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", sync);
      reduce.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div className="ocean" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}

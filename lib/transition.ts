// Research ⇄ Life 全屏转场。整个动画画在一张临时的 canvas 上，挂在 <body> 下，
// 所以路由切换时不会被卸载。任何一步出错或超时，都会直接跳转并清理，不会卡住导航。

export type World = "life" | "research";

type Opts = {
  to: World;
  /** 点击位置（视口坐标），默认屏幕中心 */
  origin?: { x: number; y: number };
  /** 真正的跳转，比如 () => router.push("/life") */
  navigate: () => void;
  /** 新页面是否已经出现 */
  arrived: () => boolean;
  /** 被点的按钮，给一点按下的反馈 */
  source?: HTMLElement | null;
};

let running = false;

const LIFE_BG = "#080D16";
const CHARS = "0123456789#{}[]<>/*+=xyz".split("");

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeIn = (k: number) => k * k * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function playWorldTransition({ to, origin, navigate, arrived, source }: Opts) {
  let navigated = false;
  const go = () => {
    if (navigated) return;
    navigated = true;
    navigate();
  };

  if (running || prefersReducedMotion()) return go();

  let canvas: HTMLCanvasElement | null = null;
  let raf = 0;
  const timers: number[] = [];
  const cleanup = () => {
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    canvas?.remove();
    canvas = null;
    running = false;
  };

  try {
    running = true;
    const W = window.innerWidth, H = window.innerHeight;
    const ox = origin?.x ?? W / 2, oy = origin?.y ?? H / 2;
    const maxR = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 4;
    const toLife = to === "life";
    const css = getComputedStyle(document.documentElement);
    const target = toLife ? LIFE_BG : css.getPropertyValue("--bg").trim() || "#f8f9fb";
    // 当前页面是浅色时，字符用深一点的蓝，不然看不见
    const lightPage = isLight(css.getPropertyValue("--bg").trim() || "#f8f9fb") && toLife;
    const lightTarget = !toLife && isLight(target);
    const darkInk = lightPage || lightTarget;

    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    Object.assign(canvas.style, {
      position: "fixed", inset: "0", width: "100vw", height: "100vh",
      zIndex: "2147483000", pointerEvents: "auto", opacity: "1",
    });
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no 2d context");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    document.body.appendChild(canvas);

    try {
      source?.animate?.(
        [{ transform: "scale(1)" }, { transform: "scale(0.94)", opacity: 0.6 }, { transform: "scale(1)" }],
        { duration: 320, easing: "ease-out" },
      );
    } catch {}

    // 字符粒子：去 Life 时从四周汇聚到按钮；回 Research 时从按钮散开
    const n = W < 640 ? 70 : 150;
    const parts = Array.from({ length: n }, () => {
      const z = 0.25 + Math.random() * 0.75;
      const ang = Math.random() * Math.PI * 2;
      return {
        ch: CHARS[(Math.random() * CHARS.length) | 0],
        sx: Math.random() * W, sy: Math.random() * H,
        ang, dist: (0.25 + Math.random() * 0.8) * maxR,
        z, delay: Math.random() * 220,
        swirl: (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.8),
        dx: (Math.random() - 0.5) * 40, dy: (Math.random() - 0.5) * 40,
      };
    });

    // 时间轴（毫秒）
    const T = toLife
      ? { veil0: 600, veil1: 1150, glow0: 380, nav: 1150 }
      : { veil0: 280, veil1: 900, glow0: 0, nav: 900 };
    const start = performance.now();
    let fadeStart = 0;

    const frame = (now: number) => {
      if (!canvas) return;
      const t = now - start;
      ctx.clearRect(0, 0, W, H);

      // 1. 先让当前页面暗下去（或亮起来）一点
      const dimK = easeOut(clamp(t / 700));
      ctx.globalAlpha = (toLife ? 0.38 : 0.22) * dimK;
      ctx.fillStyle = target;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;

      // 2. 字符
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const p of parts) {
        let x: number, y: number, a: number;
        if (toLife) {
          const k = easeIn(clamp((t - 100 - p.delay) / 820));
          const vx = p.sx + p.dx * (t / 1000) - ox, vy = p.sy + p.dy * (t / 1000) - oy;
          const rot = p.swirl * k * 1.4;
          const c = Math.cos(rot), s = Math.sin(rot);
          x = ox + (vx * c - vy * s) * (1 - k);
          y = oy + (vx * s + vy * c) * (1 - k);
          a = clamp((t - p.delay) / 320) * (1 - k ** 5) * (0.25 + p.z * 0.6);
        } else {
          const k = easeOut(clamp((t - p.delay * 0.5) / 1000));
          x = ox + Math.cos(p.ang + p.swirl * k * 0.6) * p.dist * k;
          y = oy + Math.sin(p.ang + p.swirl * k * 0.6) * p.dist * k;
          a = clamp(t / 160) * (1 - k ** 2) * (0.3 + p.z * 0.6);
        }
        if (a <= 0.01) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = darkInk ? (p.z > 0.7 ? "#1f4566" : "#3d6f97") : p.z > 0.7 ? "#E6EAF0" : "#91B8D9";
        ctx.font = `${(9 + p.z * 13).toFixed(1)}px ui-monospace, Menlo, Consolas, monospace`;
        ctx.fillText(p.ch, x, y);
      }
      ctx.globalAlpha = 1;

      // 3. 目标世界的底色，从按钮处以圆形铺满屏幕
      const vk = easeInOut(clamp((t - T.veil0) / (T.veil1 - T.veil0)));
      if (vk > 0) {
        ctx.fillStyle = target;
        ctx.beginPath();
        ctx.arc(ox, oy, Math.max(0.1, vk * maxR), 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. 柔和的蓝白光：先在按钮处亮起，再随圆一起扩散、淡去
      const gt = t - T.glow0;
      if (gt > 0) {
        const grow = easeOut(clamp(gt / (toLife ? 500 : 300)));
        const spread = easeInOut(clamp((t - T.veil0) / (T.veil1 - T.veil0 + 250)));
        const fade = 1 - clamp((t - T.veil1 + 100) / 500);
        const r = 30 + grow * 140 + spread * maxR * 0.9;
        const strength = (toLife ? 0.85 : 0.45) * grow * fade;
        if (strength > 0.01) {
          const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, r);
          g.addColorStop(0, `rgba(230,234,240,${strength})`);
          g.addColorStop(0.25, `rgba(145,184,217,${strength * 0.55})`);
          g.addColorStop(1, "rgba(145,184,217,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // 5. 铺满后跳转；新页面出现后淡出
      if (t >= T.nav) go();
      if (navigated && !fadeStart && (arrived() || t > T.nav + 1400)) fadeStart = Math.max(now + 60, start + T.nav + 100);
      if (fadeStart && now >= fadeStart) {
        const f = clamp((now - fadeStart) / 480);
        canvas.style.opacity = String(1 - easeOut(f));
        canvas.style.pointerEvents = "none";
        if (f >= 1) return cleanup();
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    // 保险：动画没跑起来也要跳转，最多 4.5 秒后一定清理掉遮罩
    timers.push(window.setTimeout(go, T.nav + 400));
    timers.push(window.setTimeout(cleanup, 4500));
  } catch {
    cleanup();
    go();
  }
}

function isLight(color: string) {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return true;
  const v = parseInt(m[1], 16);
  const r = v >> 16, g = (v >> 8) & 255, b = v & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 140;
}

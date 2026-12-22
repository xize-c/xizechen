// Research ⇄ Life 全屏转场。
//   去 Life：当前页面上看得见的文字（和图片）旋转着被吸向屏幕中心，亮光从中心扩散，进入 Life。
//   回 Research：Life 页面上的字符意象和文字向四周散开，Research 的底色从按钮处铺开。
// 整个动画画在一张临时 canvas 上，挂在 <body> 下，路由切换时不会被卸载。
// 任何一步出错或超时都会直接跳转并清理，不会卡住导航。

export type World = "life" | "research";

export type Glyph = {
  ch: string;
  x: number;      // 视口坐标（字符中心）
  y: number;
  font: string;
  color: string;
  alpha: number;
};

type Picture = { img: HTMLImageElement; x: number; y: number; w: number; h: number; radius: number };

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
let shapeSource: (() => Glyph[]) | null = null;

/** 字符意象把自己登记在这里，回 Research 时转场会接手画它的字符 */
export function setShapeSource(fn: () => Glyph[]) {
  shapeSource = fn;
  return () => { if (shapeSource === fn) shapeSource = null; };
}

const LIFE_BG = "#080D16";

const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeIn = (k: number) => k * k * k;
const easeOut = (k: number) => 1 - (1 - k) ** 3;
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// 收集视口里看得见的每个字符：位置、字体、颜色
function collectGlyphs(max: number): Glyph[] {
  const W = window.innerWidth, H = window.innerHeight;
  const out: Glyph[] = [];
  const range = document.createRange();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const el = node.parentElement;
      if (!el || !node.nodeValue?.trim()) return NodeFilter.FILTER_REJECT;
      if (el.closest("script, style, noscript, [aria-hidden='true']")) return NodeFilter.FILTER_REJECT;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > H || r.right < 0 || r.left > W || r.width === 0) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  for (let node = walker.nextNode(); node && out.length < max * 1.5; node = walker.nextNode()) {
    const el = node.parentElement!;
    const cs = getComputedStyle(el);
    if (cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
    const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const text = node.nodeValue!;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      const len = code >= 0xd800 && code <= 0xdbff ? 2 : 1;
      const ch = text.slice(i, i + len);
      if (!ch.trim()) { i += len - 1; continue; }
      range.setStart(node, i);
      range.setEnd(node, i + len);
      i += len - 1;
      const r = range.getBoundingClientRect();
      if (!r.width || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
      out.push({ ch, x: r.left + r.width / 2, y: r.top + r.height / 2, font, color: cs.color, alpha: 1 });
    }
  }
  // 太多时均匀抽样，保证动画流畅
  if (out.length <= max) return out;
  const step = out.length / max;
  return Array.from({ length: max }, (_, k) => out[Math.floor(k * step)]);
}

function collectPictures(): Picture[] {
  const W = window.innerWidth, H = window.innerHeight;
  const pics: Picture[] = [];
  for (const img of Array.from(document.images)) {
    if (!img.complete || !img.naturalWidth) continue;
    const r = img.getBoundingClientRect();
    if (r.width < 24 || r.bottom < 0 || r.top > H || r.right < 0 || r.left > W) continue;
    const cs = getComputedStyle(img);
    if (cs.opacity === "0" || cs.visibility === "hidden") continue;
    pics.push({ img, x: r.left, y: r.top, w: r.width, h: r.height, radius: parseFloat(cs.borderRadius) || 0 });
    if (pics.length >= 16) break;
  }
  return pics;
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
    const mobile = W < 640;
    const toLife = to === "life";
    const css = getComputedStyle(document.documentElement);
    const researchBg = css.getPropertyValue("--bg").trim() || "#f8f9fb";
    const fromBg = toLife ? researchBg : LIFE_BG;
    const target = toLife ? LIFE_BG : researchBg;
    // 去 Life 时字符汇聚到屏幕中心；回 Research 时新底色从按钮处铺开
    const cx = toLife ? W / 2 : origin?.x ?? W / 2;
    const cy = toLife ? H / 2 : origin?.y ?? H / 2;
    const maxR = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 4;

    // 先收集，再盖上画布（收集时页面还是原样）
    const glyphs = collectGlyphs(mobile ? 700 : 1800);
    const pics = toLife ? collectPictures() : [];
    const shape = !toLife && shapeSource ? shapeSource() : [];
    const sw = Math.max(W, H);
    const items = [...glyphs, ...shape].map((g, i) => {
      const dx = g.x - W / 2, dy = g.y - H / 2;
      const r0 = Math.hypot(dx, dy);
      const fromShape = i >= glyphs.length;
      return {
        ...g,
        a0: Math.atan2(g.y - cy, g.x - cx),
        d0: Math.hypot(g.x - cx, g.y - cy),
        // 去 Life：外圈先动，越靠近中心转得越快
        delay: toLife ? (1 - Math.min(1, r0 / (sw * 0.75))) * 180 + Math.random() * 160 : Math.random() * (fromShape ? 120 : 220),
        swirl: (toLife ? 1 : Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 0.9),
        spin: (Math.random() - 0.5) * 6,
        // 散开：沿着离开屏幕中心的方向飞出去
        out: (0.45 + Math.random() * 0.75) * sw * (fromShape ? 0.8 : 0.6),
        ang: Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9,
      };
    });
    // 按字体、颜色分组，减少切换的开销
    items.sort((a, b) => (a.font + a.color < b.font + b.color ? -1 : a.font + a.color > b.font + b.color ? 1 : 0));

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
    document.body.appendChild(canvas);

    try {
      source?.animate?.(
        [{ transform: "scale(1)" }, { transform: "scale(0.94)", opacity: 0.6 }, { transform: "scale(1)" }],
        { duration: 320, easing: "ease-out" },
      );
    } catch {}

    const T = toLife
      ? { cover: 220, move: 120, moveDur: 900, glow0: 620, veil0: 820, veil1: 1300, nav: 1300 }
      : { cover: 0, move: 40, moveDur: 1000, glow0: 0, veil0: 380, veil1: 1000, nav: 1000 };
    const start = performance.now();
    let fadeStart = 0;

    const frame = (now: number) => {
      if (!canvas) return;
      const t = now - start;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;
      ctx.clearRect(0, 0, W, H);

      // 1. 用原页面的底色盖住真实页面（去 Life 时稍微渐入，线条和边框会淡掉），再慢慢过渡到目标世界的颜色
      ctx.globalAlpha = T.cover ? easeOut(clamp(t / T.cover)) : 1;
      ctx.fillStyle = fromBg;
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = (toLife ? 0.55 : 0.25) * easeInOut(clamp((t - 150) / 900));
      ctx.fillStyle = target;
      ctx.fillRect(0, 0, W, H);

      // 2. 图片：缩小、旋转着飞向中心
      for (const p of pics) {
        const k = easeIn(clamp((t - T.move - 60) / (T.moveDur - 100)));
        const ox = p.x + p.w / 2, oy = p.y + p.h / 2;
        const ang = Math.atan2(oy - cy, ox - cx) + k * 1.6;
        const d = Math.hypot(ox - cx, oy - cy) * (1 - k);
        const s = 1 - k * 0.9, c = Math.cos(k * 1.6) * s, sn = Math.sin(k * 1.6) * s;
        ctx.globalAlpha = 1 - k ** 3;
        ctx.setTransform(ratio * c, ratio * sn, -ratio * sn, ratio * c, ratio * (cx + Math.cos(ang) * d), ratio * (cy + Math.sin(ang) * d));
        try {
          ctx.save();
          ctx.beginPath();
          if (p.radius) ctx.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, Math.min(p.radius, p.w / 2));
          else ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
          ctx.clip();
          ctx.drawImage(p.img, -p.w / 2, -p.h / 2, p.w, p.h);
        } catch {} finally { ctx.restore(); }
      }

      // 3. 字符
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      let font = "", color = "";
      for (const g of items) {
        let x: number, y: number, a: number, rot: number, s: number;
        if (toLife) {
          const k = easeIn(clamp((t - T.move - g.delay) / T.moveDur));
          const inner = 1 - Math.min(1, g.d0 / maxR);
          const ang = g.a0 + g.swirl * k * (1.4 + inner * 1.8);
          const d = g.d0 * (1 - k);
          x = cx + Math.cos(ang) * d;
          y = cy + Math.sin(ang) * d;
          rot = k * g.spin;
          s = 1 - k * 0.55;
          a = g.alpha * (1 - clamp((k - 0.75) / 0.25));
        } else {
          const k = easeOut(clamp((t - T.move - g.delay) / T.moveDur));
          const ang = g.ang + g.swirl * k * 0.5;
          x = g.x + Math.cos(ang) * g.out * k;
          y = g.y + Math.sin(ang) * g.out * k;
          rot = k * g.spin * 0.6;
          s = 1 + k * 0.4;
          a = g.alpha * (1 - k ** 1.6);
        }
        if (a <= 0.01) continue;
        if (g.font !== font) ctx.font = font = g.font;
        if (g.color !== color) ctx.fillStyle = color = g.color;
        ctx.globalAlpha = a;
        const c = Math.cos(rot) * s, sn = Math.sin(rot) * s;
        ctx.setTransform(ratio * c, ratio * sn, -ratio * sn, ratio * c, ratio * x, ratio * y);
        ctx.fillText(g.ch, 0, 0);
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.globalAlpha = 1;

      // 4. 目标世界的底色，从汇聚点（或按钮）以圆形铺满屏幕
      const vk = easeInOut(clamp((t - T.veil0) / (T.veil1 - T.veil0)));
      if (vk > 0) {
        ctx.fillStyle = target;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(0.1, vk * maxR), 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. 柔和的蓝白光：在汇聚点亮起，随圆一起扩散、淡去
      const gt = t - T.glow0;
      if (gt > 0) {
        const grow = easeOut(clamp(gt / (toLife ? 480 : 300)));
        const spread = easeInOut(clamp((t - T.veil0) / (T.veil1 - T.veil0 + 250)));
        const fade = 1 - clamp((t - T.veil1 + 100) / 500);
        const r = 30 + grow * (toLife ? 180 : 120) + spread * maxR * 0.9;
        const strength = (toLife ? 0.9 : 0.4) * grow * fade;
        if (strength > 0.01) {
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
          g.addColorStop(0, `rgba(230,234,240,${strength})`);
          g.addColorStop(0.25, `rgba(145,184,217,${strength * 0.55})`);
          g.addColorStop(1, "rgba(145,184,217,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, W, H);
        }
      }

      // 6. 铺满后跳转；新页面出现后淡出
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

    frame(performance.now()); // 立刻画第一帧，不让真实页面闪一下
    timers.push(window.setTimeout(go, T.nav + 400));
    timers.push(window.setTimeout(cleanup, 4800));
  } catch {
    cleanup();
    go();
  }
}

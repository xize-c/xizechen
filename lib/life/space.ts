// Reading 子页面的「空间」：书架、文件柜、胶片、唱片架。
// 结构和每件作品的轮廓都由字符拼成（和 Life 首页的意象同一套字符），作品的名字是叠在上面的真实链接。
// layoutSpace 只算位置（React 也用它来摆链接），createSpace 负责把字符画到 canvas 上。

export type SpaceKind = "book" | "paper" | "film" | "music";
export type SpaceItem = { href: string; title: string; sample?: boolean; favorite?: boolean };

type Prim =
  | { t: "line"; x1: number; y1: number; x2: number; y2: number; g?: string }
  | { t: "rect"; x: number; y: number; w: number; h: number }
  | { t: "ring"; cx: number; cy: number; r: number }
  | { t: "dust"; x: number; y: number; w: number; h: number; n: number }
  | { t: "text"; x: number; y: number; s: string };

export type ItemBox = {
  href: string;
  title: string;
  label: string;
  sample?: boolean;
  favorite?: boolean;
  /** 链接（名字）的位置 */
  lx: number;
  ly: number;
  lw: number;
  lh: number;
  /** 唱片：封套的范围，唱片滑出来时被封套挡住的部分不画 */
  sleeve?: [number, number, number, number];
};

export type SpaceLayout = {
  kind: SpaceKind;
  width: number;
  height: number;
  mobile: boolean;
  items: ItemBox[];
  structure: Prim[];
  faint: Prim[];
  parts: { body: Prim[]; slide: Prim[] }[];
};

// 和 Life 首页意象同一套字符；画线时按方向挑字，偶尔夹一个随机字符，保留那种质感
const GLYPHS = "0123456789#{}[]<>/*+=xyz".split("");
const H_GLYPHS = "=-=-~=-+".split("");
const V_GLYPHS = "|[]!|1|".split("");
const R_GLYPHS = "o0*o+.".split("");
const D_GLYPHS = ".·:'".split("");

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 10007) / 10007;
}

// 名字太长时截断：中文算 1 个字宽，其他字符算 0.58
// 书名占几个汉字宽：汉字和全角标点算 1，其他算 0.58
const charW = (ch: string) => (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.58);
const units = (title: string) => [...title].reduce((n, ch) => n + charW(ch), 0);

function fit(title: string, capacity: number) {
  let used = 0;
  let out = "";
  for (const ch of title) {
    const w = charW(ch);
    if (used + w > capacity) return `${out.trimEnd()}…`;
    used += w;
    out += ch;
  }
  return out;
}

const rect = (x: number, y: number, w: number, h: number): Prim => ({ t: "rect", x, y, w, h });
const line = (x1: number, y1: number, x2: number, y2: number, g?: string): Prim => ({ t: "line", x1, y1, x2, y2, g });

export function layoutSpace(kind: SpaceKind, list: SpaceItem[], width: number): SpaceLayout {
  const mobile = width < 640;
  const pad = mobile ? 10 : 24;
  const items: ItemBox[] = [];
  const parts: SpaceLayout["parts"] = [];
  const structure: Prim[] = [];
  const faint: Prim[] = [];
  let height = 0;

  if (kind === "book") {
    // 书架：竖着的书脊，书名竖排
    const rowH = mobile ? 196 : 240;
    const maxH = rowH - 38;
    const left = pad + 14;
    const right = width - pad - 14;
    const fs = mobile ? 12.5 : 14;
    let x = left;
    let row = 0;
    for (const it of list) {
      const w = Math.round((mobile ? 30 : 36) + hash(`${it.title}w`) * (mobile ? 8 : 12));
      // 高度随机，但至少放得下书名（「示例」「最爱」标记各约 48px），最高不超过这一层
      const extra = 46 + (it.sample ? 48 : 0) + (it.favorite ? 48 : 0);
      const need = Math.ceil(extra + units(it.title) * fs * 1.08 + 2);
      const h = Math.min(maxH, Math.max(Math.round(maxH * (0.74 + 0.26 * hash(it.title))), need));
      if (x + w > right && x > left) {
        row++;
        x = left;
      }
      const base = pad + (row + 1) * rowH;
      const y = base - 3 - h;
      parts.push({
        body: [line(x, y + h, x, y), line(x, y, x + w, y), line(x + w, y, x + w, y + h), line(x + 4, y + 14, x + w - 4, y + 14, "="), line(x + 4, y + h - 14, x + w - 4, y + h - 14, "=")],
        slide: [],
      });
      items.push({ href: it.href, title: it.title, sample: it.sample, favorite: it.favorite, label: fit(it.title, (h - extra) / (fs * 1.08)), lx: x, ly: y + 18, lw: w, lh: h - 36 });
      x += w + (mobile ? 8 : 11);
    }
    const rows = Math.max(2, row + 1);
    const bottom = pad + rows * rowH;
    height = bottom + pad + 10;
    structure.push(line(pad, pad, width - pad, pad), line(pad, pad, pad, bottom + 8), line(width - pad, pad, width - pad, bottom + 8));
    for (let r = 1; r <= rows; r++) {
      const y = pad + r * rowH;
      structure.push(line(pad, y, width - pad, y, "="));
      faint.push(line(pad + 4, y + 7, width - pad - 4, y + 7, "."));
    }
    faint.push({ t: "dust", x: pad + 10, y: pad + 8, w: width - 2 * pad - 20, h: rows * rowH - 16, n: Math.round(((width - 2 * pad) * rows * rowH) / 5200) });
  } else if (kind === "paper") {
    // 文件柜：拉开的抽屉，一份份文件横放，标签露在上面
    const sheetW = Math.min(width - 2 * pad - (mobile ? 22 : 90), 760);
    const sheetH = mobile ? 50 : 56;
    const gap = mobile ? 14 : 18;
    const slots = Math.max(list.length, 3);
    const x0 = (width - sheetW) / 2;
    const top = pad + 48;
    list.forEach((it, i) => {
      const x = x0 + (hash(`${it.title}x`) - 0.5) * (mobile ? 8 : 20);
      const y = top + i * (sheetH + gap);
      const tw = mobile ? 54 : 70;
      parts.push({
        body: [line(x, y, x + sheetW - 14, y), line(x + sheetW - 14, y, x + sheetW, y + 14, "\\"), line(x + sheetW, y + 14, x + sheetW, y + sheetH), line(x + sheetW, y + sheetH, x, y + sheetH), line(x, y + sheetH, x, y), line(x + 14, y - 9, x + 14 + tw, y - 9), line(x + 14, y - 9, x + 14, y), line(x + 14 + tw, y - 9, x + 14 + tw, y)],
        slide: [],
      });
      items.push({ href: it.href, title: it.title, sample: it.sample, favorite: it.favorite, label: it.title, lx: x + 16, ly: y, lw: sheetW - 40, lh: sheetH });
    });
    const bottom = top + slots * (sheetH + gap) + 10;
    height = bottom + pad + 8;
    const fx = pad + (mobile ? 2 : 20);
    const fw = width - 2 * fx;
    structure.push(rect(fx, pad + 22, fw, bottom - pad - 22));
    structure.push({ t: "text", x: width / 2, y: pad + 10, s: "[ ARCHIVE ]" });
    for (let i = list.length; i < slots; i++) {
      const y = top + i * (sheetH + gap);
      faint.push(line(x0 + 20, y + sheetH / 2, x0 + sheetW - 20, y + sheetH / 2, "."));
    }
  } else if (kind === "film") {
    // 胶片：一条条胶卷，上下两排齿孔，一格一部电影
    const fw = mobile ? 128 : 164;
    const fh = mobile ? 92 : 110;
    const band = mobile ? 16 : 20;
    const gap = mobile ? 8 : 10;
    const per = Math.max(1, Math.floor((width - 2 * pad - gap) / (fw + gap)));
    const rows = Math.max(1, Math.ceil(list.length / per));
    const stripW = per * (fw + gap) + gap;
    const stripH = fh + band * 2;
    const rowGap = mobile ? 28 : 44;
    for (let r = 0; r < rows; r++) {
      const sx = (width - stripW) / 2 + (r % 2 ? 1 : -1) * (mobile ? 0 : 14);
      const y = pad + r * (stripH + rowGap);
      structure.push(line(sx, y, sx + stripW, y), line(sx, y + stripH, sx + stripW, y + stripH));
      const hs = mobile ? 16 : 20;
      for (let hx = sx + 10; hx < sx + stripW - 6; hx += hs) {
        structure.push({ t: "text", x: hx, y: y + band / 2, s: "[]" }, { t: "text", x: hx, y: y + stripH - band / 2, s: "[]" });
      }
      for (let c = 0; c < per; c++) {
        const idx = r * per + c;
        const fx = sx + gap + c * (fw + gap);
        const fy = y + band;
        if (idx < list.length) {
          parts.push({ body: [rect(fx, fy, fw, fh)], slide: [] });
          items.push({ href: list[idx].href, title: list[idx].title, sample: list[idx].sample, favorite: list[idx].favorite, label: list[idx].title, lx: fx + 8, ly: fy + 8, lw: fw - 16, lh: fh - 16 });
        } else {
          faint.push(rect(fx, fy, fw, fh));
        }
      }
    }
    height = pad + rows * (stripH + rowGap) - rowGap + pad;
  } else {
    // 唱片架：方形的封套，唱片从右边露出一半；悬停时滑出来
    const size = mobile ? 112 : 146;
    const peek = Math.round(size * 0.26);
    const gap = mobile ? 16 : 30;
    const cell = size + peek + gap;
    const per = Math.max(1, Math.floor((width - 2 * pad + gap) / cell));
    const rows = Math.max(1, Math.ceil(list.length / per));
    const rowW = per * cell - gap;
    const sx = (width - rowW) / 2;
    const rowH = size + (mobile ? 40 : 54);
    list.forEach((it, i) => {
      const r = Math.floor(i / per);
      const c = i % per;
      const x = sx + c * cell;
      const y = pad + 10 + r * rowH;
      const rr = size * 0.47;
      const cx = x + size + peek - rr;
      const cy = y + size / 2;
      parts.push({
        body: [rect(x, y, size, size), line(x + 10, y + size - 12, x + 34, y + size - 12, "=")],
        slide: [{ t: "ring", cx, cy, r: rr }, { t: "ring", cx, cy, r: rr * 0.86 }, { t: "ring", cx, cy, r: rr * 0.68 }, { t: "ring", cx, cy, r: rr * 0.3 }],
      });
      items.push({ href: it.href, title: it.title, sample: it.sample, favorite: it.favorite, label: it.title, lx: x + 10, ly: y + 10, lw: size - 20, lh: size - 20, sleeve: [x, y, size, size] });
    });
    for (let r = 0; r < rows; r++) {
      const y = pad + 10 + r * rowH + size + 10;
      structure.push(line(pad, y, width - pad, y, "="));
      faint.push(line(pad + 4, y + 7, width - pad - 4, y + 7, "."));
    }
    height = pad + 10 + rows * rowH + pad;
  }

  return { kind, width, height: Math.ceil(height), mobile, items, structure, faint, parts };
}

// ------------------------------------------------------------------ 绘制

type Particle = {
  x: number;
  y: number;
  ch: string;
  size: number;
  a: number;
  group: number; // -1 结构，否则是第几件作品
  slide: boolean;
  ox: number;
  oy: number;
  delay: number;
};

export type Space = {
  setLayout(layout: SpaceLayout): void;
  setHover(i: number | null): void;
  destroy(): void;
};

export function createSpace(canvas: HTMLCanvasElement, opts: { reduced: boolean }): Space {
  const ctx = canvas.getContext("2d");
  let layout: SpaceLayout | null = null;
  let particles: Particle[] = [];
  // 进场只播一次：最晚的字在 0.6 秒延迟后再用 0.6 秒落位；之后改变窗口大小不会重播
  const INTRO_END = 1.25;
  let intro = opts.reduced ? INTRO_END : 0;
  let hover: number | null = null;
  let hoverT: number[] = [];
  let raf = 0;
  let running = false;
  let last = 0;
  let dpr = 1;

  function rng(seed: number) {
    let s = seed >>> 0 || 1;
    return () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function build(l: SpaceLayout) {
    const rnd = rng(Math.round(l.width) * 31 + l.items.length);
    const hStep = l.mobile ? 7 : 8;
    const vStep = l.mobile ? 9 : 10;
    const out: Particle[] = [];
    const glyph = (set: string[]) => (rnd() < 0.12 ? GLYPHS[Math.floor(rnd() * GLYPHS.length)] : set[Math.floor(rnd() * set.length)]);
    let nextCh = "";
    const push = (x: number, y: number, group: number, slide: boolean, a: number) => {
      const ang = rnd() * Math.PI * 2;
      const dist = 30 + rnd() * 70;
      out.push({
        x,
        y,
        ch: nextCh || GLYPHS[Math.floor(rnd() * GLYPHS.length)],
        size: l.mobile ? 8 : 9,
        a,
        group,
        slide,
        ox: Math.cos(ang) * dist,
        oy: Math.sin(ang) * dist,
        delay: (x / Math.max(1, l.width)) * 0.35 + rnd() * 0.25,
      });
    };
    const sample = (p: Prim, group: number, slide: boolean, a: number) => {
      if (p.t === "line") {
        const dx = p.x2 - p.x1;
        const dy = p.y2 - p.y1;
        const horizontal = Math.abs(dx) >= Math.abs(dy) * 1.5;
        const vertical = Math.abs(dy) >= Math.abs(dx) * 1.5;
        const set = p.g ? p.g.split("") : horizontal ? H_GLYPHS : vertical ? V_GLYPHS : [dx * dy > 0 ? "\\" : "/"];
        const n = Math.max(1, Math.round(Math.hypot(dx, dy) / (horizontal ? hStep : vStep)));
        for (let i = 0; i <= n; i++) {
          nextCh = p.g === "." ? "." : glyph(set);
          push(p.x1 + (dx * i) / n, p.y1 + (dy * i) / n, group, slide, a * (0.8 + rnd() * 0.2));
        }
        nextCh = "";
      } else if (p.t === "text") {
        nextCh = p.s;
        push(p.x, p.y, group, slide, a);
        nextCh = "";
      } else if (p.t === "rect") {
        sample(line(p.x, p.y, p.x + p.w, p.y), group, slide, a);
        sample(line(p.x + p.w, p.y, p.x + p.w, p.y + p.h), group, slide, a);
        sample(line(p.x + p.w, p.y + p.h, p.x, p.y + p.h), group, slide, a);
        sample(line(p.x, p.y + p.h, p.x, p.y), group, slide, a);
      } else if (p.t === "ring") {
        const n = Math.max(10, Math.round((Math.PI * 2 * p.r) / hStep));
        for (let i = 0; i < n; i++) {
          const t = (i / n) * Math.PI * 2;
          nextCh = glyph(R_GLYPHS);
          push(p.cx + Math.cos(t) * p.r, p.cy + Math.sin(t) * p.r, group, slide, a * (0.7 + rnd() * 0.3));
        }
        nextCh = "";
      } else {
        for (let i = 0; i < p.n; i++) {
          nextCh = rnd() < 0.15 ? GLYPHS[Math.floor(rnd() * GLYPHS.length)] : D_GLYPHS[Math.floor(rnd() * D_GLYPHS.length)];
          push(p.x + rnd() * p.w, p.y + rnd() * p.h, group, slide, a * (0.4 + rnd() * 0.6));
        }
        nextCh = "";
      }
    };
    for (const p of l.structure) sample(p, -1, false, 0.42);
    for (const p of l.faint) sample(p, -1, false, p.t === "dust" ? 0.2 : 0.2);
    l.parts.forEach((part, i) => {
      for (const p of part.body) sample(p, i, false, 0.78);
      for (const p of part.slide) sample(p, i, true, 0.6);
    });
    return out;
  }

  // 悬停时每种空间的动作：书抽出来一点，文件往右滑，唱片滑出封套
  function offset(l: SpaceLayout, t: number, slide: boolean): [number, number] {
    if (t <= 0) return [0, 0];
    if (l.kind === "book") return [0, -9 * t];
    if (l.kind === "paper") return [12 * t, 0];
    if (l.kind === "music") return slide ? [(l.mobile ? 22 : 30) * t, 0] : [0, 0];
    return [0, 0];
  }

  function draw() {
    if (!ctx || !layout) return;
    const l = layout;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, l.width, l.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let font = 0;
    for (const p of particles) {
      const local = opts.reduced ? 1 : Math.min(1, Math.max(0, (intro - p.delay) / 0.6));
      if (local <= 0) continue;
      const e = 1 - Math.pow(1 - local, 3);
      const ht = p.group >= 0 ? hoverT[p.group] ?? 0 : 0;
      const [dx, dy] = p.group >= 0 ? offset(l, ht, p.slide) : [0, 0];
      const x = p.x + dx + p.ox * (1 - e);
      const y = p.y + dy + p.oy * (1 - e);
      if (p.slide) {
        const s = l.items[p.group]?.sleeve;
        if (s && x > s[0] && x < s[0] + s[2] && y > s[1] && y < s[1] + s[3]) continue;
      }
      if (p.size !== font) {
        font = p.size;
        ctx.font = `${font}px ui-monospace, Menlo, Consolas, monospace`;
      }
      if (p.group >= 0) {
        // 作品：偏亮的蓝灰（最爱用暖金色、更亮一点），悬停时变成强调色
        const fav = l.items[p.group]?.favorite;
        const [r0, g0, b0] = fav ? [206, 190, 160] : [150, 168, 194];
        const r = Math.round(r0 + (145 - r0) * ht);
        const g = Math.round(g0 + (184 - g0) * ht);
        const b = Math.round(b0 + (217 - b0) * ht);
        ctx.fillStyle = `rgba(${r},${g},${b},${Math.min(1, p.a * e * (fav ? 1.15 : 1) * (1 + ht * 0.4))})`;
      } else {
        ctx.fillStyle = `rgba(118,134,156,${p.a * e})`;
      }
      ctx.fillText(p.ch, x, y);
    }
  }

  function tick(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    let busy = false;
    if (intro < INTRO_END) {
      intro = Math.min(INTRO_END, intro + dt);
      busy = true;
    }
    hoverT = hoverT.map((v, i) => {
      const target = hover === i ? 1 : 0;
      if (v === target) return v;
      busy = true;
      const nv = opts.reduced ? target : v + Math.sign(target - v) * dt / 0.16;
      return target > v ? Math.min(target, nv) : Math.max(target, nv);
    });
    draw();
    if (busy) raf = requestAnimationFrame(tick);
    else running = false;
  }

  function kick() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  return {
    setLayout(l) {
      layout = l;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(l.width * dpr);
      canvas.height = Math.round(l.height * dpr);
      canvas.style.width = `${l.width}px`;
      canvas.style.height = `${l.height}px`;
      particles = build(l).sort((a, b) => a.size - b.size);
      hoverT = l.items.map(() => 0);
      draw();
      kick();
    },
    setHover(i) {
      hover = i;
      kick();
    },
    destroy() {
      cancelAnimationFrame(raf);
      running = false;
    },
  };
}

// 字符意象：四个栏目各有一个由字符组成的立体形象，会缓慢转动、在彼此之间变形。
//   Essays 打字机 · Journal 远山与月 · Photography 相机 · Reading 翻开的书
// 与框架无关；React 组件只负责挂载。转场时可以通过 snapshot() 拿到当前每个字符在屏幕上的位置。

import { setShapeSource, type Glyph } from "./transition";

export type ShapeKey = "essays" | "journal" | "photography" | "reading";
export const SHAPE_ORDER: ShapeKey[] = ["essays", "journal", "photography", "reading"];

type V = [number, number, number];

export type ImageryOptions = {
  /** cycle：首页，四个意象轮流出现；float：栏目页，单个意象漂浮 */
  mode: "cycle" | "float";
  shape?: ShapeKey;
  /** hero：首屏右侧；emblem：栏目标题旁边的小徽记，画在自己画布的中央 */
  placement: "hero" | "emblem";
  /** 是否先从散开的字符聚拢成形（默认首页有，栏目页没有） */
  intro?: boolean;
  still?: boolean;
  interval?: number;
  onShape?: (key: ShapeKey) => void;
};

// —— 小工具 ——
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

// 按权重分配点数
function split(n: number, weights: number[]) {
  const sum = weights.reduce((a, b) => a + b, 0);
  const out = weights.map((w) => Math.floor((n * w) / sum));
  out[0] += n - out.reduce((a, b) => a + b, 0);
  return out;
}

// 把形状居中并缩放到半径约 1
function normalize(pts: V[]): V[] {
  let cx = 0, cy = 0, cz = 0;
  for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= pts.length; cy /= pts.length; cz /= pts.length;
  let r = 0;
  for (const p of pts) r = Math.max(r, Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz));
  return pts.map((p) => [(p[0] - cx) / r, (p[1] - cy) / r, (p[2] - cz) / r]);
}

// —— 四个意象 ——

// 打字机：只用清楚的线和点来画（字符画里太小的细节看不出来）——
// 机身轮廓线、三排按键亮点、空格键、横着的滚筒和两端圆钮，以及滚筒上一张打了几行字的纸。
// 左右对称，重心居中。
function typewriter(n: number, R: () => number): V[] {
  const pts: V[] = [];
  const HW = 0.92;                                    // 机身半宽
  // 键盘斜面：u=0 在最前面低处，u=1 在后面高处
  const slope = (u: number): [number, number] => [-0.52 + 0.34 * u, 0.42 - 0.52 * u]; // [y, z]
  const line = (p0: V, p1: V) => { const t = R(); pts.push([p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t, p0[2] + (p1[2] - p0[2]) * t]); };
  const [nKeys, nSpace, nBody, nPlaten, nKnob, nPaper, nText] =
    split(n, [0.24, 0.04, 0.22, 0.1, 0.08, 0.11, 0.21]);

  // 按键：每个键是一个小而亮的点，三排前后错开
  const keys: V[] = [];
  const rows = [{ u: 0.22, count: 9, off: 0 }, { u: 0.5, count: 9, off: 0.07 }, { u: 0.78, count: 8, off: 0 }];
  for (const row of rows) {
    const [y, z] = slope(row.u);
    for (let k = 0; k < row.count; k++) keys.push([-0.7 + (k / (row.count - 1)) * 1.4 + row.off, y + 0.05, z]);
  }
  for (let i = 0; i < nKeys; i++) {
    const c = keys[(R() * keys.length) | 0];
    const a = R() * Math.PI * 2, rr = 0.022 * Math.sqrt(R());
    pts.push([c[0] + Math.cos(a) * rr, c[1], c[2] + Math.sin(a) * rr]);
  }
  for (let i = 0; i < nSpace; i++) {
    const [y, z] = slope(0.02);
    pts.push([(R() * 2 - 1) * 0.4, y + 0.05, z]);
  }
  // 机身轮廓：底边、键盘前沿、键盘后沿、两侧的侧面折线
  const [yf, zf] = slope(0), [yb, zb] = slope(1);
  const edges: [V, V][] = [
    [[-HW, -0.64, 0.48], [HW, -0.64, 0.48]],      // 前面底边
    [[-HW, yf, zf], [HW, yf, zf]],               // 键盘前沿
    [[-HW, yb, zb], [HW, yb, zb]],               // 键盘后沿
    [[-HW, -0.64, -0.36], [HW, -0.64, -0.36]],   // 后面底边
  ];
  for (const sx of [-HW, HW]) {
    edges.push([[sx, -0.64, 0.48], [sx, yf, zf]], [[sx, yf, zf], [sx, yb, zb]],
      [[sx, yb, zb], [sx, -0.04, -0.36]], [[sx, -0.04, -0.36], [sx, -0.64, -0.36]], [[sx, -0.64, -0.36], [sx, -0.64, 0.48]]);
  }
  const lens = edges.map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]));
  const totalLen = lens.reduce((x, y) => x + y, 0);
  for (let i = 0; i < nBody; i++) {
    let d = R() * totalLen, e = 0;
    while (d > lens[e] && e < edges.length - 1) { d -= lens[e]; e++; }
    line(edges[e][0], edges[e][1]);
  }
  // 滚筒：一根横杆
  const PY = 0.06, PZ = -0.3;
  for (let i = 0; i < nPlaten; i++) {
    const a = R() * Math.PI * 2;
    pts.push([(R() * 2 - 1) * 1.0, PY + Math.sin(a) * 0.06, PZ + Math.cos(a) * 0.06]);
  }
  // 两端实心圆钮
  for (let i = 0; i < nKnob; i++) {
    const sx = R() < 0.5 ? -1 : 1, a = R() * Math.PI * 2, rr = 0.11 * Math.sqrt(R());
    pts.push([sx * 1.08, PY + Math.sin(a) * rr, PZ + Math.cos(a) * rr]);
  }
  // 纸：从滚筒后面升起，微微后仰
  const paperZ = (y: number) => PZ - 0.04 - 0.12 * (y - PY);
  const top = PY + 1.0;
  for (let i = 0; i < nPaper; i++) {
    if (R() < 0.62) { const y = PY + 0.06 + R() * (top - PY - 0.06); pts.push([(R() < 0.5 ? -1 : 1) * 0.56, y, paperZ(y)]); }
    else { pts.push([(R() * 2 - 1) * 0.56, top, paperZ(top)]); }
  }
  // 纸上打的字：几行长短不一
  const lens2 = [0.92, 0.84, 0.9, 0.56, 0.88, 0.42];
  for (let i = 0; i < nText; i++) {
    const li = (R() * lens2.length) | 0;
    const y = top - 0.14 - li * 0.13;
    const x = -0.46 + Math.round(R() * 22) / 22 * 0.92 * lens2[li];
    pts.push([x, y, paperZ(y)]);
  }
  return normalize(pts);
}

// 远山与月：前后三层山脊（左右轻摆时会有视差），上方一弯新月和几颗星
function mountains(n: number, R: () => number): V[] {
  const pts: V[] = [];
  const layers: { z: number; ridge: number[][] }[] = [
    { z: -0.5, ridge: [[-1.15, -0.15], [-0.62, 0.3], [-0.3, 0.08], [0.18, 0.62], [0.58, 0.22], [1.15, 0.4]] },
    { z: 0, ridge: [[-1.15, -0.32], [-0.72, -0.02], [-0.36, 0.36], [0.02, 0.02], [0.46, 0.14], [1.15, -0.26]] },
    { z: 0.5, ridge: [[-1.15, -0.52], [-0.52, -0.26], [-0.12, -0.44], [0.36, -0.12], [0.82, -0.48], [1.15, -0.42]] },
  ];
  const ridgeY = (r: number[][], x: number) => {
    for (let i = 1; i < r.length; i++) {
      if (x <= r[i][0]) {
        const k = (x - r[i - 1][0]) / (r[i][0] - r[i - 1][0]);
        return r[i - 1][1] + (r[i][1] - r[i - 1][1]) * k;
      }
    }
    return r[r.length - 1][1];
  };
  const [nRidge, nFill, nMoon, nStar] = split(n, [0.46, 0.3, 0.18, 0.06]);
  for (let i = 0; i < nRidge + nFill; i++) {
    const L = layers[(R() * 3) | 0];
    const x = -1.15 + R() * 2.3;
    const top = ridgeY(L.ridge, x);
    // 山脊线密，往下越来越稀
    const y = i < nRidge ? top + (R() - 0.5) * 0.012 : Math.max(-0.78, top - R() ** 2 * 0.5);
    pts.push([x, y, L.z + (R() - 0.5) * 0.04]);
  }
  // 新月：大圆里挖掉一个偏移的小圆
  const mx = 0.6, my = 0.86, mr = 0.2;
  for (let i = 0; i < nMoon; i++) {
    for (let tries = 0; tries < 30; tries++) {
      const edge = R() < 0.55;
      const a = R() * Math.PI * 2;
      const rr = edge ? mr : Math.sqrt(R()) * mr;
      const x = mx + Math.cos(a) * rr, y = my + Math.sin(a) * rr;
      if (Math.hypot(x - (mx + 0.09), y - (my + 0.05)) < mr * 0.86) continue;
      pts.push([x, y, -0.75]);
      break;
    }
  }
  for (let i = 0; i < nStar; i++) pts.push([-1.0 + R() * 1.4, 0.55 + R() * 0.5, -0.8 + R() * 0.3]);
  return normalize(pts);
}

// 相机：复古单反。方正机身、顶部的取景器凸起、左侧拨盘和右侧快门键，正面一支向前伸出的镜头
function camera(n: number, R: () => number): V[] {
  const pts: V[] = [];
  const BW = 1.0, BH = 0.58, ZF = 0.26, ZB = -0.26; // 机身半宽、半高，前后两面
  const r = 0.12;                                     // 机身圆角
  // 圆角矩形轮廓上的一个点（t∈[0,1)）
  const outline = (t: number, w: number, h: number, rad: number): [number, number] => {
    const sw = 2 * (w - rad), sh = 2 * (h - rad), arc = (Math.PI / 2) * rad;
    const total = 2 * sw + 2 * sh + 4 * arc;
    let d = t * total;
    const segs: [number, (u: number) => [number, number]][] = [
      [sw, (u) => [-w + rad + u, h]],
      [arc, (u) => { const a = Math.PI / 2 - u / rad; return [w - rad + Math.cos(a) * rad, h - rad + Math.sin(a) * rad]; }],
      [sh, (u) => [w, h - rad - u]],
      [arc, (u) => { const a = -u / rad; return [w - rad + Math.cos(a) * rad, -h + rad + Math.sin(a) * rad]; }],
      [sw, (u) => [w - rad - u, -h]],
      [arc, (u) => { const a = -Math.PI / 2 - u / rad; return [-w + rad + Math.cos(a) * rad, -h + rad + Math.sin(a) * rad]; }],
      [sh, (u) => [-w, -h + rad + u]],
      [arc, (u) => { const a = Math.PI - u / rad; return [-w + rad + Math.cos(a) * rad, h - rad + Math.sin(a) * rad]; }],
    ];
    for (const [len, f] of segs) { if (d <= len) return f(d); d -= len; }
    return [-w + rad, h];
  };
  const LR = 0.44, LZ = 0.62; // 镜头半径、镜头前端
  const inLens = (x: number, y: number) => x * x + (y + 0.02) * (y + 0.02) < (LR + 0.04) ** 2;
  const [nFront, nFill, nBack, nEdge, nTop, nLens, nBarrel, nDetail] =
    split(n, [0.2, 0.07, 0.08, 0.05, 0.14, 0.26, 0.12, 0.08]);

  for (let i = 0; i < nFront; i++) { const [x, y] = outline(R(), BW, BH, r); pts.push([x, y, ZF]); }
  // 正面中部一条皮纹分隔线，加上稀疏的填充（避开镜头）
  for (let i = 0; i < nFill; i++) {
    for (let k = 0; k < 20; k++) {
      const x = (R() * 2 - 1) * BW * 0.94, y = R() < 0.5 ? 0.3 : (R() * 2 - 1) * BH * 0.9;
      if (inLens(x, y)) continue;
      pts.push([x, y, ZF]);
      break;
    }
  }
  for (let i = 0; i < nBack; i++) { const [x, y] = outline(R(), BW, BH, r); pts.push([x, y, ZB]); }
  // 四个角上连接前后面的棱
  for (let i = 0; i < nEdge; i++) {
    const cx = (i % 2 ? 1 : -1) * (BW - 0.02), cy = ((i >> 1) % 2 ? 1 : -1) * (BH - 0.02);
    pts.push([cx, cy, ZB + R() * (ZF - ZB)]);
  }
  // 顶部：取景器凸起（梯形），左边拨盘、右边快门键
  for (let i = 0; i < nTop; i++) {
    const k = R();
    if (k < 0.62) {
      const h = R() * 0.34;
      const half = 0.36 - h * 0.45;
      const onEdge = R() < 0.6;
      const x = onEdge ? (R() < 0.5 ? -half : half) : (R() * 2 - 1) * half;
      const y = BH + (onEdge ? h : R() < 0.5 ? 0.34 : h);
      pts.push([x, y, ZB * 0.6 + R() * (ZF - ZB) * 0.8]);
    } else if (k < 0.84) {
      const a = R() * Math.PI * 2;
      pts.push([-0.62 + Math.cos(a) * 0.17, BH + 0.06 + R() * 0.06, Math.sin(a) * 0.17]);
    } else {
      const a = R() * Math.PI * 2;
      pts.push([0.66 + Math.cos(a) * 0.08, BH + 0.04 + R() * 0.12, Math.sin(a) * 0.08]);
    }
  }
  // 镜头：前端的几道同心圆
  for (let i = 0; i < nLens; i++) {
    const ring = R();
    const rr = ring < 0.42 ? LR : ring < 0.7 ? LR * 0.78 : ring < 0.88 ? LR * 0.5 : LR * 0.24;
    const z = ring < 0.42 ? LZ : ring < 0.7 ? LZ - 0.02 : LZ - 0.08;
    const a = R() * Math.PI * 2;
    pts.push([Math.cos(a) * rr, Math.sin(a) * rr - 0.02, z]);
  }
  // 镜筒：从机身伸出来的圆柱，带几道对焦环
  for (let i = 0; i < nBarrel; i++) {
    const a = R() * Math.PI * 2;
    const z = R() < 0.55 ? ZF + ((1 + ((R() * 3) | 0)) / 4) * (LZ - ZF) : ZF + R() * (LZ - ZF);
    pts.push([Math.cos(a) * LR, Math.sin(a) * LR - 0.02, z]);
  }
  // 细节：镜头上的一点反光、背带扣、取景器窗口
  for (let i = 0; i < nDetail; i++) {
    const k = R();
    if (k < 0.45) {
      const a = 2.2 + R() * 0.9;
      pts.push([Math.cos(a) * LR * 0.62, Math.sin(a) * LR * 0.62 - 0.02, LZ - 0.04]);
    } else if (k < 0.7) {
      pts.push([(R() < 0.5 ? -1 : 1) * (BW + 0.03), BH * 0.55 + (R() - 0.5) * 0.08, (R() - 0.5) * 0.1]);
    } else {
      pts.push([(R() * 2 - 1) * 0.14, BH + 0.12 + R() * 0.1, ZF * 0.7]);
    }
  }
  return normalize(pts);
}

// 翻开的书：两页弯曲的纸，上面是一行行字；书页侧边的厚度；一页正在翻起
function book(n: number, R: () => number): V[] {
  const pts: V[] = [];
  const D = 0.66; // 页面深度的一半
  const lift = (u: number) => 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.05)) * (1 - 0.25 * u);
  const [nText, nEdge, nStack, nTurn] = split(n, [0.6, 0.14, 0.12, 0.14]);
  const lines = 13;
  for (let i = 0; i < nText; i++) {
    const side = R() < 0.5 ? -1 : 1;
    const line = (R() * lines) | 0;
    const z = -D * 0.82 + (line / (lines - 1)) * D * 1.64;
    const len = line === lines - 1 ? 0.5 : 0.86 + R() * 0.06; // 最后一行短一些
    const u = 0.1 + Math.round(R() * 34) / 34 * len * 0.85;
    pts.push([side * (0.04 + u), lift(u), z]);
  }
  for (let i = 0; i < nEdge; i++) {
    const side = R() < 0.5 ? -1 : 1;
    if (R() < 0.5) {
      const z = (R() * 2 - 1) * D;
      pts.push([side * 1.0, lift(0.96), z]);
    } else {
      const u = R();
      pts.push([side * (0.04 + u * 0.96), lift(u), (R() < 0.5 ? -1 : 1) * D]);
    }
  }
  for (let i = 0; i < nStack; i++) {
    const side = R() < 0.5 ? -1 : 1;
    const layer = 1 + ((R() * 5) | 0);
    const u = 0.4 + R() * 0.6;
    pts.push([side * (0.04 + u * 0.96 - layer * 0.008), lift(u) - layer * 0.03, (R() * 2 - 1) * D]);
  }
  for (let i = 0; i < nTurn; i++) {
    const u = R(), z = (R() * 2 - 1) * D;
    const ang = 1.15 - 0.35 * u; // 翻起的弧度
    const rr = 0.04 + u * 0.92;
    pts.push([Math.cos(ang) * rr * 0.75, 0.06 + Math.sin(ang) * rr * 0.75, z * (1 - 0.06 * u)]);
  }
  return normalize(pts);
}

const BUILD: Record<ShapeKey, (n: number, R: () => number) => V[]> = {
  essays: typewriter, journal: mountains, photography: camera, reading: book,
};

// 各意象的转动方式：都是左右轻摆
const MOTION: Record<ShapeKey, { spin: number; sway: number; pitch: number; roll: number; scale: number }> = {
  essays: { spin: 0, sway: 0.5, pitch: 0.4, roll: 0, scale: 1.05 },
  journal: { spin: 0, sway: 0.42, pitch: 0.06, roll: 0, scale: 1.08 },
  photography: { spin: 0, sway: 0.5, pitch: 0.16, roll: 0, scale: 1.0 },
  reading: { spin: 0, sway: 0.38, pitch: 0.85, roll: 0, scale: 1.05 },
};

const GLYPHS = "0123456789#{}[]<>/*+=xyz".split("");
const THEMED = ["思", "日", "光", "书", "λ", "∂", "π"];

// 当前时刻各意象的转动角度（每帧算一次，所有点共用）
type Rot = { s: number; cr: number; sr: number; cp: number; sp: number; cy: number; sy: number };
function rotation(key: ShapeKey, t: number): Rot {
  const m = MOTION[key];
  const yaw = m.spin ? m.spin * t : m.sway * Math.sin(t * 0.32);
  const pitch = m.pitch + 0.05 * Math.sin(t * 0.21);
  const roll = m.roll * t;
  return { s: m.scale, cr: Math.cos(roll), sr: Math.sin(roll), cp: Math.cos(pitch), sp: Math.sin(pitch), cy: Math.cos(yaw), sy: Math.sin(yaw) };
}
function rotate(p: V, r: Rot, out: Float32Array) {
  let x = p[0] * r.s, y = p[1] * r.s, z = p[2] * r.s;
  const x1 = x * r.cr - y * r.sr; y = x * r.sr + y * r.cr; x = x1;
  const y1 = y * r.cp - z * r.sp; z = y * r.sp + z * r.cp; y = y1;
  const x2 = x * r.cy + z * r.sy; z = -x * r.sy + z * r.cy; x = x2;
  out[0] = x; out[1] = y; out[2] = z;
}

export function createImagery(canvas: HTMLCanvasElement, opts: ImageryOptions) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return { destroy() {}, setShape() {} };
  const c2d = ctx;
  const { mode, placement, still = false, interval = 7000, onShape } = opts;
  const intro = opts.intro ?? mode === "cycle";
  const emblem = placement === "emblem";

  let w = 0, h = 0, raf = 0, prev = 0, t = 0, visible = true, lastDraw = 0;
  let mobile = false;
  let N = 0, F = 0; // 形状点数、四周散落的点数
  let shapes: Record<ShapeKey, V[]> = {} as Record<ShapeKey, V[]>;
  let chars: string[] = [];
  let from: Float32Array, delay: Float32Array, bulge: Float32Array;
  let free: Float32Array, freeV: Float32Array;
  let sx: Float32Array, sy: Float32Array, sd: Float32Array, ox: Float32Array, oy: Float32Array;
  let current: ShapeKey = opts.shape ?? "essays";
  let morphStart = 0; // from 里存的是变形开始时每个字符所在的位置（已含转动）
  const MORPH = 2.4;
  let nextAt = interval / 1000 + MORPH;
  const mouse = { x: -9999, y: -9999, on: false };
  const tmp = new Float32Array(3);

  function build() {
    // 徽记小而轻：字符更少，四周只留几个散点
    const count = emblem ? (mobile ? 280 : 500) : mobile ? 560 : 1050;
    const tight = emblem || mobile; // 徽记和手机：四周只留很少的散点，贴着形状
    F = Math.round(count * (tight ? 0.04 : 0.12));
    N = count - F;
    const R = rng(20261221);
    shapes = {} as Record<ShapeKey, V[]>;
    for (const k of SHAPE_ORDER) {
      const pts = BUILD[k](N, rng(k.length * 7919 + 17));
      // 打乱顺序，变形时每个字符会飞向另一个意象里随机的位置
      for (let i = pts.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [pts[i], pts[j]] = [pts[j], pts[i]]; }
      shapes[k] = pts;
    }
    const total = N + F;
    chars = Array.from({ length: total }, () => (R() < 0.04 ? THEMED[(R() * THEMED.length) | 0] : GLYPHS[(R() * GLYPHS.length) | 0]));
    from = new Float32Array(N * 3);
    delay = new Float32Array(N); bulge = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      delay[i] = R() * 0.7;
      const a = R() * Math.PI * 2, b = Math.acos(R() * 2 - 1);
      bulge[i * 3] = Math.sin(b) * Math.cos(a); bulge[i * 3 + 1] = Math.sin(b) * Math.sin(a); bulge[i * 3 + 2] = Math.cos(b);
      // 一开始散在四周，再聚成第一个意象
      const rr = 1.3 + R() * 0.9;
      from[i * 3] = bulge[i * 3] * rr * 1.6; from[i * 3 + 1] = bulge[i * 3 + 1] * rr; from[i * 3 + 2] = bulge[i * 3 + 2] * rr;
    }
    free = new Float32Array(F * 3); freeV = new Float32Array(F * 3);
    for (let i = 0; i < F; i++) {
      const a = R() * Math.PI * 2, rr = tight ? 1.0 + R() * 0.3 : 1.15 + R() * 0.6;
      free[i * 3] = Math.cos(a) * rr; free[i * 3 + 1] = (R() * 2 - 1) * (tight ? 0.9 : 1.1); free[i * 3 + 2] = Math.sin(a) * rr;
      for (let k = 0; k < 3; k++) freeV[i * 3 + k] = (R() - 0.5) * 0.05;
    }
    sx = new Float32Array(total); sy = new Float32Array(total); sd = new Float32Array(total);
    ox = new Float32Array(total); oy = new Float32Array(total);
    morphStart = still || !intro ? -100 : t;
  }

  let rot: Rot = rotation(current, 0);

  // 第 i 个字符此刻的三维位置
  function pos(i: number, out: Float32Array) {
    const e = easeInOut(clamp((t - morphStart - delay[i]) / (MORPH - 0.7)));
    rotate(shapes[current][i], rot, out);
    if (e >= 1) return;
    const b = Math.sin(Math.PI * e) * 0.38;
    for (let a = 0; a < 3; a++) out[a] = from[i * 3 + a] + (out[a] - from[i * 3 + a]) * e + bulge[i * 3 + a] * b;
  }

  function layout() {
    if (placement === "hero") {
      if (w >= 900) return { cx: w * 0.73, cy: h * 0.46, r: Math.min(w * 0.19, h * 0.31), fade: 1 };
      // 手机：意象在"天上"，顶栏之下、地平线（距顶部 330px，见 life.css）之上
      if (w < 640) return { cx: w * 0.6, cy: 214, r: Math.min(w * 0.27, 100), fade: 0.8 };
      return { cx: w * 0.64, cy: h * 0.3, r: Math.min(w * 0.3, h * 0.2), fade: 0.5 };
    }
    return { cx: w * 0.5, cy: h * 0.5, r: Math.min(w, h) * 0.4, fade: 0.62 };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    // 夹在窗口大小以内：即使画布的样式暂时没生效，也不会因为改了画布像素而越撑越大
    w = Math.max(1, Math.min(rect.width, window.innerWidth));
    h = Math.max(1, Math.min(rect.height, Math.max(window.innerHeight, 600) * 1.2));
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio);
    c2d.setTransform(ratio, 0, 0, ratio, 0, 0);
    const wasMobile = mobile;
    mobile = window.innerWidth < 640;
    if (!N || wasMobile !== mobile) build();
    draw(0);
  }

  function setShape(key: ShapeKey) {
    if (key === current) return;
    // 从字符当前所在的位置出发，变形到一半再切换也不会跳
    rot = rotation(current, t);
    for (let i = 0; i < N; i++) {
      pos(i, tmp);
      from[i * 3] = tmp[0]; from[i * 3 + 1] = tmp[1]; from[i * 3 + 2] = tmp[2];
    }
    current = key;
    morphStart = still ? -100 : t;
    nextAt = t + MORPH + interval / 1000;
    onShape?.(key);
    if (still) draw(0);
  }

  function draw(dt: number) {
    c2d.clearRect(0, 0, w, h);
    const L = layout();
    const bob = mode === "float" ? Math.sin(t * 0.45) * h * 0.02 : 0;
    const F3 = 3.2; // 透视距离
    rot = rotation(current, t);

    // 形状上的点
    for (let i = 0; i < N; i++) {
      pos(i, tmp);
      const p = F3 / (F3 - tmp[2]);
      sx[i] = L.cx + tmp[0] * L.r * p; sy[i] = L.cy - tmp[1] * L.r * p + bob; sd[i] = clamp((tmp[2] + 1) / 2);
    }
    // 四周慢慢漂的点
    for (let j = 0; j < F; j++) {
      const i = N + j, o = j * 3;
      if (dt) for (let a = 0; a < 3; a++) {
        free[o + a] += freeV[o + a] * dt;
        if (Math.abs(free[o + a]) > (emblem || mobile ? 1.3 : 1.9)) freeV[o + a] *= -1;
      }
      const c = Math.cos(t * 0.05), s = Math.sin(t * 0.05);
      const x = free[o] * c + free[o + 2] * s, z = -free[o] * s + free[o + 2] * c;
      const p = F3 / (F3 - z);
      sx[i] = L.cx + x * L.r * p; sy[i] = L.cy - free[o + 1] * L.r * p + bob; sd[i] = clamp((z + 1) / 2) * 0.6;
    }

    // 鼠标附近轻轻推开
    const total = N + F;
    for (let i = 0; i < total; i++) {
      if (mouse.on && dt) {
        const dx = sx[i] + ox[i] - mouse.x, dy = sy[i] + oy[i] - mouse.y;
        const d2 = dx * dx + dy * dy, RR = 110;
        if (d2 < RR * RR) {
          const d = Math.sqrt(d2) || 1, f = (1 - d / RR) ** 2 * 28;
          ox[i] += ((dx / d) * f - ox[i]) * Math.min(1, dt * 4);
          oy[i] += ((dy / d) * f - oy[i]) * Math.min(1, dt * 4);
        } else { ox[i] *= 1 - Math.min(1, dt * 2); oy[i] *= 1 - Math.min(1, dt * 2); }
      }
      sx[i] += ox[i]; sy[i] += oy[i];
    }

    // 按大小分组绘制：远处的小而暗，近处的大而亮
    const base = emblem ? 6 : mobile ? 7 : 8;
    const span = emblem || mobile ? 6 : 9;
    const buckets: number[][] = Array.from({ length: span + 1 }, () => []);
    for (let i = 0; i < total; i++) buckets[Math.round(sd[i] * span)].push(i);
    c2d.textAlign = "center"; c2d.textBaseline = "middle";
    for (let b = 0; b <= span; b++) {
      const list = buckets[b];
      if (!list.length) continue;
      const d = b / span;
      c2d.font = `${base + b}px ui-monospace, Menlo, Consolas, monospace`;
      c2d.fillStyle = `rgb(${Math.round(110 + 120 * d)},${Math.round(150 + 84 * d)},${Math.round(190 + 50 * d)})`;
      for (const i of list) {
        c2d.globalAlpha = (0.16 + 0.8 * d) * L.fade;
        c2d.fillText(chars[i], sx[i], sy[i]);
      }
    }
    c2d.globalAlpha = 1;
  }

  // 给转场用：当前每个字符在屏幕上的位置
  function snapshot(): Glyph[] {
    const rect = canvas.getBoundingClientRect();
    const L = layout();
    const base = emblem ? 6 : mobile ? 7 : 8, span = emblem || mobile ? 6 : 9;
    const out: Glyph[] = [];
    for (let i = 0; i < N + F; i++) {
      const d = Math.round(sd[i] * span) / span;
      out.push({
        ch: chars[i], x: rect.left + sx[i], y: rect.top + sy[i],
        font: `${base + Math.round(d * span)}px ui-monospace, Menlo, Consolas, monospace`,
        color: `rgb(${Math.round(110 + 120 * d)},${Math.round(150 + 84 * d)},${Math.round(190 + 50 * d)})`,
        alpha: (0.16 + 0.8 * d) * L.fade,
      });
    }
    return out;
  }

  function tick(now: number) {
    const dt = prev ? Math.min((now - prev) / 1000, 0.25) : 0;
    prev = now;
    t += dt;
    if (mode === "cycle" && t >= nextAt) setShape(SHAPE_ORDER[(SHAPE_ORDER.indexOf(current) + 1) % SHAPE_ORDER.length]);
    if (now - lastDraw >= (mobile ? 40 : 22)) { draw(Math.min((now - lastDraw) / 1000, 0.1)); lastDraw = now; }
    raf = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(raf);
    prev = 0;
    if (!still && visible && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    mouse.on = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= r.width && mouse.y <= r.height;
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; sync(); });
  io.observe(canvas);
  document.addEventListener("visibilitychange", sync);
  if (!still) window.addEventListener("pointermove", onMove, { passive: true });
  resize();
  if (still) { t = 4; draw(0); }
  sync();
  onShape?.(current);
  const unregister = setShapeSource(() => {
    canvas.style.visibility = "hidden"; // 转场接手画这些字符
    return snapshot();
  });

  return {
    setShape,
    destroy() {
      unregister();
      cancelAnimationFrame(raf);
      ro.disconnect(); io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.removeEventListener("pointermove", onMove);
    },
  };
}

// Travel 的地球仪：Canvas 2D 正射投影，可以拖动旋转、缩放，点选国家和美国的州、中国的省级行政区。
// 陆地是统一的点阵，只画海岸线；不画国界，也不画任何国家的完整形状：
//   - 悬停只显示地名，地图本身不变；
//   - 到过的州、省用地名本身的字铺满；
//   - 到过的国家只在它的位置标一个点、写上名字，不铺满整个国家。

import {
  BASE,
  NEUTRAL,
  buildDots,
  decodeGrid,
  decodeLines,
  graticule,
  lookup,
  toXYZ,
  type DetailJSON,
  type Dots,
  type Grid,
  type Line,
  type WorldJSON,
} from "./geo";
import type { PlaceRef } from "./types";

export type FocusKey = "china" | "us";

export type AtlasOptions = {
  world: WorldJSON;
  loadDetail: (key: FocusKey) => Promise<DetailJSON>;
  visited: (ref: PlaceRef) => boolean;
  /** 需要在地图上标出名字的地方（到过的国家） */
  markers: () => PlaceRef[];
  /** 有到过的州、省时，一开始就加载对应的数据，世界视图里也要显示 */
  preload: FocusKey[];
  glyphs: (ref: PlaceRef) => string;
  locate: (ref: PlaceRef) => [number, number] | undefined;
  reduced: boolean;
  onHover: (hit: PlaceRef | null, x: number, y: number) => void;
  onSelect: (hit: PlaceRef | null) => void;
  onFocus: (key: FocusKey | null) => void;
  onView?: (lon: number, lat: number) => void;
};

export type Atlas = {
  focus(key: FocusKey): void;
  back(): void;
  flyTo(ref: PlaceRef): void;
  zoomBy(f: number): void;
  setSelected(ref: PlaceRef | null): void;
  refresh(): void;
  destroy(): void;
};

const RAD = Math.PI / 180;
const ACCENT = "#91b8d9";
const WARM = "#c7bba5";
const DOT = [0.16, 0.27, 0.38, 0.5]; // 按深度分四档的点阵亮度
const GLYPH_FONT = '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "SimSun", serif';

const FOCUS: Record<FocusKey, { country: string; also: string[]; center: [number, number]; kind: "china" | "us"; fitSkip: string[] }> = {
  china: { country: "CHN", also: ["TWN"], center: [104.2, 35.4], kind: "china", fitSkip: [] },
  us: { country: "USA", also: [], center: [-97.2, 38.8], kind: "us", fitSkip: ["AK", "HI"] },
};

type Layer = {
  refs: PlaceRef[];
  dots: Dots;
  grids: Grid[];
  step: number;
  state: Uint8Array; // 1 = 到过、用地名的字铺满（只用于州、省）
  glyphs: string[];
};

type Detail = Layer & { key: FocusKey; coast: Line[]; borders: Line[]; fitK: number };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;

export function createAtlas(canvas: HTMLCanvasElement, opts: AtlasOptions): Atlas {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d unavailable");
  const c2d = ctx;

  // ---------- 数据
  const worldGrid = decodeGrid([-180, 180, -90, 90], opts.world.step, opts.world.cells);
  const world: Layer = makeLayer(
    opts.world.regions.map((id) => ({ kind: "country", id }) as PlaceRef),
    buildDots([worldGrid], opts.world.extra),
    [worldGrid],
    opts.world.step,
  );
  const coast = decodeLines(opts.world.coast, 100, true);
  const grat = graticule(15);
  const worldIndex = new Map(opts.world.regions.map((id, i) => [id, i]));

  function makeLayer(refs: PlaceRef[], dots: Dots, grids: Grid[], step: number): Layer {
    return { refs, dots, grids, step, state: new Uint8Array(refs.length), glyphs: refs.map(() => "") };
  }

  // ---------- 视角
  let W = 0;
  let H = 0;
  let dpr = 1;
  let R0 = 1;
  let lam = 108; // 画面中心的经度
  let phi = 24; // 画面中心的纬度
  let k = 1; // 缩放
  let level: FocusKey | null = null;
  let detail: Detail | null = null;
  const details = new Map<FocusKey, Detail>();
  let detailFade = 0;
  let intro = opts.reduced ? 1 : 0;
  let fly: { from: [number, number, number]; to: [number, number, number]; t0: number; dur: number } | null = null;
  let vel: [number, number] = [0, 0];
  let lastInteract = -1e9;
  let pointerInside = false;
  let selected: PlaceRef | null = null;
  let raf = 0;
  let running = false;
  let visible = true;
  let destroyed = false;
  let lastT = 0;
  const pointers = new Map<number, { x: number; y: number }>();
  let dragging = false;
  let downAt: { x: number; y: number; t: number } | null = null;
  let pinch = 0;
  let lastMove = { x: 0, y: 0, t: 0 };

  // ---------- 字形缓存：每个字只画一次，之后贴图
  const sprites = new Map<string, HTMLCanvasElement>();
  function sprite(ch: string, px: number, color: string) {
    const key = `${ch}|${px}|${color}`;
    let s = sprites.get(key);
    if (!s) {
      if (sprites.size > 800) sprites.clear();
      s = document.createElement("canvas");
      const size = Math.ceil(px * 1.3 * dpr) + 2;
      s.width = s.height = size;
      const g = s.getContext("2d");
      if (g) {
        g.scale(dpr, dpr);
        g.fillStyle = color;
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.font = `${px}px ${GLYPH_FONT}`;
        g.fillText(ch, size / dpr / 2, size / dpr / 2 + px * 0.04);
      }
      sprites.set(key, s);
    }
    return s;
  }

  // ---------- 状态
  function applyState(layer: Layer) {
    for (let i = 0; i < layer.refs.length; i++) {
      const ref = layer.refs[i];
      const fill = ref.kind !== "country" && opts.visited(ref);
      layer.state[i] = fill ? 1 : 0;
      layer.glyphs[i] = fill ? opts.glyphs(ref) : "";
    }
  }
  function refreshStates() {
    applyState(world);
    for (const d of details.values()) applyState(d);
    kick();
  }

  // ---------- 尺寸
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.min(rect.width, window.innerWidth * 1.5));
    const h = Math.max(1, Math.min(rect.height, window.innerHeight * 1.5));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === W && h === H && canvas.width === Math.round(w * dpr)) return;
    W = w;
    H = h;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    R0 = Math.min(W, H) * (W < 640 ? 0.46 : 0.43);
    sprites.clear();
    for (const d of details.values()) d.fitK = fitFor(d);
    kick();
  }

  // ---------- 投影
  let sl = 0, cl = 1, sp = 0, cp = 1, R = 1, cx = 0, cy = 0;
  function setView() {
    sl = Math.sin(lam * RAD);
    cl = Math.cos(lam * RAD);
    sp = Math.sin(phi * RAD);
    cp = Math.cos(phi * RAD);
    R = R0 * k;
    cx = W / 2;
    cy = H / 2;
  }
  // 返回 [屏幕 x, 屏幕 y, 深度]；深度 > 0 在正面
  const out3: [number, number, number] = [0, 0, 0];
  function project(x: number, y: number, z: number) {
    const x1 = x * cl + y * sl;
    const y1 = -x * sl + y * cl;
    out3[2] = x1 * cp + z * sp;
    out3[0] = cx + R * y1;
    out3[1] = cy - R * (-x1 * sp + z * cp);
    return out3;
  }
  function unproject(px: number, py: number): [number, number] | null {
    const dx = (px - cx) / R;
    const dy = (cy - py) / R;
    const rr = dx * dx + dy * dy;
    if (rr > 1) return null;
    const x2 = Math.sqrt(1 - rr);
    const x1 = x2 * cp - dy * sp;
    const z1 = x2 * sp + dy * cp;
    const X = x1 * cl - dx * sl;
    const Y = x1 * sl + dx * cl;
    return [Math.atan2(Y, X) / RAD, Math.asin(clamp(z1, -1, 1)) / RAD];
  }

  // ---------- 绘制
  function drawLines(lines: Line[], skip: ((owner: number) => boolean) | null, style: string, width: number, dash: number[] | null) {
    c2d.beginPath();
    for (const ln of lines) {
      if (skip && skip(ln.owner)) continue;
      const p = ln.pts;
      let pen = false;
      for (let i = 0; i < p.length; i += 3) {
        const [sx, sy, d] = project(p[i], p[i + 1], p[i + 2]);
        if (d > 0.02) {
          if (pen) c2d.lineTo(sx, sy);
          else c2d.moveTo(sx, sy);
          pen = true;
        } else pen = false;
      }
    }
    c2d.strokeStyle = style;
    c2d.lineWidth = width;
    c2d.setLineDash(dash ?? []);
    c2d.stroke();
    c2d.setLineDash([]);
  }

  // 点阵 + 到过的地方的字
  function drawLayer(layer: Layer, alpha: number, onlyMarked: boolean) {
    const d = layer.dots;
    const cell = R * layer.step * RAD; // 相邻两点的屏幕距离
    const size = clamp(cell * 0.4, 0.9, 2.6);
    // 省、州一级：未到过的地方只留稀疏、偏暗的点，让边界成为主要的结构
    const density = layer === world ? clamp(0.5 * Math.pow(k, 1.1), 0.35, 1) : 0.42;
    // 到过的地方：放大后字要能读出来，所以字号有下限，字与字之间用细点补满
    const glyphPx = Math.round(clamp(Math.max(cell * 1.18, layer === world ? 0 : 11), 6, 16));
    // 字与字之间至少隔开 1.6 个字宽，才读得出来
    const glyphShare = clamp(Math.pow(cell / (glyphPx * 1.6), 2), 0.1, 1);
    const buckets: number[][] = [[], [], [], []];
    const marks: number[] = [];
    const tinyOnes: number[] = [];
    const pad = 20;
    for (let i = 0; i < d.count; i++) {
      const reg = d.region[i];
      const st = reg >= 0 ? layer.state[reg] : 0;
      if (onlyMarked && st !== 1) continue;
      const h = d.hash[i];
      if (h > intro * 1.15) continue;
      const [sx, sy, dep] = project(d.x[i], d.y[i], d.z[i]);
      if (dep <= 0.015 || sx < -pad || sy < -pad || sx > W + pad || sy > H + pad) continue;
      if (d.tiny[i]) {
        tinyOnes.push(sx, sy, dep, st);
        continue;
      }
      if (st === 1) {
        marks.push(i, sx, sy, dep);
        continue;
      }
      if (h > density) continue;
      const b = dep < 0.2 ? 0 : dep < 0.45 ? 1 : dep < 0.75 ? 2 : 3;
      buckets[b].push(sx, sy);
    }
    const half = size / 2;
    for (let b = 0; b < 4; b++) {
      const a = DOT[b] * alpha;
      if (a <= 0.01 || buckets[b].length === 0) continue;
      c2d.fillStyle = `rgba(137,149,166,${Math.min(0.85, a)})`;
      const arr = buckets[b];
      for (let j = 0; j < arr.length; j += 2) c2d.fillRect(arr[j] - half, arr[j + 1] - half, size, size);
    }
    // 到过的地方：地名的字，按深度渐隐；进场时稍晚一点浮现
    const glyphIn = clamp((intro - 0.45) / 0.55, 0, 1);
    for (let j = 0; j < marks.length; j += 4) {
      const i = marks[j];
      const color = ACCENT;
      const fade = alpha * glyphIn * (0.22 + 0.6 * marks[j + 3]);
      const h2 = (d.hash[i] * 7.31) % 1;
      if (h2 > glyphShare) {
        // 字之间用实心的小点补满：比未到过的地方更密、更亮
        c2d.globalAlpha = fade * 0.95;
        c2d.fillStyle = color;
        c2d.fillRect(marks[j + 1] - half * 1.25, marks[j + 2] - half * 1.25, size * 1.25, size * 1.25);
        continue;
      }
      const text = layer.glyphs[d.region[i]] || "·";
      const ch = text[Math.floor(d.hash[i] * 997) % text.length];
      const s = sprite(ch, glyphPx, color);
      const w = s.width / dpr;
      c2d.globalAlpha = fade * 0.9;
      c2d.drawImage(s, marks[j + 1] - w / 2, marks[j + 2] - w / 2, w, w);
    }
    // 太小的地区：一个小圈；到过的州、省实心
    for (let j = 0; j < tinyOnes.length; j += 4) {
      const st = tinyOnes[j + 3];
      c2d.globalAlpha = alpha * (0.3 + 0.6 * tinyOnes[j + 2]);
      c2d.beginPath();
      c2d.arc(tinyOnes[j], tinyOnes[j + 1], st ? 2.6 : 2, 0, Math.PI * 2);
      if (st === 1) {
        c2d.fillStyle = ACCENT;
        c2d.fill();
      } else {
        c2d.strokeStyle = "rgba(137,149,166,.8)";
        c2d.lineWidth = 0.8;
        c2d.stroke();
      }
    }
    c2d.globalAlpha = 1;
  }

  function draw() {
    setView();
    c2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    c2d.clearRect(0, 0, W, H);
    const a = clamp(intro * 1.6, 0, 1);

    // 光晕与球体
    // 光晕不超出画布，否则边缘会被切成一个方框
    const outer = Math.min(R * 1.22, Math.min(W, H) / 2 - 1);
    if (outer > R * 1.01) {
      const glow = c2d.createRadialGradient(cx, cy, R * 0.96, cx, cy, outer);
      glow.addColorStop(0, `rgba(145,184,217,${0.09 * a})`);
      glow.addColorStop(1, "rgba(145,184,217,0)");
      c2d.fillStyle = glow;
      c2d.beginPath();
      c2d.arc(cx, cy, outer, 0, Math.PI * 2);
      c2d.fill();
    }
    const body = c2d.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    body.addColorStop(0, `rgba(22,33,52,${0.95 * a})`);
    body.addColorStop(1, `rgba(9,14,24,${0.98 * a})`);
    c2d.beginPath();
    c2d.arc(cx, cy, R, 0, Math.PI * 2);
    c2d.fillStyle = body;
    c2d.fill();
    c2d.strokeStyle = `rgba(145,184,217,${0.28 * a})`;
    c2d.lineWidth = 1;
    c2d.stroke();

    // 经纬网
    drawLines(grat, (o) => o === 1, `rgba(137,149,166,${0.09 * a})`, 0.6, null);
    drawLines(grat, (o) => o === 0, `rgba(137,149,166,${0.17 * a})`, 0.6, [1, 3]);

    const focusSet = detail && detailFade > 0 ? focusRegions(detail.key) : null;
    const f = detail ? detailFade : 0;

    // 所有陆地同一种点阵，放大以后也不把某个国家单独衬亮
    drawLayer(world, a, false);
    // 放大时，这个国家的海岸线换成更细致的版本
    drawLines(coast, focusSet && f > 0.5 ? (o) => focusSet.has(o) : null, `rgba(165,177,193,${0.4 * a})`, 0.7, null);
    if (detail && f > 0) {
      drawLines(detail.coast, null, `rgba(165,177,193,${0.45 * f})`, 0.75, null);
      drawLines(detail.borders, null, `rgba(150,164,182,${0.5 * f})`, 0.8, null);
    }
    // 到过的州、省：世界视图里也显示
    for (const d of details.values()) drawLayer(d, a, true);
    drawMarkers(a);

    opts.onView?.(wrap(lam), phi);
  }

  // 到过的国家：一个点和名字；选中的地方：一个暖色的圈和名字
  function drawMarkers(alpha: number) {
    const glyphIn = clamp((intro - 0.45) / 0.55, 0, 1);
    const px = Math.round(clamp(12 + Math.log2(k) * 2, 12, 17));
    c2d.font = `${px}px ${GLYPH_FONT}`;
    c2d.textBaseline = "middle";
    c2d.textAlign = "left";
    const draw = (ref: PlaceRef, color: string, ring: boolean) => {
      const at = opts.locate(ref);
      if (!at) return;
      const [x, y, z] = toXYZ(at[0], at[1]);
      const [sx, sy, dep] = project(x, y, z);
      if (dep < 0.08) return;
      const fade = alpha * glyphIn * clamp((dep - 0.08) / 0.3, 0, 1);
      c2d.globalAlpha = fade;
      c2d.fillStyle = color;
      c2d.strokeStyle = color;
      c2d.beginPath();
      if (ring) {
        c2d.lineWidth = 1;
        c2d.arc(sx, sy, 5, 0, Math.PI * 2);
        c2d.stroke();
      } else {
        c2d.arc(sx, sy, 2.4, 0, Math.PI * 2);
        c2d.fill();
        c2d.globalAlpha = fade * 0.25;
        c2d.beginPath();
        c2d.arc(sx, sy, 6, 0, Math.PI * 2);
        c2d.fill();
        c2d.globalAlpha = fade;
      }
      const name = opts.glyphs(ref);
      c2d.fillText(name, sx + (ring ? 9 : 8), sy);
    };
    for (const ref of opts.markers()) {
      if (selected && ref.kind === selected.kind && ref.id === selected.id) continue;
      draw(ref, ACCENT, false);
    }
    if (selected) draw(selected, WARM, true);
    c2d.globalAlpha = 1;
  }

  function focusRegions(key: FocusKey): Set<number> {
    const s = new Set<number>();
    for (const id of [FOCUS[key].country, ...FOCUS[key].also]) {
      const i = worldIndex.get(id);
      if (i !== undefined) s.add(i);
    }
    return s;
  }

  // ---------- 动画
  function kick() {
    if (!running && visible && !destroyed) {
      running = true;
      lastT = performance.now();
      raf = requestAnimationFrame(tick);
    }
  }
  function tick(now: number) {
    const dt = Math.min(0.1, (now - lastT) / 1000);
    lastT = now;
    let busy = false;

    if (intro < 1) {
      intro = Math.min(1, intro + dt / 2.2);
      busy = true;
    }
    if (fly) {
      const t = clamp((now - fly.t0) / fly.dur, 0, 1);
      const e = ease(t);
      lam = fly.from[0] + wrap(fly.to[0] - fly.from[0]) * e;
      phi = fly.from[1] + (fly.to[1] - fly.from[1]) * e;
      k = fly.from[2] * Math.pow(fly.to[2] / fly.from[2], e);
      if (t >= 1) fly = null;
      busy = true;
    } else if (!dragging && (Math.abs(vel[0]) > 0.01 || Math.abs(vel[1]) > 0.01)) {
      lam -= vel[0] * dt;
      phi = clamp(phi + vel[1] * dt, -80, 80);
      const decay = Math.exp(-dt * 4);
      vel = [vel[0] * decay, vel[1] * decay];
      busy = true;
    } else if (!opts.reduced && !level && !dragging && !selected && !pointerInside && now - lastInteract > 2600) {
      // 没人操作时，非常缓慢地自转
      const ramp = clamp((now - lastInteract - 2600) / 2500, 0, 1);
      lam -= 2.6 * ramp * dt;
      busy = true;
    }
    const target = level && detail ? 1 : 0;
    if (detailFade !== target) {
      detailFade = opts.reduced ? target : clamp(detailFade + (target > detailFade ? dt / 0.7 : -dt / 0.5), 0, 1);
      if (detailFade === 0 && !level) detail = null;
      busy = true;
    }

    draw();
    if (busy && visible && !destroyed) raf = requestAnimationFrame(tick);
    else running = false;
  }

  function flyTo(lon: number, lat: number, zoom: number, dur = 1100) {
    vel = [0, 0];
    if (opts.reduced) {
      lam = lon;
      phi = lat;
      k = zoom;
      fly = null;
    } else {
      fly = { from: [lam, phi, k], to: [lon, clamp(lat, -80, 80), zoom], t0: performance.now(), dur };
    }
    kick();
  }

  // ---------- 中国、美国
  function fitFor(d: { dots: Dots; refs: PlaceRef[]; key: FocusKey }): number {
    const [lon, lat] = FOCUS[d.key].center;
    const s0 = Math.sin(lon * RAD), c0 = Math.cos(lon * RAD), s1 = Math.sin(lat * RAD), c1 = Math.cos(lat * RAD);
    let mx = 0.05, my = 0.05;
    const skip = new Set(FOCUS[d.key].fitSkip);
    for (let i = 0; i < d.dots.count; i++) {
      const r = d.dots.region[i];
      if (r < 0 || skip.has(d.refs[r].id) || d.refs[r].kind === "country") continue;
      const x1 = d.dots.x[i] * c0 + d.dots.y[i] * s0;
      const y1 = -d.dots.x[i] * s0 + d.dots.y[i] * c0;
      mx = Math.max(mx, Math.abs(y1));
      my = Math.max(my, Math.abs(-x1 * s1 + d.dots.z[i] * c1));
    }
    return clamp(Math.min((0.46 * W) / mx, (0.4 * H) / my) / R0, 1.4, 12);
  }

  const pending = new Map<FocusKey, Promise<Detail | null>>();
  function ensureDetail(key: FocusKey): Promise<Detail | null> {
    const have = details.get(key);
    if (have) return Promise.resolve(have);
    let p = pending.get(key);
    if (!p) {
      p = opts
        .loadDetail(key)
        .then((json) => {
          const grids = json.parts.map((part) => decodeGrid(part.box, json.step, part.cells));
          const refs = json.regions.map(
            (id) => (id === "TWN" ? { kind: "country", id } : { kind: FOCUS[key].kind, id }) as PlaceRef,
          );
          const base = makeLayer(refs, buildDots(grids, json.extra, key === "china" ? 11 : 23, false), grids, json.step);
          const d: Detail = {
            ...base,
            key,
            coast: decodeLines(json.coast, 500, false),
            borders: decodeLines(json.borders, 500, false),
            fitK: 1,
          };
          d.fitK = fitFor(d);
          applyState(d);
          details.set(key, d);
          kick();
          return d;
        })
        .catch(() => {
          pending.delete(key);
          return null;
        });
      pending.set(key, p);
    }
    return p;
  }

  async function focus(key: FocusKey) {
    if (level === key) return;
    level = key;
    selected = null;
    opts.onHover(null, 0, 0);
    opts.onFocus(key);
    const [lon, lat] = FOCUS[key].center;
    const known = details.get(key);
    flyTo(lon, lat, known?.fitK ?? 2.6, 1300);
    const d = known ?? (await ensureDetail(key));
    if (destroyed || level !== key) return;
    if (!d) {
      level = null;
      opts.onFocus(null);
      return;
    }
    if (!known) {
      if (fly) fly.to[2] = d.fitK;
      else flyTo(lon, lat, d.fitK, 600);
    }
    detail = d;
    kick();
  }

  function back() {
    if (!level) return;
    level = null;
    selected = null;
    opts.onHover(null, 0, 0);
    opts.onFocus(null);
    flyTo(lam, clamp(phi, -35, 45), 1, 1100);
  }

  // ---------- 点选
  function hitAt(px: number, py: number): { layer: Layer; region: number } | null {
    setView();
    const ll = unproject(px, py);
    if (!ll) return null;
    // 先看太小的地区（按屏幕距离）
    const layers: Layer[] = detail && detailFade > 0.5 ? [detail, world] : [world];
    for (const layer of layers) {
      const d = layer.dots;
      for (let i = d.count - 1; i >= 0 && d.tiny[i]; i--) {
        const [sx, sy, dep] = project(d.x[i], d.y[i], d.z[i]);
        if (dep > 0 && Math.hypot(sx - px, sy - py) < 9) return { layer, region: d.region[i] };
      }
    }
    const focusSet = detail && detailFade > 0.5 ? focusRegions(detail.key) : null;
    for (const layer of layers) {
      for (const g of layer.grids) {
        const v = lookup(g, ll[0], ll[1]);
        if (v >= BASE) {
          if (layer === world && focusSet?.has(v - BASE)) return null;
          return { layer, region: v - BASE };
        }
        if (v === NEUTRAL && layer !== world) break;
      }
    }
    return null;
  }

  // ---------- 输入

  function local(e: PointerEvent | WheelEvent) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function onDown(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId);
    const p = local(e);
    pointers.set(e.pointerId, p);
    lastInteract = performance.now();
    fly = null;
    vel = [0, 0];
    if (pointers.size === 1) {
      downAt = { ...p, t: performance.now() };
      lastMove = { ...p, t: performance.now() };
    } else {
      downAt = null;
      dragging = true;
      const [a, b] = [...pointers.values()];
      pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  }

  function onMove(e: PointerEvent) {
    const p = local(e);
    pointerInside = true;
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === "mouse") {
        const h = hitAt(p.x, p.y);
        canvas.style.cursor = h ? "pointer" : "grab";
        opts.onHover(h ? h.layer.refs[h.region] : null, p.x, p.y);
      }
      return;
    }
    const prev = pointers.get(e.pointerId)!;
    pointers.set(e.pointerId, p);
    lastInteract = performance.now();
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch > 0) zoomTo(k * (dist / pinch));
      pinch = dist;
      return;
    }
    if (downAt && !dragging && Math.hypot(p.x - downAt.x, p.y - downAt.y) > 4) {
      dragging = true;
      canvas.style.cursor = "grabbing";
      opts.onHover(null, 0, 0);
    }
    if (dragging) {
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      const sc = 1 / (R0 * k) / RAD;
      lam -= dx * sc;
      phi = clamp(phi + dy * sc, -80, 80);
      const t = performance.now();
      const dtm = Math.max(8, t - lastMove.t) / 1000;
      // 甩动后的惯性：每秒最多 90°，避免一甩就转出去很远
      const cap = (v: number) => clamp(v, -90, 90);
      vel = opts.reduced ? [0, 0] : [cap(((p.x - lastMove.x) * sc) / dtm), cap(((p.y - lastMove.y) * sc) / dtm)];
      lastMove = { ...p, t };
      kick();
    }
  }

  function onUp(e: PointerEvent) {
    const p = local(e);
    pointers.delete(e.pointerId);
    lastInteract = performance.now();
    if (pointers.size > 0) {
      pinch = 0;
      return;
    }
    const wasDrag = dragging;
    dragging = false;
    canvas.style.cursor = "grab";
    if (performance.now() - lastMove.t > 90) vel = [0, 0];
    if (!wasDrag && downAt) {
      const h = hitAt(p.x, p.y);
      opts.onSelect(h ? h.layer.refs[h.region] : null);
    }
    downAt = null;
    kick();
  }

  function onLeave() {
    pointerInside = false;
    if (!dragging) {
      opts.onHover(null, 0, 0);
    }
    lastInteract = performance.now();
    kick();
  }

  function zoomTo(nk: number) {
    const lo = level && detail ? detail.fitK * 0.55 : 0.85;
    const hi = level && detail ? detail.fitK * 4 : 7;
    k = clamp(nk, lo, hi);
    kick();
  }

  function onWheel(e: WheelEvent) {
    // 只在触控板捏合（ctrlKey）时缩放，普通滚轮留给页面滚动
    if (!e.ctrlKey) return;
    e.preventDefault();
    lastInteract = performance.now();
    fly = null;
    zoomTo(k * Math.exp(-e.deltaY * 0.01));
  }

  function onKey(e: KeyboardEvent) {
    const step = 8 / k;
    let used = true;
    if (e.key === "ArrowLeft") lam -= step;
    else if (e.key === "ArrowRight") lam += step;
    else if (e.key === "ArrowUp") phi = clamp(phi + step, -80, 80);
    else if (e.key === "ArrowDown") phi = clamp(phi - step, -80, 80);
    else if (e.key === "+" || e.key === "=") zoomTo(k * 1.25);
    else if (e.key === "-" || e.key === "_") zoomTo(k / 1.25);
    else used = false;
    if (used) {
      e.preventDefault();
      lastInteract = performance.now();
      fly = null;
      kick();
    }
  }

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("keydown", onKey);
  canvas.style.cursor = "grab";

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  const io = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && !document.hidden;
    if (visible) kick();
  });
  io.observe(canvas);
  const onVis = () => {
    visible = !document.hidden;
    if (visible) kick();
  };
  document.addEventListener("visibilitychange", onVis);

  resize();
  applyState(world);
  for (const key of opts.preload) void ensureDetail(key);
  kick();

  return {
    focus: (key) => void focus(key),
    back,
    flyTo(ref) {
      const at = opts.locate(ref);
      if (!at) return;
      lastInteract = performance.now();
      const need: FocusKey | null =
        ref.kind === "us" || (ref.kind === "country" && ref.id === "USA") ? "us" :
        ref.kind === "china" || (ref.kind === "country" && ref.id === "CHN") ? "china" : null;
      if (need) {
        if (level !== need) void focus(need);
        if (ref.kind === "country") return;
        flyTo(at[0], at[1], (details.get(need)?.fitK ?? 2.6) * 1.5, 1300);
        return;
      }
      const twInChina = ref.kind === "country" && ref.id === "TWN" && level === "china";
      if (level && !twInChina) {
        level = null;
        opts.onFocus(null);
      }
      flyTo(at[0], at[1], twInChina ? k : Math.max(1.6, level ? k : 1.6), 1100);
    },
    zoomBy(f) {
      lastInteract = performance.now();
      fly = null;
      zoomTo(k * f);
    },
    setSelected(ref) {
      selected = ref;
      kick();
    },
    refresh: refreshStates,
    destroy() {
      destroyed = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("keydown", onKey);
    },
  };
}

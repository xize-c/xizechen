// 解码 public/geo/*.json（由 scripts/travel-geo.py 生成）。
// 网格是等面积的：每一行纬度带的点数与 cos(纬度) 成正比，公式和生成脚本保持一致。

export type Box = [lon0: number, lon1: number, lat0: number, lat1: number];

export type WorldJSON = {
  v: 1;
  step: number;
  regions: string[];
  cells: number[];
  extra: [number, number, number][];
  coast: number[][]; // [owner, x0, y0, dx, dy, ...]，坐标 ×100
};

export type DetailJSON = {
  v: 1;
  step: number;
  regions: string[];
  parts: { box: Box; cells: number[] }[];
  extra: [number, number, number][];
  coast: number[][]; // [x0, y0, dx, dy, ...]，坐标 ×500
  borders: number[][];
};

/** 网格取值：0 海，1 中性或其他陆地，2+k 第 k 个地区 */
export const SEA = 0;
export const NEUTRAL = 1;
export const BASE = 2;

export type Grid = {
  box: Box;
  step: number;
  rowStart: Int32Array;
  rowCount: Int32Array;
  values: Uint16Array;
};

/** 陆地上的点：单位球面坐标 + 所属地区（-1 表示中性） */
export type Dots = {
  count: number;
  x: Float32Array;
  y: Float32Array;
  z: Float32Array;
  region: Int16Array;
  hash: Float32Array;
  tiny: Uint8Array; // 1 = 太小、网格里没有点的地区，单独补的一个点
};

/** 折线：球面坐标 xyz 依次排列 */
export type Line = { owner: number; pts: Float32Array };

const rnd = (x: number) => Math.floor(x + 0.5);
const RAD = Math.PI / 180;

export function decodeGrid(box: Box, step: number, rle: number[]): Grid {
  const [lon0, lon1, lat0, lat1] = box;
  const rows = rnd((lat1 - lat0) / step);
  const rowStart = new Int32Array(rows);
  const rowCount = new Int32Array(rows);
  let total = 0;
  for (let r = 0; r < rows; r++) {
    const lat = lat0 + (r + 0.5) * step;
    const n = Math.max(1, rnd(((lon1 - lon0) * Math.cos(lat * RAD)) / step));
    rowStart[r] = total;
    rowCount[r] = n;
    total += n;
  }
  const values = new Uint16Array(total);
  let i = 0;
  for (let k = 0; k + 1 < rle.length; k += 2) {
    values.fill(rle[k], i, Math.min(total, i + rle[k + 1]));
    i += rle[k + 1];
  }
  return { box, step, rowStart, rowCount, values };
}

/** 经纬度 → 网格取值；不在范围内返回 -1 */
export function lookup(grid: Grid, lon: number, lat: number): number {
  const [lon0, lon1, lat0, lat1] = grid.box;
  if (lon < lon0 || lon > lon1 || lat < lat0 || lat > lat1) return -1;
  const r = Math.min(grid.rowCount.length - 1, Math.max(0, Math.floor((lat - lat0) / grid.step)));
  const n = grid.rowCount[r];
  const c = Math.min(n - 1, Math.max(0, Math.floor(((lon - lon0) / (lon1 - lon0)) * n)));
  return grid.values[grid.rowStart[r] + c];
}

// 确定性的伪随机数，保证每次打开页面纹理都一样
export function hash01(i: number): number {
  const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
}

export function toXYZ(lon: number, lat: number): [number, number, number] {
  const cl = Math.cos(lat * RAD);
  return [cl * Math.cos(lon * RAD), cl * Math.sin(lon * RAD), Math.sin(lat * RAD)];
}

/** 从网格里取出陆地上的点（略加抖动，避免排成整齐的行列） */
export function buildDots(grids: Grid[], extra: [number, number, number][], seed = 0, keepNeutral = true): Dots {
  const keep = (v: number) => v !== SEA && (keepNeutral || v !== NEUTRAL);
  let count = extra.length;
  for (const g of grids) for (const v of g.values) if (keep(v)) count++;
  const d: Dots = {
    count,
    x: new Float32Array(count),
    y: new Float32Array(count),
    z: new Float32Array(count),
    region: new Int16Array(count),
    hash: new Float32Array(count),
    tiny: new Uint8Array(count),
  };
  let k = 0;
  const put = (lon: number, lat: number, region: number, tiny: boolean) => {
    const [x, y, z] = toXYZ(lon, lat);
    d.x[k] = x;
    d.y[k] = y;
    d.z[k] = z;
    d.region[k] = region;
    d.hash[k] = hash01(k + seed * 7919);
    d.tiny[k] = tiny ? 1 : 0;
    k++;
  };
  for (const g of grids) {
    const [lon0, lon1, lat0] = g.box;
    for (let r = 0; r < g.rowCount.length; r++) {
      const lat = lat0 + (r + 0.5) * g.step;
      const n = g.rowCount[r];
      const dl = (lon1 - lon0) / n;
      for (let c = 0; c < n; c++) {
        const v = g.values[g.rowStart[r] + c];
        if (!keep(v)) continue;
        const h1 = hash01(k * 2 + 1 + seed) - 0.5;
        const h2 = hash01(k * 2 + 2 + seed) - 0.5;
        put(lon0 + (c + 0.5) * dl + h1 * dl * 0.6, lat + h2 * g.step * 0.6, v === NEUTRAL ? -1 : v - BASE, false);
      }
    }
  }
  for (const [lon, lat, region] of extra) put(lon, lat, region, true);
  return d;
}

export function decodeLines(list: number[][], scale: number, withOwner: boolean): Line[] {
  const out: Line[] = [];
  for (const raw of list) {
    const owner = withOwner ? raw[0] : -1;
    const a = withOwner ? raw.slice(1) : raw;
    const n = a.length / 2;
    const pts = new Float32Array(n * 3);
    let x = 0;
    let y = 0;
    for (let i = 0; i < n; i++) {
      x = i === 0 ? a[0] : x + a[i * 2];
      y = i === 0 ? a[1] : y + a[i * 2 + 1];
      const [px, py, pz] = toXYZ(x / scale, y / scale);
      pts[i * 3] = px;
      pts[i * 3 + 1] = py;
      pts[i * 3 + 2] = pz;
    }
    out.push({ owner, pts });
  }
  return out;
}

/** 经纬网：每 step 度一条，线上每 2 度取一个点 */
export function graticule(step = 15): Line[] {
  const out: Line[] = [];
  for (let lon = -180; lon < 180; lon += step) {
    const pts: number[] = [];
    for (let lat = -80; lat <= 80; lat += 2) pts.push(...toXYZ(lon, lat));
    out.push({ owner: lon === 0 ? 1 : 0, pts: new Float32Array(pts) });
  }
  for (let lat = -75; lat <= 75; lat += step) {
    const pts: number[] = [];
    for (let lon = -180; lon <= 180; lon += 2) pts.push(...toXYZ(lon, lat));
    out.push({ owner: lat === 0 ? 1 : 0, pts: new Float32Array(pts) });
  }
  return out;
}

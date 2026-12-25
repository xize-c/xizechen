// 关键词星图：每个关键词是一颗星，同一部作品里一起出现的关键词连成线。
// 位置在构建时算好（力导向布局，带固定的随机种子，每次结果一样），前端只负责画和交互。

export type SkyWork = {
  href: string;
  title: string;
  kind: string; // 书籍 / 论文 / 电影 / 音乐
  keywords: string[];
  thought?: string;
  sample?: boolean;
  favorite?: boolean;
};

export type SkyStar = { id: string; count: number; x: number; y: number; mx: number; my: number }; // x/y 桌面，mx/my 手机
export type SkyLink = [a: number, b: number, weight: number];
export type Sky = { stars: SkyStar[]; links: SkyLink[]; works: SkyWork[] };

function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export function buildSky(works: SkyWork[]): Sky {
  const count = new Map<string, number>();
  for (const w of works) for (const k of new Set(w.keywords)) count.set(k, (count.get(k) ?? 0) + 1);
  const ids = [...count.keys()].sort((a, b) => (count.get(b)! - count.get(a)!) || a.localeCompare(b));
  const index = new Map(ids.map((id, i) => [id, i]));

  const pair = new Map<string, number>();
  for (const w of works) {
    const ks = [...new Set(w.keywords)].map((k) => index.get(k)!).sort((a, b) => a - b);
    for (let i = 0; i < ks.length; i++)
      for (let j = i + 1; j < ks.length; j++) {
        const key = `${ks[i]}|${ks[j]}`;
        pair.set(key, (pair.get(key) ?? 0) + 1);
      }
  }
  const links: SkyLink[] = [...pair.entries()].map(([key, w]) => {
    const [a, b] = key.split("|").map(Number);
    return [a, b, w];
  });

  // 力导向布局（Fruchterman–Reingold），在单位正方形里算
  const n = ids.length;
  const pos = ids.map((id) => {
    const r = seeded(id);
    return [0.2 + r() * 0.6, 0.2 + r() * 0.6];
  });
  if (n === 1) pos[0] = [0.5, 0.5];
  const k = Math.sqrt(1 / Math.max(n, 1)) * 0.9;
  let temp = 0.12;
  for (let it = 0; it < 420 && n > 1; it++) {
    const disp = pos.map(() => [0, 0]);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i][0] - pos[j][0];
        const dy = pos[i][1] - pos[j][1];
        const d = Math.max(0.01, Math.hypot(dx, dy));
        const f = (k * k) / d;
        disp[i][0] += (dx / d) * f;
        disp[i][1] += (dy / d) * f;
        disp[j][0] -= (dx / d) * f;
        disp[j][1] -= (dy / d) * f;
      }
    for (const [a, b, w] of links) {
      const dx = pos[a][0] - pos[b][0];
      const dy = pos[a][1] - pos[b][1];
      const d = Math.max(0.01, Math.hypot(dx, dy));
      const f = ((d * d) / k) * Math.min(2, 0.6 + w * 0.4);
      disp[a][0] -= (dx / d) * f;
      disp[a][1] -= (dy / d) * f;
      disp[b][0] += (dx / d) * f;
      disp[b][1] += (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      // 轻微的向心力，让孤立的星不要飘到边缘
      disp[i][0] += (0.5 - pos[i][0]) * 0.6 * k;
      disp[i][1] += (0.5 - pos[i][1]) * 0.6 * k;
      const d = Math.max(1e-6, Math.hypot(disp[i][0], disp[i][1]));
      pos[i][0] += (disp[i][0] / d) * Math.min(d, temp);
      pos[i][1] += (disp[i][1] / d) * Math.min(d, temp);
    }
    temp *= 0.985;
  }

  // 归一化到画面里，四周留边
  const xs = pos.map((p) => p[0]);
  const ys = pos.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const norm = (v: number, a: number, b: number) => (b - a < 1e-6 ? 0.5 : 0.1 + ((v - a) / (b - a)) * 0.8);
  const at = ids.map((_, i) => [norm(pos[i][0], x0, x1), norm(pos[i][1], y0, y1)]);

  // 星多了标签会互相压住：桌面和手机各推一次，手机画面窄而高，单独存一套位置
  const desk = spread(at, ids, { w: 940, h: 510, box: 36, cjk: 15.5, latin: 8.5 });
  const phone = spread(at, ids, { w: 340, h: 440, box: 32, cjk: 13.5, latin: 7.5 });

  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  const stars: SkyStar[] = ids.map((id, i) => ({
    id,
    count: count.get(id)!,
    x: r3(desk[i][0]),
    y: r3(desk[i][1]),
    mx: r3(phone[i][0]),
    my: r3(phone[i][1]),
  }));

  return { stars, links, works: works.filter((w) => w.keywords.length > 0) };
}

// 把「圆点 + 下面的字」当成一个框，按画面的大致像素尺寸，把重叠的框沿重叠少的方向轻轻推开
function spread(start: number[][], ids: string[], o: { w: number; h: number; box: number; cjk: number; latin: number }) {
  const at = start.map((p) => [p[0], p[1]]);
  const labelW = ids.map((id) => [...id].reduce((n, ch) => n + (/[\u3000-\u9fff]/.test(ch) ? o.cjk : o.latin), 0) + 12);
  for (let it = 0; it < 200; it++) {
    let moved = false;
    for (let i = 0; i < at.length; i++)
      for (let j = i + 1; j < at.length; j++) {
        const dx = (at[j][0] - at[i][0]) * o.w;
        const dy = (at[j][1] - at[i][1]) * o.h;
        const ox = (labelW[i] + labelW[j]) / 2 - Math.abs(dx);
        const oy = o.box - Math.abs(dy);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox < oy) {
          const s = ((dx === 0 ? (i % 2 ? 1 : -1) : Math.sign(dx)) * (ox / 2 + 0.5)) / o.w;
          at[i][0] -= s;
          at[j][0] += s;
        } else {
          const s = ((dy === 0 ? (j % 2 ? 1 : -1) : Math.sign(dy)) * (oy / 2 + 0.5)) / o.h;
          at[i][1] -= s;
          at[j][1] += s;
        }
      }
    // 留在画面里：左右看标签宽度，上下留出字的高度
    at.forEach((p, i) => {
      const half = labelW[i] / 2 / o.w;
      p[0] = Math.min(1 - half, Math.max(half, p[0]));
      p[1] = Math.min(1 - o.box / o.h, Math.max(0.02, p[1]));
    });
    if (!moved) break;
  }
  return at;
}

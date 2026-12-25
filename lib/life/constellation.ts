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

export type SkyStar = { id: string; count: number; x: number; y: number };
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
  const stars: SkyStar[] = ids.map((id, i) => ({
    id,
    count: count.get(id)!,
    x: Math.round(norm(pos[i][0], x0, x1) * 1000) / 1000,
    y: Math.round(norm(pos[i][1], y0, y1) * 1000) / 1000,
  }));

  return { stars, links, works: works.filter((w) => w.keywords.length > 0) };
}

"use client";

// 关键词星图：悬停一颗星，和它相连的星一起亮起；点开，列出带这个关键词的作品和我对它们的想法。

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Sky } from "@/lib/life/constellation";

// 背景里装饰用的暗星（不代表任何数据）
const DUST = Array.from({ length: 90 }, (_, i) => {
  const r = (n: number) => {
    const s = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return s - Math.floor(s);
  };
  return { x: r(1) * 100, y: r(2) * 100, s: 1 + Math.round(r(3) * 1.4), d: r(4) * 6 };
});

export default function KeywordSky({ sky }: { sky: Sky }) {
  const [hover, setHover] = useState<number | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const focus = hover ?? open;

  const near = useMemo(() => {
    const m = new Map<number, Set<number>>();
    sky.stars.forEach((_, i) => m.set(i, new Set([i])));
    for (const [a, b] of sky.links) {
      m.get(a)!.add(b);
      m.get(b)!.add(a);
    }
    return m;
  }, [sky]);

  const max = Math.max(1, ...sky.stars.map((s) => s.count));
  const chosen = open !== null ? sky.stars[open] : null;
  const works = chosen ? sky.works.filter((w) => w.keywords.includes(chosen.id)) : [];

  return (
    <section className="life-sky-map" aria-labelledby="life-sky-title">
      <h2 id="life-sky-title" className="life-kicker">Constellation · 关键词星图</h2>

      <div className={`life-sky-stage${focus !== null ? " has-focus" : ""}`}>
        <div className="life-sky-dust" aria-hidden="true">
          {DUST.map((d, i) => (
            <span key={i} style={{ left: `${d.x}%`, top: `${d.y}%`, width: d.s, height: d.s, animationDelay: `${d.d}s` }} />
          ))}
        </div>

        {sky.stars.length === 0 ? (
          <p className="life-sky-empty">还没有关键词。</p>
        ) : (
          <>
            <svg className="life-sky-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {sky.links.map(([a, b, w]) => {
                const on = focus !== null && (a === focus || b === focus);
                return (
                  <line
                    key={`${a}-${b}`}
                    x1={sky.stars[a].x * 100}
                    y1={sky.stars[a].y * 100}
                    x2={sky.stars[b].x * 100}
                    y2={sky.stars[b].y * 100}
                    className={on ? "is-on" : undefined}
                    style={{ strokeWidth: Math.min(2, 0.7 + w * 0.3) }}
                  />
                );
              })}
            </svg>

            <ul className="life-sky-stars">
              {sky.stars.map((s, i) => {
                const lit = focus === null || near.get(focus)!.has(i);
                const size = 5 + Math.round((s.count / max) * 7);
                return (
                  <li key={s.id} style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%` }}>
                    <button
                      type="button"
                      className={`life-sky-star${lit ? "" : " is-dim"}${open === i ? " is-open" : ""}`}
                      aria-pressed={open === i}
                      onMouseEnter={() => setHover(i)}
                      onMouseLeave={() => setHover(null)}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover(null)}
                      onClick={() => setOpen(open === i ? null : i)}
                    >
                      <span className="life-sky-dot" style={{ width: size, height: size, animationDelay: `${(i * 0.73) % 5}s` }} />
                      <span className="life-sky-label">{s.id}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {chosen && (
          <aside className="life-sky-panel" aria-live="polite">
            <button type="button" className="life-sky-close" aria-label="关闭" onClick={() => setOpen(null)}>×</button>
            <p className="life-sky-panel-kicker">关键词</p>
            <h3 className="life-sky-panel-title">{chosen.id}</h3>
            <ol className="life-sky-works">
              {works.map((w) => (
                <li key={w.href}>
                  <Link href={w.href}>
                    <span className="life-sky-work-title">
                      <span className="life-title-tag">{w.kind}</span>
                      <span className="life-title-sep">｜</span>
                      {w.title}
                      {w.favorite && <em className="life-sample life-fav">最爱</em>}
                      {w.sample && <em className="life-sample">示例</em>}
                    </span>
                    {w.thought && <span className="life-sky-thought">{w.thought}</span>}
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        )}
      </div>
    </section>
  );
}

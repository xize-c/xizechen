"use client";

// 书架 / 文件柜 / 胶片 / 唱片架：canvas 画字符拼成的空间，作品名字是叠在上面的真实链接。

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createSpace, layoutSpace, type Space, type SpaceItem, type SpaceKind } from "@/lib/life/space";

export default function ReadingSpace({ kind, items, empty }: { kind: SpaceKind; items: SpaceItem[]; empty: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spaceRef = useRef<Space | null>(null);
  const [width, setWidth] = useState(0);
  const layout = useMemo(() => (width > 0 ? layoutSpace(kind, items, width) : null), [kind, items, width]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    spaceRef.current = createSpace(canvas, { reduced });
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)));
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      spaceRef.current?.destroy();
      spaceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (layout) spaceRef.current?.setLayout(layout);
  }, [layout]);

  const hover = (i: number | null) => () => spaceRef.current?.setHover(i);

  return (
    <div ref={wrapRef} className={`life-space is-${kind}`} style={{ height: layout?.height }}>
      <canvas ref={canvasRef} className="life-space-canvas" aria-hidden="true" />
      {layout ? (
        layout.items.map((b, i) => (
          <Link
            key={b.href}
            href={b.href}
            className="life-space-item"
            title={b.title}
            style={{ left: b.lx, top: b.ly, width: b.lw, height: b.lh }}
            onMouseEnter={hover(i)}
            onMouseLeave={hover(null)}
            onFocus={hover(i)}
            onBlur={hover(null)}
          >
            <span>{b.label}</span>
            {b.favorite && <em className="life-sample life-fav">最爱</em>}
            {b.sample && <em className="life-sample">示例</em>}
          </Link>
        ))
      ) : (
        // 排版之前（以及没有 JavaScript 时）先给一个普通列表
        <ul className="life-space-fallback">
          {items.map((it) => (
            <li key={it.href}>
              <Link href={it.href}>{it.title}</Link>
              {it.favorite && <em className="life-sample life-fav">最爱</em>}
              {it.sample && <em className="life-sample">示例</em>}
            </li>
          ))}
        </ul>
      )}
      {items.length === 0 && <p className="life-space-empty">{empty}</p>}
    </div>
  );
}

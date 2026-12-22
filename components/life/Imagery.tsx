"use client";
import { useEffect, useRef, useState } from "react";
import { LIFE_CATEGORIES } from "@/lib/life/categories";
import type { ShapeKey } from "@/lib/imagery";

type Props = { mode: "cycle"; shape?: undefined } | { mode: "float"; shape: ShapeKey };

// 字符意象。首页（cycle）四个意象轮流出现，可以点下面的短线切换；栏目页（float）只显示本栏目的意象。
// 动画代码按需加载，等浏览器空闲时才启动。
export default function Imagery({ mode, shape }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ setShape: (k: ShapeKey) => void } | null>(null);
  const [current, setCurrent] = useState<ShapeKey>(shape ?? "essays");

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = () => {
      import("@/lib/imagery").then(({ createImagery }) => {
        if (cancelled) return;
        const inst = createImagery(canvas, {
          mode,
          shape,
          placement: mode === "cycle" ? "hero" : "side",
          still,
          onShape: setCurrent,
        });
        api.current = inst;
        destroy = inst.destroy;
        canvas.dataset.ready = "true";
      });
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 500 })
      : window.setTimeout(start, 100);
    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      destroy?.();
      api.current = null;
    };
  }, [mode, shape]);

  const cat = LIFE_CATEGORIES.find((c) => c.slug === current) ?? LIFE_CATEGORIES[0];

  return (
    <>
      <canvas ref={ref} className={`life-imagery life-imagery-${mode === "cycle" ? "hero" : "side"}`} aria-hidden="true" />
      {mode === "cycle" && (
        <div className="life-imagery-caption">
          <p>
            <span className="life-imagery-no">{cat.no}</span>
            <span>{cat.en}</span>
            <span className="life-imagery-zh">{cat.zh}</span>
          </p>
          <div className="life-imagery-dots" role="group" aria-label="切换意象">
            {LIFE_CATEGORIES.map((c) => (
              <button
                key={c.slug}
                type="button"
                aria-label={`显示 ${c.en} 的意象`}
                aria-pressed={c.slug === current}
                onClick={() => api.current?.setShape(c.slug)}
              />
            ))}
          </div>
        </div>
      )}
    </>
  );
}

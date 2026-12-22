"use client";
import { useEffect, useRef } from "react";
import type { ShapeKey } from "@/lib/imagery";

type Props = { mode: "cycle"; shape?: undefined } | { mode: "float"; shape: ShapeKey };

// 定位和尺寸直接写在元素上：样式表还没加载好时，画布也不会被撑开
const HERO_STYLE: React.CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };
const EMBLEM_STYLE: React.CSSProperties = {
  position: "absolute",
  top: "var(--emblem-top, 120px)",
  right: "var(--emblem-right, 0px)",
  width: "var(--emblem-size, 420px)",
  height: "var(--emblem-size, 420px)",
};

// 字符意象。首页（cycle）在首屏右侧，四个意象轮流出现；
// 栏目页（float）是标题旁边的小徽记，只显示本栏目的意象，打开时就已成形。
// 动画代码按需加载，等浏览器空闲时才启动。
export default function Imagery({ mode, shape }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = () => {
      import("@/lib/imagery").then(({ createImagery }) => {
        if (cancelled) return;
        destroy = createImagery(canvas, {
          mode,
          shape,
          placement: mode === "cycle" ? "hero" : "emblem",
          still,
        }).destroy;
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
    };
  }, [mode, shape]);

  return (
    <canvas
      ref={ref}
      className={`life-imagery life-imagery-${mode === "cycle" ? "hero" : "emblem"}`}
      style={mode === "cycle" ? HERO_STYLE : EMBLEM_STYLE}
      aria-hidden="true"
    />
  );
}

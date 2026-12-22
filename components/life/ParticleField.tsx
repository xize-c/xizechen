"use client";
import { useEffect, useRef } from "react";

// 字符粒子背景。粒子代码按需加载，并等浏览器空闲时才启动，不拖慢首屏。
export default function ParticleField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let destroy: (() => void) | undefined;
    let cancelled = false;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const start = () => {
      import("@/lib/particles").then(({ createParticleField }) => {
        if (cancelled) return;
        destroy = createParticleField(canvas, { still }).destroy;
        canvas.dataset.ready = "true";
      });
    };
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(start, { timeout: 600 })
      : window.setTimeout(start, 120);

    return () => {
      cancelled = true;
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
      destroy?.();
    };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

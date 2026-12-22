"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef } from "react";
import { playWorldTransition, type World } from "@/lib/transition";

// 在 Research 和 Life 之间跳转的链接：普通点击（含键盘回车）播放转场后跳转；
// Cmd/Ctrl 点击、中键等打开新标签页的操作不经过 onNavigate，保持浏览器默认行为。
export default function WorldLink({
  href,
  to,
  className,
  children,
  ...rest
}: {
  href: string;
  to: World;
  className?: string;
  children: React.ReactNode;
} & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const router = useRouter();
  const ref = useRef<HTMLAnchorElement>(null);
  const point = useRef<{ x: number; y: number } | null>(null);

  return (
    <Link
      {...rest}
      ref={ref}
      href={href}
      className={className}
      onPointerDown={(e) => { point.current = { x: e.clientX, y: e.clientY }; }}
      onNavigate={(e) => {
        e.preventDefault();
        const el = ref.current;
        const r = el?.getBoundingClientRect();
        // 键盘触发时没有指针坐标，就用链接中心
        const origin = point.current ?? (r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
        point.current = null;
        const path = href.split(/[?#]/)[0];
        playWorldTransition({
          to,
          origin,
          source: el,
          navigate: () => router.push(href),
          arrived: () => window.location.pathname === path,
        });
      }}
    >
      {children}
    </Link>
  );
}

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LIFE_CATEGORIES, LIFE_TRAVEL } from "@/lib/life/categories";

export default function LifeNav() {
  const path = usePathname();
  return (
    <nav className="life-nav" aria-label="Life 栏目">
      <Link href="/life" className="life-mark" aria-current={path === "/life" ? "page" : undefined}>
        Somewhere Between
      </Link>
      <ul>
        {[...LIFE_CATEGORIES, LIFE_TRAVEL].map((c) => {
          const href = `/life/${c.slug}`;
          const here = path === href || path.startsWith(`${href}/`);
          return (
            <li key={c.slug}>
              <Link href={href} aria-current={here ? (path === href ? "page" : "true") : undefined}>
                {c.en}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

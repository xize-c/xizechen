// Reading 首页上方的四个按钮：书籍、论文、电影、音乐，各自通向自己的空间。

import Link from "next/link";
import { READING_ROOMS } from "@/lib/life/categories";

export default function ReadingRooms({ counts }: { counts: Record<string, number> }) {
  return (
    <nav className="life-rooms" aria-label="阅读的四个房间">
      {READING_ROOMS.map((r) => {
        const n = counts[r.kind] ?? 0;
        return (
          <Link key={r.slug} href={`/life/reading/${r.slug}`} className="life-room">
            <span className="life-tagindex-head">
              <span className="life-tagindex-zh">{r.zh}</span>
              <span className="life-tagindex-dash" aria-hidden="true">—</span>
              <span className="life-tagindex-en">{r.en}</span>
              <span className="life-tagindex-count">{n > 0 ? `${n} ${r.unit}` : ""}</span>
            </span>
            <span className="life-tagindex-desc">{r.desc}</span>
            <span className="life-room-go" aria-hidden="true">{r.space} →</span>
          </Link>
        );
      })}
    </nav>
  );
}

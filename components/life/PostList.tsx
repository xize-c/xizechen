"use client";
import Link from "next/link";
import { useMemo, useState } from "react";

export type PostListItem = {
  href: string;
  title: string;
  date: string;       // 已格式化，如 2026.12.18
  description?: string;
  tags: string[];
  readingTime: number;
  featured: boolean;
};

// 栏目页的文章列表，可按标签筛选
export default function PostList({ posts }: { posts: PostListItem[] }) {
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((t) => count.set(t, (count.get(t) ?? 0) + 1)));
    return [...count.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [posts]);
  const shown = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;

  return (
    <>
      {tags.length > 0 && (
        <div className="life-tags" role="group" aria-label="按标签筛选">
          <button type="button" aria-pressed={tag === null} onClick={() => setTag(null)}>全部</button>
          {tags.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>
              {t}
            </button>
          ))}
        </div>
      )}
      <ol className="life-posts">
        {shown.map((p) => <PostRow key={p.href} post={p} />)}
      </ol>
    </>
  );
}

export function PostRow({ post, category }: { post: PostListItem; category?: string }) {
  return (
    <li className="life-post">
      <Link href={post.href}>
        <span className="life-post-date">{post.date}</span>
        <span className="life-post-main">
          <span className="life-post-title">
            {post.title}
            {post.featured && <span className="life-featured">精选</span>}
          </span>
          {post.description && <span className="life-post-desc">{post.description}</span>}
          <span className="life-post-meta">
            {category && <>{category} · </>}约 {post.readingTime} 分钟
            {post.tags.length > 0 && <> · {post.tags.join(" / ")}</>}
          </span>
        </span>
      </Link>
    </li>
  );
}

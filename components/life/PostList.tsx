"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { LifeTag } from "@/lib/life/categories";
import LifeEmpty from "./LifeEmpty";

export type PostListItem = {
  href: string;
  title: string;
  date: string;       // 已格式化，如 2026.12.18
  description?: string;
  tags: string[];
  readingTime: number;
  featured: boolean;
};

// 栏目页的文章列表，可按标签筛选。
// fixedTags：固定的标签（Essays、Journal 各四类），按给定顺序做成「标签目录」，即使暂时没有文章也显示。
// emptyLine：整个栏目还没有文章时显示的那句话。
export default function PostList({
  posts,
  fixedTags = [],
  emptyLine,
}: {
  posts: PostListItem[];
  fixedTags?: readonly LifeTag[];
  emptyLine?: string;
}) {
  const [tag, setTag] = useState<string | null>(null);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)));
    return m;
  }, [posts]);
  const chips = useMemo(
    () => [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t),
    [counts],
  );
  const shown = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;

  return (
    <>
      {fixedTags.length > 0 ? (
        // 标签目录：每一格第一行是「原则 — Principles」，第二行是释义；点一下只看这一类
        <div className="life-tagbar">
          <div className="life-tagindex" role="group" aria-label="按类别筛选">
            {fixedTags.map((t) => {
              const n = counts.get(t.name) ?? 0;
              return (
                <button key={t.name} type="button" aria-pressed={tag === t.name} onClick={() => setTag(tag === t.name ? null : t.name)}>
                  <span className="life-tagindex-head">
                    <span className="life-tagindex-zh">{t.name}</span>
                    <span className="life-tagindex-dash" aria-hidden="true">—</span>
                    <span className="life-tagindex-en">{t.en}</span>
                    <span className="life-tagindex-count">{n > 0 ? `${n} 篇` : ""}</span>
                  </span>
                  <span className="life-tagindex-desc">{t.desc}</span>
                </button>
              );
            })}
          </div>
          {tag && (
            <button type="button" className="life-tagindex-all" onClick={() => setTag(null)}>← 显示全部</button>
          )}
        </div>
      ) : (
        chips.length > 0 && (
          <div className="life-tagbar">
            <div className="life-tags" role="group" aria-label="按标签筛选">
              <button type="button" aria-pressed={tag === null} onClick={() => setTag(null)}>全部</button>
              {chips.map((t) => (
                <button key={t} type="button" aria-pressed={tag === t} onClick={() => setTag(tag === t ? null : t)}>{t}</button>
              ))}
            </div>
          </div>
        )
      )}
      {shown.length > 0 ? (
        <ol className="life-posts">
          {shown.map((p) => <PostRow key={p.href} post={p} />)}
        </ol>
      ) : !tag && emptyLine ? (
        <LifeEmpty line={emptyLine} />
      ) : (
        <p className="life-tag-empty">这个类别下还没有文章。</p>
      )}
    </>
  );
}

// 标题前面显示第一个标签，如「思考｜成年、理想和存在」
export function TaggedTitle({ title, tags }: { title: string; tags: string[] }) {
  return (
    <>
      {tags[0] && (
        <>
          <span className="life-title-tag">{tags[0]}</span>
          <span className="life-title-sep" aria-hidden="true">｜</span>
        </>
      )}
      {title}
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
            <TaggedTitle title={post.title} tags={post.tags} />
            {post.featured && <span className="life-featured">精选</span>}
          </span>
          {post.description && <span className="life-post-desc">{post.description}</span>}
          <span className="life-post-meta">
            {category && <>{category} · </>}约 {post.readingTime} 分钟
          </span>
        </span>
      </Link>
    </li>
  );
}

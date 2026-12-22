"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { tagInfo, type LifeTag } from "@/lib/life/categories";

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
// fixedTags：固定显示的标签（按给定顺序，即使暂时没有文章），选中时在下方显示它的释义。
export default function PostList({ posts, fixedTags = [] }: { posts: PostListItem[]; fixedTags?: readonly LifeTag[] }) {
  const [tag, setTag] = useState<string | null>(null);
  const tags = useMemo(() => {
    const count = new Map<string, number>();
    posts.forEach((p) => p.tags.forEach((t) => count.set(t, (count.get(t) ?? 0) + 1)));
    const fixed = fixedTags.map((t) => t.name);
    const others = [...count.entries()].filter(([t]) => !fixed.includes(t)).sort((a, b) => b[1] - a[1]).map(([t]) => t);
    return [...fixed, ...others];
  }, [posts, fixedTags]);
  const shown = tag ? posts.filter((p) => p.tags.includes(tag)) : posts;
  const info = tag ? tagInfo(tag) : undefined;

  return (
    <>
      {tags.length > 0 && (
        <div className="life-tagbar">
          <div className="life-tags" role="group" aria-label="按标签筛选">
            <button type="button" aria-pressed={tag === null} onClick={() => setTag(null)}>全部</button>
            {tags.map((t) => {
              const ti = tagInfo(t);
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tag === t}
                  title={ti ? `${ti.en}：${ti.desc}` : undefined}
                  onClick={() => setTag(tag === t ? null : t)}
                >
                  {t}
                  {ti && <span className="life-tag-en">{ti.en}</span>}
                </button>
              );
            })}
          </div>
          {info && <p className="life-tag-desc" aria-live="polite">{info.desc}</p>}
        </div>
      )}
      {shown.length > 0 ? (
        <ol className="life-posts">
          {shown.map((p) => <PostRow key={p.href} post={p} />)}
        </ol>
      ) : (
        <p className="life-tag-empty">这个标签下还没有文章。</p>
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

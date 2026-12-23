import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PostList from "@/components/life/PostList";
import LifeEmpty from "@/components/life/LifeEmpty";
import Imagery from "@/components/life/Imagery";
import { CATEGORY_TAGS, LIFE_CATEGORIES, READING_KIND_TAG, getCategory } from "@/lib/life/categories";
import { formatDate, getPosts } from "@/lib/life/content";

type Props = { params: Promise<{ category: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LIFE_CATEGORIES.map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = getCategory((await params).category);
  return c ? { title: `${c.en} · ${c.zh}`, description: c.desc } : {};
}

const EMPTY: Record<string, string> = {
  essays: "还没有随笔。有些想法还需要时间。",
  journal: "还没有生活记录。日子正在发生。",
  photography: "还没有照片。下一次按下快门时再见。",
  reading: "还没有读书笔记。书还在读。",
};

export default async function LifeCategoryPage({ params }: Props) {
  const c = getCategory((await params).category);
  if (!c) notFound();
  const posts = getPosts(c.slug);
  const tags = CATEGORY_TAGS[c.slug];

  return (
    <div className="life-page">
      <Imagery mode="float" shape={c.slug} />
      <header className="life-page-head">
        <p className="life-label">{c.no} — {c.en}</p>
        <h1 className="life-page-title">{c.zh}</h1>
        <p className="life-page-desc">{c.desc}</p>
      </header>

      {posts.length === 0 && !tags ? (
        <LifeEmpty line={EMPTY[c.slug]} />
      ) : c.slug === "photography" ? (
        <ul className="life-gallery">
          {posts.map((p) => (
            <li key={p.href}>
              <Link href={p.href}>
                <figure>
                  {p.cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.cover} alt={p.title} loading="lazy" />
                  ) : (
                    <span className="life-gallery-blank" aria-hidden="true" />
                  )}
                  <figcaption>
                    <span>{p.title}</span>
                    <span className="life-gallery-meta">
                      {formatDate(p.date)}{p.location && ` · ${p.location}`}
                    </span>
                  </figcaption>
                </figure>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <PostList
          fixedTags={tags}
          emptyLine={EMPTY[c.slug]}
          posts={posts.map((p) => ({
            href: p.href,
            title: p.title,
            date: formatDate(p.date),
            description: p.description,
            // Reading：书籍 / 论文 / 电影 / 音乐 显示在标题前，也用来筛选
            tags: p.kind ? [READING_KIND_TAG[p.kind], ...p.tags] : p.tags,
            readingTime: p.readingTime,
            featured: p.featured,
          }))}
        />
      )}

      <p className="life-page-back"><Link href="/life">← 返回 Life 首页</Link></p>
    </div>
  );
}

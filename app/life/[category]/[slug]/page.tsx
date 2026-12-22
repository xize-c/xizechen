import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import MessageBox from "@/components/life/MessageBox";
import ReadingProgress from "@/components/life/ReadingProgress";
import { TaggedTitle } from "@/components/life/PostList";
import { getCategory, tagInfo } from "@/lib/life/categories";
import { formatDate, getPost, getPosts } from "@/lib/life/content";

type Props = { params: Promise<{ category: string; slug: string }> };

export const dynamicParams = false;

// 直接列出所有「栏目 + 文章」的组合。
// 注意：栏目的 generateStaticParams 写在 [category]/page.tsx 里，不会往下传给这里，
// 所以这里不能依赖父级传来的 params（否则构建时一篇文章都不会生成，全部 404）。
export function generateStaticParams() {
  return getPosts().map((p) => ({ category: p.category, slug: p.slug }));
}

function load(category: string, slug: string) {
  const c = getCategory(category);
  const found = c ? getPost(c.slug, slug) : null;
  return c && found ? { c, ...found } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const data = load(category, slug);
  if (!data) return {};
  const { post } = data;
  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      ...(post.cover ? { images: [post.cover] } : {}),
    },
  };
}

export default async function LifeArticlePage({ params }: Props) {
  const { category, slug } = await params;
  const data = load(category, slug);
  if (!data) notFound();
  const { c, post, older, newer } = data;
  const extraImages = post.category === "photography" ? post.images.filter((src) => src !== post.cover) : [];

  return (
    <>
      <ReadingProgress />
      <article className="life-article">
        <nav className="life-crumbs" aria-label="位置">
          <Link href="/life">Life</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/life/${c.slug}`}>{c.en} · {c.zh}</Link>
        </nav>

        <header className="life-article-head">
          <h1><TaggedTitle title={post.title} tags={post.tags} /></h1>
          {post.description && <p className="life-article-desc">{post.description}</p>}
          <p className="life-article-meta">
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span>约 {post.readingTime} 分钟</span>
            {post.location && <span>{post.location}</span>}
          </p>
          {post.tags.map((t) => {
            const ti = tagInfo(t);
            return ti ? (
              <p key={t} className="life-tag-def">
                <span className="life-tag-def-name">{ti.name}<span aria-hidden="true"> — </span><span className="life-tag-def-en">{ti.en}</span></span>
                <span>{ti.desc}</span>
              </p>
            ) : null;
          })}
        </header>

        {post.cover && (
          <figure className="life-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.cover} alt={post.title} />
          </figure>
        )}

        <div className="life-prose" dangerouslySetInnerHTML={{ __html: post.html }} />

        {extraImages.map((src) => (
          <figure key={src} className="life-cover">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt="" loading="lazy" />
          </figure>
        ))}

        <MessageBox category={c.slug} slug={post.slug} title={post.title} />

        <footer className="life-article-foot">
          {(older || newer) && (
            <nav className="life-pn" aria-label="上一篇和下一篇">
              {older ? (
                <Link href={older.href} rel="prev">
                  <span className="life-pn-dir">← 上一篇</span>
                  <span className="life-pn-title">{older.title}</span>
                </Link>
              ) : <span />}
              {newer ? (
                <Link href={newer.href} rel="next" className="life-pn-next">
                  <span className="life-pn-dir">下一篇 →</span>
                  <span className="life-pn-title">{newer.title}</span>
                </Link>
              ) : <span />}
            </nav>
          )}
          <p className="life-article-back">
            <Link href={`/life/${c.slug}`}>← 返回{c.zh}</Link>
            <Link href="/life">Life 首页</Link>
          </p>
        </footer>
      </article>
    </>
  );
}

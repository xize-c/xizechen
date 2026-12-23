// Life 文章的共用部件：外框（面包屑、留言、上一篇下一篇）、标题区、正文。
// Essays、Journal、电影、音乐都用同一套正文排版；书籍、论文在外框里放自己的内容。

import Link from "next/link";
import type { ReactNode } from "react";
import MessageBox from "@/components/life/MessageBox";
import { TaggedTitle } from "@/components/life/PostList";
import { tagInfo, type LifeCategory } from "@/lib/life/categories";
import { formatDate, type LifePostMeta } from "@/lib/life/content";

export function Prose({ html }: { html: string }) {
  return <div className="life-prose" dangerouslySetInnerHTML={{ __html: html }} />;
}

export function Cover({ src, alt }: { src: string; alt: string }) {
  return (
    <figure className="life-cover">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" />
    </figure>
  );
}

/** Essays 的标题区：标签｜标题、简介、日期与阅读时间、标签释义 */
export function ArticleHeader({ post }: { post: LifePostMeta }) {
  return (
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
  );
}

type FrameProps = {
  category: LifeCategory;
  post: LifePostMeta;
  older?: LifePostMeta;
  newer?: LifePostMeta;
  /** 书籍、论文的双栏笔记需要更宽的版面 */
  wide?: boolean;
  /** 面包屑里栏目之后再加一级，例如 Reading 的「书籍」 */
  trail?: { href: string; label: string };
  /** 文末「返回」指向哪里，默认是栏目页 */
  back?: { href: string; label: string };
  children: ReactNode;
};

export function ArticleFrame({ category: c, post, older, newer, wide, trail, back, children }: FrameProps) {
  return (
    <article className={`life-article${wide ? " is-wide" : ""}`}>
      <nav className="life-crumbs" aria-label="位置">
        <Link href="/life">Life</Link>
        <span aria-hidden="true">/</span>
        <Link href={`/life/${c.slug}`}>{c.en} · {c.zh}</Link>
        {trail && (
          <>
            <span aria-hidden="true">/</span>
            <Link href={trail.href}>{trail.label}</Link>
          </>
        )}
      </nav>

      {children}

      <div className="life-narrow">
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
            <Link href={back?.href ?? `/life/${c.slug}`}>← {back?.label ?? `返回${c.zh}`}</Link>
            <Link href="/life">Life 首页</Link>
          </p>
        </footer>
      </div>
    </article>
  );
}

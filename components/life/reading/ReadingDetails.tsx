// Reading 栏目的三种详情页：书籍、论文（双栏笔记），电影和音乐（文章）。
// 空字段一律不渲染。

import Link from "next/link";
import type { ReactNode } from "react";
import { Prose } from "@/components/life/article/Article";
import LifeEmpty from "@/components/life/LifeEmpty";
import ReadingNotes from "@/components/life/reading/ReadingNotes";
import { formatDate, type LifePost, type LifePostMeta } from "@/lib/life/content";
import type { BookDetail as Book, MediaDetail as Media, PaperDetail as Paper } from "@/lib/life/reading";

function Meta({ items }: { items: [string, ReactNode | undefined][] }) {
  const shown = items.filter(([, v]) => v);
  if (shown.length === 0) return null;
  return (
    <dl className="life-rd-meta">
      {shown.map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

function Poster({ src, alt, shape }: { src?: string; alt: string; shape: "book" | "film" | "music" }) {
  if (!src) return null;
  return (
    <figure className={`life-rd-cover is-${shape}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} />
    </figure>
  );
}

const STATUS: Record<string, string> = {
  reading: "在读",
  finished: "读完",
  read: "读完",
  done: "读完",
  "to-read": "想读",
  want: "想读",
  paused: "暂停",
};
const date = (d?: string) => (d ? formatDate(d) : undefined);

// 类型后面的小标记：最爱、示例
const Marks = ({ post }: { post: LifePostMeta }) => (
  <>
    {post.favorite && <em className="life-sample life-fav">最爱</em>}
    {post.sample && <em className="life-sample">示例</em>}
  </>
);

// ---------------------------------------------------------------- 书籍

export function BookPage({ post, detail: d, related }: { post: LifePost; detail: Book; related: LifePostMeta[] }) {
  return (
    <>
      <header className={`life-rd-head${post.cover ? " has-cover" : ""}`}>
        <Poster src={post.cover} alt={post.title} shape="book" />
        <div className="life-rd-info">
          <p className="life-rd-kind">Book · 书籍<Marks post={post} /></p>
          <h1 className="life-rd-title">{post.title}</h1>
          {d.author && <p className="life-rd-by">{d.author}</p>}
          <Meta
            items={[
              ["出版", d.year],
              ["状态", d.status && (STATUS[d.status.toLowerCase()] ?? d.status)],
              ["开始", date(d.started)],
              ["读完", date(d.finished)],
            ]}
          />
          {post.description && <p className="life-rd-desc">{post.description}</p>}
        </div>
      </header>

      {d.intro && <div className="life-narrow"><Prose html={d.intro} /></div>}

      <ReadingNotes
        heading={["Reading Notes", "阅读笔记"]}
        left={["Original Text", "原文"]}
        right={["My Reflection", "我的思考"]}
        groups={d.chapters}
      />

      {d.after && (
        <section className="life-rd-after life-narrow" aria-labelledby="life-rd-after-title">
          <p className="life-kicker">After Reading · 读后感</p>
          <header className="life-article-head">
            <h2 id="life-rd-after-title" className="life-rd-after-title">{d.after.title}</h2>
            {d.after.description && <p className="life-article-desc">{d.after.description}</p>}
            {d.after.date && (
              <p className="life-article-meta">
                <time dateTime={d.after.date}>{formatDate(d.after.date)}</time>
                <span>《{post.title}》读后</span>
              </p>
            )}
          </header>
          <Prose html={d.after.html} />
          {related.length > 0 && (
            <aside className="life-rd-related" aria-label="相关文章">
              <p className="life-kicker">Related · 相关文章</p>
              <ul>
                {related.map((r) => (
                  <li key={r.href}>
                    <Link href={r.href}>
                      <span>{r.title}</span>
                      <span className="life-rd-related-date">{formatDate(r.date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </section>
      )}

      {!d.intro && d.chapters.length === 0 && !d.after && (
        <div className="life-narrow">
          <LifeEmpty line="还没有写下笔记。" />
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------- 论文

export function PaperPage({ post, detail: d }: { post: LifePost; detail: Paper }) {
  const hasQA = d.questions.length > 0 || !!d.critical;
  return (
    <>
      <header className="life-rd-head is-paper">
        <div className="life-rd-info">
          <p className="life-rd-kind">Paper · 论文<Marks post={post} /></p>
          <h1 className="life-rd-title is-paper">{post.title}</h1>
          {d.authors.length > 0 && <p className="life-rd-by">{d.authors.join(", ")}</p>}
          <Meta
            items={[
              ["年份", d.year],
              ["发表于", d.venue],
              ["DOI", d.doi && <a href={`https://doi.org/${d.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//, "")}`}>{d.doi}</a>],
              ["原文", d.url && <a href={d.url}>{d.url.replace(/^https?:\/\//, "").replace(/\/$/, "")} ↗</a>],
            ]}
          />
          {d.topics.length > 0 && (
            <ul className="life-rd-topics" aria-label="研究标签">
              {d.topics.map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}
          {post.description && <p className="life-rd-desc">{post.description}</p>}
        </div>
      </header>

      {d.intro && <div className="life-narrow"><Prose html={d.intro} /></div>}

      <ReadingNotes
        heading={["Paper Notes", "精读"]}
        left={["Original Paper", "原文"]}
        right={["My Understanding", "我的理解"]}
        groups={d.sections}
      />

      {hasQA && (
        <section className="life-rd-qa life-narrow" aria-labelledby="life-rd-qa-title">
          <h2 id="life-rd-qa-title" className="life-kicker">Research Questions · 研究问题</h2>
          {d.questions.length > 0 && (
            <dl>
              {d.questions.map((q) => (
                <div key={q.question}>
                  <dt>{q.question}</dt>
                  {q.answer && <dd dangerouslySetInnerHTML={{ __html: q.answer }} />}
                </div>
              ))}
            </dl>
          )}
          {d.critical && (
            <>
              <h3 className="life-rd-sub">Critical Notes · 批注</h3>
              <Prose html={d.critical} />
            </>
          )}
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------- 电影、音乐

export function MediaPage({ post, detail: d }: { post: LifePost; detail: Media }) {
  const film = d.kind === "film";
  return (
    <div className="life-narrow">
      <header className={`life-rd-head is-media${post.cover ? " has-cover" : ""}`}>
        <Poster src={post.cover} alt={post.title} shape={d.kind} />
        <div className="life-rd-info">
          <p className="life-rd-kind">{film ? "Film · 电影" : "Music · 音乐"}<Marks post={post} /></p>
          <h1 className="life-rd-title">{post.title}</h1>
          {d.creator && <p className="life-rd-by">{film ? "导演 " : ""}{d.creator}</p>}
          <Meta
            items={[
              [film ? "上映" : "发行", d.year],
              [film ? "观看" : "收听", date(d.experienced)],
            ]}
          />
          {post.description && <p className="life-rd-desc">{post.description}</p>}
        </div>
      </header>
      {post.html.trim() ? <Prose html={post.html} /> : <LifeEmpty line="还没有写下文字。" />}
    </div>
  );
}

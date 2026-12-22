import Link from "next/link";
import Imagery from "@/components/life/Imagery";
import { PostRow } from "@/components/life/PostList";
import LifeEmpty from "@/components/life/LifeEmpty";
import { LIFE_CATEGORIES, LIFE_TRAVEL, getCategory } from "@/lib/life/categories";
import { formatDate, getPosts, getRecentWriting } from "@/lib/life/content";

export default function LifeHome() {
  const recent = getRecentWriting(4);
  const counts = new Map(LIFE_CATEGORIES.map((c) => [c.slug, getPosts(c.slug).length]));

  return (
    <>
      <section className="life-hero" aria-labelledby="life-title">
        <div className="life-sky" aria-hidden="true" />
        <Imagery mode="cycle" />
        <div className="life-hero-inner">
          <p className="life-label life-rise" style={{ "--i": 0 } as React.CSSProperties}>
            A Personal Journal
          </p>
          <h1 id="life-title" className="life-title life-rise" style={{ "--i": 1 } as React.CSSProperties}>
            Somewhere Between.
          </h1>
          <p className="life-subtitle life-rise" style={{ "--i": 2 } as React.CSSProperties}>
            <span>在已知与未知之间，</span>
            <span>在理想与现实之间，</span>
            <span>在成为自己与理解世界之间。</span>
          </p>
          <p className="life-lede life-rise" style={{ "--i": 3 } as React.CSSProperties}>
            这里记录思考、生活、影像与阅读。
          </p>
        </div>
      </section>

      <section id="life-contents" className="life-section" aria-labelledby="life-contents-title">
        <h2 id="life-contents-title" className="life-kicker">Contents · 目录</h2>
        <ol className="life-index">
          {LIFE_CATEGORIES.map((c) => {
            const n = counts.get(c.slug) ?? 0;
            return (
              <li key={c.slug}>
                <Link href={`/life/${c.slug}`}>
                  <span className="life-index-no">{c.no}</span>
                  <span className="life-index-name">
                    <span className="life-index-en">{c.en}</span>
                    <span className="life-index-zh">{c.zh}</span>
                  </span>
                  <span className="life-index-desc">{c.desc}</span>
                  <span className="life-index-count">{n > 0 ? `${n} 篇` : "—"}</span>
                  <span className="life-index-arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            );
          })}
          <li>
            <Link href={`/life/${LIFE_TRAVEL.slug}`}>
              <span className="life-index-no">{LIFE_TRAVEL.no}</span>
              <span className="life-index-name">
                <span className="life-index-en">{LIFE_TRAVEL.en}</span>
                <span className="life-index-zh">{LIFE_TRAVEL.zh}</span>
              </span>
              <span className="life-index-desc">{LIFE_TRAVEL.desc}</span>
              <span className="life-index-count">地图</span>
              <span className="life-index-arrow" aria-hidden="true">→</span>
            </Link>
          </li>
        </ol>
      </section>

      <section className="life-section" aria-labelledby="life-recent-title">
        <h2 id="life-recent-title" className="life-kicker">Recent Writing · 最近的文字</h2>
        {recent.length > 0 ? (
          <ol className="life-posts">
            {recent.map((p) => (
              <PostRow
                key={p.href}
                category={getCategory(p.category)?.zh}
                post={{ ...p, date: formatDate(p.date) }}
              />
            ))}
          </ol>
        ) : (
          <LifeEmpty line="文字还在路上。第一篇写好之后，会出现在这里。" />
        )}
      </section>
    </>
  );
}

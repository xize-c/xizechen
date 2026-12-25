import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import ReadingProgress from "@/components/life/ReadingProgress";
import ReadingSpace from "@/components/life/reading/ReadingSpace";
import { ArticleFrame, ArticleHeader, Cover, Prose } from "@/components/life/article/Article";
import { BookPage, MediaPage, PaperPage } from "@/components/life/reading/ReadingDetails";
import { getCategory, readingRoom, READING_ROOMS, type ReadingRoom } from "@/lib/life/categories";
import { getPost, getPosts, type LifePost, type LifePostMeta } from "@/lib/life/content";

type Props = { params: Promise<{ category: string; slug: string }> };

export const dynamicParams = false;

// 直接列出所有「栏目 + 文章」的组合。
// 注意：栏目的 generateStaticParams 写在 [category]/page.tsx 里，不会往下传给这里，
// 所以这里不能依赖父级传来的 params（否则构建时一篇文章都不会生成，全部 404）。
// Reading 的四个子页面（书架、文件柜、胶片、唱片架）也走这个路由：/life/reading/books 等
const ROOM_SLUGS = new Set(READING_ROOMS.map((r) => r.slug));
const roomAt = (category: string, slug: string) =>
  category === "reading" && ROOM_SLUGS.has(slug) ? readingRoom(slug) : undefined;

export function generateStaticParams() {
  return [
    ...getPosts()
      .filter((p) => !roomAt(p.category, p.slug))
      .map((p) => ({ category: p.category, slug: p.slug })),
    ...READING_ROOMS.map((r) => ({ category: "reading", slug: r.slug })),
  ];
}

function load(category: string, slug: string) {
  const c = getCategory(category);
  const found = c ? getPost(c.slug, slug) : null;
  return c && found ? { c, ...found } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, slug } = await params;
  const room = roomAt(category, slug);
  if (room) return { title: `${room.space} · ${room.en}`, description: room.desc };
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

// 读后感里 related 写的文章：可以写 "/life/essays/xxx"、"essays/xxx" 或只写 "xxx"
function findRelated(refs: string[]): LifePostMeta[] {
  const all = getPosts();
  return refs
    .map((r) => {
      const key = r.trim().replace(/^\/?life\//, "").replace(/^\//, "");
      return all.find((p) => `${p.category}/${p.slug}` === key || p.slug === key);
    })
    .filter((p): p is LifePostMeta => !!p);
}

// Essays、Journal、Photography 和没有写 type 的 Reading 文章
function EssayArticle({ post }: { post: LifePost }) {
  const extraImages = post.category === "photography" ? post.images.filter((src) => src !== post.cover) : [];
  return (
    <>
      <ArticleHeader post={post} />
      {post.cover && <Cover src={post.cover} alt={post.title} />}
      <Prose html={post.html} />
      {extraImages.map((src) => <Cover key={src} src={src} alt="" />)}
    </>
  );
}

const EMPTY_ROOM: Record<string, string> = {
  book: "书架还空着。",
  paper: "抽屉里还没有论文。",
  film: "胶片还是空白的。",
  music: "唱片架还空着。",
};

// 书架 / 文件柜 / 胶片 / 唱片架
function RoomPage({ room }: { room: ReadingRoom }) {
  const items = getPosts("reading")
    .filter((p) => p.kind === room.kind)
    .map((p) => ({ href: p.href, title: p.title, sample: p.sample, favorite: p.favorite }));
  return (
    <div className="life-page life-room-page">
      <nav className="life-crumbs" aria-label="位置">
        <Link href="/life">Life</Link>
        <span aria-hidden="true">/</span>
        <Link href="/life/reading">Reading · 阅读</Link>
      </nav>
      <header className="life-page-head">
        <p className="life-label">{room.zh} — {room.en}</p>
        <h1 className="life-page-title">{room.space}</h1>
        <p className="life-page-desc">{room.desc}</p>
      </header>
      <ReadingSpace kind={room.kind} items={items} empty={EMPTY_ROOM[room.kind]} />
      <p className="life-page-back"><Link href="/life/reading">← 返回阅读</Link></p>
    </div>
  );
}

export default async function LifeArticlePage({ params }: Props) {
  const { category, slug } = await params;
  const room = roomAt(category, slug);
  if (room) return <RoomPage room={room} />;
  const data = load(category, slug);
  if (!data) notFound();
  const { c, post } = data;
  let { older, newer } = data;
  const d = post.detail;

  // Reading 的作品：面包屑多一级「书籍」等，上一篇 / 下一篇只在同一类里找
  const home = post.kind ? readingRoom(post.kind) : undefined;
  if (home) {
    const same = getPosts("reading").filter((p) => p.kind === post.kind);
    const i = same.findIndex((p) => p.slug === post.slug);
    older = same[i + 1];
    newer = same[i - 1];
  }

  return (
    <>
      <ReadingProgress />
      <ArticleFrame
        category={c}
        post={post}
        older={older}
        newer={newer}
        wide={d?.kind === "book" || d?.kind === "paper"}
        trail={home && { href: `/life/reading/${home.slug}`, label: home.zh }}
        back={home && { href: `/life/reading/${home.slug}`, label: `回到${home.space}` }}
      >
        {d?.kind === "book" ? (
          <BookPage post={post} detail={d} related={findRelated(d.after?.related ?? [])} />
        ) : d?.kind === "paper" ? (
          <PaperPage post={post} detail={d} />
        ) : d ? (
          <MediaPage post={post} detail={d} />
        ) : (
          <EssayArticle post={post} />
        )}
      </ArticleFrame>
    </>
  );
}

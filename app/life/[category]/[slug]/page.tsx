import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ReadingProgress from "@/components/life/ReadingProgress";
import { ArticleFrame, ArticleHeader, Cover, Prose } from "@/components/life/article/Article";
import { BookPage, MediaPage, PaperPage } from "@/components/life/reading/ReadingDetails";
import { getCategory } from "@/lib/life/categories";
import { getPost, getPosts, type LifePost, type LifePostMeta } from "@/lib/life/content";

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

export default async function LifeArticlePage({ params }: Props) {
  const { category, slug } = await params;
  const data = load(category, slug);
  if (!data) notFound();
  const { c, post, older, newer } = data;
  const d = post.detail;

  return (
    <>
      <ReadingProgress />
      <ArticleFrame category={c} post={post} older={older} newer={newer} wide={d?.kind === "book" || d?.kind === "paper"}>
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

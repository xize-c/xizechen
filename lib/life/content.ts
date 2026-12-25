// Life 文章读取：content/life/<栏目>/<slug>.md（只在服务端 / 构建时运行）
import fs from "node:fs";
import path from "node:path";
import { LIFE_CATEGORIES, categoryFromLabel, type LifeCategorySlug } from "./categories";
import { readingMinutes, renderMarkdown } from "./markdown";
import { parseReading, readingKindOf, thoughtOf, type ReadingDetail, type ReadingKind } from "./reading";

export type LifePostMeta = {
  slug: string;
  category: LifeCategorySlug;
  href: string;
  title: string;
  date: string;          // YYYY-MM-DD
  description?: string;
  tags: string[];
  featured: boolean;
  cover?: string;        // 封面图，如 "/images/life/xxx.jpg"
  images: string[];      // 摄影栏目可以列多张
  location?: string;
  readingTime: number;   // 分钟
  kind?: ReadingKind;    // Reading 栏目：book / paper / film / music
  keywords?: string[];   // Reading 栏目：关键词（keywords，加上 tags）
  thought?: string;      // Reading 栏目：一小段我的想法，星图里用
  favorite?: boolean;    // 最爱（frontmatter 写 favorite: true）：Reading 里标「最爱」，在书架、胶片等空间里用暖色画出来
  sample?: boolean;      // 示例（frontmatter 写 sample: true）：页面上标「示例」，不进 Life 首页的「最近的文字」
};

export type LifePost = LifePostMeta & { html: string; detail?: ReadingDetail };

const ROOT = path.join(process.cwd(), "content", "life");

type Front = Record<string, string | string[] | boolean>;

// 只解析文章需要的 YAML 子集：key: value、"带引号"、true/false、[a, b]、以及 "- " 列表
function parseFrontmatter(raw: string): { data: Front; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw);
  if (!m) return { data: {}, body: raw };
  const data: Front = {};
  let listKey: string | null = null;
  const unquote = (v: string) => v.trim().replace(/^(["'])([\s\S]*)\1$/, "$2");

  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    const item = /^\s+-\s+(.*)$/.exec(line) ?? /^-\s+(.*)$/.exec(line);
    if (item && listKey) {
      (data[listKey] as string[]).push(unquote(item[1]));
      continue;
    }
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!kv) continue;
    const [, key, value] = kv;
    listKey = null;
    if (value === "") {
      data[key] = [];
      listKey = key;
    } else if (/^\[.*\]$/.test(value.trim())) {
      data[key] = value.trim().slice(1, -1).split(",").map(unquote).filter(Boolean);
    } else if (value.trim() === "true" || value.trim() === "false") {
      data[key] = value.trim() === "true";
    } else {
      data[key] = unquote(value);
    }
  }
  return { data, body: m[2] };
}

const str = (v: Front[string] | undefined) => (typeof v === "string" ? v : undefined);
const list = (v: Front[string] | undefined) => (Array.isArray(v) ? v : typeof v === "string" && v ? [v] : []);

function readPost(category: LifeCategorySlug, file: string): LifePost | null {
  const raw = fs.readFileSync(path.join(ROOT, category, file), "utf8");
  const { data, body } = parseFrontmatter(raw);

  // 草稿、私密不发布；以 _ 开头的文件（如模板）会被跳过
  const status = (str(data.status) ?? "published").toLowerCase();
  if (status !== "published") return null;

  const title = str(data.title);
  const date = str(data.date);
  if (!title || !date) return null;

  const slug = file.replace(/\.md$/, "");
  const cat = categoryFromLabel(str(data.category)) ?? category;
  const images = list(data.images);
  // Reading 栏目按 type 区分书籍、论文、电影、音乐，各自有不同的详情页
  const kind = cat === "reading" ? readingKindOf(data) : undefined;
  const reading = kind ? parseReading(kind, data, body) : undefined;
  return {
    slug,
    category: cat,
    href: `/life/${cat}/${slug}`,
    title,
    date,
    description: str(data.description),
    tags: list(data.tags),
    featured: data.featured === true,
    cover: str(data.cover) ?? images[0],
    images,
    location: str(data.location),
    readingTime: readingMinutes(body),
    kind,
    keywords: kind ? [...new Set([...list(data.keywords), ...list(data.tags)])] : undefined,
    thought: reading ? thoughtOf(reading.detail, reading.html) : undefined,
    favorite: data.favorite === true || undefined,
    sample: data.sample === true || undefined,
    html: reading ? reading.html : renderMarkdown(body),
    detail: reading?.detail,
  };
}

let cache: LifePost[] | null = null;

function loadAll(): LifePost[] {
  if (cache && process.env.NODE_ENV === "production") return cache;
  const posts: LifePost[] = [];
  for (const { slug: category } of LIFE_CATEGORIES) {
    const dir = path.join(ROOT, category);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (!file.endsWith(".md") || file.startsWith("_") || file.startsWith(".")) continue;
      const post = readPost(category, file);
      if (post) posts.push(post);
    }
  }
  posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));
  cache = posts;
  return posts;
}

function meta(p: LifePost): LifePostMeta {
  const m: Partial<LifePost> = { ...p };
  delete m.html;
  delete m.detail;
  return m as LifePostMeta;
}

export function getPosts(category?: LifeCategorySlug): LifePostMeta[] {
  const all = loadAll();
  return (category ? all.filter((p) => p.category === category) : all).map(meta);
}

// 首页「最近的文字」：按时间倒序，不含摄影、示例，以及还没写内容的 Reading 条目（只登记了书名的书）
export function getRecentWriting(limit = 4): LifePostMeta[] {
  return getPosts()
    .filter((p) => p.category !== "photography" && !p.sample && !(p.category === "reading" && !p.thought))
    .slice(0, limit);
}

export function getPost(category: LifeCategorySlug, slug: string) {
  const inCat = loadAll().filter((p) => p.category === category);
  const i = inCat.findIndex((p) => p.slug === slug);
  if (i < 0) return null;
  // 列表按时间倒序：前一篇是更早的，后一篇是更新的
  return {
    post: inCat[i],
    older: inCat[i + 1] ? meta(inCat[i + 1]) : undefined,
    newer: inCat[i - 1] ? meta(inCat[i - 1]) : undefined,
  };
}

export function formatDate(date: string) {
  const [y, m, d] = date.split("-");
  return d ? `${y}.${m}.${d}` : m ? `${y}.${m}` : y;
}

// Life 板块的栏目定义（不依赖 fs，客户端和服务端都能用）

export const LIFE_CATEGORIES = [
  {
    slug: "essays",
    no: "01",
    en: "Essays",
    zh: "思想与随笔",
    desc: "思考、哲学、教育、关系与社会，以及那些值得慢慢想清楚的问题。",
  },
  {
    slug: "journal",
    no: "02",
    en: "Journal",
    zh: "生活记录",
    desc: "大学生活、日常、旅行与重要的时刻，记录成长的痕迹。",
  },
  {
    slug: "photography",
    no: "03",
    en: "Photography",
    zh: "摄影",
    desc: "影像日记：风景、人像，以及路上看见的光。",
  },
  {
    slug: "reading",
    no: "04",
    en: "Reading",
    zh: "阅读",
    desc: "书、读书笔记与评论，和值得留下来的想法。",
  },
] as const;

export type LifeCategorySlug = (typeof LIFE_CATEGORIES)[number]["slug"];
export type LifeCategory = (typeof LIFE_CATEGORIES)[number];

export function getCategory(slug: string): LifeCategory | undefined {
  return LIFE_CATEGORIES.find((c) => c.slug === slug);
}

// 允许 frontmatter 里写 "Essays" / "essays" / "思想与随笔"
export function categoryFromLabel(label: string | undefined): LifeCategorySlug | undefined {
  if (!label) return undefined;
  const v = label.trim().toLowerCase();
  return LIFE_CATEGORIES.find((c) => c.slug === v || c.en.toLowerCase() === v || c.zh === label.trim())?.slug;
}

// 文章标签的释义（栏目页的标签目录和文章页都会用到）
export type LifeTag = { name: string; en: string; desc: string };

// Essays 的四个标签
export const LIFE_TAGS: readonly LifeTag[] = [
  { name: "原则", en: "Principles", desc: "我认为什么是对的？我应该如何行动？什么是不能逾越的底线？" },
  { name: "观察", en: "Observations", desc: "我看到了什么？社会如何运作？人与人之间有哪些值得注意的现象？" },
  { name: "思考", en: "Reflections", desc: "我如何理解这些事情？它们改变了我什么认识？我如何重新认识自己？" },
  { name: "暴论", en: "Hot Takes", desc: "暂时不追求严谨，记录那些有争议、甚至可能错误的判断。" },
];

// Journal 的四个标签
export const JOURNAL_TAGS: readonly LifeTag[] = [
  { name: "旅行", en: "Travel", desc: "记录去过的地方，以及旅行带来的感悟。" },
  { name: "箴言", en: "Fragments", desc: "收集看到的、有意义的句子。" },
  { name: "短思", en: "Thoughts", desc: "一时的思考、感受、灵光一现。" },
  { name: "生活", en: "Daily Life", desc: "记录日常生活里值得留下的东西。" },
];

// Reading 的四个房间：每种内容有自己的子页面（书架、文件柜、胶片、唱片架）
export type ReadingRoom = {
  kind: "book" | "paper" | "film" | "music";
  slug: string;
  zh: string;
  en: string;
  space: string;
  spaceEn: string;
  unit: string;
  desc: string;
};
export const READING_ROOMS: readonly ReadingRoom[] = [
  { kind: "book", slug: "books", zh: "书籍", en: "Books", space: "书架", spaceEn: "The Shelf", unit: "本", desc: "原文摘录与对应的思考，以及读完之后的读后感。" },
  { kind: "paper", slug: "papers", zh: "论文", en: "Papers", space: "文件柜", spaceEn: "The Archive", unit: "篇", desc: "论文原文与我的理解，以及留下来的问题。" },
  { kind: "film", slug: "films", zh: "电影", en: "Films", space: "胶片", spaceEn: "The Reel", unit: "部", desc: "看完之后写下的文字。" },
  { kind: "music", slug: "music", zh: "音乐", en: "Music", space: "唱片架", spaceEn: "The Records", unit: "张", desc: "听的时候想到的事。" },
];
export function readingRoom(slugOrKind: string): ReadingRoom | undefined {
  return READING_ROOMS.find((r) => r.slug === slugOrKind || r.kind === slugOrKind);
}
export const READING_KIND_TAG: Record<"book" | "paper" | "film" | "music", string> = {
  book: "书籍",
  paper: "论文",
  film: "电影",
  music: "音乐",
};

// 哪些栏目有固定的标签目录
export const CATEGORY_TAGS: Partial<Record<LifeCategorySlug, readonly LifeTag[]>> = {
  essays: LIFE_TAGS,
  journal: JOURNAL_TAGS,
};

export function tagInfo(name: string): LifeTag | undefined {
  return [...LIFE_TAGS, ...JOURNAL_TAGS].find((t) => t.name === name);
}

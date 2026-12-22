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

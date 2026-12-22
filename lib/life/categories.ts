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

// 旅行不是文章栏目，是一张地图（/life/travel），单独定义
export const LIFE_TRAVEL = {
  slug: "travel",
  no: "05",
  en: "Travel",
  zh: "旅行",
  desc: "一张记录我与这个世界产生过多少联系的地图。",
} as const;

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

// 文章标签的释义（Essays 栏目页的筛选栏和文章页都会用到）
export type LifeTag = { name: string; en: string; desc: string };
export const LIFE_TAGS: readonly LifeTag[] = [
  { name: "原则", en: "Principles", desc: "我认为什么是对的？我应该如何行动？什么是不能逾越的底线？" },
  { name: "观察", en: "Observations", desc: "我看到了什么？社会如何运作？人与人之间有哪些值得注意的现象？" },
  { name: "思考", en: "Reflections", desc: "我如何理解这些事情？它们改变了我什么认识？我如何重新认识自己？" },
  { name: "暴论", en: "Hot Takes", desc: "暂时不追求严谨，记录那些有争议、甚至可能错误的判断。" },
];

export function tagInfo(name: string): LifeTag | undefined {
  return LIFE_TAGS.find((t) => t.name === name);
}

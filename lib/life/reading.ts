// Reading 栏目的四种内容：书籍、论文、电影、音乐（只在服务端 / 构建时运行）。
//
// 书籍、论文的正文按一级标题（# ）分成几个区域，其余照常写 Markdown：
//
//   # 阅读笔记            ← 书籍的「摘录 + 思考」；论文写 # 精读 也可以
//   ## 第一章 · 标题      ← 章节（论文就是 Abstract、Method……这样的原文章节）
//   > 原文摘录            ← 一段引用 = 一条摘录
//   > —— p. 23            ← 引用的最后一行以破折号开头，就是页码 / 位置
//   紧跟着的段落           ← 对应这条摘录的思考；可以不写
//
//   # 读后感              ← 书籍：完整的读后感，排版和 Essays 一样
//   # 研究问题            ← 论文：## 每个问题 + 下面的回答
//   # 批注                ← 论文：其余的批注、评价
//
// 电影和音乐不分区域，整篇就是一篇文章。

import { renderMarkdown } from "./markdown";

export type ReadingKind = "book" | "paper" | "film" | "music";
export const READING_KINDS: readonly ReadingKind[] = ["book", "paper", "film", "music"];

/** 一组「原文 + 我的想法」；html 已经渲染好 */
export type NotePair = { original: string; location?: string; mine?: string };
/** 一个章节 / 论文的一个部分 */
export type NoteGroup = { id: string; title?: string; intro?: string; notes: NotePair[] };
export type QA = { question: string; answer: string };

export type BookDetail = {
  kind: "book";
  author?: string;
  year?: string;
  status?: string;
  started?: string;
  finished?: string;
  intro?: string;
  chapters: NoteGroup[];
  after?: { title: string; date?: string; description?: string; html: string; related: string[] };
};

export type PaperDetail = {
  kind: "paper";
  authors: string[];
  year?: string;
  venue?: string;
  doi?: string;
  url?: string;
  topics: string[];
  intro?: string;
  sections: NoteGroup[];
  questions: QA[];
  critical?: string;
};

export type MediaDetail = {
  kind: "film" | "music";
  creator?: string; // 导演 / 艺术家
  year?: string;
  experienced?: string; // 观看 / 收听日期
};

export type ReadingDetail = BookDetail | PaperDetail | MediaDetail;

type Front = Record<string, string | string[] | boolean>;
const str = (v: Front[string] | undefined) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const list = (v: Front[string] | undefined) =>
  Array.isArray(v) ? v.filter(Boolean) : typeof v === "string" && v.trim() ? v.split(/[,，、]/).map((s) => s.trim()).filter(Boolean) : [];

const REGION_ALIASES: [string, string[]][] = [
  ["notes", ["阅读笔记", "读书笔记", "摘录", "笔记", "精读", "原文与理解", "reading notes", "paper notes", "notes"]],
  ["after", ["读后感", "after reading"]],
  ["questions", ["研究问题", "research questions"]],
  ["critical", ["批注", "评价", "critical notes"]],
];

function regionOf(heading: string): string | null {
  const h = heading.trim().toLowerCase();
  for (const [key, names] of REGION_ALIASES) if (names.some((n) => h.startsWith(n))) return key;
  return null;
}

/** 按一级标题切成区域；不认识的一级标题当作普通的小标题留在当前区域里 */
function splitRegions(body: string) {
  const out: Record<string, string[]> = { intro: [] };
  let cur = "intro";
  let fenced = false;
  for (const line of body.replace(/\r\n?/g, "\n").split("\n")) {
    if (/^```/.test(line)) fenced = !fenced;
    const h1 = !fenced && /^#\s+(.+?)\s*#*\s*$/.exec(line);
    if (h1) {
      const key = regionOf(h1[1]);
      if (key) {
        cur = key;
        out[cur] ??= [];
        continue;
      }
      (out[cur] ??= []).push(`## ${h1[1]}`);
      continue;
    }
    (out[cur] ??= []).push(line);
  }
  const text = (k: string) => (out[k] ?? []).join("\n").trim();
  return { intro: text("intro"), notes: text("notes"), after: text("after"), questions: text("questions"), critical: text("critical") };
}

const html = (md: string) => (md.trim() ? renderMarkdown(md) : undefined);

/** 摘录与想法：一段引用开始一条新的摘录，后面的段落都算这条摘录的想法 */
export function parseNotes(md: string, prefix: string): NoteGroup[] {
  const groups: NoteGroup[] = [];
  let group: { title?: string; intro: string[]; notes: { quote: string[]; mine: string[] }[] } | null = null;
  let inQuote = false;
  let fenced = false;

  const finishGroup = () => {
    if (!group) return;
    const notes: NotePair[] = group.notes
      .map(({ quote, mine }): NotePair | null => {
        const lines = [...quote];
        while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
        let location: string | undefined;
        const loc = lines.length ? /^\s*(?:——|—|--|–)\s*(.+)$/.exec(lines[lines.length - 1]) : null;
        if (loc) {
          location = loc[1].trim();
          lines.pop();
        }
        const original = html(lines.join("\n"));
        return original ? { original, location, mine: html(mine.join("\n")) } : null;
      })
      .filter((n): n is NotePair => n !== null);
    const intro = html(group.intro.join("\n"));
    if (group.title || intro || notes.length) {
      groups.push({ id: `${prefix}-${groups.length + 1}`, title: group.title, intro, notes });
    }
    group = null;
  };

  for (const line of md.split("\n")) {
    if (/^```/.test(line)) fenced = !fenced;
    const h2 = !fenced && /^#{2,3}\s+(.+?)\s*#*\s*$/.exec(line);
    if (h2) {
      finishGroup();
      group = { title: h2[1], intro: [], notes: [] };
      inQuote = false;
      continue;
    }
    group ??= { intro: [], notes: [] };
    const q = !fenced && /^>\s?(.*)$/.exec(line);
    if (q) {
      const last = group.notes[group.notes.length - 1];
      // 紧接着上一段引用（中间没有空行或想法）就是同一条摘录，否则开始新的一条
      if (inQuote && last) last.quote.push(q[1]);
      else group.notes.push({ quote: [q[1]], mine: [] });
      inQuote = true;
      continue;
    }
    inQuote = false;
    const last = group.notes[group.notes.length - 1];
    if (last) last.mine.push(line);
    else group.intro.push(line);
  }
  finishGroup();
  return groups;
}

function parseQA(md: string): { questions: QA[]; rest: string } {
  const questions: QA[] = [];
  const rest: string[] = [];
  let cur: { q: string; a: string[] } | null = null;
  for (const line of md.split("\n")) {
    const h = /^#{2,3}\s+(.+?)\s*#*\s*$/.exec(line);
    if (h) {
      if (cur) questions.push({ question: cur.q, answer: html(cur.a.join("\n")) ?? "" });
      cur = { q: h[1], a: [] };
    } else if (cur) cur.a.push(line);
    else rest.push(line);
  }
  if (cur) questions.push({ question: cur.q, answer: html(cur.a.join("\n")) ?? "" });
  return { questions, rest: rest.join("\n") };
}

/** 一小段「我的想法」，用在关键词星图里：书籍取第一条思考，论文取第一条理解，电影音乐取正文开头 */
export function thoughtOf(detail: ReadingDetail, html: string): string | undefined {
  let src: string | undefined;
  if (detail.kind === "book") {
    src = detail.chapters.flatMap((g) => g.notes).find((n) => n.mine)?.mine ?? detail.after?.html;
  } else if (detail.kind === "paper") {
    src =
      detail.sections.flatMap((g) => g.notes).find((n) => n.mine)?.mine ??
      detail.questions.find((q) => q.answer)?.answer ??
      detail.critical;
  } else {
    src = html;
  }
  // 只取第一段，避免把小标题、列表也拼进来
  const first = /<p>([\s\S]*?)<\/p>/.exec(src ?? "")?.[1] ?? src ?? "";
  const text = first
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
  if (!text) return undefined;
  return text.length > 96 ? `${text.slice(0, 96)}…` : text;
}

export function readingKindOf(data: Front): ReadingKind | undefined {
  const t = str(data.type)?.toLowerCase();
  if (!t) return undefined;
  const map: Record<string, ReadingKind> = {
    book: "book", books: "book", 书: "book", 书籍: "book",
    paper: "paper", papers: "paper", 论文: "paper",
    film: "film", films: "film", movie: "film", 电影: "film",
    music: "music", album: "music", song: "music", 音乐: "music",
  };
  return map[t];
}

export function parseReading(kind: ReadingKind, data: Front, body: string): { detail: ReadingDetail; html: string } {
  if (kind === "film" || kind === "music") {
    return {
      detail: {
        kind,
        creator: str(kind === "film" ? data.director : data.artist),
        year: str(data.year),
        experienced: str(kind === "film" ? data.watched : data.listened),
      },
      html: renderMarkdown(body),
    };
  }

  const r = splitRegions(body);
  if (kind === "book") {
    const afterHtml = html(r.after);
    return {
      detail: {
        kind,
        author: str(data.author),
        year: str(data.year),
        status: str(data.reading_status),
        started: str(data.started),
        finished: str(data.finished),
        intro: html(r.intro),
        chapters: parseNotes(r.notes, "ch"),
        after: afterHtml
          ? {
              title: str(data.after_title) ?? "读后感",
              date: str(data.after_date),
              description: str(data.after_description),
              html: afterHtml,
              related: list(data.related),
            }
          : undefined,
      },
      html: afterHtml ?? "",
    };
  }

  const qa = parseQA(r.questions);
  return {
    detail: {
      kind,
      authors: list(data.authors ?? data.author),
      year: str(data.year),
      venue: str(data.venue),
      doi: str(data.doi),
      url: str(data.url),
      topics: list(data.tags),
      intro: html(r.intro),
      sections: parseNotes(r.notes, "sec"),
      questions: qa.questions,
      critical: html([qa.rest, r.critical].filter((s) => s.trim()).join("\n\n")),
    },
    html: "",
  };
}

// 极简 Markdown → HTML，只覆盖写文章常用的语法，不引入依赖。
// 支持：# 标题、段落、> 引用、- / 1. 列表、--- 分隔线、```代码块```、
// ![图片](src "说明")、[链接](href)、**粗体**、*斜体*、`行内代码`。
// 所有文本都会先转义，不支持直接写 HTML。

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const safeUrl = (url: string) => {
  const u = url.trim();
  return /^(https?:\/\/|\/|#|mailto:)/i.test(u) ? u : "#";
};

function inline(src: string): string {
  // 先抽出行内代码，避免里面的符号被当成格式
  const codes: string[] = [];
  let s = src.replace(/`([^`]+)`/g, (_, c: string) => {
    codes.push(`<code>${escapeHtml(c)}</code>`);
    return `\u0000${codes.length - 1}\u0000`;
  });
  s = escapeHtml(s);
  s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt: string, url: string, title?: string) =>
    `<img src="${safeUrl(url)}" alt="${alt}"${title ? ` title="${title}"` : ""} loading="lazy" />`);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, text: string, url: string) => {
    const href = safeUrl(url);
    const ext = /^https?:/i.test(href) ? ' target="_blank" rel="noreferrer"' : "";
    return `<a href="${href}"${ext}>${text}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>");
  s = s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]);
  return s;
}

const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/;

// 中文行与行之间直接拼接，英文之间补空格
function joinLines(lines: string[]): string {
  return lines.reduce((acc, line) => {
    const l = line.trim();
    if (!acc) return l;
    const glue = CJK.test(acc.slice(-1)) || CJK.test(l[0] ?? "") ? "" : " ";
    return acc + glue + l;
  }, "");
}

// 文末落款：最后几行短句里，从「2026年9月11日」这样的日期行开始，到全文结束，
// 右对齐显示（例如「2026年9月11日 / 于惠州记」）。不需要特别的写法。
const SIGN_DATE = /^\d{4}\s*年\s*\d{1,2}\s*月\s*\d{1,2}\s*日/;

function splitSignoff(lines: string[]): { body: string[]; sign: string[] } {
  let end = lines.length;
  while (end > 0 && !lines[end - 1].trim()) end--;
  const tail: number[] = [];
  for (let k = end - 1; k >= 0 && tail.length < 6; k--) {
    const l = lines[k].trim();
    if (!l) continue;
    if (l.length > 24 || /^(#|>|```|!\[|\s*([-*]|\d+\.)\s)/.test(l)) break;
    tail.unshift(k);
  }
  const start = tail.findIndex((k) => SIGN_DATE.test(lines[k].trim()));
  if (start < 0 || tail.length - start > 3) return { body: lines, sign: [] };
  const from = tail[start];
  if (from > 0 && lines[from - 1].trim()) return { body: lines, sign: [] }; // 必须是独立的一段
  return { body: lines.slice(0, from), sign: tail.slice(start).map((k) => lines[k].trim()) };
}

export function renderMarkdown(md: string): string {
  const { body: lines, sign } = splitSignoff(md.replace(/\r\n?/g, "\n").split("\n"));
  const out: string[] = [];
  let i = 0;

  const isBlockStart = (l: string) =>
    /^(#{1,4})\s/.test(l) || /^>\s?/.test(l) || /^\s*([-*]|\d+\.)\s+/.test(l) ||
    /^```/.test(l) || /^(\*\s*\*\s*\*|-\s*-\s*-)[\s*-]*$/.test(l.trim());

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) { i++; continue; }

    // 代码块
    if (/^```/.test(line)) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      out.push(`<pre><code>${escapeHtml(buf.join("\n"))}</code></pre>`);
      continue;
    }

    // 标题（文章标题已经是 h1，所以 # 和 ## 都算 h2，### 是 h3，#### 是 h4）
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      const level = Math.max(2, h[1].length);
      out.push(`<h${level}>${inline(h[2])}</h${level}>`);
      i++;
      continue;
    }

    // 分隔线
    if (/^(\*\s*\*\s*\*|-\s*-\s*-)[\s*-]*$/.test(line.trim())) {
      out.push("<hr />");
      i++;
      continue;
    }

    // 引用
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      const paras = buf.join("\n").split(/\n\s*\n/).map((p) => `<p>${inline(joinLines(p.split("\n")))}</p>`);
      out.push(`<blockquote>${paras.join("")}</blockquote>`);
      continue;
    }

    // 列表
    const li = /^\s*([-*]|\d+\.)\s+/.exec(line);
    if (li) {
      const ordered = /\d/.test(li[1]);
      const items: string[] = [];
      while (i < lines.length && /^\s*([-*]|\d+\.)\s+/.test(lines[i])) {
        items.push(`<li>${inline(lines[i].replace(/^\s*([-*]|\d+\.)\s+/, ""))}</li>`);
        i++;
      }
      out.push(ordered ? `<ol>${items.join("")}</ol>` : `<ul>${items.join("")}</ul>`);
      continue;
    }

    // 单独一行的图片 → figure，说明文字取 title 或 alt
    const img = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/.exec(line.trim());
    if (img) {
      const caption = img[3] || img[1];
      out.push(
        `<figure><img src="${safeUrl(img[2])}" alt="${escapeHtml(img[1])}" loading="lazy" />` +
          (caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : "") + "</figure>",
      );
      i++;
      continue;
    }

    // 段落
    const buf: string[] = [];
    while (i < lines.length && lines[i].trim() && !(buf.length && isBlockStart(lines[i]))) buf.push(lines[i++]);
    out.push(`<p>${inline(joinLines(buf))}</p>`);
  }

  if (sign.length) out.push(`<p class="life-signoff">${sign.map(inline).join("<br />")}</p>`);
  return out.join("\n");
}

// 阅读时间：中文约 400 字/分钟，英文约 220 词/分钟
export function readingMinutes(md: string): number {
  const text = md.replace(/```[\s\S]*?```/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "");
  const cjk = (text.match(/[\u3400-\u9fff]/g) ?? []).length;
  const words = (text.replace(/[\u3400-\u9fff]/g, " ").match(/[A-Za-z0-9]+/g) ?? []).length;
  return Math.max(1, Math.round(cjk / 400 + words / 220));
}

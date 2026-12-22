// 文章页的匿名留言：读者写的内容通过 Resend 寄到我的邮箱，不存数据库。
// 默认不公开；读者勾了「允许公开」的话，邮件标题和正文里会注明，要不要公开由我自己决定。
//
// 需要的环境变量（在 Vercel 的 Environment Variables 和本地 .env.local 里设置，不要提交到 git）：
//   RESEND_API_KEY  必填。Resend 后台创建的 API key，权限选 Sending access 就够了。
//   MESSAGE_TO      选填。收信地址，默认是 data/content.ts 里的 email_personal。
//   MESSAGE_FROM    选填。发信地址，默认 "Somewhere Between <onboarding@resend.dev>"。
//                   resend.dev 只能寄给注册 Resend 用的那个邮箱；在 Resend 验证了 xizechen.com
//                   之后，可以改成 "Somewhere Between <notes@xizechen.com>"，收信地址也就不受限制了。

import { profile } from "@/data/content";
import { LIFE_CATEGORIES } from "@/lib/life/categories";

const SITE = "https://xizechen.com";
const MAX_LEN = 3000;
const MIN_ELAPSED_MS = 2500; // 打开页面不到 2.5 秒就提交，基本是机器人
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const FAILED = "没寄出去，稍后再试一次吧。";

// 简单的频率限制：同一个来源 10 分钟最多 5 封。只存在内存里，不记录、不外传。
const hits = new Map<string, number[]>();

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status: number) => Response.json({ ok: false, error }, { status });
const EMAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]+$/;

export async function POST(request: Request) {
  // 只接受本站页面发来的请求
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) return fail("不能从别的网站提交。", 403);
    } catch {
      return fail("不能从别的网站提交。", 403);
    }
  }

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object") return fail("格式不对。", 400);
    body = parsed as Record<string, unknown>;
  } catch {
    return fail("格式不对。", 400);
  }

  // 机器人：填了隐藏的 website 栏，或者提交得太快。假装成功，不寄信。
  const elapsed = typeof body.elapsed === "number" ? body.elapsed : 0;
  if (str(body.website, 200) || elapsed < MIN_ELAPSED_MS) return Response.json({ ok: true });

  const category = str(body.category, 40);
  const slug = str(body.slug, 120);
  if (!LIFE_CATEGORIES.some((c) => c.slug === category) || !/^[a-z0-9][a-z0-9-]*$/i.test(slug)) {
    return fail("找不到这篇文章。", 400);
  }

  const message = str(body.message, MAX_LEN + 1);
  if (message.length < 2) return fail("写点什么再寄出吧。", 400);
  if (message.length > MAX_LEN) return fail(`太长了，最多 ${MAX_LEN} 字。`, 400);
  const contact = str(body.contact, 200);
  const title = str(body.title, 120).replace(/\s+/g, " ") || slug;
  const allowPublic = body.allowPublic === true;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (hits.size > 2000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) return fail("寄得有点多了，过一会儿再试吧。", 429);

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("[message] RESEND_API_KEY is not set");
    return fail("留言功能还没有配置好。", 503);
  }
  const to = process.env.MESSAGE_TO || profile.email_personal;
  const from = process.env.MESSAGE_FROM || "Somewhere Between <onboarding@resend.dev>";
  const url = `${SITE}/life/${category}/${slug}`;

  const text = [
    `有人在《${title}》下面给你留言：`,
    "",
    message,
    "",
    "——",
    `能否公开：${allowPublic ? "可以（只公开内容，不含联系方式）" : "不要公开"}`,
    `联系方式：${contact || "没有留"}`,
    `文章：${url}`,
  ].join("\n");

  let res: Response;
  try {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `留言｜${title}${allowPublic ? "（可公开）" : ""}`,
        text,
        ...(EMAIL.test(contact) ? { reply_to: contact } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    console.error("[message] request to Resend failed", err);
    return fail(FAILED, 502);
  }

  if (!res.ok) {
    // 常见原因：用 resend.dev 发信却寄给了别的邮箱（403），或者 API key 不对（401）
    console.error("[message] Resend error", res.status, await res.text().catch(() => ""));
    return fail(FAILED, 502);
  }

  recent.push(now);
  hits.set(ip, recent);
  return Response.json({ ok: true });
}

"use client";

// 文末的匿名留言框：内容发到 /api/message，由服务器通过 Resend 寄到我的邮箱。

import { useEffect, useRef, useState, type FormEvent } from "react";

const MAX = 3000;
const FAILED = "没寄出去，稍后再试一次吧。";

type Status = "idle" | "sending" | "sent" | "error";

export default function MessageBox({ category, slug, title }: { category: string; slug: string; title: string }) {
  const [message, setMessage] = useState("");
  const [allowPublic, setAllowPublic] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
  }, []);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (status === "sending") return;
    const text = message.trim();
    if (text.length < 2) {
      setStatus("error");
      setError("写点什么再寄出吧。");
      return;
    }
    const fd = new FormData(e.currentTarget);
    setStatus("sending");
    setError("");

    let res: Response | null = null;
    try {
      res = await fetch("/api/message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          slug,
          title,
          message: text,
          contact: String(fd.get("contact") ?? ""),
          allowPublic,
          website: String(fd.get("website") ?? ""),
          elapsed: Math.round(performance.now() - openedAt.current),
        }),
      });
    } catch {
      res = null;
    }
    const data: { ok?: boolean; error?: unknown } | null = res ? await res.json().catch(() => null) : null;

    if (res?.ok && data?.ok) {
      setStatus("sent");
      setMessage("");
      setAllowPublic(false);
      return;
    }
    setStatus("error");
    setError(typeof data?.error === "string" ? data.error : FAILED);
  }

  const near = message.length > MAX - 300;

  return (
    <section className="life-note" aria-labelledby="life-note-title">
      <h2 id="life-note-title" className="life-note-title">Leave a note</h2>
      <p className="life-note-intro">想对这篇说点什么，可以写在这里。匿名寄到我的邮箱，默认不公开。</p>

      {status === "sent" ? (
        <div className="life-note-done" role="status">
          <p>收到了，谢谢你。</p>
          <button type="button" className="life-note-again" onClick={() => setStatus("idle")}>再写一封</button>
        </div>
      ) : (
        <form className="life-note-form" onSubmit={onSubmit} noValidate>
          <label className="life-note-sr" htmlFor="life-note-message">留言内容</label>
          <textarea
            id="life-note-message"
            name="message"
            rows={5}
            maxLength={MAX}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="写点什么……"
          />

          <label className="life-note-check">
            <input type="checkbox" name="allowPublic" checked={allowPublic} onChange={(e) => setAllowPublic(e.target.checked)} />
            <span>允许我把这条留言匿名公开（只公开内容，不含联系方式）</span>
          </label>

          {/* 给机器人的陷阱：真人看不到这一栏，填了就当垃圾信丢掉 */}
          <div className="life-note-trap" aria-hidden="true">
            <label>
              Website
              <input type="text" name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="life-note-row">
            <label className="life-note-sr" htmlFor="life-note-contact">联系方式（选填）</label>
            <input
              id="life-note-contact"
              name="contact"
              type="text"
              maxLength={200}
              autoComplete="off"
              placeholder="联系方式（选填，想让我回复的话）"
            />
            <button type="submit" className="life-note-send" disabled={status === "sending"}>
              {status === "sending" ? "寄出中…" : "寄出"}
            </button>
          </div>

          <p className={`life-note-status${status === "error" ? " is-error" : ""}`} role="status" aria-live="polite">
            {status === "error" ? error : near ? `${message.length} / ${MAX}` : ""}
          </p>
        </form>
      )}
    </section>
  );
}

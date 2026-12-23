// 书籍、论文共用的双栏笔记：左边原文，右边自己的理解，一组一行，按原书 / 原文的顺序排列。
// 桌面端左右并排；手机上原文在前、想法在后。整页一起滚动，不分栏滚动。

import type { NoteGroup } from "@/lib/life/reading";

type Label = [en: string, zh: string];

export default function ReadingNotes({
  heading,
  left,
  right,
  groups,
}: {
  heading: Label;
  left: Label;
  right: Label;
  groups: NoteGroup[];
}) {
  if (groups.length === 0) return null;
  const named = groups.filter((g) => g.title);

  return (
    <section className="life-rn" aria-labelledby="life-rn-heading">
      <h2 id="life-rn-heading" className="life-kicker">{heading[0]} · {heading[1]}</h2>

      {named.length > 1 && (
        <nav className="life-rn-toc" aria-label="章节">
          <ol>
            {named.map((g) => (
              <li key={g.id}>
                <a href={`#${g.id}`}>{g.title}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="life-rn-cols" aria-hidden="true">
        <span>{left[0]}<em>{left[1]}</em></span>
        <span>{right[0]}<em>{right[1]}</em></span>
      </div>

      {groups.map((g) => (
        <section key={g.id} id={g.id} className="life-rn-group">
          {g.title && <h3 className="life-rn-title">{g.title}</h3>}
          {g.intro && <div className="life-rn-intro" dangerouslySetInnerHTML={{ __html: g.intro }} />}
          {g.notes.length > 0 && (
            <ol className="life-rn-list">
              {g.notes.map((n, i) => (
                <li key={i} className="life-rn-pair">
                  <div className="life-rn-src">
                    <span className="life-rn-no" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                    <blockquote dangerouslySetInnerHTML={{ __html: n.original }} />
                    {n.location && <p className="life-rn-loc">{n.location}</p>}
                  </div>
                  {n.mine && (
                    <div className="life-rn-mine">
                      <span className="life-rn-label">{right[1]}</span>
                      <div dangerouslySetInnerHTML={{ __html: n.mine }} />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      ))}
    </section>
  );
}

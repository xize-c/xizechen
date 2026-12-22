import type { Metadata } from "next";
import { Cormorant_Garamond, Pinyon_Script } from "next/font/google";
import WorldLink from "@/components/WorldLink";
import LifeNav from "@/components/life/LifeNav";
import { profile } from "@/data/content";
import "./life.css";

// 只在 Life 板块使用的标题字体
const display = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--display",
});

// 标签英文名用的花体
const script = Pinyon_Script({ subsets: ["latin"], weight: "400", variable: "--script" });

export const metadata: Metadata = {
  title: { default: "Somewhere Between — Life", template: "%s · Somewhere Between" },
  description: "在已知与未知之间，在理想与现实之间，在成为自己与理解世界之间。陈熙泽的个人随笔、生活记录、摄影与阅读。",
};

export default function LifeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`life ${display.variable} ${script.variable}`}>
      <a className="life-skip" href="#life-main">跳到正文</a>
      <header className="life-top">
        <WorldLink href="/" to="research" className="life-back">← Back to Research</WorldLink>
        <LifeNav />
      </header>

      <main id="life-main">{children}</main>

      <footer className="life-foot">
        <p className="life-sign">
          <span>— Zee</span>
          <span className="life-sign-line">Somewhere between, still moving forward.</span>
        </p>
        <ul className="life-foot-links">
          <li><WorldLink href="/" to="research">← Back to Research</WorldLink></li>
          <li><a href={profile.github} target="_blank" rel="noreferrer">GitHub</a></li>
          <li><a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></li>
          <li><a href={`mailto:${profile.email_personal}`}>Email</a></li>
        </ul>
        <p className="life-copy">© {new Date().getFullYear()} Xize (Zee) Chen 陈熙泽</p>
      </footer>
    </div>
  );
}

import type { Metadata } from "next";
import TravelAtlas from "@/components/life/travel/TravelAtlas";
import { LIFE_TRAVEL } from "@/lib/life/categories";
import { travel } from "@/data/travel";

export const metadata: Metadata = {
  title: `${LIFE_TRAVEL.en} · ${LIFE_TRAVEL.zh}`,
  description: LIFE_TRAVEL.desc,
};

export default function TravelPage() {
  return (
    <div className="life-page life-travel">
      <header className="life-page-head">
        <p className="life-label">{LIFE_TRAVEL.no} — {LIFE_TRAVEL.en}</p>
        <h1 className="life-page-title">{LIFE_TRAVEL.zh}</h1>
        <p className="life-page-desc">{LIFE_TRAVEL.desc}</p>
      </header>
      <TravelAtlas log={travel} />
    </div>
  );
}

// 地区名字与到访状态：地图组件只认这里，不直接读旅行记录的结构。

import { CHINA_REGIONS, COUNTRIES, US_STATES, type Place } from "./regions";
import type { PlaceKind, PlaceRef, TravelEntry, TravelLog } from "./types";

const TABLES: Record<PlaceKind, Record<string, Place>> = {
  country: COUNTRIES,
  us: US_STATES,
  china: CHINA_REGIONS,
};

export function placeOf(ref: PlaceRef): Place | undefined {
  return TABLES[ref.kind][ref.id];
}

export function sameRef(a: PlaceRef | null, b: PlaceRef | null) {
  return !!a && !!b && a.kind === b.kind && a.id === b.id;
}

export type TravelIndex = {
  country: Map<string, TravelEntry<string>>;
  us: Map<string, TravelEntry<string>>;
  china: Map<string, TravelEntry<string>>;
};

export function indexLog(log: TravelLog): TravelIndex {
  const pick = (list: TravelEntry<string>[], table: Record<string, Place>) =>
    new Map(list.filter((e) => table[e.id]).map((e) => [e.id, e]));
  return {
    country: pick(log.countries, COUNTRIES),
    us: pick(log.usStates, US_STATES),
    china: pick(log.chinaRegions, CHINA_REGIONS),
  };
}

/** 美国、中国：写了任何一个州或省，就算到过 */
export function isVisited(index: TravelIndex, ref: PlaceRef): boolean {
  if (index[ref.kind].has(ref.id)) return true;
  if (ref.kind === "country" && ref.id === "USA") return index.us.size > 0;
  if (ref.kind === "country" && ref.id === "CHN") return index.china.size > 0;
  return false;
}

export function entryOf(index: TravelIndex, ref: PlaceRef): TravelEntry<string> | undefined {
  return index[ref.kind].get(ref.id);
}

/** 用来铺满已到访地区的字：地名本身 */
export function glyphsOf(ref: PlaceRef): string {
  const p = placeOf(ref);
  return (p?.zh ?? ref.id).replace(/[（）()·\s]/g, "") || "·";
}

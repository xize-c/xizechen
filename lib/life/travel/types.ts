// 旅行记录的类型。具体记录写在 data/travel.ts。

import type { ChinaRegionId, CountryId, USStateId } from "./regions";

export type TravelEntry<Id extends string> = {
  /** 地区代码，见 lib/life/travel/regions.ts（编辑器会自动提示） */
  id: Id;
  /** 什么时候去的，写法随意："2026-09"、"2026-09-08" 或 "2019 – 2026" */
  date?: string;
  /** 一句话记录 */
  note?: string;
  /** 照片路径，放在 public/images/life/travel/ 下，例如 "/images/life/travel/kyoto.jpg" */
  photos?: string[];
};

export type TravelLog = {
  /** 国家和地区（美国、中国不用写在这里，写了州或省就会自动算作到过） */
  countries: TravelEntry<CountryId>[];
  /** 美国的州 */
  usStates: TravelEntry<USStateId>[];
  /** 中国的省级行政区 */
  chinaRegions: TravelEntry<ChinaRegionId>[];
};

export type PlaceKind = "country" | "us" | "china";
export type PlaceRef = { kind: PlaceKind; id: string };

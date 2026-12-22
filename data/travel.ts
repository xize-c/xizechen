import type { TravelLog } from "@/lib/life/travel/types";

// Life · Travel 的旅行记录。只改这个文件，地图会自动更新。
//
// 三个列表，写进去就算「到过」：
//   countries     国家和地区，三位字母代码，例如 "JPN"（日本）、"FRA"（法国）、"TWN"（台湾）
//   usStates      美国的州，两位缩写，例如 "CA"（加利福尼亚）、"NY"（纽约）
//   chinaRegions  中国的省级行政区，例如 "GD"（广东）、"BJ"（北京）、"HK"（香港）
// 美国和中国不用写进 countries：写了任意一个州或省，就会自动算作到过。
// 所有代码和中文名都在 lib/life/travel/regions.ts 里；代码写错时编辑器会直接标红。
//
// 每一条除了 id 都可以不写：
//   { id: "JPN", date: "2025-08", note: "一句话。", photos: ["/images/life/travel/kyoto.jpg"] }
// 列表里的顺序，就是页面下方「足迹」里的顺序。

export const travel: TravelLog = {
  countries: [],
  usStates: [],
  chinaRegions: [],
};

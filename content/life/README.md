# Life 内容

Life 板块（`/life`）的文章都放在这里，每篇文章是一个 `.md` 文件。

| 文件夹 | 栏目 | 网址 |
|---|---|---|
| `essays/` | 01 Essays · 思想与随笔 | `/life/essays/<文件名>` |
| `journal/` | 02 Journal · 生活记录（旅行也放这里，用标签区分） | `/life/journal/<文件名>` |
| `photography/` | 03 Photography · 摄影 | `/life/photography/<文件名>` |
| `reading/` | 04 Reading · 阅读 | `/life/reading/<文件名>` |

## 写一篇新文章

1. 复制 `essays/_template.md` 到对应文件夹，改成英文或拼音文件名，比如 `on-growing-up.md`。
2. 填写开头 `---` 之间的信息：

   ```yaml
   ---
   title: "成年、理想和存在"
   date: "2026-12-18"
   category: "Essays"
   tags:
     - 成长
     - 哲学
   description: "关于成年、理想与存在的思考。"
   featured: true        # 在列表里显示「精选」
   status: "published"   # 写 draft 就不会发布
   cover: "/images/life/xxx.jpg"   # 可选，封面图
   location: "San Diego"           # 可选
   ---
   ```

3. 在下面写正文。支持：`## 小标题`、段落、`> 引用`、`- 列表`、`1. 列表`、`---` 分隔线、
   `**粗体**`、`*斜体*`、`[链接](https://...)`、`![图片说明](/images/life/xxx.jpg)`、代码块。
   文末如果单独一段以「2026年9月11日」这样的日期开头（后面可以再跟一两行，比如「于惠州记」），
   会自动右对齐显示为落款。
   不支持直接写 HTML。

图片放在 `public/images/life/` 下，用 `/images/life/文件名` 引用。

## Essays 的标签

Essays 栏目固定有四个标签，栏目页的筛选栏会按这个顺序显示，文章标题前会显示第一个标签（如「思考｜成年、理想和存在」）：

| 标签 | 英文 | 释义 |
|---|---|---|
| 原则 | Principles | 我认为什么是对的？我应该如何行动？什么是不能逾越的底线？ |
| 观察 | Observations | 我看到了什么？社会如何运作？人与人之间有哪些值得注意的现象？ |
| 思考 | Reflections | 我如何理解这些事情？它们改变了我什么认识？我如何重新认识自己？ |
| 暴论 | Hot Takes | 暂时不追求严谨，记录那些有争议、甚至可能错误的判断。 |

写在开头信息里：

```yaml
tags:
  - 思考
```

释义在 `lib/life/categories.ts` 的 `LIFE_TAGS` 里，想改措辞或加新标签就改那里。

## 摄影

摄影文章可以列多张图，第一张会当作封面：

```yaml
images:
  - /images/life/photo-1.jpg
  - /images/life/photo-2.jpg
```

## 规则

- 以 `_` 开头的文件不会发布（模板就是这样）。
- 只有 `status` 为 `published`（或不写 status）的文章会出现在网站上。
- 阅读时间按中文约 400 字/分钟、英文约 220 词/分钟自动估算。

## 旅行（Travel）

旅行不是文章，是 `/life/travel` 上的一张可以转动的地球仪。到过的地方写在 `data/travel.ts`：

```ts
export const travel: TravelLog = {
  countries: [{ id: "JPN", date: "2025-08", note: "一句话。" }],
  usStates: [{ id: "CA" }],
  chinaRegions: [{ id: "GD", photos: ["/images/life/travel/shenzhen.jpg"] }],
};
```

- 写进列表就算「到过」：到过的州、省会用地名的字铺满；到过的国家只在它的位置标一个点、写上名字，
  不会铺满整个国家（地图不画任何国家的完整形状，也不画国界）。除了 `id` 都可以不写。
- 国家用三位字母代码，美国的州用两位缩写，中国的省级行政区用 ISO 代码（广东 `GD`、内蒙古 `NM`、北京 `BJ`、香港 `HK`……）。
  全部代码和中文名在 `lib/life/travel/regions.ts`，代码写错时编辑器会标红。
- 美国、中国不用写进 `countries`：写了任意一个州或省就算到过。
- 照片放在 `public/images/life/travel/` 下。

地图数据来自 Natural Earth（公有领域），已经生成在 `public/geo/` 里，平时不用管。
要重新生成时，下载这三个文件放进同一个目录，然后运行 `python3 scripts/travel-geo.py <目录>`（需要 numpy 和 Pillow）：

- `ne_50m_admin_0_countries_lakes.geojson`
- `ne_10m_admin_1_states_provinces_lakes.geojson`
- `ne_10m_admin_0_disputed_areas.geojson`

（都在 https://github.com/nvkelso/natural-earth-vector 的 `geojson` 目录里。）

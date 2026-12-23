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

## Journal 的标签

Journal 的页面结构和 Essays 一样：栏目页上方是四格标签目录，文章标题前显示第一个标签。
写 Journal 时可以复制 `journal/_template.md`。

| 标签 | 英文 | 释义 |
| --- | --- | --- |
| 旅行 | Travel | 记录去过的地方，以及旅行带来的感悟。 |
| 箴言 | Fragments | 收集看到的、有意义的句子。 |
| 短思 | Thoughts | 一时的思考、感受、灵光一现。 |
| 生活 | Daily Life | 记录日常生活里值得留下的东西。 |

两个栏目的标签释义都在 `lib/life/categories.ts` 里（Essays 是 `LIFE_TAGS`，Journal 是 `JOURNAL_TAGS`），想改措辞就改那里。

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

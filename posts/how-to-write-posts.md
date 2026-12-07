---
title: Publishing Markdown Posts on GitHub Pages Without a Build Step
title_zh: 零构建静态博客：如何新增 Markdown 文章并自动发布
date: 2026-12-07
category: tech
tags:
  - markdown
  - github-pages
  - workflow
summary: A short guide to writing new Markdown articles in posts/, updating the manifest with sync_posts.py, and deploying via git push.
summary_zh: 记录本博客的极简发文流程：在 posts/ 新建 Markdown 文件、运行索引脚本并直接推送到 GitHub Pages。
---

## 整体结构

本站直接托管在 GitHub Pages 上，仅使用原生 HTML、CSS 与 JavaScript，不需要配置 Node 或打包工具即可发布新文章。所有博文都以标准 `.md` 文件存放在 `posts/` 目录中，配合一份索引文件 `posts/posts.json`，就能让首页最新文章、博客列表、分类筛选、标签云与归档保持同步。

> [!TIP]
> `posts/posts.json` 会由脚本自动根据 Markdown 顶部的 frontmatter 生成，平时写新文章完全不需要手动修改任何 HTML 代码。

## 第一步：新建 Markdown 文章

在 `posts/` 目录下新建一个 `.md` 文件（例如 `posts/my-new-note.md`），在文件开头写好 YAML frontmatter 元数据：

```markdown
---
title: Optional English Title
title_zh: 你的中文文章标题
date: 2026-12-08
category: research
tags:
  - decision-making
  - optimization
summary: Optional English summary.
summary_zh: 显示在文章卡片上的一句话中文摘要。
---

## 第一小节

这里正常写 Markdown 正文即可，标题目录、代码块、表格、提示框和链接都会自动渲染。
```

### 支持的分类

- `research` — 科研笔记、论文精读与实验观察
- `tech` — 工程实现、工具配置与可复现流程
- `notes` — 随笔、阅读感想与站点更新记录

## 第二步：同步文章索引

在仓库根目录运行零依赖的 Python 索引脚本，即可自动统计阅读时长（兼容中英文混排字数）并刷新 `posts/posts.json`：

```bash
python scripts/sync_posts.py
```

脚本会扫描 `posts/*.md`，按日期倒序排列，并把生成好的索引写入 `posts/posts.json`。

## 第三步：本地预览与发布

你可以直接双击桌面上的「博客写作台」快捷方式进行可视化写作与一键发布；如果习惯用本地编辑器写完再发，也可以在终端预览后推送：

```bash
python -m http.server 8080
git add posts/
git commit -m "Add new blog post"
git push origin main
```

推送到 `main` 分支后，GitHub Pages 通常会在一分钟内自动完成更新上线。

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

## Architecture Overview

This site runs directly from static HTML, CSS, and vanilla JavaScript on GitHub Pages—no bundler or Node toolchain is needed to publish a new post. Every article lives as a plain `.md` file inside `posts/`, and a lightweight index (`posts/posts.json`) keeps the home page, category filters, tag cloud, and archives in sync.

> [!TIP]
> Because `posts/posts.json` is generated from the Markdown frontmatter, you never have to edit HTML when adding a new article.

## Step 1: Create a Markdown File

Add a new `.md` file under `posts/`, for example `posts/my-new-note.md`, with YAML frontmatter at the top:

```markdown
---
title: Your English Title
title_zh: 可选的中文标题
date: 2026-12-08
category: research
tags:
  - decision-making
  - optimization
summary: One-sentence English summary shown on post cards.
summary_zh: 显示在文章卡片上的中文简介。
---

## First Section

Write normal Markdown here—code blocks, tables, lists, callouts, and links all work out of the box.
```

### Supported Categories

- `research` — research logs, paper reading notes, and experimental insights
- `tech` — engineering notes, code tools, and reproducibility workflows
- `notes` — general essays, reading reflections, and site updates

## Step 2: Sync the Post Index

Run the zero-dependency Python helper from the repository root to update `posts/posts.json` and recalculate reading time automatically:

```bash
python scripts/sync_posts.py
```

The script reads every `.md` file in `posts/`, sorts posts newest-first by `date`, counts English words and CJK characters to estimate reading minutes, and writes a clean JSON manifest.

## Step 3: Preview and Publish

Preview locally with Python's built-in HTTP server, then commit and push to `main`:

```bash
python -m http.server 8080
git add posts/
git commit -m "Add new blog post"
git push origin main
```

GitHub Pages automatically publishes the updated static files within a minute.

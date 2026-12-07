# 李俊宇的博客 — 个人博客与学术主页

[English](README.md) · [访问线上站点](https://b1ue13e.github.io/)

基于原生 HTML、CSS 与 JavaScript 构建的零构建双语个人博客与学术主页。博客文章以标准 Markdown 文件保存在 `posts/` 目录中，通过 `scripts/sync_posts.py` 生成索引，并直接由 GitHub Pages 从 `main` 分支发布。

## 页面结构

| 路径 | 用途 |
| --- | --- |
| [`index.html`](index.html) | 博客首页：个人简介、最新文章、教育与科研摘要、站点统计 |
| [`blog/index.html`](blog/index.html) | 博客文章列表：实时搜索、分类/标签筛选、按年归档 |
| [`blog/post.html`](blog/post.html) | Markdown 文章阅读器，自动生成右侧吸顶目录（TOC） |
| [`academic/index.html`](academic/index.html) | 学术主页：研究方向、论文与工作稿、合作经历、研究项目与开源代码 |
| [`about/index.html`](about/index.html) | 关于页面：个人背景、常用工具栈与联系方式 |
| [`posts/`](posts/) | Markdown 原文（`*.md`）与文章索引（`posts/posts.json`） |
| [`scripts/sync_posts.py`](scripts/sync_posts.py) | 扫描 Markdown frontmatter 并更新 `posts/posts.json` |

## 新增博客文章

1. 在 `posts/` 下新建 `.md` 文件（例如 `posts/my-note.md`），填写 frontmatter（`title`、`title_zh`、`date`、`category`、`tags`、`summary`、`summary_zh`）。
2. 运行 `python scripts/sync_posts.py` 更新 `posts/posts.json`。
3. 使用 `python -m http.server 8080` 本地预览确认后，提交并推送至 `main` 分支即可。

双语维护与内容核对规范见 [docs/CONTENT.md](docs/CONTENT.md)。

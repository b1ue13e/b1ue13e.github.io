# Junyu's Blog — Personal Blog & Academic Website

[中文](README.zh-CN.md) · [Live website](https://b1ue13e.github.io/)

A zero-build bilingual personal blog and academic website built with plain HTML, CSS, and vanilla JavaScript. Posts are written as standard Markdown files in `posts/`, indexed via `scripts/sync_posts.py`, and published directly from the `main` branch on GitHub Pages.

## Site Structure

| Path | Purpose |
| --- | --- |
| [`index.html`](index.html) | Home page with profile, recent posts, education/experience summary, and site statistics |
| [`blog/index.html`](blog/index.html) | Blog index with live search, category/tag filtering, and yearly archives |
| [`blog/post.html`](blog/post.html) | Client-side Markdown article reader with auto-generated sticky table of contents |
| [`academic/index.html`](academic/index.html) | Academic profile: research interests, papers, collaborations, selected research, and open-source projects |
| [`about/index.html`](about/index.html) | Personal bio, stack/tools, and contact details |
| [`posts/`](posts/) | Markdown source files (`*.md`) and generated manifest (`posts/posts.json`) |
| [`scripts/sync_posts.py`](scripts/sync_posts.py) | Regenerates `posts/posts.json` from Markdown frontmatter |

## Adding a Blog Post

1. Create a Markdown file under `posts/` (e.g., `posts/my-note.md`) with YAML frontmatter (`title`, `title_zh`, `date`, `category`, `tags`, `summary`, `summary_zh`).
2. Run `python scripts/sync_posts.py` to update `posts/posts.json`.
3. Preview locally with `python -m http.server 8080`, then commit and push to `main`.

See [docs/CONTENT.md](docs/CONTENT.md) for bilingual editing conventions and academic accuracy guidelines.

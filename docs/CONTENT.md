# Maintaining Website & Blog Content

## Multi-Page Layout & Shared Scripts

- Root (`index.html`) sets `data-root="."` on `<body>`; subpages (`blog/`, `academic/`, `about/`) set `data-root=".."`.
- `site.js` captures initial English HTML of every `[data-i18n]` element at startup, manages language persistence (`junyu-site-language`), 3-state theme persistence (`junyu-site-theme`: `system` / `light` / `dark`), sticky header glass state, scrollspy TOC, research theme filters, and clipboard email copying.
- `content.js` and `academic-content.js` define the Chinese dictionary and shared interface strings. Whenever adding a `data-i18n` key in any HTML page, add its matching entry in `content.js` or `academic-content.js`.

## Writing & Publishing Blog Posts

1. Add a `.md` file inside `posts/` with frontmatter fields:
   - `title`, `title_zh`
   - `date` (`YYYY-MM-DD`)
   - `category` (`research`, `tech`, or `notes`)
   - `tags` (YAML list)
   - `summary`, `summary_zh`
2. Run `python scripts/sync_posts.py` from the repository root to regenerate `posts/posts.json`.
3. Open `/blog/` and `/blog/post.html?slug=<filename-stem>` over HTTP to verify Markdown rendering, headings TOC, code copy buttons, and bilingual labels.

## Academic Content & CV

- Maintain paper titles, author lists, and statuses strictly from current manuscript records.
- Keep `assets/Junyu_Li_CV.pdf` and `.agent_state/verified-experience.json` aligned with `academic/index.html` whenever experience or publication records change.
- Verify with a local static HTTP server (`python -m http.server 8080`) across desktop and mobile widths before pushing to `main`.

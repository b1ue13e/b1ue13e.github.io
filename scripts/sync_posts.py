#!/usr/bin/env python3
"""Scan posts/*.md frontmatter and regenerate posts/posts.json."""

from __future__ import annotations

import json
import math
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
POSTS_DIR = ROOT / 'posts'
MANIFEST_PATH = POSTS_DIR / 'posts.json'

CJK_RE = re.compile(r'[\u4e00-\u9fff\u3400-\u4dbf]')
WORD_RE = re.compile(r'[A-Za-z0-9_]+')


def parse_frontmatter(text: str) -> tuple[dict, str]:
    normalized = text.replace('\r\n', '\n')
    if not normalized.startswith('---\n'):
        return {}, normalized
    end = normalized.find('\n---\n', 4)
    if end == -1:
        return {}, normalized
    raw_meta = normalized[4:end]
    body = normalized[end + 5:]

    meta: dict = {}
    current_list_key: str | None = None
    for raw_line in raw_meta.split('\n'):
        line = raw_line.strip()
        if not line or line.startswith('#'):
            continue
        if line.startswith('- ') and current_list_key:
            meta[current_list_key].append(line[2:].strip().strip('"').strip("'"))
            continue
        current_list_key = None
        if ':' not in raw_line:
            continue
        key, val = raw_line.split(':', 1)
        key = key.strip()
        val = val.strip()
        if not val:
            meta[key] = []
            current_list_key = key
        elif val.startswith('[') and val.endswith(']'):
            items = [x.strip().strip('"').strip("'") for x in val[1:-1].split(',') if x.strip()]
            meta[key] = items
        else:
            meta[key] = val.strip('"').strip("'")
    return meta, body


def estimate_reading_minutes(body: str) -> int:
    cjk_count = len(CJK_RE.findall(body))
    ascii_words = len(WORD_RE.findall(CJK_RE.sub(' ', body)))
    minutes = math.ceil((cjk_count / 300.0) + (ascii_words / 220.0))
    return max(1, minutes)


def main() -> None:
    posts: list[dict] = []
    for path in sorted(POSTS_DIR.glob('*.md')):
        text = path.read_text(encoding='utf-8')
        meta, body = parse_frontmatter(text)
        slug = path.stem
        title = str(meta.get('title') or slug)
        date = str(meta.get('date') or '')
        category = str(meta.get('category') or 'notes').lower()
        tags = meta.get('tags') if isinstance(meta.get('tags'), list) else []
        posts.append({
            'slug': slug,
            'title': title,
            'title_zh': str(meta.get('title_zh') or title),
            'date': date,
            'category': category,
            'tags': tags,
            'summary': str(meta.get('summary') or ''),
            'summary_zh': str(meta.get('summary_zh') or meta.get('summary') or ''),
            'readingMinutes': estimate_reading_minutes(body),
            'file': f'posts/{path.name}'
        })

    posts.sort(key=lambda item: (item['date'], item['slug']), reverse=True)
    MANIFEST_PATH.write_text(json.dumps(posts, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'Synced {len(posts)} post(s) -> {MANIFEST_PATH}')


if __name__ == '__main__':
    main()

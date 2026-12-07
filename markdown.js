/* Lightweight zero-dependency Markdown renderer with frontmatter stripping, TOC extraction, callouts, tables, and copyable code blocks. */
(function () {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) return '#';
    if (/^(https?:|mailto:|\/|\.\.?\/|#)/i.test(trimmed)) return trimmed;
    if (!/^[a-z]+:/i.test(trimmed)) return trimmed;
    return '#';
  }

  function slugify(text, seen) {
    const base = String(text)
      .toLowerCase()
      .trim()
      .replace(/[^\w\u4e00-\u9fff\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-') || 'section';
    let slug = base;
    let idx = 2;
    while (seen.has(slug)) {
      slug = `${base}-${idx++}`;
    }
    seen.add(slug);
    return slug;
  }

  function stripFrontmatter(md) {
    const normalized = String(md || '').replace(/\r\n/g, '\n');
    if (normalized.startsWith('---\n')) {
      const end = normalized.indexOf('\n---\n', 4);
      if (end !== -1) {
        return normalized.slice(end + 5);
      }
    }
    return normalized;
  }

  function renderInline(raw) {
    const tokens = [];
    let text = String(raw || '').replace(/`([^`]+)`/g, (_, code) => {
      const idx = tokens.length;
      tokens.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    text = escapeHtml(text);

    // Images ![alt](url)
    text = text.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;([^&]*)&quot;)?\)/g, (_, alt, url, title) => {
      const safe = escapeHtml(sanitizeUrl(url));
      const tAttr = title ? ` title="${escapeHtml(title)}"` : '';
      return `<img src="${safe}" alt="${alt}" loading="lazy"${tAttr} />`;
    });

    // Links [label](url)
    text = text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, url) => {
      const safe = escapeHtml(sanitizeUrl(url));
      const isExternal = /^https?:\/\//i.test(safe);
      const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${safe}"${extAttrs}>${label}</a>`;
    });

    // Spoilers ||hidden||
    text = text.replace(/\|\|([^|]+)\|\|/g, '<span class="spoiler">$1</span>');
    // Strikethrough ~~del~~
    text = text.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    // Bold **text** or __text__
    text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    text = text.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    // Italic *text* or _text_
    text = text.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');

    return text.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  }

  function splitTableRow(line) {
    return line
      .trim()
      .replace(/^\|/, '')
      .replace(/\|$/, '')
      .split('|')
      .map(cell => cell.trim());
  }

  function isTableSeparator(line) {
    const cells = splitTableRow(line);
    return cells.length > 0 && cells.every(c => /^:?-{3,}:?$/.test(c));
  }

  window.renderMarkdown = function renderMarkdown(rawMarkdown) {
    const body = stripFrontmatter(rawMarkdown);
    const lines = body.split('\n');
    const html = [];
    const headings = [];
    const seenIds = new Set();

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];

      if (!line.trim()) {
        i++;
        continue;
      }

      // Fenced code block ```lang
      const fenceMatch = line.match(/^```([\w-]*)\s*$/);
      if (fenceMatch) {
        const lang = fenceMatch[1] || 'text';
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```\s*$/.test(lines[i])) {
          codeLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) i++;
        const codeText = codeLines.join('\n');
        html.push(
          `<div class="code-block">` +
            `<div class="code-block-bar">` +
              `<span class="code-block-lang">${escapeHtml(lang)}</span>` +
              `<button type="button" class="code-copy-btn">Copy</button>` +
            `</div>` +
            `<pre><code>${escapeHtml(codeText)}</code></pre>` +
          `</div>`
        );
        continue;
      }

      // Heading
      const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
      if (headingMatch) {
        const level = Math.min(4, Math.max(2, headingMatch[1].length));
        const rawTitle = headingMatch[2].replace(/\s+#+\s*$/, '').trim();
        const id = slugify(rawTitle, seenIds);
        if (level === 2 || level === 3) {
          headings.push({ id, text: rawTitle, level });
        }
        html.push(`<h${level} id="${id}">${renderInline(rawTitle)}<a class="anchor" href="#${id}" aria-label="Link to ${escapeHtml(rawTitle)}">#</a></h${level}>`);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
        html.push('<hr />');
        i++;
        continue;
      }

      // Blockquote or callout > [!NOTE]
      if (/^\s*>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
          quoteLines.push(lines[i].replace(/^\s*>\s?/, ''));
          i++;
        }
        const calloutMatch = quoteLines[0] && quoteLines[0].match(/^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*(.*)$/i);
        if (calloutMatch) {
          const kind = calloutMatch[1].toLowerCase();
          const label = calloutMatch[1].toUpperCase();
          const rest = [calloutMatch[2], ...quoteLines.slice(1)].filter(x => x && x.trim());
          const bodyHtml = rest.map(p => `<p>${renderInline(p)}</p>`).join('');
          html.push(`<div class="callout callout-${kind}"><p class="callout-title">${escapeHtml(label)}</p>${bodyHtml}</div>`);
        } else {
          const bodyHtml = quoteLines.filter(x => x.trim()).map(p => `<p>${renderInline(p)}</p>`).join('');
          html.push(`<blockquote>${bodyHtml}</blockquote>`);
        }
        continue;
      }

      // Markdown table
      if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        const thead = `<thead><tr>${headers.map(h => `<th>${renderInline(h)}</th>`).join('')}</tr></thead>`;
        const tbody = `<tbody>${rows.map(r => `<tr>${headers.map((_, idx) => `<td>${renderInline(r[idx] || '')}</td>`).join('')}</tr>`).join('')}</tbody>`;
        html.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*[-*+]\s+/, ''));
          i++;
        }
        html.push(`<ul>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
          i++;
        }
        html.push(`<ol>${items.map(it => `<li>${renderInline(it)}</li>`).join('')}</ol>`);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^```/.test(lines[i]) &&
        !/^#{1,4}\s+/.test(lines[i]) &&
        !/^\s*>\s?/.test(lines[i]) &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !(lines[i].includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i++;
      }
      html.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
    }

    return { html: html.join('\n'), headings };
  };
})();

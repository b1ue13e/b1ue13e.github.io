/* Client-side blog data loader for Home recent posts/stats, Blog index filtering, and Markdown article reader. */
(function () {
  const root = document.body.dataset.root || '.';
  const manifestUrl = `${root}/posts/posts.json`;

  let cachedPosts = null;
  let activeCategory = 'all';
  let activeTag = 'all';
  let searchQuery = '';

  const CATEGORY_LABELS = {
    en: { all: 'All', research: 'Research', tech: 'Technical', notes: 'Notes' },
    zh: { all: '全部', research: '科研笔记', tech: '技术工程', notes: '随笔' }
  };

  function lang() {
    return typeof window.getSiteLanguage === 'function' ? window.getSiteLanguage() : 'en';
  }

  function t(key, fallback) {
    const dict = (window.siteContent && window.siteContent[lang()]) || {};
    return dict[key] || fallback || key;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function postTitle(post) {
    return lang() === 'zh' ? (post.title_zh || post.title) : post.title;
  }

  function postSummary(post) {
    return lang() === 'zh' ? (post.summary_zh || post.summary) : post.summary;
  }

  function categoryLabel(cat) {
    const map = CATEGORY_LABELS[lang()] || CATEGORY_LABELS.en;
    return map[cat] || cat;
  }

  function formatDate(dateStr) {
    if (!dateStr) return '';
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return dateStr;
    return lang() === 'zh'
      ? `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatReadTime(minutes) {
    const suffix = t('minRead', 'min read');
    return `${minutes || 1} ${suffix}`;
  }

  async function loadManifest() {
    if (cachedPosts) return cachedPosts;
    const res = await fetch(manifestUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    cachedPosts = await res.json();
    return cachedPosts;
  }

  function renderHome(posts) {
    const listEl = document.getElementById('home-recent-posts');
    const statPosts = document.getElementById('stat-posts');
    const statUpdated = document.getElementById('stat-updated');

    if (statPosts) statPosts.textContent = String(posts.length);
    if (statUpdated) statUpdated.textContent = posts[0] ? formatDate(posts[0].date) : '—';
    if (!listEl) return;

    if (!posts.length) {
      listEl.innerHTML = `<div class="axi-card empty-card">${escapeHtml(t('noPostsFound', 'No posts yet.'))}</div>`;
      return;
    }

    listEl.innerHTML = posts.slice(0, 3).map(post => {
      const href = `${root}/blog/post.html?slug=${encodeURIComponent(post.slug)}`;
      const tagsHtml = (post.tags || []).slice(0, 3).map(tag => `<span class="tag-pill">${escapeHtml(tag)}</span>`).join('');
      return (
        `<a class="axi-card post-preview-card" href="${href}">` +
          `<div class="post-preview-meta">` +
            `<time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time>` +
            `<span aria-hidden="true">·</span>` +
            `<span>${escapeHtml(categoryLabel(post.category))}</span>` +
            `<span aria-hidden="true">·</span>` +
            `<span>${escapeHtml(formatReadTime(post.readingMinutes))}</span>` +
          `</div>` +
          `<h3>${escapeHtml(postTitle(post))}</h3>` +
          `<p class="post-preview-summary">${escapeHtml(postSummary(post))}</p>` +
          (tagsHtml ? `<div class="tag-row">${tagsHtml}</div>` : '') +
        `</a>`
      );
    }).join('');
  }

  function renderBlogIndex(posts) {
    const listEl = document.getElementById('blog-post-list');
    if (!listEl) return;

    const countEl = document.getElementById('blog-count');
    const categoriesEl = document.getElementById('blog-categories');
    const tagsEl = document.getElementById('blog-tags');
    const archivesEl = document.getElementById('blog-archives');
    const searchInput = document.getElementById('blog-search');
    const catFilterBtns = [...document.querySelectorAll('#blog-category-filters [data-category]')];

    const filtered = posts.filter(post => {
      if (activeCategory !== 'all' && post.category !== activeCategory) return false;
      if (activeTag !== 'all' && !(post.tags || []).includes(activeTag)) return false;
      if (searchQuery) {
        const hay = `${post.title} ${post.title_zh || ''} ${post.summary} ${post.summary_zh || ''} ${(post.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(searchQuery)) return false;
      }
      return true;
    });

    if (countEl) {
      countEl.textContent = t('showingPosts', 'Showing {count} of {total} posts')
        .replace('{count}', String(filtered.length))
        .replace('{total}', String(posts.length));
    }

    if (searchInput) {
      searchInput.setAttribute('placeholder', t('searchPlaceholder', 'Search posts by title, topic, or tag...'));
    }

    catFilterBtns.forEach(btn => {
      const active = btn.dataset.category === activeCategory;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });

    if (!filtered.length) {
      listEl.innerHTML = `<div class="axi-card empty-card">${escapeHtml(t('noPostsFound', 'No matching posts found.'))}</div>`;
    } else {
      listEl.innerHTML = filtered.map(post => {
        const href = `./post.html?slug=${encodeURIComponent(post.slug)}`;
        const tagsHtml = (post.tags || []).map(tag =>
          `<button type="button" class="tag-pill tag-pill-btn${activeTag === tag ? ' is-active' : ''}" data-tag-pick="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
        ).join('');
        return (
          `<article class="axi-card post-card">` +
            `<a class="post-card-link" href="${href}">` +
              `<div class="post-preview-meta">` +
                `<time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time>` +
                `<span aria-hidden="true">·</span>` +
                `<span>${escapeHtml(categoryLabel(post.category))}</span>` +
                `<span aria-hidden="true">·</span>` +
                `<span>${escapeHtml(formatReadTime(post.readingMinutes))}</span>` +
              `</div>` +
              `<h2>${escapeHtml(postTitle(post))}</h2>` +
              `<p class="post-preview-summary">${escapeHtml(postSummary(post))}</p>` +
            `</a>` +
            (tagsHtml ? `<div class="tag-row">${tagsHtml}</div>` : '') +
          `</article>`
        );
      }).join('');
    }

    if (categoriesEl) {
      const catCounts = {};
      posts.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
      const cats = ['all', ...Object.keys(catCounts)];
      categoriesEl.innerHTML = cats.map(cat => {
        const count = cat === 'all' ? posts.length : catCounts[cat];
        return (
          `<button type="button" class="sidebar-item${activeCategory === cat ? ' is-active' : ''}" data-cat-pick="${escapeHtml(cat)}">` +
            `<span>${escapeHtml(categoryLabel(cat))}</span>` +
            `<span class="sidebar-count">${count}</span>` +
          `</button>`
        );
      }).join('');
    }

    if (tagsEl) {
      const tagCounts = {};
      posts.forEach(p => (p.tags || []).forEach(tag => { tagCounts[tag] = (tagCounts[tag] || 0) + 1; }));
      const allTags = Object.keys(tagCounts).sort((a, b) => tagCounts[b] - tagCounts[a] || a.localeCompare(b));
      tagsEl.innerHTML = [
        `<button type="button" class="tag-pill tag-pill-btn${activeTag === 'all' ? ' is-active' : ''}" data-tag-pick="all">${escapeHtml(t('catAll', 'All'))}</button>`,
        ...allTags.map(tag =>
          `<button type="button" class="tag-pill tag-pill-btn${activeTag === tag ? ' is-active' : ''}" data-tag-pick="${escapeHtml(tag)}">${escapeHtml(tag)} (${tagCounts[tag]})</button>`
        )
      ].join('');
    }

    if (archivesEl) {
      const yearCounts = {};
      posts.forEach(p => {
        const y = (p.date || '').slice(0, 4);
        if (y) yearCounts[y] = (yearCounts[y] || 0) + 1;
      });
      const years = Object.keys(yearCounts).sort((a, b) => b.localeCompare(a));
      archivesEl.innerHTML = years.map(y =>
        `<div class="sidebar-item sidebar-item-static"><span>${escapeHtml(y)}</span><span class="sidebar-count">${yearCounts[y]}</span></div>`
      ).join('');
    }
  }

  function bindBlogIndexEvents(posts) {
    const searchInput = document.getElementById('blog-search');
    const params = new URLSearchParams(window.location.search);
    if (params.get('category')) activeCategory = params.get('category');
    if (params.get('tag')) activeTag = params.get('tag');

    if (searchInput) {
      searchInput.addEventListener('input', () => {
        searchQuery = searchInput.value.trim().toLowerCase();
        renderBlogIndex(posts);
      });
    }

    document.addEventListener('click', event => {
      const catBtn = event.target.closest('[data-category], [data-cat-pick]');
      if (catBtn) {
        activeCategory = catBtn.dataset.category || catBtn.dataset.catPick;
        renderBlogIndex(posts);
        return;
      }
      const tagBtn = event.target.closest('[data-tag-pick]');
      if (tagBtn) {
        const chosen = tagBtn.dataset.tagPick;
        activeTag = activeTag === chosen && chosen !== 'all' ? 'all' : chosen;
        renderBlogIndex(posts);
      }
    });
  }

  async function renderPostPage(posts) {
    const bodyEl = document.getElementById('post-body');
    if (!bodyEl) return;

    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug') || (posts[0] && posts[0].slug);
    const idx = posts.findIndex(p => p.slug === slug);

    if (idx === -1) {
      document.getElementById('post-title').textContent = t('postNotFoundTitle', 'Post not found');
      document.getElementById('post-summary').textContent = '';
      bodyEl.innerHTML = `<div class="axi-card empty-card"><p>${escapeHtml(t('postNotFoundBody', 'The requested article could not be found.'))}</p><a class="soft-btn" href="./">${escapeHtml(t('backToBlog', 'Back to Blog'))}</a></div>`;
      return;
    }

    const post = posts[idx];
    const titleEl = document.getElementById('post-title');
    const summaryEl = document.getElementById('post-summary');
    const metaEl = document.getElementById('post-meta');
    const tagsEl = document.getElementById('post-tags');
    const navEl = document.getElementById('post-nav');
    const tocEl = document.getElementById('toc-nav');

    const updatePostMetaText = () => {
      const curTitle = postTitle(post);
      titleEl.textContent = curTitle;
      summaryEl.textContent = postSummary(post);
      document.title = `${curTitle} | ${t('brandName', "Junyu's Blog")}`;
      if (metaEl) {
        metaEl.innerHTML =
          `<time datetime="${escapeHtml(post.date)}">${escapeHtml(formatDate(post.date))}</time>` +
          `<span aria-hidden="true">·</span>` +
          `<span>${escapeHtml(categoryLabel(post.category))}</span>` +
          `<span aria-hidden="true">·</span>` +
          `<span>${escapeHtml(formatReadTime(post.readingMinutes))}</span>`;
      }
      if (tagsEl) {
        tagsEl.innerHTML = (post.tags || []).map(tag =>
          `<a class="tag-pill" href="./?tag=${encodeURIComponent(tag)}"># ${escapeHtml(tag)}</a>`
        ).join('');
      }
      if (navEl) {
        const newer = idx > 0 ? posts[idx - 1] : null;
        const older = idx < posts.length - 1 ? posts[idx + 1] : null;
        navEl.innerHTML = [
          older
            ? `<a class="axi-card post-nav-card" href="./post.html?slug=${encodeURIComponent(older.slug)}"><span class="post-nav-dir">← ${escapeHtml(t('olderPost', 'Previous'))}</span><strong>${escapeHtml(postTitle(older))}</strong></a>`
            : '<div></div>',
          newer
            ? `<a class="axi-card post-nav-card post-nav-next" href="./post.html?slug=${encodeURIComponent(newer.slug)}"><span class="post-nav-dir">${escapeHtml(t('newerPost', 'Next'))} →</span><strong>${escapeHtml(postTitle(newer))}</strong></a>`
            : '<div></div>'
        ].join('');
      }
    };

    updatePostMetaText();

    const mdRes = await fetch(`${root}/${post.file}`);
    if (!mdRes.ok) {
      bodyEl.innerHTML = `<div class="axi-card empty-card">${escapeHtml(t('postLoadError', 'Unable to load article markdown.'))}</div>`;
      return;
    }
    const mdText = await mdRes.text();
    const rendered = window.renderMarkdown(mdText);
    bodyEl.innerHTML = rendered.html;

    bodyEl.querySelectorAll('.code-copy-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const code = btn.closest('.code-block').querySelector('code');
        try {
          await navigator.clipboard.writeText(code ? code.textContent : '');
          btn.textContent = t('copiedLabel', 'Copied');
          setTimeout(() => { btn.textContent = t('copyLabel', 'Copy'); }, 1500);
        } catch {
          btn.textContent = t('copyLabel', 'Copy');
        }
      });
    });

    if (tocEl) {
      tocEl.innerHTML = rendered.headings.map((h, i) =>
        `<li><a class="toc-link${h.level === 3 ? ' toc-link-h3' : ''}${i === 0 ? ' is-active' : ''}" href="#${escapeHtml(h.id)}" data-toc="${escapeHtml(h.id)}">${escapeHtml(h.text)}</a></li>`
      ).join('');
      if (typeof window.refreshScrollSpy === 'function') {
        window.refreshScrollSpy();
      }
    }

    document.addEventListener('site:languagechange', updatePostMetaText);
  }

  async function init() {
    try {
      const posts = await loadManifest();
      renderHome(posts);
      if (document.getElementById('blog-post-list')) {
        bindBlogIndexEvents(posts);
        renderBlogIndex(posts);
      }
      if (document.getElementById('post-body')) {
        await renderPostPage(posts);
      }
      document.addEventListener('site:languagechange', () => {
        renderHome(posts);
        if (document.getElementById('blog-post-list')) {
          renderBlogIndex(posts);
        }
      });
    } catch (err) {
      const homeEl = document.getElementById('home-recent-posts');
      const blogEl = document.getElementById('blog-post-list');
      if (homeEl) homeEl.innerHTML = `<div class="axi-card empty-card">Unable to load posts.</div>`;
      if (blogEl) blogEl.innerHTML = `<div class="axi-card empty-card">Unable to load posts.</div>`;
      console.error(err);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

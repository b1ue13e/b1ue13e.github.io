const translations = window.siteContent;
const translatedElements = [...document.querySelectorAll('[data-i18n]')];
for (const element of translatedElements) {
  translations.en[element.dataset.i18n] = element.innerHTML;
}

let language = localStorage.getItem('junyu-site-language') === 'zh' ? 'zh' : 'en';
let themeMode = localStorage.getItem('junyu-site-theme') || 'system';
if (!['system', 'light', 'dark'].includes(themeMode)) themeMode = 'system';
let activeFilter = 'all';

const header = document.querySelector('.site-header');
const menuButton = document.querySelector('.nav-toggle');
const languageButton = document.querySelector('#language-toggle');
const languageLabel = languageButton.querySelector('.lang-label');
const themeButton = document.querySelector('#theme-toggle');
const themeMedia = window.matchMedia('(prefers-color-scheme: dark)');
const filterButtons = [...document.querySelectorAll('[data-filter]')];
const projects = [...document.querySelectorAll('.research-item')];
const toTopButton = document.querySelector('#to-top-btn');
const toTopPercent = document.querySelector('#to-top-percent');
const tocLinks = [...document.querySelectorAll('.toc-link')];
const trackedSections = tocLinks
  .map(link => document.getElementById(link.dataset.toc))
  .filter(Boolean);

function updateFilterStatus() {
  const count = projects.filter(project => !project.hidden).length;
  document.querySelector('#filter-status').textContent = translations[language].filterCount.replace('{count}', count);
}

function updateThemeButtonLabel() {
  const key = themeMode === 'light' ? 'themeLight' : themeMode === 'dark' ? 'themeDark' : 'themeSystem';
  const label = translations[language][key];
  themeButton.setAttribute('aria-label', label);
  themeButton.setAttribute('title', label);
}

function applyTheme(nextMode) {
  themeMode = nextMode;
  const resolved = themeMode === 'system' ? (themeMedia.matches ? 'dark' : 'light') : themeMode;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  document.documentElement.dataset.theme = themeMode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', resolved === 'dark' ? '#0B0B10' : '#FCFCFD');
  localStorage.setItem('junyu-site-theme', themeMode);
  updateThemeButtonLabel();
}

function setMenu(open) {
  header.classList.toggle('nav-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.textContent = open ? translations[language].close : translations[language].menu;
}

function setLanguage(nextLanguage) {
  language = nextLanguage;
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.title = translations[language].pageTitle;
  for (const element of translatedElements) {
    element.innerHTML = translations[language][element.dataset.i18n];
  }
  languageLabel.textContent = language === 'en' ? '中文' : 'EN';
  languageButton.setAttribute('aria-label', language === 'en' ? 'Switch to Chinese' : 'Switch to English');
  menuButton.textContent = header.classList.contains('nav-open') ? translations[language].close : translations[language].menu;
  toTopButton.setAttribute('aria-label', translations[language].backToTopLabel);
  document.querySelector('#contact-status').textContent = '';
  localStorage.setItem('junyu-site-language', language);
  updateThemeButtonLabel();
  updateFilterStatus();
}

function updateScrollUI() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  header.classList.toggle('is-scrolled', scrollTop > 20);

  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const percent = docHeight > 0 ? Math.min(100, Math.max(0, Math.round((scrollTop / docHeight) * 100))) : 0;
  toTopButton.dataset.show = scrollTop > 240 ? 'true' : 'false';
  toTopButton.classList.toggle('at-end', percent >= 95);
  toTopPercent.textContent = `${percent}%`;

  if (!trackedSections.length) return;
  const offset = 150;
  let activeIndex = 0;
  for (let i = 0; i < trackedSections.length; i++) {
    if (trackedSections[i].getBoundingClientRect().top <= offset) {
      activeIndex = i;
    }
  }
  if (docHeight > 0 && scrollTop + 8 >= docHeight) {
    activeIndex = trackedSections.length - 1;
  }
  tocLinks.forEach((link, idx) => {
    link.classList.toggle('is-active', idx === activeIndex);
    link.classList.toggle('is-read', idx < activeIndex);
  });
}

languageButton.addEventListener('click', () => setLanguage(language === 'en' ? 'zh' : 'en'));
themeButton.addEventListener('click', () => {
  const order = ['system', 'light', 'dark'];
  const next = order[(order.indexOf(themeMode) + 1) % order.length];
  applyTheme(next);
});
themeMedia.addEventListener('change', () => {
  if (themeMode === 'system') applyTheme('system');
});

menuButton.addEventListener('click', () => setMenu(!header.classList.contains('nav-open')));
document.querySelectorAll('#primary-nav a').forEach(link => link.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && header.classList.contains('nav-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    activeFilter = button.dataset.filter;
    for (const candidate of filterButtons) {
      const active = candidate === button;
      candidate.classList.toggle('is-active', active);
      candidate.setAttribute('aria-pressed', String(active));
    }
    for (const project of projects) {
      project.hidden = activeFilter !== 'all' && project.dataset.theme !== activeFilter;
    }
    updateFilterStatus();
  });
}

document.querySelector('#copy-email').addEventListener('click', async () => {
  const status = document.querySelector('#contact-status');
  try {
    await navigator.clipboard.writeText('ljylikezmn999@gmail.com');
    status.textContent = translations[language].emailCopied;
  } catch {
    status.textContent = translations[language].copyUnavailable;
  }
});

toTopButton.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
});

window.addEventListener('scroll', updateScrollUI, { passive: true });
window.addEventListener('resize', updateScrollUI, { passive: true });

setLanguage(language);
applyTheme(themeMode);
updateScrollUI();

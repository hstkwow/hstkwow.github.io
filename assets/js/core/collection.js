// Shared layout for Projects, Blog, and their documents.
import { $, escapeHTML as esc } from './dom.js?v=d253863f81';

export function mountCollection({ label, tocId }) {
  const host = $('main-content');
  host.innerHTML = `
    <aside class="library" aria-label="${esc(label)} navigation">
      <div class="sticky">
        <p id="collection-count" class="count" role="status"></p>
        <div id="paper-links" class="paper-links"></div>
      </div>
    </aside>
    <div class="reading-content">
      <div class="document-tools" hidden>
        <a class="back-library"></a>
        <div class="document-actions">
          <button class="copy-link" type="button" aria-label="Copy link to this page">Copy link</button>
          <details class="compact-toc">
            <summary>Contents</summary>
          </details>
        </div>
      </div>
      <div id="detail" aria-live="polite"></div>
    </div>
    <aside class="toc" aria-label="On this page" hidden>
      <div class="sticky">
        <div class="label">On this page</div>
        <nav id="${esc(tocId)}" aria-label="Document sections"></nav>
      </div>
    </aside>`;
  const tools = host.querySelector('.document-tools');
  const back = tools.querySelector('a');
  const drawer = tools.querySelector('details');
  const copy = tools.querySelector('.copy-link');
  const side = host.querySelector('.toc');
  const scroller = side.querySelector('.sticky');
  const toc = $(tocId);
  const compact = matchMedia('(max-width: 1050px)');
  const bar = document.querySelector('.scan-progress');
  let lastSearch = location.search;
  let articleWidth = 0, articleHeight = 0;
  let pinned = null;
  function navigate(target) {
    const url = new URL(target, location.href);
    if (url.href === location.href) return;
    lastSearch = url.search;
    history.pushState(null, '', url);
    renderPage();
    if (!url.hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }
  function start(render) {
    renderPage = render;
    host.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (!link || link.target || event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname ||
          (url.search === location.search && url.hash)) return;
      event.preventDefault();
      navigate(url);
      $('detail').querySelector('h1')?.focus({ preventScroll: true });
    });
    addEventListener('popstate', () => {
      if (lastSearch === location.search) return; // Let the browser handle fragment history.
      lastSearch = location.search;
      // The browser may restore the previous list position after the cached
      // body was inserted. Resolve a document deep link after that restoration.
      const route = location.href;
      Promise.resolve(renderPage()).then(() => {
        if (location.hash) requestAnimationFrame(() => {
          if (route === location.href) revealFragment();
        });
      });
    });
    renderPage();
  }
  let renderPage;
  let sections = [], active = null, article = null, pending = false;

  function placeContents() {
    drawer.open = false;
    const hasSections = sections.length > 0;
    side.hidden = compact.matches || !hasSections;
    drawer.hidden = !compact.matches || !hasSections;
    (compact.matches ? drawer : scroller).append(toc);
    host.classList.toggle('with-toc', hasSections && !compact.matches);
  }
  compact.addEventListener('change', placeContents);
  drawer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && drawer.open) {
      drawer.open = false;
      drawer.querySelector('summary').focus();
    }
  });
  let copyTimer;
  copy.addEventListener('click', async () => {
    const value = location.href;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else throw new Error('Clipboard API unavailable');
    } catch {
      const area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
      document.body.append(area);
      area.select();
      try { document.execCommand('copy'); } catch {}
      area.remove();
    }
    copy.textContent = 'Copied';
    copy.setAttribute('aria-label', 'Page link copied');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      copy.textContent = 'Copy link';
      copy.setAttribute('aria-label', 'Copy link to this page');
    }, 1700);
  });
  toc.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    // Collapse before the browser calculates the fragment's scroll position.
    drawer.open = false;
    $(link.dataset.target)?.focus({ preventScroll: true });
  });

  function update() {
    pending = false;
    if (!article) return;
    const target = fragmentTarget();
    // A responsive reflow can move an anchored section by many screens.
    // Only follow the link while the reader is still at its heading.
    const { clientWidth: width, clientHeight: height } = article;
    if (pinned && target === pinned && (articleWidth !== width || articleHeight !== height)) {
      revealFragment();
    }
    articleWidth = width;
    articleHeight = height;
    const box = article.getBoundingClientRect();
    const edge = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    const atEnd = scrollY > 0 && document.documentElement.scrollHeight - innerHeight - scrollY <= 2;
    if (bar) {
      const progress = (edge - box.top) / Math.max(1, box.height - innerHeight + edge);
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
    }
    if (!sections.length) return;
    let current = sections[0];
    for (const section of sections) {
      if (atEnd || section.heading.getBoundingClientRect().top <= edge + 24) current = section;
      else break;
    }
    if (atEnd && target && target.getBoundingClientRect().top >= edge - 1) {
      current = sections.find(section => section.heading === target) || current;
    }
    pinned = current.heading === target &&
      (atEnd || Math.abs(target.getBoundingClientRect().top - edge) < 12) ? target : null;
    if (current === active) return;
    active?.link.removeAttribute('aria-current');
    active = current;
    active.link.setAttribute('aria-current', 'location');
    if (!side.hidden) {
      const a = active.link.getBoundingClientRect(), s = scroller.getBoundingClientRect();
      if (a.bottom > s.bottom) scroller.scrollTop += a.bottom - s.bottom;
      else if (a.top < s.top) scroller.scrollTop -= s.top - a.top;
    }
  }
  function schedule() {
    if (article && !pending) { pending = true; requestAnimationFrame(update); }
  }
  const observer = new ResizeObserver(schedule);
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule);
  addEventListener('hashchange', schedule);

  function reset(returnLink = null) {
    observer.disconnect();
    article = active = pinned = null;
    sections = [];
    toc.replaceChildren();
    if (bar) bar.style.transform = 'scaleX(0)';
    host.classList.toggle('is-document', Boolean(returnLink));
    tools.hidden = !returnLink;
    if (returnLink) {
      back.textContent = '← ' + returnLink.label;
      back.href = returnLink.href;
    }
    placeContents();
  }

  function attach(container) {
    article = container;
    for (const code of article.querySelectorAll('pre > code')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy';
      button.textContent = 'Copy';
      button.setAttribute('aria-label', 'Copy code');
      let timer;
      button.onclick = async () => {
        try {
          await navigator.clipboard.writeText(code.textContent);
          button.textContent = 'Copied';
        } catch { button.textContent = 'Failed'; }
        button.setAttribute('aria-label', button.textContent);
        clearTimeout(timer);
        timer = setTimeout(() => {
          button.textContent = 'Copy';
          button.setAttribute('aria-label', 'Copy code');
        }, 1700);
      };
      code.after(button);
    }
    const headings = [...article.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => h.id);
    const level = h => Number(h.tagName[1]);
    const base = Math.min(...headings.map(level));
    sections = headings.map(heading => {
      const link = document.createElement('a');
      heading.tabIndex = -1;
      link.href = '#' + encodeURIComponent(heading.id);
      link.dataset.target = heading.id;
      link.textContent = heading.textContent;
      link.style.setProperty('--depth', level(heading) - base);
      toc.append(link);
      return { heading, link };
    });
    placeContents();
    observer.observe(article);
    update();
  }
  return { reset, attach, start, navigate };
}

// Same-document fragment navigation is native. Initial deep links need the
// asynchronous Markdown body to be in the document before we can resolve them.
function fragmentTarget() {
  if (!location.hash) return null;
  try {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    return target && $('detail').contains(target) ? target : null;
  } catch { return null; }
}
export function revealFragment() {
  fragmentTarget()?.scrollIntoView({ block: 'start', behavior: 'instant' });
}

export function collectionHeader({ title, eyebrow, description, count }) {
  return `<header class="reading-head">
    <div class="eyebrow">${esc(eyebrow)}</div>
    <h1 tabindex="-1">${esc(title)}</h1>
    <p>${esc(description)}</p>
    <span class="index-count">${esc(count)}</span>
  </header>`;
}

export function renderCollectionNav({ items, selectedId }) {
  $('collection-count').textContent = 'Browse';
  const list = $('paper-links');
  list.replaceChildren();
  const add = (title, id) => {
    const link = document.createElement('a');
    link.textContent = title;
    link.href = 'projects.html' + (id ? '?project=' + encodeURIComponent(id) : '');
    if (id === selectedId) link.setAttribute('aria-current', 'page');
    list.append(link);
  };
  add('All projects', null);
  for (const item of items) add(item.title, item.id);
}

export function renderCollectionFilters({ items, category, tag, labels, onChange }) {
  const host = $('paper-links');
  const focus = host.contains(document.activeElement) && document.activeElement.dataset.filter;
  host.replaceChildren();
  $('collection-count').textContent = 'Browse';
  const add = (parent, title, id, selected, change) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.dataset.filter = id;
    button.setAttribute('aria-pressed', String(selected));
    button.onclick = change;
    parent.append(button);
    if (focus === id) button.focus({ preventScroll: true });
    return button;
  };
  for (const [kind, title] of Object.entries(labels)) {
    const amount = items.filter(n => kind === 'all' || n.kind === kind).length;
    const button = add(host, title, kind, category === kind, () => onChange(kind, ''));
    const count = document.createElement('span');
    count.textContent = amount;
    button.append(' ', count);
  }
  const tags = [...new Set(items.filter(n => category === 'all' || n.kind === category).flatMap(n => n.tags))].sort();
  if (!tags.length) return;
  const group = document.createElement('div');
  group.className = 'collection-tags';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Filter by tag');
  host.append(group);
  for (const value of ['', ...tags]) {
    add(group, value || 'All tags', 'tag-' + value, tag === value, () => onChange(category, value));
  }
}

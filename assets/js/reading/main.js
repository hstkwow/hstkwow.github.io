// Blog collection and article viewer.
import '../core/site.js?v=fb28fff064';
import { $, escapeHTML } from '../core/dom.js?v=d253863f81';
import { loadManifest, loadNote } from '../core/data.js?v=684d499f1f';
import { typeset, clearMath } from './math.js?v=436fb72366';
import { openImage } from './lightbox.js?v=bb6309a0d7';
import { scramble } from '../core/fx.js?v=60a4176a41';
import { mountCollection, collectionHeader, renderCollectionFilters, revealFragment } from '../core/collection.js?v=4f45c99a82';

const collection = mountCollection({ label: 'Blog', tocId: 'toc-links' });

let notes, category = 'all', revision = 0;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: 'short',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const shortDateFormat = new Intl.DateTimeFormat('en', {
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  timeZone: 'Asia/Shanghai',
});
const date = value => value ? dateFormat.format(new Date(value)) : 'Not recorded';
const postDate = note => {
  const raw = note.updated_at || note.published_at || note.date || note.started_at;
  return raw ? shortDateFormat.format(new Date(raw)) : '';
};

function span(seconds) {
  if (seconds == null) return 'In progress';
  const minutes = Math.max(1, Math.round(seconds / 60));
  const days = Math.floor(minutes / 1440), hours = Math.floor(minutes % 1440 / 60), mins = minutes % 60;
  return [days ? days + 'd' : '', hours ? hours + 'h' : '', mins ? mins + 'm' : ''].filter(Boolean).join(' ');
}

const labels = { all: 'All posts', blog: 'Articles', concept: 'Notes' };
const kindLabel = kind => ({ blog: 'Article', concept: 'Note', paper: 'Paper note' })[kind] || kind;
let activeTag = '';
const tags = note => note.tags.map(t => '<span>' + escapeHTML(t) + '</span>').join('');

function candidates() {
  return notes.filter(n =>
    (category === 'all' || n.kind === category)
    && (!activeTag || n.tags.includes(activeTag))
  );
}

function blogURL(note, kind = category, tag = activeTag) {
  const params = new URLSearchParams();
  if (note) params.set('note', note.id);
  if (kind !== 'all') params.set('view', kind === 'concept' ? 'concepts' : kind);
  if (tag) params.set('tag', tag);
  return 'blog.html' + (params.toString() ? '?' + params : '');
}

function articleNavHTML(note) {
  const list = candidates();
  const idx = list.findIndex(n => n.id === note.id);
  if (idx < 0 || list.length < 2) return '';
  const prev = list[idx - 1], next = list[idx + 1];
  if (!prev && !next) return '';
  return `<nav class="article-nav" aria-label="Adjacent posts">${prev ? `<a class="prev" href="${escapeHTML(blogURL(prev))}" data-id="${escapeHTML(prev.id)}"><span>← Previous</span><strong>${escapeHTML(prev.title)}</strong></a>` : ''}${next ? `<a class="next" href="${escapeHTML(blogURL(next))}" data-id="${escapeHTML(next.id)}"><span>Next →</span><strong>${escapeHTML(next.title)}</strong></a>` : ''}</nav>`;
}

async function show(note) {
  collection.reset({ label: category === 'all' && !activeTag ? 'All posts' : 'Back to results', href: blogURL() });
  const version = revision;
  document.title = `${note.title} · Blog · HSTK`;
  const published = postDate(note);
  const meta = note.kind === 'paper'
    ? `<dl class="note-dates"><div><dt>Started</dt><dd>${escapeHTML(date(note.started_at))}</dd></div><div><dt>Finished</dt><dd>${note.finished_at ? escapeHTML(date(note.finished_at)) : 'In progress'}</dd></div><div><dt>Reading span</dt><dd>${note.started_at ? escapeHTML(span(note.span_seconds)) : 'Not recorded'}</dd></div></dl><p class="timing-note">UTC+08:00 · Elapsed time includes breaks.</p>`
    : published ? `<p class="timing-note">Updated ${escapeHTML(published)}</p>` : '';

  $('detail').innerHTML = `<article class="note-article"><div class="note-heading"><div class="paper-meta">${escapeHTML(kindLabel(note.kind).toUpperCase())} / ${escapeHTML(note.topic)} / ~${note.minutes} MIN READ</div><h1 tabindex="-1" class="paper-title">${escapeHTML(note.title)}</h1>${note.summary ? '<p>' + escapeHTML(note.summary) + '</p>' : ''}<div class="tags">${tags({ ...note, tags: note.tags.filter(t => t.toLowerCase() !== note.topic.toLowerCase()) })}</div><div class="note-info">${note.paper_url ? '<p class="note-source"><a href="' + escapeHTML(note.paper_url) + '" target="_blank" rel="noopener noreferrer">Original paper</a></p>' : ''}${note.publication_status ? '<p class="timing-note">' + escapeHTML(note.publication_status) + '</p>' : ''}${meta}</div></div><div class="markdown-body loading" lang="zh-CN" aria-busy="true"><div class="scan-skeleton" aria-hidden="true"><span></span><span></span><span></span><span></span></div></div></article>`;
  scramble($('detail').querySelector('.paper-meta'), 650);
  let body;
  try { body = await loadNote(note); }
  catch {
    if (version !== revision) return;
    $('detail').querySelector('.markdown-body').outerHTML = '<p class="empty">This post could not be loaded. Check your connection and try again.</p>';
    return;
  }
  if (version !== revision) return;

  const container = $('detail').querySelector('.markdown-body');
  container.innerHTML = body.html;
  container.classList.remove('loading');
  container.removeAttribute('aria-busy');
  collection.attach(container);

  const navHTML = articleNavHTML(note);
  if (navHTML) container.insertAdjacentHTML('afterend', navHTML);

  for (const image of container.querySelectorAll('img')) {
    image.tabIndex = 0;
    image.setAttribute('role', 'button');
    image.setAttribute('aria-label', 'Enlarge image: ' + (image.alt || 'figure'));
    image.addEventListener('click', () => openImage(image));
    image.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openImage(image); } });
  }
  const initialHash = location.hash;
  revealFragment();
  const initialScroll = scrollY;
  if (note.has_math) {
    try {
      await typeset(container);
      if (version === revision && location.hash === initialHash && scrollY === initialScroll) revealFragment();
    } catch {
      if (version !== revision) return;
      const p = document.createElement('p');
      p.className = 'timing-note';
      p.textContent = 'Some equations could not be rendered; the original TeX remains available.';
      $('detail').append(p);
    }
  }
}

function noteCard(note) {
  const stamp = note.updated_at || note.published_at || note.date || note.started_at;
  const otherTags = note.tags.filter(t => t.toLowerCase() !== note.topic.toLowerCase());
  return `<a class="note-card" data-id="${escapeHTML(note.id)}" href="${escapeHTML(blogURL(note))}">
    <div class="blog-entry-meta">
      <span class="entry-kind">${escapeHTML(kindLabel(note.kind))} · ${escapeHTML(note.topic)}</span>
      ${stamp ? `<time datetime="${escapeHTML(stamp)}">Updated ${escapeHTML(postDate(note))}</time>` : ''}
      <span>${note.minutes} min read</span>
    </div>
    <h2>${escapeHTML(note.title)}</h2>
    ${note.summary ? `<p>${escapeHTML(note.summary)}</p>` : ''}
    ${otherTags.length ? `<div class="tags">${tags({ tags: otherTags })}</div>` : ''}
  </a>`;
}

function overview() {
  collection.reset();
  document.title = 'Blog · HSTK';
  const matches = candidates();
  const filtered = category !== 'all' || activeTag;
  const count = `${matches.length} ${matches.length === 1 ? 'post' : 'posts'}`;
  $('detail').innerHTML = collectionHeader({
    title: 'Blog', eyebrow: 'THE JOURNAL',
    description: 'Articles and notes on computer vision, image fusion and software.',
    count,
  }) + `<div class="note-cards">${matches.map(noteCard).join('')}</div>`;
  if (!matches.length) {
    $('detail').insertAdjacentHTML('beforeend', filtered
      ? '<p class="empty">No matching posts. <a href="blog.html">Clear filters</a></p>'
      : '<p class="empty">New posts are on the way.</p>');
  }
  scramble($('detail').querySelector('.eyebrow'), 700);
}

function route() {
  revision++;
  clearMath($('detail'));
  const params = new URL(location.href).searchParams;
  const id = params.get('note'), view = params.get('view');
  category = view === 'concepts' ? 'concept' : Object.hasOwn(labels, view) ? view : 'all';
  activeTag = params.get('tag') || '';
  const note = notes.find(n => n.id === id);
  if (note && !candidates().includes(note)) { category = 'all'; activeTag = ''; }
  renderCollectionFilters({
    items: notes, category, tag: activeTag, labels,
    onChange: (kind, tag) => collection.navigate(blogURL(null, kind, tag)),
  });
  if (note) return show(note);
  overview();
  if (id) {
    const error = document.createElement('p');
    error.className = 'empty';
    error.textContent = 'This post was not found. Choose one from the collection.';
    $('detail').prepend(error);
  }
}

try {
  notes = await loadManifest();
} catch {
  $('detail').innerHTML = '<p class="empty">The blog index could not be loaded. <a href="blog.html">Try again</a></p>';
  $('main-content').classList.add('load-error');
}
if (notes) collection.start(route);

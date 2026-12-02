// One page shell and navigation renderer for Projects and Blog.
import { escapeHTML as esc } from './dom.js';
export function mountCollection({ label, tocId }) {
  const host = document.getElementById('main-content');
  host.innerHTML = `<aside class="library" aria-label="${esc(label)} navigation"><div class="sticky"><p id="collection-count" class="count" role="status" aria-live="polite"></p><div id="paper-links" class="paper-links"></div></div></aside><div class="reading-content"><div id="detail" aria-live="polite"></div></div><aside class="toc" aria-label="On this page"><div class="sticky"><div class="label">On this page</div><nav id="${esc(tocId)}" aria-label="Document sections"></nav></div></aside>`;
}
export function collectionHeader({ title, eyebrow, description }) {
  return `<header class="reading-head collection-intro"><div class="eyebrow">${esc(eyebrow)}</div><h1>${esc(title)}</h1><p>${esc(description)}</p></header>`;
}
export function renderCollectionNav({ items, selectedId, allLabel, noun, onAll, onSelect }) {
  document.getElementById('collection-count').textContent = `${items.length} ${items.length === 1 ? noun : noun + 's'}`;
  const list = document.getElementById('paper-links'); list.replaceChildren();
  const add = (title, id, click) => {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = title;
    button.setAttribute('aria-current', String(id === selectedId));
    if (id) button.dataset.id = id;
    button.onclick = click; list.append(button);
  };
  add(allLabel, null, onAll);
  for (const item of items) add(item.title, item.id, () => onSelect(item));
}

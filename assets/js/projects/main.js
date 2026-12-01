// Project metadata and README snapshots are refreshed at build time.
import '../core/site.js';
import { $, escapeHTML as esc } from '../core/dom.js';
let projects = [];
try {
  const response = await fetch(new URL('../../data/projects.json', import.meta.url), { cache: 'no-cache' });
  if (!response.ok) throw Error(response.status);
  projects = await response.json();
} catch {
  $('detail').textContent = 'Projects could not be loaded. Please refresh to try again.';
}

let revision = 0;
const requested = () => new URL(location.href).searchParams.get('project');
let selected = requested();
const bodies = new Map();
const toc = $('project-toc');
let headings = [], tocQueued = false;
function updateToc() {
  tocQueued = false;
  if (!headings.length) return;
  let current = headings[0].id;
  for (const heading of headings) {
    if (heading.getBoundingClientRect().top <= 132) current = heading.id;
    else break;
  }
  for (const link of toc.querySelectorAll('a')) {
    const active = link.dataset.target === current;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', () => {
  if (!tocQueued) { tocQueued = true; requestAnimationFrame(updateToc); }
}, { passive: true });
addEventListener('resize', updateToc);

function choose(id) {
  const url = new URL(location.href); url.hash = '';
  if (id) url.searchParams.set('project', id); else url.searchParams.delete('project');
  history.pushState({}, '', url); selected = id; render();
}

async function render() {
  const version = ++revision;
  const query = $('search').value.trim().toLowerCase();
  const matches = projects.filter(p => [p.title, p.summary, p.topic, ...p.tags].join(' ').toLowerCase().includes(query));
  $('count').textContent = `${matches.length} ${matches.length === 1 ? 'project' : 'projects'}`;
  $('paper-links').replaceChildren();
  const all = document.createElement('button'); all.type = 'button'; all.textContent = 'All projects';
  all.setAttribute('aria-current', String(!selected));
  all.onclick = () => { $('search').value = ''; choose(null); };
  $('paper-links').append(all);
  for (const project of matches) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = project.title;
    button.setAttribute('aria-current', String(selected === project.id));
    button.onclick = () => choose(project.id); $('paper-links').append(button);
  }
  toc.replaceChildren(); headings = [];
  const project = matches.find(p => p.id === selected);
  document.body.classList.toggle('project-detail', Boolean(project));
  document.title = project ? `${project.title} · Projects · HSTK` : 'Projects · HSTK';
  if (!project) {
    $('detail').innerHTML = `<div class="project-index">${matches.map(p => `<a class="project-item" href="projects.html?project=${encodeURIComponent(p.id)}"><h2>${esc(p.title)}</h2>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}<div class="project-meta"><span>${esc(p.language || p.topic)}</span><span>★ ${esc(p.stars)}</span></div></a>`).join('') || '<p class="empty">No matching projects.</p>'}</div>`;
    return;
  }
  $('detail').innerHTML = `<article class="project-entry"><header class="project-header"><div class="project-title-row"><h2>${esc(project.title)}</h2><div class="project-meta"><span>${esc(project.language)}</span><span>★ ${esc(project.stars)}</span><a href="${esc(project.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a></div></div>${project.summary ? `<p>${esc(project.summary)}</p>` : ''}</header><div class="markdown-body" aria-busy="true">Loading README…</div></article>`;
  try {
    if (!bodies.has(project.id)) bodies.set(project.id, fetch(`${project.readme}?v=${project.version}`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { bodies.delete(project.id); throw e; }));
    const body = await bodies.get(project.id);
    if (version !== revision) return;
    const container = $('detail').querySelector('.markdown-body'); container.innerHTML = body.html; container.removeAttribute('aria-busy');
    headings = [...container.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(h => h.id);
    const baseLevel = Math.min(...headings.map(h => Number(h.tagName.slice(1))));
    for (const heading of headings) {
      const a = document.createElement('a'); a.href = '#' + encodeURIComponent(heading.id);
      a.textContent = heading.textContent; a.dataset.target = heading.id;
      a.className = 'project-toc-entry';
      a.style.setProperty('--depth', Number(heading.tagName.slice(1)) - baseLevel); toc.append(a);
    }
    updateToc();
    container.addEventListener('load', updateToc, true);
  } catch {
    if (version === revision) $('detail').querySelector('.markdown-body').textContent = 'README could not be loaded. Open GitHub to view the documentation.';
  }
}
$('detail').addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0 || a.target) return;
  const url = new URL(a.href, location.href);
  if (url.origin === location.origin && url.pathname === location.pathname && !url.hash) { e.preventDefault(); choose(url.searchParams.get('project')); }
});
$('search').addEventListener('input', render);
addEventListener('popstate', () => { selected = requested(); render(); });
render();

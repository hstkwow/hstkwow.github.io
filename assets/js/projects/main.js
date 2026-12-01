// Project metadata and README snapshots are refreshed at build time.
import '../core/site.js';
import { $, escapeHTML as esc } from '../core/dom.js';
import projects from '../../data/projects.js';

let topic = 'All projects', revision = 0;
const requested = () => new URL(location.href).searchParams.get('project');
let selected = requested();
const bodies = new Map();
const toc = $('project-toc');

function choose(id) {
  const url = new URL(location.href); url.hash = '';
  if (id) url.searchParams.set('project', id); else url.searchParams.delete('project');
  history.pushState({}, '', url); selected = id; render();
}

async function render() {
  const version = ++revision;
  $('filters').replaceChildren();
  for (const label of ['All projects', ...new Set(projects.map(p => p.topic))]) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = label;
    button.setAttribute('aria-pressed', String(topic === label));
    button.onclick = () => { topic = label; selected = null; render(); };
    $('filters').append(button);
  }
  const query = $('search').value.trim().toLowerCase();
  const matches = projects.filter(p => (topic === 'All projects' || p.topic === topic) && [p.title, p.summary, p.topic, ...p.tags].join(' ').toLowerCase().includes(query));
  $('count').textContent = `${matches.length} ${matches.length === 1 ? 'project' : 'projects'}`;
  $('paper-links').replaceChildren();
  for (const project of matches) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = project.title;
    button.setAttribute('aria-current', String(selected === project.id));
    button.onclick = () => choose(project.id); $('paper-links').append(button);
  }
  toc.replaceChildren();
  const project = matches.find(p => p.id === selected);
  document.title = project ? `${project.title} · Projects · HSTK` : 'Projects · HSTK';
  if (!project) {
    $('detail').innerHTML = `<div class="project-index">${matches.map(p => `<a class="project-item" href="projects.html?project=${encodeURIComponent(p.id)}"><h2>${esc(p.title)}</h2>${p.summary ? `<p>${esc(p.summary)}</p>` : ''}<div class="project-meta"><span>${esc(p.language || p.topic)}</span><span>★ ${esc(p.stars)}</span></div></a>`).join('') || '<p class="empty">No matching projects.</p>'}</div>`;
    return;
  }
  $('detail').innerHTML = `<article class="project-entry"><a class="back-library" href="projects.html">← All projects</a><header class="project-header"><h2>${esc(project.title)}</h2>${project.summary ? `<p>${esc(project.summary)}</p>` : ''}<div class="project-meta"><span>${esc(project.language)}</span><span>★ ${esc(project.stars)}</span><a href="${esc(project.repo)}" target="_blank" rel="noopener noreferrer">GitHub</a></div></header><div class="markdown-body" aria-busy="true">Loading README…</div></article>`;
  try {
    if (!bodies.has(project.id)) bodies.set(project.id, fetch(`${project.readme}?v=${project.version}`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { bodies.delete(project.id); throw e; }));
    const body = await bodies.get(project.id);
    if (version !== revision) return;
    const container = $('detail').querySelector('.markdown-body'); container.innerHTML = body.html; container.removeAttribute('aria-busy');
    for (const heading of body.toc) {
      const a = document.createElement('a'); a.href = '#' + encodeURIComponent(heading.id); a.textContent = heading.title; toc.append(a);
    }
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
addEventListener('popstate', () => { selected = requested(); topic = 'All projects'; $('search').value = ''; render(); });
render();

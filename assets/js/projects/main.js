// Project metadata and README snapshots are refreshed at build time.
import '../core/site.js?v=fb28fff064';
import { $, escapeHTML as esc } from '../core/dom.js?v=d253863f81';
import { loadProjects } from '../core/data.js?v=684d499f1f';
import { scramble } from '../core/fx.js?v=60a4176a41';
import { mountCollection, collectionHeader, renderCollectionNav, revealFragment } from '../core/collection.js?v=e92bed2a1f';

const collection = mountCollection({ label: 'Projects', tocId: 'project-toc' });
const detail = $('detail');
const bodies = new Map();
let projects;

function projectMeta(project, showLink = false) {
  return `<div class="project-meta">
    ${project.language ? `<span class="language">${esc(project.language)}</span>` : ''}
    <span aria-label="${esc(project.stars)} stars">★ ${esc(project.stars)}</span>
    ${showLink ? `<a href="${esc(project.repo)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>` : ''}
  </div>`;
}

function overview() {
  collection.reset();
  document.title = 'Projects · HSTK';
  detail.innerHTML = collectionHeader({
    title: 'Projects', eyebrow: 'SELECTED WORK',
    description: 'Software for connected devices, web applications and computer graphics.',
    count: `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`
  }) + `<div class="project-index">${projects.map(project => `
    <a class="project-item" href="projects.html?project=${encodeURIComponent(project.id)}">
      <h2>${esc(project.title)}</h2>
      ${project.summary ? `<p>${esc(project.summary)}</p>` : ''}
      ${projectMeta(project)}
    </a>`).join('') || '<p class="empty">No public projects yet.</p>'}</div>`;
  scramble(detail.querySelector('.eyebrow'), 700);
}

async function show(project) {
  collection.reset({ label: 'All projects', href: 'projects.html' });
  document.title = `${project.title} · Projects · HSTK`;
  detail.innerHTML = `<article class="project-entry">
    <header class="project-header">
      <div class="project-title-row"><h1 tabindex="-1">${esc(project.title)}</h1>${projectMeta(project, true)}</div>
      ${project.summary ? `<p>${esc(project.summary)}</p>` : ''}
    </header>
    <div class="markdown-body" aria-busy="true">Loading README…</div>
  </article>`;
  const container = detail.querySelector('.markdown-body');
  try {
    if (!bodies.has(project.id)) {
      bodies.set(project.id, fetch(`${project.readme}?v=${project.version}`).then(response => {
        if (!response.ok) throw Error(response.status);
        return response.json();
      }).catch(error => { bodies.delete(project.id); throw error; }));
    }
    const body = await bodies.get(project.id);
    if (!container.isConnected) return;
    container.innerHTML = body.html;
    const first = container.querySelector(':scope > h1:first-child');
    if (first?.textContent.trim().toLowerCase() === project.title.toLowerCase()) {
      detail.querySelector('h1').id = first.id;
      first.remove();
    }
    // Keep the README's anchors and nested headings below the page title.
    if (container.querySelector('h1')) {
      for (const heading of container.querySelectorAll('h1,h2,h3,h4,h5')) {
        const nested = document.createElement('h' + (Number(heading.tagName[1]) + 1));
        nested.id = heading.id;
        nested.append(...heading.childNodes);
        heading.replaceWith(nested);
      }
    }
    collection.attach(container);
    revealFragment();
  } catch {
    container.textContent = 'README could not be loaded. Open GitHub to view the documentation.';
  } finally {
    container.removeAttribute('aria-busy');
  }
}

function render() {
  const id = new URL(location.href).searchParams.get('project');
  const project = projects.find(item => item.id === id);
  renderCollectionNav({ items: projects, selectedId: project?.id ?? null });
  if (project) return show(project);
  overview();
}

try {
  projects = await loadProjects();
} catch {
  detail.innerHTML = '<p class="empty">The project list could not be loaded. <a href="projects.html">Try again</a></p>';
  $('main-content').classList.add('load-error');
}
if (projects) collection.start(render);

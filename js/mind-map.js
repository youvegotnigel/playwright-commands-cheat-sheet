// =============================================================
// mind-map.js — draws a guide's mind map into #mindmap: a root,
// numbered groups of branches, and curved links from the root to
// every branch. Each branch opens its section, and every section
// gets a breadcrumb that names its branch and leads back to the map.
// A branch or the root may name an `icon` from ICONS: a line icon in
// the tab icons' style, drawn in the group colour.
// Run it after renderGuide(), so the sections and numbers exist.
// =============================================================

import { inline } from './guide.js';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Line icons on a 20 x 20 grid, stroked in currentColor. Parts with class "dot" are filled.
export const ICONS = {
  box: '<path d="M3 6.5 10 3l7 3.5v7L10 17l-7-3.5z"/><path d="M3 6.5 10 10l7-3.5M10 10v7"/>',
  info: '<circle cx="10" cy="10" r="7"/><path d="M10 9.2v4.6"/><circle class="dot" cx="10" cy="6.4" r="0.9"/>',
  cycle:
    '<path d="M15.4 7.6A6 6 0 0 0 4.7 6.9"/><path d="M4.4 3.6v3.6H8"/>' +
    '<path d="M4.6 12.4a6 6 0 0 0 10.7.7"/><path d="M15.6 16.4v-3.6H12"/>',
  puzzle: '<path d="M4 6.5h3a2 2 0 1 1 4 0h3V10a2 2 0 1 1 0 4v2.5H4V14a2 2 0 1 0 0-4z"/>',
  broom: '<path d="M14.5 3 9.6 9.4"/><path d="M8.2 8.4 12 11.3l-2.6 5.2c-2.4-.4-4.5-2-5.9-4.5z"/>',
  layers:
    '<path d="M10 3 3 6.5 10 10l7-3.5z"/><path d="M3 10l7 3.5 7-3.5"/><path d="M3 13.5 10 17l7-3.5"/>',
  bolt: '<path d="M11 2.5 4.5 11H10l-1 6.5L15.5 9H10z"/>',
  sliders:
    '<path d="M3.5 5h13M3.5 10h13M3.5 15h13"/><circle class="dot" cx="7" cy="5" r="1.7"/>' +
    '<circle class="dot" cx="13" cy="10" r="1.7"/><circle class="dot" cx="9" cy="15" r="1.7"/>',
  pencil: '<path d="M13.5 3.5l3 3L7 16H4v-3z"/><path d="M11.5 5.5l3 3"/>',
  merge:
    '<path d="M5 3v3a5 5 0 0 0 5 5 5 5 0 0 0 5-5V3"/><path d="M10 11v6"/><path d="M7.5 14.5 10 17l2.5-2.5"/>',
  stopwatch: '<circle cx="10" cy="11" r="6"/><path d="M10 11V8M8 2.5h4M10 2.5V5M15 5.5l1.2-1.2"/>',
  checklist:
    '<rect x="4.5" y="3.5" width="11" height="14" rx="1.5"/><path d="M8 3.5v-1h4v1"/>' +
    '<path d="M7.5 11l2 2 3.5-4"/>',
  warning:
    '<path d="M10 3 2.5 16.5h15z"/><path d="M10 8.5v3.5"/><circle class="dot" cx="10" cy="14.3" r="0.9"/>',
  plug: '<path d="M7.5 2.5V6M12.5 2.5V6"/><path d="M5 6h10v2.5a5 5 0 0 1-10 0z"/><path d="M10 13.5v4"/>',
};

// An icon by name, or nothing for a missing or unknown name
const iconMarkup = (name, cls) =>
  Object.hasOwn(ICONS, name ?? '')
    ? `<svg class="${cls}" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${ICONS[name]}</svg>`
    : '';

// The section number renderGuide() gave a section, e.g. '03'
const numberOf = (id) => document.querySelector(`#${id} h2 .num`)?.textContent ?? '';

function leafMarkup(leaf) {
  if (typeof leaf === 'string') return `<li>${inline(leaf)}</li>`;
  return `<li><a class="mm-sub" href="#${leaf.id}">${inline(leaf.text)}</a></li>`;
}

function branchMarkup(branch, g) {
  return `<li class="mm-branch${branch.heart ? ' mm-heart' : ''}" data-group="mm-g${g}">
      <a class="mm-node" href="#${branch.id}">${iconMarkup(branch.icon, 'mm-icon')}<span class="mm-num">${numberOf(branch.id)}</span>${esc(branch.label)}</a>
      <ul class="mm-leaves">${branch.leaves.map(leafMarkup).join('')}</ul>
    </li>`;
}

// A breadcrumb above a section's heading: where it sits on the map, and the way back
function addCrumb(id, cls, trail) {
  const h2 = document.querySelector(`#${id} h2`);
  if (!h2) return;
  h2.insertAdjacentHTML(
    'beforebegin',
    `<p class="mm-crumb ${cls}"><span>${trail.map(esc).join(' › ')}</span>` +
      `<a href="#mindmap">↑ Back to the map</a></p>`
  );
}

// Curved links from the root's nearer side to each branch node. Only drawn while the
// map is laid out around the root (wide screens); phones show a stacked tree instead.
function drawLinks(el) {
  const svg = el.querySelector('.mm-links');
  if (getComputedStyle(svg).display === 'none') return;
  const box = el.getBoundingClientRect();
  const root = el.querySelector('.mm-root').getBoundingClientRect();
  const mid = root.left + root.width / 2;
  const cy = root.top + root.height / 2 - box.top;
  const paths = [...el.querySelectorAll('.mm-branch')].map((li) => {
    const node = li.querySelector('.mm-node').getBoundingClientRect();
    const left = node.left + node.width / 2 < mid;
    const sx = (left ? root.left : root.right) - box.left;
    const ex = (left ? node.right : node.left) - box.left;
    const ey = node.top + node.height / 2 - box.top;
    const cx = (sx + ex) / 2;
    const heart = li.classList.contains('mm-heart') ? ' mm-heart' : '';
    const d = `M${sx.toFixed(1)} ${cy.toFixed(1)}C${cx.toFixed(1)} ${cy.toFixed(1)} ${cx.toFixed(1)} ${ey.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    return `<path class="mm-link ${li.dataset.group}${heart}" d="${d}"/>`;
  });
  svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
  svg.innerHTML = paths.join('');
}

export function renderMindMap(map, el = document.getElementById('mindmap')) {
  if (!el) return;
  const recap = map.recap.map((r) => `<a href="#${r.id}">${esc(r.label)}</a>`).join('');
  const groups = map.groups
    .map((group, i) => {
      const g = i + 1;
      return `<div class="mm-group mm-g${g}">
        <h3 class="mm-group-title"><span class="mm-step">${g}</span>${esc(group.name)}</h3>
        <ul class="mm-branches">${group.branches.map((b) => branchMarkup(b, g)).join('')}</ul>
      </div>`;
    })
    .join('');
  el.innerHTML = `<svg class="mm-links" aria-hidden="true" focusable="false"></svg>
    <div class="mm-root">
      ${iconMarkup(map.icon, 'mm-root-icon')}
      <p class="mm-root-title">${esc(map.root)}</p>
      <p class="mm-root-sub">${esc(map.sub)}</p>
      <p class="mm-root-links"><a href="#${map.start.id}">${esc(map.start.label)}</a>${recap}</p>
    </div>
    ${groups}`;

  // Breadcrumbs: start and recap sections, every branch, and every sub-branch leaf
  addCrumb(map.start.id, 'mm-g0', ['Start here']);
  for (const r of map.recap) addCrumb(r.id, 'mm-g0', ['Recap']);
  map.groups.forEach((group, i) => {
    const step = `${i + 1} ${group.name}`;
    for (const branch of group.branches) {
      addCrumb(branch.id, `mm-g${i + 1}`, [step, branch.label]);
      for (const leaf of branch.leaves)
        if (typeof leaf !== 'string') addCrumb(leaf.id, `mm-g${i + 1}`, [step, branch.label]);
    }
  });

  drawLinks(el);
  new ResizeObserver(() => drawLinks(el)).observe(el);
}

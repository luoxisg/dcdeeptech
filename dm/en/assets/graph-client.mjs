import { demoGraph, relations } from './graph.mjs';
import { escape as e } from './ui.mjs';

const svgNamespace = 'http://www.w3.org/2000/svg';
function labelText(name) {
  const words = name.split(' ');
  let firstLine = words.shift();
  while (words.length && firstLine.length + words[0].length < 17) firstLine += ' ' + words.shift();
  const secondLine = words.join(' ');
  return '<text text-anchor="middle" dominant-baseline="middle">' +
    '<tspan x="5" y="' + (secondLine ? '-5' : '1') + '">' + e(firstLine) + '</tspan>' +
    (secondLine ? '<tspan x="5" y="9">' + e(secondLine) + '</tspan>' : '') + '</text>';
}

const typeColors = { Product: '#80d8e7', Evidence: '#efc78d', Demand: '#bfbaff', Project: '#b7dfac' };

export function mountGraph(host) {
  const types = [...new Set(demoGraph.nodes.map(node => node[1]))].sort();
  const points = new Map(demoGraph.nodes.map(([id, , , , x, y]) => [id, [x, y]]));
  const nodeData = new Map(demoGraph.nodes.map(node => [node[0], node]));
  let selected = 'cdu';
  let zoom = 1;
  let drag = null;
  host.querySelector('.load-message')?.remove();
  host.insertAdjacentHTML('beforeend',
    '<div class="graph-actions"><label>Entity category<select><option value="">All entities</option>' +
    types.map(type => '<option>' + e(type) + '</option>').join('') + '</select></label>' +
    '<button type="button" data-zoom="-1" aria-label="Zoom out of graph">Zoom out</button><button type="button" data-zoom="1" aria-label="Zoom into graph">Zoom in</button>' +
    '<button type="button" data-reset>Reset graph</button><output aria-live="polite">100%</output></div>' +
    '<ul class="graph-legend">' + types.map(type => '<li data-legend="' + e(type) + '">' + e(type) + '</li>').join('') + '</ul>' +
    '<div class="graph-stage" tabindex="0" role="region" aria-label="Industrial knowledge graph"><svg viewBox="0 0 760 450" role="img" aria-label="Simulated industry relationships. Drag nodes or select them with the keyboard using the buttons below."></svg></div>' +
    '<div class="toggle-list" role="group" aria-label="Graph nodes"></div><div class="result-card graph-detail" aria-live="polite"></div>' +
    '<details><summary>Relationship glossary</summary><dl class="facts">' + Object.entries(relations).map(([name, meaning]) =>
      '<dt>' + e(name) + '</dt><dd>' + e(meaning) + '</dd>').join('') + '</dl></details>');
  const filter = host.querySelector('select');
  const svg = host.querySelector('svg');
  const list = host.querySelector('.toggle-list');
  const detail = host.querySelector('.graph-detail');
  const percentage = host.querySelector('output');

  const visible = node => !filter.value || filter.value === node[1];
  const linked = (a, b) => demoGraph.edges.some(([from, to]) => from === a && to === b || from === b && to === a);
  function draw() {
    const nodes = demoGraph.nodes.filter(visible);
    const ids = new Set(nodes.map(node => node[0]));
    const edges = demoGraph.edges.filter(([from, to]) => ids.has(from) && ids.has(to));
    const [centerX, centerY] = selected && points.has(selected) ? points.get(selected) : [380, 225];
    const width = 760 / zoom;
    const height = 450 / zoom;
    const left = Math.max(0, Math.min(760 - width, centerX - width / 2));
    const top = Math.max(0, Math.min(450 - height, centerY - height / 2));
    if (!drag) svg.setAttribute('viewBox', [left, top, width, height].join(' '));
    svg.innerHTML = '<g aria-hidden="true">' + edges.map(([from, to]) => {
      const [x1, y1] = points.get(from);
      const [x2, y2] = points.get(to);
      return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 +
        '"' + (selected === from || selected === to ? ' class="selected"' : '') + '/>';
    }).join('') + '</g>' + nodes.map(([id, type, name]) => {
      const [x, y] = points.get(id);
      const className = id === selected ? 'selected' : selected && !linked(id, selected) ? 'dim' : '';
      return '<g class="' + className + '" data-node="' + id + '" transform="translate(' + x + ' ' + y + ')">' +
        '<title>' + e(name) + ' · ' + e(type) + '</title><rect x="-66" y="-17" width="132" height="34"/>' +
        '<circle cx="-55" cy="0" r="3" fill="' + (typeColors[type] ?? '#a0c0d5') + '"/>' +
        labelText(name) + '</g>';
    }).join('');
    percentage.value = Math.round(100 * zoom) + '%';
    host.querySelector('[data-zoom="-1"]').disabled = zoom <= 1;
    host.querySelector('[data-zoom="1"]').disabled = zoom >= 2.4;
  }

  function updateSelection() {
    const node = nodeData.get(selected);
    for (const button of list.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.id === selected));
    }
    if (!node) {
      detail.textContent = 'Select an entity to view attributes and sample relationships.';
      return;
    }
    const links = demoGraph.edges.filter(([from, to]) => selected === from || selected === to);
    detail.innerHTML = '<h3>' + e(node[2]) + '</h3><dl class="facts"><dt>Entity type</dt><dd>' + e(node[1]) +
      '</dd><dt>Attributes</dt><dd>' + e(node[3]) + '</dd><dt>Sample source</dt><dd>DCT-IIOS AI Lab synthetic sample · ' + e(node[0]) +
      '</dd></dl><h3>Related entities</h3><ul>' + links.map(([from, to, relation]) =>
      '<li>' + e(nodeData.get(from)[2]) + ' — <strong>' + e(relation) + '</strong> → ' + e(nodeData.get(to)[2]) +
      '（' + e(relations[relation]) + '）</li>').join('') + '</ul>';
  }

  function showNodes() {
    list.innerHTML = demoGraph.nodes.filter(visible).map(([id, , name]) =>
      '<button type="button" data-id="' + id + '" aria-pressed="false">' + e(name) + '</button>').join('');
    draw();
    updateSelection();
  }

  function select(id) {
    selected = id;
    draw();
    updateSelection();
  }

  filter.addEventListener('change', () => {
    if (!visible(nodeData.get(selected))) selected = demoGraph.nodes.find(visible)[0];
    showNodes();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-id]');
    if (button) select(button.dataset.id);
  });
  for (const button of host.querySelectorAll('[data-zoom]')) {
    button.addEventListener('click', () => {
      zoom = Math.max(1, Math.min(2.4, Math.round((zoom + Number(button.dataset.zoom) * .2) * 10) / 10));
      draw();
    });
  }
  host.querySelector('[data-reset]').addEventListener('click', () => {
    filter.value = '';
    zoom = 1;
    selected = 'cdu';
    for (const [id, , , , x, y] of demoGraph.nodes) points.set(id, [x, y]);
    showNodes();
  });

  function coordinate(event) {
    const point = document.createElementNS(svgNamespace, 'svg').createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  }
  svg.addEventListener('pointerdown', event => {
    const node = event.target.closest('[data-node]');
    if (!node || drag || event.button !== 0) return;
    const id = node.dataset.node;
    const origin = coordinate(event);
    const [x, y] = points.get(id);
    drag = { id, pointer: event.pointerId, dx: x - origin.x, dy: y - origin.y };
    svg.setPointerCapture(event.pointerId);
    select(id);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId) return;
    const point = coordinate(event);
    points.set(drag.id, [Math.max(66, Math.min(694, point.x + drag.dx)), Math.max(22, Math.min(428, point.y + drag.dy))]);
    draw();
  });
  function stopDrag(event) {
    if (drag?.pointer !== event.pointerId) return;
    drag = null;
    draw();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) svg.addEventListener(event, stopDrag);
  showNodes();
}

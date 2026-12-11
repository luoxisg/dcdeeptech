import { mountWhenVisible } from './lazy.mjs';

const search = document.querySelector('#agent-search');
const category = document.querySelector('#agent-category');
const count = document.querySelector('#agent-count');
const items = [...document.querySelectorAll('.agent-item')];

function updateAgents() {
  const keyword = search.value.toLowerCase().trim();
  for (const item of items) {
    item.hidden = Boolean(category.value && item.dataset.group !== category.value) ||
      !item.textContent.toLowerCase().includes(keyword);
  }
  count.textContent = items.filter(item => !item.hidden).length + ' 个 Agent';
}

search.addEventListener('input', updateAgents);
category.addEventListener('change', updateAgents);
mountWhenVisible(document.querySelector('#arch-6'), () => import('./graph-client.mjs'), 'mountGraph');

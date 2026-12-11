const form = document.querySelector('#opportunity-filters');
const cards = [...document.querySelectorAll('[data-opportunity]')];
const result = document.querySelector('#opportunity-count');

function filter() {
  const choices = [...new FormData(form)].filter(([, value]) => value);
  let visible = 0;
  for (const card of cards) {
    card.hidden = !choices.every(([key, value]) => card.dataset[key] === value);
    if (!card.hidden) visible++;
  }
  result.textContent = document.documentElement.lang === 'en' ? `${visible} ${visible === 1 ? 'opportunity' : 'opportunities'}` : `${visible} 项合作方向`;
}
form.addEventListener('change', filter);
form.addEventListener('reset', () => queueMicrotask(filter));
filter();

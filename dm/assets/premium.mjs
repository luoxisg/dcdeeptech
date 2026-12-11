const header = document.querySelector('.dct-header');
const toggle = header.querySelector('.dct-menu-toggle');
const navigation = header.querySelector('.dct-main-nav');
const menus = [...header.querySelectorAll('[data-dct-disclosure]')];
const compact = matchMedia('(max-width: 1140px)');

function closeMenus(except) {
  for (const menu of menus) if (menu !== except) menu.open = false;
}

function showNavigation(open) {
  toggle.setAttribute('aria-expanded', String(open));
  navigation.hidden = compact.matches && !open;
  if (!open) closeMenus();
}

toggle.hidden = false;
showNavigation(false);
compact.addEventListener('change', () => showNavigation(false));
toggle.addEventListener('click', () => showNavigation(toggle.getAttribute('aria-expanded') !== 'true'));
for (const menu of menus) menu.addEventListener('toggle', () => {
  if (menu.open) closeMenus(menu);
});
navigation.addEventListener('click', event => {
  if (event.target.closest('a')) showNavigation(false);
});
document.addEventListener('click', event => {
  if (!header.contains(event.target)) showNavigation(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  const menu = menus.find(item => item.open);
  if (menu) {
    menu.open = false;
    menu.querySelector('summary').focus();
  } else if (compact.matches && !navigation.hidden) {
    showNavigation(false);
    toggle.focus();
  }
});

const workspace = document.querySelector('.dct-workspace');
if (workspace) {
  const sections = [...workspace.querySelectorAll('section[id$="-lab"]')];
  const tool = workspace.querySelector('[data-dct-tool]');
  const reset = workspace.querySelector('[data-dct-reset]');
  const result = document.querySelector('[data-dct-result]');
  const evidence = result.closest('details');
  if (matchMedia('(min-width: 901px)').matches) evidence.open = true;
  const messages = '[role="status"]:not(.load-message), output, #assessment-result, #decision-result, #rfq-result, .graph-detail';
  let active = sections[0] || workspace;

  function sync() {
    const text = [...active.querySelectorAll(messages)].map(node => node.textContent.trim()).filter(Boolean);
    const value = [...new Set(text)].join('\n\n');
    if (result.textContent !== value) result.textContent = value;
    reset.hidden = !active.querySelector('form, button[data-reset]');
  }

  function select(section) {
    active = section;
    const heading = section.querySelector('h2');
    if (heading) tool.textContent = heading.textContent;
    for (const link of document.querySelectorAll('.dct-workbench .dct-rail a[href^="#"]')) {
      if (link.hash === '#' + section.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    sync();
  }

  function followAnchor() {
    const section = sections.find(item => '#' + item.id === location.hash);
    if (section) select(section);
  }

  function followScroll() {
    const top = header.getBoundingClientRect().bottom + 140;
    const section = sections.find(item => item.getBoundingClientRect().bottom > top);
    if (section && section.getBoundingClientRect().top < innerHeight && section !== active) select(section);
  }

  reset.addEventListener('click', () => {
    active.querySelector('button[data-reset]')?.click();
    for (const form of active.querySelectorAll('form')) {
      form.reset();
      for (const field of form.querySelectorAll('input, select, textarea')) {
        field.dispatchEvent(new Event('input', { bubbles: true }));
        field.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    sync();
  });
  addEventListener('hashchange', followAnchor);
  addEventListener('scroll', followScroll, { passive: true });
  new MutationObserver(sync).observe(workspace, { childList: true, subtree: true, characterData: true });
  select(active);
  followAnchor();
}

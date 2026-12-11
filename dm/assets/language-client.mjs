const switchLink = document.querySelector('[data-language-switch]');

function updateLanguageLink() {
  const target = new URL(switchLink.href);
  target.search = location.search;
  target.hash = location.hash;
  switchLink.href = target.href;
}

if (switchLink) {
  updateLanguageLink();
  window.addEventListener('hashchange', updateLanguageLink);
  window.addEventListener('dm-routechange', updateLanguageLink);
  switchLink.addEventListener('click', updateLanguageLink);
}

export function mountWhenVisible(element, load, method) {
  async function mount() {
    try {
      const module = await load();
      module[method](element);
    } catch {
      const message = document.createElement('p');
      message.setAttribute('role', 'alert');
      message.textContent = 'Could not load this tool. Refresh the page to try again.';
      element.append(message);
      element.querySelector('.load-message')?.remove();
    }
  }

  if (!('IntersectionObserver' in window)) {
    void mount();
    return;
  }

  const observer = new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      void mount();
    }
  }, { rootMargin: '220px' });
  observer.observe(element);
}

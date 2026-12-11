const network = [...document.querySelectorAll('[data-network]')];
const networkDetail = document.querySelector('#hero-network-detail');

function selectNode(button) {
  network.forEach(node => node.setAttribute('aria-pressed', String(node === button)));
  networkDetail.textContent = button.dataset.description;
}

for (const button of network) {
  for (const event of ['click', 'mouseenter', 'focus']) {
    button.addEventListener(event, () => selectNode(button));
  }
}

const tabs = [...document.querySelectorAll('[data-industry]')];
const panel = document.querySelector('#industry-panel');
let sequence = 0;
for (const button of tabs) {
  button.addEventListener('click', async () => {
    const request = ++sequence;
    panel.setAttribute('aria-busy', 'true');
    try {
      const { industries, industryPanel } = await import('./industry-panel.mjs');
      if (request !== sequence) return;
      const industry = industries.find(item => item.id === button.dataset.industry);
      panel.innerHTML = industryPanel(industry);
      tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab === button)));
    } catch {
      if (request === sequence) {
        panel.innerHTML = '<p role="alert">Could not load industry details. Select an industry to try again.</p>';
      }
    } finally {
      if (request === sequence) panel.removeAttribute('aria-busy');
    }
  });
}

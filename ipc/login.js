(() => {
  if (window.top !== window.self) return;
  window.addEventListener("hashchange", () => location.reload());
  const key = 'ipc.preview.owner';
  let id = location.hash.slice(1);
  if (id) history.replaceState(null, '', location.pathname);
  try { id ||= sessionStorage.getItem(key); } catch {}
  if (!/^[a-f0-9]{32}$/.test(id)) return;
  try { sessionStorage.setItem(key, id); } catch {}
  const route = location.pathname.split('/')[2] || '';
  const allowed = ['','options','architecture','benchmark','financial','storage','risk','roadmap','sources','library'];
  if (!allowed.includes(route)) return;
  const link = document.getElementById('launch');
  link.href = 'https://' + id + '--3000--preview.chatgpt.site/ipc' + (route ? '/' + route : '');
  link.hidden = false;
  document.getElementById('locked').hidden = true;
  document.getElementById('connected').hidden = false;
})();

const filters = document.querySelector('#filters');
const results = document.querySelector('#results');
const notice = document.querySelector('#notice');
const more = document.querySelector('#more');
let cursor;

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

async function request(path, method = 'GET', data) {
  const response = await fetch(path, {
    method, headers: { 'X-DM-Admin':'1', 'Content-Type':'application/json' },
    body: data ? JSON.stringify(data) : undefined,
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error ?? 'Request failed.');
  return body;
}

function options(select, pairs) {
  for (const [value, label] of pairs) select.add(new Option(label, value));
}

function detail(row, statuses) {
  const path = './applications/' + encodeURIComponent(row.id);
  const item = element('details');
  const history = element('pre');
  const status = element('select');
  const owner = element('input');
  const note = element('textarea');
  const followup = element('form');
  const remove = element('button', 'Delete personal data / 删除申请');
  const current = statuses.indexOf(row.status);
  options(status, statuses.slice(current, current + 2).map(value => [value,value]));
  owner.value = row.owner;
  owner.maxLength = 100;
  note.maxLength = 1200;
  for (const [label, input] of [['Status / 状态', status], ['Owner / 负责人', owner], ['Internal note / 内部备注', note]]) {
    const field = element('label', label);
    field.append(input);
    followup.append(field);
  }
  followup.append(element('button', 'Save / 保存'));
  remove.type = 'button';
  item.append(
    element('summary', `${row.organization} · ${row.type} · ${row.status}`),
    element('p', `${row.id} · ${row.industry} · ${row.region} · ${row.created_at} · ${row.opportunity ?? ''}`),
    element('p', `${row.contact} ${row.email}`),
    element('pre', Object.entries(row.details).map(([key,value]) => `${key}: ${value}`).join('\n')),
    followup, element('h2', 'Activity / 操作记录'), history, remove,
  );
  item.addEventListener('toggle', async () => {
    if (!item.open) return;
    try {
      const data = await request(path);
      history.textContent = data.history.map(event => `${event.at} ${event.actor} ${event.action} ${event.detail}`).join('\n');
    } catch (error) { history.textContent = error.message; }
  });
  followup.addEventListener('submit', async event => {
    event.preventDefault();
    try {
      await request(path, 'PATCH', { status: status.value, owner: owner.value, note: note.value });
      await load();
      notice.textContent = 'Saved / 已保存';
    } catch (error) { notice.textContent = error.message; }
  });
  remove.addEventListener('click', async () => {
    if (!confirm('Permanently erase this application? / 永久删除此申请？')) return;
    try { await request(path, 'DELETE'); await load(); }
    catch (error) { notice.textContent = error.message; }
  });
  return item;
}

let initialized = false;
async function load(append = false) {
  more.disabled = true;
  try {
    const query = new URLSearchParams(new FormData(filters));
    document.querySelector('#export').href = './applications?' + query + '&format=csv';
    if (append && cursor) {
      query.set('before', cursor.created_at);
      query.set('beforeId', cursor.id);
    }
    const data = await request('./applications?' + query);
    if (!initialized) {
      options(filters.elements.industry, data.industries);
      options(filters.elements.type, data.types);
      options(filters.elements.status, data.statuses.map(value => [value,value]));
      initialized = true;
    }
    if (!append) results.replaceChildren();
    results.append(...data.rows.map(row => detail(row,data.statuses)));
    cursor = data.rows.at(-1);
    more.hidden = !data.hasMore;
    notice.textContent = results.children.length ? '' : 'No applications / 暂无申请';
  } catch (error) {
    notice.textContent = error.message;
  } finally { more.disabled = false; }
}

filters.addEventListener('submit', event => { event.preventDefault(); load(); });
const maintenance = document.querySelector('#maintenance');
maintenance.addEventListener('toggle',async()=>{
  if (!maintenance.open) return;
  const log = maintenance.querySelector('pre');
  try {
    const data = await request('./maintenance');
    log.textContent = data.operations.map(row=>`${row.at} · ${row.action} · ${row.count}`).join('\n') || 'No operations / 暂无记录';
  } catch (error) { log.textContent = error.message; }
});
more.addEventListener('click', () => load(true));
load();

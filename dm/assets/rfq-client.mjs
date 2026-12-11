const en = document.documentElement.lang === 'en';
const t = (zh, english) => en ? english : zh;
const form = document.querySelector('#rfq-form');
const rules = document.querySelector('#rfq-rules');
const addRule = document.querySelector('#add-rule');
const submit = form.querySelector('button[type=submit],button.primary');
const status = document.querySelector('#provider-status');
const consent = document.querySelector('#provider-consent');
const result = document.querySelector('#rfq-result');

try {
  const response = await fetch('/dm/api/status', { cache:'no-store' });
  const config = await response.json();
  if (!response.ok || !['OpenAI','Dify','Simulation'].includes(config.rfq)) throw new Error();
  status.textContent = config.rfq === 'Simulation' ? t('Simulation · 本地规则分析','Simulation · local rule-based analysis') : config.rfq + t(' · 已配置，结果以本次执行为准',' · configured. See the result for the execution mode.');
  consent.hidden = config.rfq === 'Simulation';
  form.elements.providerConsent.required = !consent.hidden;
  submit.disabled = false;
} catch {
  status.textContent = t('此站点尚未连接 RFQ 服务。','The RFQ service is unavailable on this site.');
}

addRule.addEventListener('click', () => {
  if (rules.children.length >= 12) return;
  const row = document.createElement('div');
  row.className = 'v2-rule';
  row.innerHTML = `<label>${t('参数','Parameter')}<input name="label" maxlength="100" required></label>
<label>${t('条件','Operator')}<select name="op"><option value="min">≥</option><option value="max">≤</option></select></label>
<label>${t('门槛','Threshold')}<input name="limit" type="number" step="any" required></label>
<label>${t('实测值','Measured value')}<input name="actual" type="number" step="any"></label>
<label>${t('单位','Unit')}<select name="unit">${['W','kW','MW','mm','cm','m','Pa','kPa','bar'].map(unit=>`<option>${unit}</option>`).join('')}</select></label>
<button type="button" class="button secondary">${t('删除','Remove')}</button>`;
  row.querySelector('button').addEventListener('click',()=>row.remove());
  rules.append(row);
  row.querySelector('input').focus();
});

const names = {
  mandatory:t('强制要求','Mandatory requirements'), preferred:t('优先要求','Preferred requirements'),
  technical:t('技术约束','Technical constraints'), commercial:t('商务约束','Commercial constraints'),
  delivery:t('交付要求','Delivery requirements'), certification:t('认证要求','Certification requirements'),
  routes:t('候选技术路线','Candidate technical routes'), questions:t('询价与证据补充','Supplier questions and missing evidence'), poc:t('PoC验证计划','PoC plan'),
};
function line(tag, content) {
  const item = document.createElement(tag);
  item.textContent = content;
  return item;
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  submit.disabled = true;
  result.textContent = t('正在分析…','Analyzing…');
  const payload = {
    language: en ? 'en' : 'zh',
    requirement: form.elements.requirement.value,
    providerConsent: form.elements.providerConsent.checked,
    rules: [...rules.children].map(row => {
      const get = name => row.querySelector(`[name="${name}"]`).value;
      return { label:get('label'), op:get('op'), unit:get('unit'), limit:Number(get('limit')), actual:get('actual') === '' ? null : Number(get('actual')) };
    }),
  };
  try {
    const response = await fetch('/dm/api/rfq', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(payload) });
    const data = await response.json();
    if (!response.ok) throw new Error();
    result.replaceChildren(line('h2', data.mode + (data.fallback ? t(' · 模型未完成，已回退',' · provider unavailable, fallback used') : '')),
      line('p', t('录入规则结果：','Entered rule outcome: ') + data.decision),
      ...data.checks.map(check => line('p', check.label + ' · ' + check.result)));
    for (const [key, items] of Object.entries(data.report)) {
      result.append(line('h3', names[key]));
      if (!items.length) result.append(line('p', 'Unknown'));
      else {
        const list = line('ul', '');
        list.append(...items.map(content=>line('li', content)));
        result.append(list);
      }
    }
  } catch { result.textContent = t('分析请求未完成。请检查输入，或稍后重试。','The analysis could not complete. Check input or retry later.'); }
  finally { submit.disabled = false; }
});

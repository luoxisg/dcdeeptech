import { calculateGrowth, fields, scenarios } from './gga-model.mjs';

const en = document.documentElement.lang === 'en';
const t = (zh, english) => en ? english : zh;
const currency = new Intl.NumberFormat(en ? 'en-SG' : 'zh-SG', { style:'currency', currency:'SGD', maximumFractionDigits:0 });
const numbers = new Intl.NumberFormat(en ? 'en-SG' : 'zh-SG', { maximumFractionDigits:2 });
const unknown = t('无法测算','Unavailable');
const money = value => value === null ? unknown : currency.format(value);
const number = value => value === null ? unknown : numbers.format(value);

function bars(title, values, formatter) {
  const max = Math.max(1, ...values.map(([,value])=>Math.abs(value)));
  return `<figure class="gga-chart"><figcaption>${title}</figcaption><ul>${values.map(([label,value])=>
    `<li><span>${label}</span><meter aria-label="${label}" min="0" max="${max}" value="${Math.abs(value)}"></meter><strong>${formatter(value)}</strong></li>`).join('')}</ul></figure>`;
}

const model = document.querySelector('#gga-growth-form');
if (model) {
  const output = document.querySelector('#gga-growth-output');
  const error = document.querySelector('#gga-growth-error');
  let pending;
  let lastInputs = '';
  const results = () => {
    clearTimeout(pending);
    const input = Object.fromEntries(fields.map(([id])=>[id,model.elements[id].valueAsNumber]));
    const signature = JSON.stringify(input);
    if (signature === lastInputs) return;
    lastInputs = signature;
    try {
      const data = calculateGrowth(input);
      error.textContent = '';
      const metrics = [
        [t('可开发企业','Qualified enterprise estimate'),number(data.qualified)],
        [t('付费制造商','Expected paying manufacturers'),number(data.paid)],
        [t('年度服务收入','Annual service revenue'),money(data.service)],
        [t('联合项目收入','Joint project revenue'),money(data.project)],
        [t('总收入','Total revenue'),money(data.revenue)],
        [t('直接成本','Direct costs'),money(data.directCosts)],
        [t('毛利（扣直接成本）','Gross profit after direct costs'),money(data.gross)],
        [t('贡献利润（再扣固定运营成本）','Contribution after fixed operating costs'),money(data.contribution)],
        [t('盈亏平衡所需付费企业','Paying enterprises needed to break even'),number(data.breakEven)],
        [t('盈亏平衡所需转化率','Conversion needed to break even'),data.breakEvenConversion === null ? unknown : number(data.breakEvenConversion)+'%'],
        [t('单客户服务期毛利','Gross value per client over paid term'),money(data.customerGross)],
        [t('净利润','Net income'),t('未建模','Outside model scope')],
      ];
      const operators = t(['中国运营方','国际运营方'],['China operator','Global operator']);
      output.innerHTML = `<h2>${t('测算结果','Scenario results')}</h2><dl class="gga-metrics">${metrics.map(([label,value])=>
        `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
${bars(t('企业资源转化漏斗','Enterprise conversion funnel'),[
        [t('企业组合','Portfolio'),input.companies],[t('首选产业','Priority industries'),data.priority],
        [t('具备国际化需求','Qualified demand'),data.qualified],[t('预期付费','Expected paying'),data.paid],
      ],number)}
${bars(t('年度收入构成','Annual revenue mix'),[[t('服务收入','Service'),data.service],[t('项目收入','Projects'),data.project]],money)}
${bars(t('月度累计持续收入','Cumulative recurring revenue by month'),data.recurring.map((value,i)=>
        [t(`第 ${i+1} 月`,`Month ${i+1}`),value]),money)}
${bars(t('双方贡献利润','Contribution by operator'),data.parties.map(({contribution},i)=>[operators[i],contribution]),money)}
<dl class="facts">${data.parties.map(({service,projectGross,costs},i)=>`<dt>${operators[i]}</dt><dd>${t('服务分配','Service allocation')} ${money(service)} · ${t('项目毛利','Project gross')} ${money(projectGross)} · ${t('直接成本分摊','Allocated direct cost')} ${money(costs)}</dd>`).join('')}</dl>
${bars(t('转化率敏感性 ±5 个百分点','Conversion sensitivity ±5 percentage points'),data.sensitivity.map(({conversion,contribution})=>[number(conversion)+'%',contribution]),money)}
${bars(t('单客户服务期价值','Per-client value over the paid term'),[
        [t('服务收入','Service revenue'),data.servicePerCustomer],...(data.customerGross === null ? [] : [[t('服务毛利','Service gross profit'),data.customerGross]]),
      ],money)}
<p>${t('采用期望值，企业数量可能带小数。固定成本与项目收入使用本期间总额，月度曲线假设同一批客户从第一个月开始付费。','Company counts are expected values and can be fractional. Fixed costs and project revenue are modeled as period totals. The recurring series assumes a single cohort starts in month one.')}</p>`;
    } catch (err) {
      output.replaceChildren();
      error.textContent = err.message === 'allocation' ? t('两方比例必须合计 100%。','The two allocation shares must total 100%.') : t('请填写所有参数，包括两个演示分配比例。','Enter all inputs, including both demonstration allocation shares.');
    }
  };
  model.addEventListener('submit',event=>{ event.preventDefault(); results(); });
  model.addEventListener('input',event=>{
    if (event.target === model.elements.scenario) return;
    clearTimeout(pending);
    pending = setTimeout(results,120);
  });
  model.elements.scenario.addEventListener('change',()=> {
    for (const [id,value] of Object.entries(scenarios[model.elements.scenario.value])) model.elements[id].value = value;
    results();
  });
  results();
}

const enquiry = document.querySelector('#gga-enquiry');
if (enquiry) {
  const roleIds = ['manufacturer','strategic','manufacturer','buyer','technology','delivery','association','delivery','strategic','mpo'];
  const route = document.querySelector('#gga-enquiry-route');
  const link = document.querySelector('#gga-enquiry-link');
  const service = new URLSearchParams(location.search).get('service');
  if ([...enquiry.elements.service.options].some(option=>option.value===service)) enquiry.elements.service.value = service;
  function preview() {
    const role = enquiry.elements.role.value;
    const intent = enquiry.elements.intent.value;
    const joint = ['2','4','5'].includes(intent) || enquiry.elements.service.value !== '';
    const roleMessage = role === '3'
      ? t('海外采购及技术需求由 DC Deep Tech 国际运营团队拟议接洽。','DC Deep Tech’s international team is the proposed contact for overseas procurement and technology demand.')
      : ['0','1','2'].includes(role)
        ? t('国内企业及企业服务需求拟由双方授权运营团队接洽。','Authorized teams from both parties would handle China enterprise and service enquiries.')
        : t('由相应运营团队评估合作类型与授权范围。','The relevant operations team would evaluate partnership type and authorization scope.');
    route.textContent = roleMessage + (joint ? ' ' + t('符合条件的项目可经授权后进入联合评估。','Eligible projects may advance to joint review with authorization.') : '');
    link.href = enquiry.dataset.root + 'partners/?type=' + roleIds[Number(role)] + '#apply';
  }
  enquiry.addEventListener('change',preview);
  enquiry.addEventListener('submit',event=>event.preventDefault());
  preview();
}

import { adminAuthenticated, json } from './http.mjs';

const fixtures = {
  shenzhen: [
    ['S-ZH-01','AIDC','Assessment','GGA-01','S$0'],
    ['S-ZH-02','Industrial AI','Quoted','GGA-05','S$12,000'],
  ],
  dct: [
    ['S-SG-01','AIDC','PoC','GGA-07','S$8,000'],
    ['S-SG-02','Enterprise AI','Won','GGA-06','S$14,000'],
  ],
  shared: [
    ['S-JOINT-01','AIDC','PoC','GGA-07','S$18,000'],
    ['S-JOINT-02','Robotics','Assessment','GGA-09','S$0'],
  ],
};
const stages = {Assessment:'评估',Quoted:'报价',PoC:'PoC',Won:'示例成交'};

export function alliancePortal(req, res, url, env, allowed) {
  const match = /^\/dm\/(en\/)?portal\/(shenzhen|dct)\/$/.exec(url.pathname);
  if (!match) return false;
  const [, en, view] = match;
  const root = en ? '/dm/en/' : '/dm/';
  const t = (zh,english) => en ? english : zh;
  const password = view === 'shenzhen' ? env.GGA_SHENZHEN_PASSWORD : env.GGA_DCT_PASSWORD;
  res.setHeader('X-Robots-Tag','noindex, nofollow');
  res.setHeader('Cache-Control','private, no-store');
  if (!password || password.length < 24 || env.GGA_SHENZHEN_PASSWORD === env.GGA_DCT_PASSWORD || req.method !== 'GET') {
    json(res,404,{error:'Preview unavailable.'});
    return true;
  }
  if (!adminAuthenticated(req,password,view)) {
    if (!allowed()) { json(res,429,{error:'Retry later.'}); return true; }
    res.setHeader('WWW-Authenticate',`Basic realm="GGA ${view} preview", charset="UTF-8"`);
    json(res,401,{error:'Authorized preview only.'});
    return true;
  }
  const selection = url.searchParams.get('status');
  const filter = Object.hasOwn(stages,selection) ? selection : '';
  const ops = view === 'shenzhen';
  const title = ops ? t('深圳科技企业国际化增长中心','Shenzhen Global Growth Centre') : t('DC Deep Tech 联合运营中心','DC Deep Tech Joint Operations');
  const table = rows => `<div class="table-wrap"><table><thead><tr>${t(['项目编号','产业','阶段','服务','示例金额'],['Reference','Sector','Stage','Service','Illustrative amount']).map(key=>`<th scope="col">${key}</th>`).join('')}</tr></thead>
<tbody>${rows.filter(row=>!filter||row[2]===filter).map(([id,sector,stage,service,value])=>`<tr><th scope="row">${id}</th><td>${sector}</td><td>${t(stages[stage],stage)}</td><td>${service}</td><td>${value}</td></tr>`).join('')}</tbody></table></div>`;
  const pairs = t([
    ['模拟企业组合',30],['模拟授权导入',12],['评估完成',8],['潜在付费企业',5],['示例付费企业',2],['示例已收服务费','S$12,000'],['海外商机',6],['报价与 PoC',3],['示例成交',1],['待结算','S$4,000'],
  ],[
    ['Sample portfolio',30],['Sample authorized imports',12],['Assessments completed',8],['Potential paid clients',5],['Sample paying clients',2],['Sample fees collected','S$12,000'],['Overseas opportunities',6],['Quotes and PoCs',3],['Sample wins',1],['Illustrative settlement due','S$4,000'],
  ]);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
  res.end(`<!doctype html><html lang="${en?'en':'zh-Hans'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${title}</title><link rel="stylesheet" href="/dm/assets/site.css"><link rel="stylesheet" href="/dm/assets/premium.css"><link rel="icon" href="/dm/assets/brand/icon-32.png"></head>
<body><main><section class="subhero dark"><div class="wrap"><a href="${root}alliance/">Global Growth Alliance ↗</a><h1>${title}</h1>
<p>Simulation · ${t('仅含虚构样本。只读预览，正式资料导入与项目写入未开放。','Fictional samples. Read-only preview. Live imports and project changes are unavailable.')}</p>
<a href="${en?'/dm/':'/dm/en/'}portal/${view}/">${en?'中文':'EN'}</a></div></section>
<section class="section"><div class="wrap"><h2>${t('运营概况','Operations dashboard')}</h2><dl class="gga-metrics">
${pairs.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>
<form class="controls" method="get"><label>${t('项目阶段','Project stage')}<select name="status"><option value="">${t('全部','All')}</option>
${Object.keys(stages).map(stage=>`<option value="${stage}"${stage===filter?' selected':''}>${t(stages[stage],stage)}</option>`).join('')}</select></label><button class="button secondary">${t('筛选','Filter')}</button></form>
<h3>${t('本方项目组合','Own project portfolio')}</h3>${table(fixtures[view])}<h3>${t('双方可见项目','Projects shared by both operators')}</h3>${table(fixtures.shared)}
<div class="actions"><a class="button secondary" href="${root}lab/export-readiness/">${t('国际化评估工具','Export readiness tool')} ↗</a>
<a class="button secondary" href="${root}alliance/services/">${t('联合服务目录','Joint services')} ↗</a>
<a class="button secondary" href="${root}alliance/governance/">${t('项目注册及数据权限原则','Deal registration and access principles')} ↗</a>
<a class="button secondary" href="${root}alliance/markets/">${t('海外市场中心','Market development')} ↗</a></div>
</div></section></main></body></html>`);
  return true;
}

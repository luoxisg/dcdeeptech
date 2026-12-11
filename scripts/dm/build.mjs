import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { associations, scenarios, tacDiagram, streetDiagrams, research } from './ecosystem.mjs';
import { dimensions } from '../../dm/assets/assessments.mjs';
import { calculatorCards } from './calculator-content.mjs';
import { engineering, references, aidcDiagrams, platformDiagrams, aidcComponents, glossary } from './engineering.mjs';
import { benchmarkSection } from './benchmarks.mjs';
import { premiumChrome, homeHero, industryArt, industryShowcase, workbench, docLayout, platformModules, industryFlywheel } from './premium.mjs';
import { buildAlliance } from './gga.mjs';
import { opportunities } from '../../dm/assets/opportunities.mjs';
import { industries as zhIndustries } from '../../dm/assets/industries.mjs';
import { industries as enIndustries } from '../../dm/en/assets/industries.mjs';

const base = 'https://dcdeeptech.com';
const files = [];
const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));

for (const lang of ['zh','en']) {
  const en = lang === 'en';
  const root = en ? '/dm/en/' : '/dm/';
  const alternateRoot = en ? '/dm/' : '/dm/en/';
  const industries = en ? enIndustries : zhIndustries;
  const t = (zh, english) => en ? english : zh;
  const premium = { root, alternateRoot, industries, t, escape };
  const readPage = route => readFileSync('.' + root + route + 'index.html', 'utf8');
  const partners = readPage('partners/');
  function savePage(route, html) {
    const path = root + route;
    const updated = premiumChrome(html, { ...premium, route })
      .replaceAll(`href="${root}platform/"`, `href="${root}#ai-platform"`)
      .replaceAll(`href="${root}opportunities/"`, `href="${root}partners/#opportunities"`);
    mkdirSync('.' + path, { recursive: true });
    writeFileSync('.' + path + 'index.html', updated);
  }

  function insertSection(html, id, before, section) {
    const start = `<!-- ${id}:start -->`;
    const end = `<!-- ${id}:end -->`;
    const previous = html.indexOf(start);
    if (previous !== -1) {
      html = html.slice(0, previous) + html.slice(html.indexOf(end, previous) + end.length);
    }
    if (!html.includes(before)) throw new Error('Missing insertion point for ' + id);
    return html.replace(before, () => start + section + end + before);
  }

  function page(route, title, description, body, script = '', { alliance = false, hero = '' } = {}) {
    const path = root + route + '/';
    const other = alternateRoot + route + '/';
    const coverRoute = alliance ? 'home' : route === 'lab/calculators' ? 'industries/aidc' : route;
    const cover = base + '/dm/assets/covers/' + lang + '-' + coverRoute.replaceAll('/','-') + '.png';
    const share = encodeURIComponent(base+path);
    const isArticle = route.startsWith('insights/');
    const artId = industries.find(item => route === 'industries/' + (item.id === 'industrial' ? 'industrial-ai' : item.id))?.id;
    const content = isArticle || artId ? docLayout(body, premium, isArticle ? 'article' : 'industry')
      : route.startsWith('lab/') ? workbench(body, { ...premium, route:route + '/' }) : body;
    const fullTitle = title + ' | DC Deep Tech';
    const crumbs = { '@context':'https://schema.org', '@type':'BreadcrumbList', itemListElement:[
      { '@type':'ListItem', position:1, name:'DCT-IIOS', item:base+root },
      { '@type':'ListItem', position:2, name:title, item:base+path },
    ] };
    const html = `<!doctype html>
<html lang="${en ? 'en' : 'zh-Hans'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(fullTitle)}</title>
<meta name="description" content="${escape(description)}">
${alliance ? '<meta name="robots" content="noindex, nofollow">' : ''}
<link rel="canonical" href="${base+path}">
<link rel="alternate" hreflang="zh-Hans" href="${base + (en ? other : path)}">
<link rel="alternate" hreflang="en" href="${base + (en ? path : other)}">
<meta property="og:title" content="${escape(fullTitle)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${base+path}">
<meta property="og:type" content="${isArticle?'article':'website'}">
<meta property="og:image" content="${cover}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<link rel="alternate" hreflang="x-default" href="${base + (en ? other : path)}">
<link rel="icon" href="/dm/assets/icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/dm/assets/site.css">
<link rel="stylesheet" href="/dm/assets/v2.css">
<script type="application/ld+json">${JSON.stringify(crumbs)}</script>
${isArticle?`<script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:title,description,mainEntityOfPage:base+path,image:cover,inLanguage:en?'en':'zh-Hans',datePublished:'2026-12-11',dateModified:'2026-12-11',author:{'@type':'Organization',name:'DC Deep Tech',url:base}})}</script>`:''}
${script ? `<script type="module" src="/dm/assets/${script}"></script>` : ''}
</head><body>
<a class="skip" href="#main">${t('跳到正文','Skip to content')}</a>
<header class="site-header"></header>
<main id="main">
${hero || `<section class="subhero dark grid-bg${artId ? ' dct-industry-hero dct-industry-' + artId : ''}"><div class="wrap"><div>
<nav aria-label="${t('面包屑','Breadcrumb')}"><a href="${root}">DCT-IIOS</a> / ${escape(title)}</nav>
${alliance ? `<span class="status planned">${t('拟议联盟 · 审阅预览','Proposed alliance · review preview')}</span>` : ''}
<h1>${escape(title)}</h1><p>${escape(description)}</p>
</div>${artId ? industryArt(artId) : ''}
</div></section>`}
${content}
${alliance ? '' : `<div class="wrap v2-share" aria-label="${t('分享页面','Share page')}"><a href="https://www.linkedin.com/sharing/share-offsite/?url=${share}">LinkedIn</a><a href="https://wa.me/?text=${share}">WhatsApp</a></div>`}
</main>
<footer></footer>
</body></html>
`;
    savePage(route + '/', html);
    if (!alliance) files.push(path);
  }

  function assessment(route,type,title,description,inputs) {
    page(route,title,description,`<section class="section"><div class="wrap v2-tool">
<form data-assessment="${type}">${inputs}<button class="button primary">${t('生成评估','Generate assessment')}</button></form>
<div class="actions"><button type="button" class="button secondary" id="assessment-download" disabled>${t('导出Markdown','Export Markdown')}</button><button type="button" class="button secondary" id="assessment-print" disabled>${t('打印报告','Print report')}</button></div>
<pre id="assessment-result" aria-live="polite"></pre></div></section>`,'assessment-client.mjs');
  }
  assessment('lab/technical-assessment','technical',t('产品技术评估','Product Technical Assessment'),t('Beta · 在浏览器内从粘贴的规格文本提取候选参数与证据。PDF上传及复杂表格解析待实现。','Beta · Extract candidate parameters and evidence from pasted specifications in the browser. PDF upload and complex table parsing are planned.'),`
<label>${t('应用行业及场景','Industry and application')}<input name="industry" maxlength="150" required></label>
<label>${t('目标市场','Target market')}<input name="market" maxlength="150" required></label>
<label>${t('规格资料','Specification text')}<textarea name="specification" rows="9" minlength="12" maxlength="12000" required></textarea></label>`);
  assessment('lab/export-readiness','export',t('外销成熟度评估','Export Readiness Assessment'),t('Beta · 浏览器内自评。缺失维度记录为Unknown；结果及资料仅在当前页面中处理。','Beta · Browser-based self-assessment. Missing dimensions remain Unknown. Inputs and results stay on this page.'),dimensions.map(([id,zh,english])=>`<label>${t(zh,english)}
<select name="${id}"><option value="">Unknown</option><option value="0">${t('0 · 未建立','0 · Not established')}</option><option value="1">${t('1 · 起步','1 · Initial')}</option><option value="2">${t('2 · 可提供证据','2 · Evidence available')}</option><option value="3">${t('3 · 持续验证','3 · Regularly validated')}</option></select></label>`).join(''));
  page('lab/calculators',t('工程计算器','Engineering Calculators'),t('查阅适用单位、公式及假设，再运行 AIDC 或机器视觉初步计算。','Review units, formulas and assumptions, then run preliminary calculations for AIDC or machine vision.'),
    `<section class="section"><div class="wrap"><h2>AIDC</h2><div class="v2-grid">${calculatorCards(['flow','cdu','rack','ups','pue','savings'],en)}</div>
<h2>${t('机器视觉','Machine vision')}</h2><div class="v2-grid">${calculatorCards(['fov','line','throughput'],en)}</div></div></section>`, 'calculator-client.mjs');

  const localized = values => values[en ? 1 : 0];
  function diagramSvg(id, nodes, title) {
    const parallel = ['V2-02','V2-16'].includes(id);
    const alternatives = id === 'V2-17';
    const positions = parallel ? [[20,72],[235,20],[235,124],[450,72]]
      : nodes.map((_,index)=>[20 + (640/nodes.length)*index,48]);
    const width = parallel ? 180 : 640/nodes.length-24;
    const edges = parallel ? [[0,1],[0,2],[1,3],[2,3]]
      : alternatives ? [] : nodes.slice(1).map((_,index)=>[index,index+1]);
    const marker = id + '-arrow';
    const h = parallel ? 212 : 150;
    return `<svg class="v2-diagram-svg" viewBox="0 0 668 ${h}" role="img" aria-label="${escape(title)}">
<defs><marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z"/></marker></defs>
${edges.map(([from,to])=>{
  const [x1,y1] = positions[from], [x2,y2] = positions[to];
  return `<path class="diagram-edge" d="M ${x1+width} ${y1+33} L ${x2-5} ${y2+33}" marker-end="url(#${marker})"/>`;
}).join('')}
${nodes.map((node,index)=>{
  const [x,y] = positions[index];
  return `<rect x="${x}" y="${y}" width="${width}" height="66" rx="8"/><foreignObject x="${x+8}" y="${y+6}" width="${width-16}" height="54"><div xmlns="http://www.w3.org/1999/xhtml">${escape(node)}</div></foreignObject>`;
}).join('')}</svg>`;
  }
  const diagrams = records => records.map(([id,title,nodes,interfaceNote]) => {
    const steps = localized(nodes).split('|');
    const diagramType = aidcDiagrams.some(([code]) => code === id) ? 'engineering' : platformDiagrams.some(([code]) => code === id) ? 'architecture' : 'ecosystem';
    return `<article class="card v2-diagram dct-diagram-${diagramType}" id="${id}">
<h3>${id} · ${escape(localized(title))}</h3>
${diagramSvg(id,steps,localized(title))}
<ol class="v2-diagram-mobile">${steps.map(node=>`<li>${escape(node)}</li>`).join('')}</ol>
<details><summary>${t('接口及验证状态','Interfaces and validation status')}</summary><p>${escape(localized(interfaceNote))}</p></details></article>`;
  }).join('');
  const industrySlug = id => id === 'industrial' ? 'industrial-ai' : id;
  const industryLinks = industryShowcase(industries, premium);
  const researchLinks = research.map(([slug,,zh,english,descZh,descEn]) =>
    `<a class="card v2-entry" href="${root}insights/${slug}/"><strong>${escape(t(zh,english))}</strong>${escape(t(descZh,descEn))}</a>`).join('');
  const ecosystemLinks = [
    ['ecosystem/', t('新加坡产业生态','Singapore Industrial Ecosystem'), t('产业协会及联合研讨、PoC 方向','Trade associations, joint workshops and PoC opportunities')],
    ['ai-street/', 'Johor AI Street', t('柔佛技术展示与场景验证','Technology demonstrations and validation in Johor')],
    ['technology/proof/', t('技术可信度中心','Technology Evidence & Validation Centre'), t('实施证据、验证方法与能力状态','Implementation evidence, validation methods and capability status')],
  ];
  page('industries',t('产业知识与生态洞察','Industry Knowledge & Insights'),t('浏览八大产业的工程资料、研究专题及区域合作生态。','Explore engineering resources across eight industries, research briefs and regional ecosystems.'),`
<nav class="anchor-bar" aria-label="${t('页面章节','On this page')}"><div class="wrap">
<a href="#industry-knowledge">${t('产业知识','Industry knowledge')}</a>
<a href="#ecosystem-insights">${t('生态洞察','Ecosystem insights')}</a>
<a href="#industry-research">${t('产业研究','Industry research')}</a>
<a href="#benchmarks">${t('同业标杆','Peer benchmarks')}</a>
</div></nav>
<section class="section" id="industry-knowledge"><div class="wrap">
<h2>${t('产业知识','Industry knowledge')}</h2>${industryLinks}
</div></section>
<section class="section tinted" id="ecosystem-insights"><div class="wrap">
<h2>${t('生态洞察','Ecosystem insights')}</h2><div class="v2-grid">${ecosystemLinks.map(([route, title, description]) =>
  `<a class="card v2-entry" href="${root + route}"><strong>${escape(title)}</strong>${escape(description)}</a>`).join('')}</div>
</div></section>
<section class="section" id="industry-research"><div class="wrap">
<h2>${t('产业研究','Industry research')}</h2><div class="v2-grid">${researchLinks}</div>
<p><a href="${root}insights/#glossary">${t('工程术语索引','Engineering glossary')}</a></p>
</div></section>
${benchmarkSection(t, escape)}`);
  for (const item of industries) {
    const {id} = item;
    const [selection,maturity,risk] = engineering[id].map(localized);
    const aidc = id === 'aidc';
    const keys = aidc ? ['flow','cdu','rack','ups','pue','savings'] : id === 'industrial' ? ['fov','line','throughput'] : [];
    const sections = [
      [t('工程参数与选型','Engineering selection'),selection],
      [t('技术路线及成熟度','Technology and maturity'),maturity],
      [t('风险及验证方法','Risks and validation'),risk],
      [t('新加坡及东盟应用','Singapore and ASEAN applications'),item.market],
      [t('产品及供应商类别','Products and supplier types'),item.products+' '+item.partners],
    ];
    page('industries/'+industrySlug(id),aidc ? t('AIDC 工程智能中心','AIDC Engineering Intelligence Centre') : item.name,item.brief,`<section class="section"><div class="wrap">
<h2>${t('产业链与系统架构','Supply chain and system architecture')}</h2>
<div class="v2-grid">${item.chain.map(([name,details])=>`<article class="card"><h3>${escape(name)}</h3><p>${escape(details)}</p></article>`).join('')}</div>
${aidc?`<h2>${t('AIDC概念架构','AIDC conceptual architectures')}</h2><div class="v2-grid v2-wide">${diagrams(aidcDiagrams)}</div>
<h2>${t('Rack、Power与Cooling部件接口','Rack, power and cooling component interfaces')}</h2>
<div class="v2-grid">${aidcComponents.map(([title,zh,enList,nodes])=>`<article class="card"><h3>${title}</h3><p>${escape(t(zh,enList))}</p>
${nodes.map(([zhTitle,enTitle,zhBody,enBody])=>`<details><summary>${escape(t(zhTitle,enTitle))}</summary><p>${escape(t(zhBody,enBody))}</p></details>`).join('')}</article>`).join('')}</div>`:''}
<div class="v2-grid">${sections.map(([title,details])=>`<article class="card"><h2>${escape(title)}</h2><p>${escape(details)}</p></article>`).join('')}</div>
${keys.length?`<h2>${t('初步工程计算','Preliminary engineering calculations')}</h2><div class="v2-grid v2-wide">${calculatorCards(keys,en)}</div>`:''}
<h2>${t('Agent应用及合作','Agent applications and collaboration')}</h2>
<p>${t('可使用采购需求分析整理筛选条件。验证合作应以工程资料及试验条件为准。','Use RFQ analysis to structure screening criteria. Evaluate collaboration against technical evidence and agreed test conditions.')}</p>
<div class="actions"><a class="button primary" href="${root}lab/rfq/">${t('AI采购需求分析','AI RFQ Matching')}</a><a class="button secondary" href="${root}opportunities/">${t('查看合作机会','Find opportunities')}</a></div>
<h2>${t('技术参考资料','Technical references')}</h2><ul>${references[id].map(([name,url])=>`<li><a href="${url}">${escape(name)}</a></li>`).join('')}</ul>
</div></section>`,keys.length?'calculator-client.mjs':'');
  }

  page('platform/runtime',t('AI运行时与验证架构','AI Runtime and Validation Architecture'),t('规划任务生命周期、工具调用及人工审核，标注当前已验证部分。','Task orchestration, tool calls and human approval with implementation status.'),`<section class="section"><div class="wrap">
<p><strong>${t('规划中的状态机','Planned state machine')}</strong> Created → Queued → Running → Evidence Review → Human Approval → Completed / Failed</p>
<div class="v2-grid v2-wide">${diagrams(platformDiagrams)}</div>
<section class="dct-execution dark" aria-labelledby="execution-title"><h2 id="execution-title">${t('执行控制台示例回放','Execution console sample replay')}</h2>
<p>Simulation · ${t('虚构测试记录，无成本或延迟测量。','Synthetic record. Cost and latency were not measured.')}</p>
<div class="table-wrap"><table aria-labelledby="execution-title"><thead><tr>${t(['任务 ID','Agent ID','阶段','工具或证据','人工审批','输出与重试'],['Task ID','Agent ID','Stage','Tool or evidence','Human approval','Output and retries']).map(label=>`<th scope="col">${label}</th>`).join('')}</tr></thead>
<tbody><tr><th scope="row">SAMPLE-RFQ-01</th><td>A00</td><td>Created</td><td>${t('接收规格 40 kW','Requirement received: 40 kW')}</td><td>Pending</td><td>Queued · —</td></tr>
<tr><th scope="row">SAMPLE-RFQ-01</th><td>A00</td><td>Evidence Review</td><td>rfq-rule-check · Unknown</td><td>Pending</td><td>${t('缺少实测功率 · 待补证','Measured power missing · evidence requested')}</td></tr>
<tr><th scope="row">SAMPLE-RFQ-01</th><td>A00</td><td>Human Approval</td><td>${t('额定工况测量记录待提供','Rated-condition measurements requested')}</td><td>Pending</td><td>${t('等待审批 · 未重试','Awaiting approval · no retries')}</td></tr></tbody></table></div>
<ol><li><details open><summary>Created · SAMPLE-RFQ-01</summary><p>${t('示例输入：机柜需要至少40 kW。','Example input: a rack needs at least 40 kW.')}</p></details></li>
<li><details><summary>Running · rfq-rule-check</summary><p>${t('候选资料：示例规格表缺少实测功率。','Candidate source: sample specifications omit the measured power.')}</p></details></li>
<li><details><summary>Evidence Review · Unknown</summary><p>${t('要求人工获取额定工况证据。','Ask the reviewer to obtain evidence at the rated operating point.')}</p></details></li>
<li><details><summary>Human Approval · Pending</summary><p>${t('例程在人工审批前暂停。','Sample replay pauses before human approval.')}</p></details></li></ol>
<a href="${root}technology/proof/">${t('验证证据与能力状态','Evidence and capability status')}</a></section>
</div></section>`);

  const evidence = [
    ['V2-CRM','Beta',t('申请及后台保存','Application intake and CRM'),t('HTTP集成测试验证持久化、权限、导出、状态更新和备份恢复。生产保存依赖同源后台服务。','HTTP integration tests cover persistence, authorization, export, updates and backup recovery. Production intake requires the same-origin backend.'),root+'partners/'],
    ['V2-RFQ','Simulation',t('采购需求分析','RFQ analysis'),t('规则模式验证硬性否决和Unknown；OpenAI及Dify适配器为Beta，真实外部请求尚待配置验证。','Rule mode verifies hard rejection and Unknown. OpenAI and Dify adapters are Beta and need a configured live smoke test.'),root+'lab/rfq/'],
    ['V2-CALC','Beta',t('初步工程计算','Preliminary engineering calculations'),t('独立公式示例验证六项AIDC与三项机器视觉计算，不代表项目工程验收。','Independent examples verify six AIDC and three machine-vision calculations. Project acceptance requires separate engineering validation.'),root+'industries/aidc/'],
    ['V2-RUNTIME','Prototype',t('任务执行示例','Execution example'),t('可展开示例记录为Simulation，真实运行时、审批与成本追踪为Planned。','Expandable records are Simulation. Runtime, approval and cost tracking are Planned.'),root+'platform/runtime/'],
  ];
  page('technology/proof',t('技术可信度中心','Technology Evidence & Validation Centre'),t('查看可检查的实施证据、验证方法和限制。','Implementation evidence, test methods and known limitations.'),`<section class="section"><div class="wrap">
<p>Live · Beta · Prototype · Simulation · Planned</p>
<div class="v2-grid">${evidence.map(([id,status,title,details,path])=>`<article class="card"><p class="eyebrow">${id} · V2.0 · ${status}</p><h2>${title}</h2><p>${details}</p><a href="${path}">${t('查看工具或资料','View tool or material')}</a></article>`).join('')}</div>
<p>${t('模型质量、实际任务成本与真实用户体验指标','Model quality, actual task cost and real-user performance')} · Not Evaluated</p>
</div></section>`);

  page('ecosystem',t('新加坡产业生态','Singapore Industrial Ecosystem'),t('DCT-TAC · 面向新加坡产业协会的拟议对接方向。','DCT-TAC · Proposed outreach to Singapore trade associations and chambers.'),`<section class="section"><div class="wrap">
<p>${t('以下产业关联、研讨会和PoC均为DC Deep Tech提出的联系方向。合作状态待确认。','Industry links, workshops and PoCs are proposed by DC Deep Tech. Engagement status is unconfirmed.')}</p>
<div class="v2-grid v2-wide">${diagrams(tacDiagram)}</div>
<h2>${t('协会与产业匹配矩阵','Association and industry matching matrix')}</h2><div class="v2-grid">
${associations.map(([id,name,url,coverage,zh,enTitle])=>`<article class="card"><h3>${escape(id)}${name && name!==id?' · '+escape(name):''}</h3>
<p>${t('状态：待确认','Status: unconfirmed')}</p>
${url?`<p><a href="${url}">${t('官方网站','Official website')}</a></p>
<p>${t('拟议产业关联','Proposed industry fit')} · ${coverage.map(key=>escape(industries.find(item=>item.id===key).name)).join(' · ')}</p>
<p>${t('研讨会及会员需求研究','Workshop and member demand research')} · ${escape(t(zh,enTitle))}</p>
<p>${t('联合PoC：先确认需求、测试边界、数据授权与本地交付职责。','Joint PoC: confirm member needs, test boundaries, data access and local delivery responsibilities first.')}</p>`:`<p>${escape(t(zh,enTitle))}</p>`}</article>`).join('')}</div>
<div class="actions"><a class="button primary" href="${root}partners/?type=association#apply">${t('申请联合研讨会','Propose a joint workshop')}</a></div>
</div></section>`);

  page('ai-street','Johor AI Street',t('Physical AI Living Lab · 柔佛 Johor Jaya 拟议国际技术体验及场景验证合作。','Physical AI Living Lab · Proposed technology experience and scenario validation in Johor Jaya.'),`<section class="section"><div class="wrap">
<h2>${t('从场景验证到商业转化','From scenario validation to commercialization')}</h2>
<ol class="dct-cycle">${t(['真实场景','AI 感知','产品体验','用户反馈','产业知识库','商业转化'],['Physical scenarios','AI perception','Product experience','User feedback','Industrial knowledge base','Commercialization']).map(step=>`<li>${step}</li>`).join('')}</ol>
<div class="v2-grid">${scenarios.map(([zh,english,zhDetails,enDetails])=>`<article class="card"><h2>${escape(t(zh,english))}</h2><p>${escape(t(zhDetails,enDetails))}</p></article>`).join('')}</div>
<p>${t('AIDC及工业AI拟通过专业技术展示、预约交流和B2B对接验证需求。','AIDC and industrial AI are proposed for technical demonstrations, scheduled meetings and B2B matching.')}</p>
<div class="v2-grid v2-wide">${diagrams(streetDiagrams)}</div>
<div class="actions"><a class="button primary" href="${root}partners/?type=strategic#apply">${t('申请场景合作','Apply for scenario collaboration')}</a></div>
</div></section>`);

  const insights = t('产业研究中心','Industrial Research Centre');
  page('insights',insights,t('技术专题草稿与工程参考，供产业项目研讨。','Technical briefs and engineering references for industrial project discussions.'),`<section class="section"><div class="wrap v2-grid">
${researchLinks}</div></section><section class="section tinted" id="glossary"><div class="wrap"><h2>${t('工程术语索引','Engineering glossary')}</h2>
<dl>${glossary.map(([term,zh,enTerm,path])=>`<dt><a href="${root+path}">${escape(term)}</a></dt><dd>${escape(t(zh,enTerm))}</dd>`).join('')}</dl></div></section>`);
  for (const [slug,id,zh,english,descZh,descEn,focus] of research) {
    const industry = industries.find(item=>item.id===id);
    const diagram = id==='aidc' ? [aidcDiagrams[focus===2?6:0]] : id==='agents' ? [platformDiagrams[2]] : [];
    const paragraphs = [engineering[id][focus],...engineering[id].filter((_,i)=>i!==focus)];
    page('insights/'+slug,t(zh,english),t(descZh,descEn),`<article class="section"><div class="wrap">
<p class="eyebrow">${t('DC Deep Tech 编制 · 编辑预览 · 专家审核待定','Prepared by DC Deep Tech · Editorial preview · Expert review pending')} · <span>${t("发布及更新","Published and updated")}</span> <time datetime="2026-12-11">2026-12-11</time></p>
<h2>${t('产业链与技术架构','Technology architecture')}</h2>
${diagram.length?`<div class="v2-grid v2-wide">${diagrams(diagram)}</div>`:`<ol class="v2-steps">${industry.chain.map(([name,details])=>`<li><strong>${escape(name)}</strong><br>${escape(details)}</li>`).join('')}</ol>`}
<h2>${t('工程分析及已知限制','Engineering analysis and limitations')}</h2>
${paragraphs.map(paragraph=>`<p>${escape(localized(paragraph))}</p>`).join('')}
<p>${t('适用范围：早期技术研讨与PoC定义。现场设计以完整规格、设备资料及项目验收条件为依据。','Scope: early technical discussion and PoC definition. Site design depends on full specifications, equipment data and project acceptance conditions.')}</p>
<h2>${t('参考资料','References')}</h2><ul>${references[id].map(([name,url])=>`<li><a href="${url}">${escape(name)}</a></li>`).join('')}</ul>
<div class="actions"><a class="button secondary" href="${root}industries/${industrySlug(id)}/">${t('查看关联产业','View related industry')}</a>
${id === 'aidc' || id === 'industrial' ? `<a class="button secondary" href="${root}lab/calculators/">${t('工程公式与计算器','Engineering formulas and calculators')}</a>` : ''}
<a class="button secondary" href="${root}opportunities/">${t('查看拟议合作','Explore proposed collaboration')}</a></div>
</div></article>`);
  }

  const marketTitle = t('产业合作机会','DCT Opportunity Marketplace');
  const marketDesc = t('DC Deep Tech 发起的拟议合作招募。每项合作仍需独立验证并经双方确认。','Proposed collaborations initiated by DC Deep Tech. Each opportunity is subject to verification and mutual agreement.');
  const filter = (name, label, values) => `<label>${label}<select name="${name}"><option value="">${t('全部','All')}</option>${values.map(([id,value])=>`<option value="${id}">${escape(value)}</option>`).join('')}</select></label>`;
  const pairs = key => [...new Set(opportunities.map(item=>item[key]))].map(value=>[value,value]);
  const partnerNames = { manufacturer:t('制造商','Manufacturer'), technology:t('AI技术企业','AI company'), delivery:t('系统集成商','Integrator'), strategic:t('战略及场景伙伴','Strategic and scenario partner'), association:t('产业协会','Trade association'), mpo:'MPO' };
  const cards = opportunities.map(item => `<article class="card" id="${item.id}" data-opportunity data-industry="${item.industry}" data-region="${item.region}" data-partner="${item.partnerType}" data-status="${item.status}">
<p class="eyebrow">${item.id} · ${escape(item.category)}</p>
<h2>${escape(item[lang])}</h2><p>${escape(item[en ? 'requirementsEn' : 'requirementsZh'])}</p>
<dl><dt>${t('产业及地区','Industry and region')}</dt><dd>${escape(industries.find(industry=>industry.id===item.industry).name)} · ${item.region}</dd>
<dt>${t('合作方类别','Partner type')}</dt><dd>${partnerNames[item.partnerType]}</dd>
<dt>${t('发起方及负责人','Source and owner')}</dt><dd>DC Deep Tech</dd>
<dt>${t('验证及申请状态','Verification and application status')}</dt><dd>${t('拟议 · 征集意向','Proposed · expressions of interest')}</dd>
<dt>${t('发布日期及有效期','Publication and validity')}</dt><dd>${t('待确认','To be confirmed')}</dd></dl>
<a class="button secondary" href="${root}partners/?type=${item.partnerType}&amp;opportunity=${item.id}#apply">${t('申请此机会','Apply for this opportunity')}</a>
</article>`).join('\n');
  const marketBody = `<form id="opportunity-filters" class="v2-filters">
${filter('industry',t('产业','Industry'),industries.map(item=>[item.id,item.name]))}
${filter('region',t('地区','Region'),pairs('region'))}
${filter('partner',t('伙伴类型','Partner type'),Object.entries(partnerNames))}
${filter('status',t('申请状态','Status'),[['Interest',t('征集意向','Expressions of interest')]])}
<button type="reset" class="button secondary">${t('清除筛选','Clear filters')}</button></form>
<p id="opportunity-count" role="status"></p><div class="v2-grid">${cards}</div>`;
  page('opportunities', marketTitle, marketDesc, `<section class="section"><div class="wrap">${marketBody}</div></section>`, 'opportunity-filters.mjs');

  const marketSection = `<section class="section tinted" id="opportunities"><div class="wrap">
<h2>${marketTitle}</h2><p>${marketDesc}</p>
${marketBody}</div></section>`;
  const partnerTitle = t('合作与机会', 'Partnerships & Opportunities');
  const filtersScript = '<script type="module" src="/dm/assets/opportunity-filters.mjs"></script>';
  const partnerPage = partners
    .replaceAll('Partner With Us', escape(partnerTitle))
    .replace(/<a href="#opportunities">[^<]*<\/a>/, '')
    .replace('<a href="#apply">', `<a href="#opportunities">${t('合作机会','Opportunities')}</a><a href="#apply">`)
    .replace(filtersScript, '')
    .replace('</head>', filtersScript + '</head>');
  savePage('partners/', insertSection(partnerPage, 'merged-opportunities', '<section class="section " id="apply">', marketSection));

  const platform = readPage('platform/');
  const platformMain = platform.match(/<main id="main">(.*?)<\/main>/s)[1];
  const platformHero = platformMain.match(/<section\b.*?<\/section>/s)[0];
  const storedPlatform = platformMain.match(/<!-- dct-platform-source -->(.*?)<!-- \/dct-platform-source -->/s)?.[1] || platformMain.slice(platformHero.length);
  const rawPlatform = platformModules(storedPlatform, premium);
  const platformContent = docLayout(rawPlatform, premium, 'platform');
  const platformContents = platformHero
    .replace('<section class="subhero dark grid-bg">', '<section class="subhero dark grid-bg" id="ai-platform">')
    .replace('<h1>AI Platform</h1>', '<div class="dct-subhero-name"><img src="/dm/assets/brand/icon-192.png" alt="" width="54" height="54"><h2>AI Platform</h2></div>') + platformContent;
  const platformScript = platform.match(/<script type="module" src="[^"]+\/platform\.mjs"><\/script>/)[0];
  const home = readPage('')
    .replace(/<section class="hero [^"]*">.*?<\/section>/s, () => homeHero(premium))
    .replace(/<a href="#ai-platform">AI Platform<\/a>/, '')
    .replace('<a href="#architecture">', '<a href="#ai-platform">AI Platform</a><a href="#architecture">')
    .replace(platformScript, '')
    .replace('</head>', platformScript + '</head>');
  const homeWithPlatform = insertSection(home, 'merged-platform', '<section class="section tinted" id="ecosystem">', platformContents);
  const evidenceLinks = `<section class="section" id="home-evidence"><div class="wrap"><h2>${t('技术可信度','Technical Evidence')}</h2><div class="dct-evidence-links">
<a href="${root}lab/rfq/">${t('RFQ 分析','RFQ Analysis')} · Simulation</a><a href="${root}lab/calculators/">${t('工程计算器','Engineering Calculators')} · Beta</a>
<a href="${root}insights/">${t('技术研究','Technical Research')}</a><a href="${root}technology/proof/">${t('证据与能力状态','Evidence & capability status')}</a>
</div></div></section>`;
  const industryWithShowcase = insertSection(homeWithPlatform, 'premium-industry', '<div class="industry-tabs"', industryLinks);
  const homeWithFlywheel = insertSection(industryWithShowcase, 'premium-flywheel', '<figure class="diagram" id="arch-3"', industryFlywheel(t));
  savePage('', insertSection(homeWithFlywheel, 'premium-evidence', '<section class="section " id="cooperate">', evidenceLinks)
    .replace('class="regional-network"', 'class="regional-network" id="regional-network"')
    .replace('id="regional-network" id="regional-network"', 'id="regional-network"'));
  savePage('platform/', platform.replace(platformMain, () => platformHero + docLayout(rawPlatform, premium, 'platform', true)));
  const lab = readPage('lab/');
  const labMain = lab.match(/<main id="main">(.*?)<\/main>/s)[1];
  const labHero = labMain.match(/<section\b.*?<\/section>/s)[0];
  const rawLab = labMain.match(/<!-- dct-lab-source -->(.*?)<!-- \/dct-lab-source -->/s)?.[1] || labMain.slice(labHero.length);
  savePage('lab/', lab.replace(labMain, () => labHero
    .replace('<h1>AI Lab</h1>', `<h1>${t('产业智能工作台','Industrial Intelligence Workbench')}</h1>`)
    + workbench(`<!-- dct-lab-source -->${rawLab}<!-- /dct-lab-source -->`, { ...premium, route:'lab/' })));

  page('lab/rfq', t('AI采购需求分析','AI RFQ Matching'), t('将采购文本拆解为需求矩阵、筛选条件和PoC计划。数值硬性条件由确定性规则检查。','Extract a requirements matrix, screening criteria and PoC plan. Deterministic rules check numeric constraints.'), `<section class="section"><div class="wrap v2-tool">
<p id="provider-status" role="status">${t('正在检查接口配置。','Checking provider configuration.')}</p>
<form id="rfq-form">
<label for="requirement">${t('采购需求与应用场景','Procurement requirements and application')}</label>
<textarea id="requirement" name="requirement" minlength="12" maxlength="3000" required rows="7"></textarea>
<fieldset><legend>${t('可选硬性规则','Optional hard checks')}</legend>
<p>${t('候选实测值缺失时，结果为 Unknown。表单使用同一单位填写门槛和实测值。','A missing candidate measurement yields Unknown. Enter the threshold and measurement in the same unit.')}</p>
<div id="rfq-rules"></div><button type="button" class="button secondary" id="add-rule">${t('添加规则','Add a rule')}</button>
</fieldset>
<label id="provider-consent" hidden><input type="checkbox" name="providerConsent"> ${t('我同意将采购文本发送至当前显示的模型服务商。请移除个人信息、商业秘密和完整图纸。','I consent to send the RFQ text to the displayed provider. Remove personal information, trade secrets and full drawings.')}</label>
<button class="button primary" disabled>${t('分析采购需求','Analyze RFQ')}</button>
</form><div id="rfq-result" aria-live="polite"></div>
</div></section>`, 'rfq-client.mjs');
  buildAlliance(page, premium);
}

const originalRoutes = ['', 'platform/', 'lab/', 'partners/'].flatMap(route=>['/dm/'+route,'/dm/en/'+route]);
writeFileSync('dm/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[...originalRoutes,...files].map(path=>{
  const zh = path.replace(/^\/dm\/en\//,'/dm/');
  const en = zh.replace(/^\/dm\//,'/dm/en/');
  return `  <url><loc>${base+path}</loc><xhtml:link rel="alternate" hreflang="zh-Hans" href="${base+zh}"/><xhtml:link rel="alternate" hreflang="en" href="${base+en}"/></url>`;
}).join('\n')}\n</urlset>\n`);

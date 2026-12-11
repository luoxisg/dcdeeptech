const brand = '/dm/assets/brand/';
const cube = (size = 40) => `<img src="${brand}cube.webp" width="${size}" height="${Math.round(size*262/227)}" alt="">`;
const industryPaths = {
  aidc: 'M30 20h26v72H30zM67 20h26v72H67zM104 20h26v72h-26zM35 34h16m21 0h16m21 0h16M35 44h16m21 0h16m21 0h16M35 54h16m21 0h16m21 0h16M35 64h16m21 0h16m21 0h16M35 74h16m21 0h16m21 0h16M21 98h118',
  industrial: 'M22 69h117v21H22zM38 79h83M56 69V54h16v15m14 0V51h19v18M57 30h46v15H57zM63 45 46 68m49-23 18 23m-35-38v-9H26v48',
  agents: 'M68 39h25v27H68zM31 18h18v17H31zM112 18h18v17h-18zM31 76h18v17H31zM112 76h18v17h-18zM49 27h11l8 12m25 0 9-12h10M49 84h11l8-18m25 0 9 18h10',
  pet: 'M53 27h54v45H53zM63 72v9h34v-9M44 81h72l-9 13H53zM70 41h20m-16 15h12M113 34q13 14 0 26m8-31q16 19 0 36',
  robotics: 'M42 93h48M58 93V74l13-18 21-9 12-20 10 6-13 24-20 10-11 16v10m33-66 3-9 12 7-4 8M57 74l13 9M72 55l8 13m12-21 9 10',
  silver: 'M38 89V57l42-34 42 34v32H38zM71 89V73h18v16M60 61h10l5-9 7 17 5-8h13',
  security: 'M37 38h65l14 12-14 12H37zM49 62v14h33m18-33v14M115 50l19-11m-19 11 19 11M36 84h58',
  heritage: 'M32 26h58v55H32zM40 36h42m-42 9h34m-34 9h30M104 45h19v14h-19zM94 73h14v12H94zM122 73h14v12h-14zM114 59v8m-13 6v-6h28v6',
};

export function industryArt(id) {
  return `<svg aria-hidden="true" class="dct-industry-art" viewBox="0 0 160 112" fill="none">
<path class="dct-grid-line" d="M12 16h136M12 40h136M12 64h136M12 88h136M32 12v88m24-88v88m24-88v88m24-88v88m24-88v88"/>
<path class="dct-art-line" d="${industryPaths[id]}"/></svg>`;
}

export function premiumChrome(html, { root, route, alternateRoot, industries, t, escape }) {
  const industrySlug = id => id === 'industrial' ? 'industrial-ai' : id;
  const link = (path, label, current = false) => `<a href="${root + path}"${current ? ' aria-current="page"' : ''}>${escape(label)}</a>`;
  const industryLabel = t('产业解决方案', 'Industries');
  const ecosystemLabel = t('国际产业生态', 'Ecosystem');
  const partnerLabel = t('成为合作伙伴', 'Become a Partner');
  const ecosystemLinks = [
    ['#ecosystem', t('全球产业伙伴','Global industrial partners')],
    ['ecosystem/', 'Singapore TACs'], ['ai-street/', 'Johor AI Street'],
    ['#regional-network', 'Regional Delivery Network'], ['partners/#MPO-01', 'PH-MPO'],
  ];
  const menu = (label, entries, more) => `<details class="dct-mega" data-dct-disclosure><summary>${escape(label)}</summary>
<div class="dct-mega-panel">${entries.join('')}${more || ''}</div></details>`;
  const nav = `
${link('#ai-platform', t('AI中台','AI Platform'), route === '' || route.startsWith('platform/'))}
${menu(industryLabel, industries.map(item => link('industries/' + industrySlug(item.id) + '/', item.name, route === 'industries/' + industrySlug(item.id) + '/')), link('industries/', t('全部产业','All industries'), route === 'industries/'))}
${link('lab/', 'AI Lab', route === 'lab/')}
${menu(ecosystemLabel, ecosystemLinks.map(([path,label]) => link(path,label,route === path)))}
${link('partners/#opportunities', t('合作机会','Opportunities'), route === 'opportunities/')}
${link('insights/', t('技术洞察','Insights'), route === 'insights/')}
${link('alliance/', t('国际化增长联盟','Growth Alliance'), route === 'alliance/')}`;
  const language = `<a class="language-switch" data-language-switch href="${alternateRoot + route}" lang="${t('en','zh-Hans')}" hreflang="${t('en','zh-Hans')}">${t('EN','中文')}</a>`;
  const header = `<header class="site-header dct-header"><div class="wrap dct-header-grid">
<a class="brand dct-brand" href="${root}" aria-label="DC Deep Tech · ${t('首页','Home')}">${cube(42)}<span>DC DEEPTECH<small>Industrial Intelligence OS</small></span></a>
<button class="dct-menu-toggle" type="button" aria-expanded="false" aria-controls="dct-navigation">${t('菜单','Menu')}</button>
<nav id="dct-navigation" class="dct-main-nav" aria-label="${t('主导航','Main navigation')}">${nav}</nav>
<div class="dct-header-actions">${language}<a class="button secondary dct-partner-cta" href="${root}partners/#apply">${partnerLabel}</a></div>
</div></header>`;
  const footer = `<footer class="site-footer dct-footer"><div class="wrap dct-footer-grid">
<div><a href="${root}" aria-label="DC Deep Tech · ${t('首页','Home')}"><img src="${brand}logo-trimmed.webp" alt="DC DEEPTECH" width="520" height="337" loading="lazy"></a>
<p>${t('面向实体经济的产业智能。','Intelligence for the Physical Economy.')}</p></div>
<nav aria-label="${t('页脚导航','Footer navigation')}">
${link('#ai-platform',t('AI中台','AI Platform'))}${link('industries/',industryLabel)}${link('lab/','AI Lab')}${link('ecosystem/',ecosystemLabel)}${link('partners/#opportunities',t('合作机会','Opportunities'))}${link('insights/',t('技术洞察','Insights'))}${link('alliance/',t('国际化增长联盟','Growth Alliance'))}
</nav><a class="parent-link" href="https://dcdeeptech.com/">${t('DC Deep Tech 主站','DC Deep Tech corporate site')} ↗</a>
</div></footer>`;
  return html.replace(/<header class="site-header[^"]*">.*?<\/header>/s, () => header)
    .replace(/<footer\b.*?<\/footer>/s, () => footer)
    .replace(/<link rel="icon"[^>]*>\s*/, '')
    .replace(/<!-- dct-premium:head -->.*?<!-- \/dct-premium:head -->/s, '')
    .replace(/<script type="module" src="\/dm\/assets\/language-client\.mjs"><\/script>\s*/, '')
    .replace('</head>', `<!-- dct-premium:head --><link rel="preload" href="${brand}geist-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/dm/assets/premium.css">
<link rel="icon" type="image/png" sizes="16x16" href="${brand}icon-16.png">
<link rel="icon" type="image/png" sizes="32x32" href="${brand}icon-32.png">
<link rel="icon" type="image/png" sizes="192x192" href="${brand}icon-192.png">
<link rel="icon" type="image/png" sizes="512x512" href="${brand}icon-512.png">
<link rel="apple-touch-icon" href="${brand}icon-192.png">
<script type="module" src="/dm/assets/language-client.mjs"></script>
<script type="module" src="/dm/assets/premium.mjs"></script><!-- /dct-premium:head --></head>`);
}

export function homeHero({ t, root, escape }) {
  const stages = [
    ['Global Industrial Demand', '全球产业需求', '采购目标、应用场景和当地工程约束。', 'Procurement goals, use cases and local engineering constraints.'],
    ['Global Supply', '全球先进制造', '制造商产能、质量管理及出口准备度。', 'Manufacturing capacity, quality management and export readiness.'],
    ['Technical Evidence', '技术证据', '规格、测试记录和可追溯的工程证据。', 'Specifications, test records and traceable engineering evidence.'],
    ['Industry Intelligence', '产业情报', '产业链、市场信号及区域生态。', 'Value chains, market signals and regional ecosystems.'],
    ['Intelligent Matching', '智能匹配', '用硬性技术条件和证据覆盖率筛选方案。', 'Screen options against engineering requirements and evidence coverage.'],
    ['Technical Validation', '技术验证', '通过测试条件、证据复核和人工审批定义 PoC。', 'Scope the PoC through test conditions, evidence review and human approval.'],
    ['Commercialization', '技术商业化', '评估试点、渠道及市场进入条件。', 'Assess pilots, channels and market-entry requirements.'],
    ['Regional Delivery', '区域交付', '明确本地部署、培训及售后支持责任。', 'Define responsibilities for implementation, training and support.'],
  ];
  const nodes = stages.map(([english, zh, copy, translation], i) => `<button type="button" data-network="${i}" aria-pressed="${i === 0}" aria-describedby="hero-network-detail" data-description="${escape(t(copy,translation))}"><span aria-hidden="true"></span>${t(zh,english)}</button>`);
  return `<section class="hero dark dct-hero"><div class="wrap dct-hero-grid">
<div class="hero-copy"><p class="eyebrow"><span class="signal"></span>SINGAPORE · INDUSTRIAL INTELLIGENCE</p>
<h1>${t('让产业需求与先进技术精准连接','Intelligence for the Physical Economy.')}</h1>
${t('<p class="hero-en" lang="en">Intelligence for the Physical Economy.</p>','')}
<p class="hero-description">${t('通过多智能体、产业知识图谱、工程技术匹配及区域交付生态，将先进制造能力转化为国际产业商业价值。','From Singapore, DC Deep Tech connects technology providers and industrial buyers worldwide through industrial AI, engineering validation and regional delivery partnerships.')}</p>
<div class="actions"><a class="button primary" href="#ai-platform">${t('探索AI产业智能中台','Explore the AI Platform')}</a><a class="button secondary" href="${root}lab/">${t('体验AI Lab','Try AI Lab')}</a><a class="button text" href="${root}partners/#apply">${t('成为合作伙伴','Become a Partner')} ↗</a></div>
</div><figure class="dct-network" id="arch-1" aria-labelledby="hero-network-title">
<figcaption id="hero-network-title">${t('产业智能数据流','Industrial Intelligence Data Flow')}</figcaption>
<div class="dct-network-grid"><div class="dct-network-input"><span>${t('输入','INPUTS')}</span>${nodes.slice(0,4).join('')}</div>
<div class="dct-network-core">${cube(100)}<strong>DCT-IIOS</strong></div>
<div class="dct-network-output"><span>${t('输出','OUTPUTS')}</span>${nodes.slice(4).join('')}</div></div>
<p id="hero-network-detail" aria-live="polite">${t(stages[0][2],stages[0][3])}</p>
</figure></div></section>`;
}

export function industryShowcase(industries, { t, root, escape }) {
  const tags = {
    aidc: 'GPU · UPS · CDU', industrial: 'VLM · Machine Vision · OT', agents: 'Agents · GraphRAG · RAG',
    pet: 'AIoT · Devices', robotics: 'Perception · Motion', silver: 'Sensors · Care', security: 'Sensors · VLM', heritage: 'Archives · Graph',
  };
  const ordered = ['aidc','industrial','agents','pet','robotics','silver','security','heritage'].map(id => industries.find(entry => entry.id === id));
  return `<div class="dct-industry-grid">${ordered.map(item => `<article class="dct-industry-tile dct-industry-${item.id}">
<div class="dct-industry-tile-copy"><p class="dct-tech-label">${tags[item.id]}</p><h3>${escape(item.name)}</h3><p>${escape(item.brief)}</p>
<div class="dct-industry-links"><a href="${root}industries/${item.id === 'industrial' ? 'industrial-ai' : item.id}/">${t('查看技术架构','Technical architecture')} ↗</a><a href="${root}partners/#opportunities">${t('产业合作','Partnerships')}</a></div></div>
${industryArt(item.id)}</article>`).join('')}</div>`;
}

export function workbench(content, { root, t, route }) {
  const tools = [
    ['#radar-lab',t('产业雷达','Industry Radar')], ['#assessment-lab',t('供应商评估','Supplier Assessment')],
    ['#matching-lab',t('技术供需匹配','Demand Matching')], ['lab/rfq/',t('RFQ 解析','RFQ Analysis')],
    ['#decision-lab',t('商业可行性评估','Commercial Feasibility')], ['#graph-lab',t('工业知识图谱','Knowledge Graph')],
    ['lab/calculators/',t('工程计算器','Engineering Calculators')],
    ['lab/technical-assessment/',t('产品技术评估','Product Assessment')],
    ['lab/export-readiness/',t('外销成熟度评估','Export Readiness')],
  ];
  const current = tools.find(([path]) => path === route)?.[1];
  const mode = route === 'lab/' || route === 'lab/rfq/' ? 'Simulation' : 'Beta';
  return `<div class="wrap dct-workbench">
<aside class="dct-rail"><nav aria-label="${t('工作台工具','Workbench tools')}">
${tools.map(([path,label]) => `<a href="${path.startsWith('#') ? (current ? root + 'lab/' : '') : root}${path}"${route === path ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
</nav></aside>
<div class="dct-workspace"><div class="dct-workspace-bar">${cube(28)}
<span data-dct-tool>${current || tools[0][1]}</span>
<span class="status demo">${mode}</span><button hidden class="button secondary" type="button" data-dct-reset>${t('重置','Reset')}</button></div>
${content}</div>
<aside class="dct-evidence"><details><summary>${t('证据与结果','Evidence & Results')}</summary>
<p data-dct-evidence-message>${t('结果、缺失参数与验证建议随各工具输出。','Tool output includes results, missing parameters and validation notes.')}</p>
<div data-dct-result></div><a href="${root}technology/proof/">${t('核对能力与证据','Capability status and evidence')} ↗</a>
</details></aside></div>`;
}

export function docLayout(content, { t, root, escape }, kind, source = false) {
  const links = [];
  const prefix = kind === 'article' ? 'article' : kind;
  const body = content.replace(/<h2(?: id="([^"]+)")?>([^<]+)<\/h2>/g, (_, id, label) => {
    const anchor = id || `dct-${prefix}-${links.length + 1}`;
    links.push([anchor,label]);
    return `<h2 id="${anchor}">${label}</h2>`;
  });
  return `<div class="wrap dct-document dct-document-${kind}">
<aside class="dct-rail"><nav aria-label="${t('文章章节','Sections')}">${links.map(([id,label]) => `<a href="#${escape(id)}">${label}</a>`).join('')}</nav></aside>
<div class="dct-document-body">${source ? '<!-- dct-platform-source -->' + body + '<!-- /dct-platform-source -->' : body}</div>
<aside class="dct-evidence"><strong>${t('相关资料','Related resources')}</strong>
<a href="${root}technology/proof/">${t('技术可信度中心','Technology Evidence')}</a>
<a href="${root}platform/#agent">${t('Agent 能力矩阵','Agent matrix')}</a>
<a href="${root}partners/#opportunities">${t('合作机会','Opportunities')}</a></aside></div>`;
}

export function platformModules(content, { t, escape }) {
  const capability = t('目标能力','Planned capability');
  const label = t('能力状态','Capability status');
  const selector = `<label data-dct-agent-status>${label}<select id="agent-status"><option value="">${t('全部状态','All statuses')}</option><option value="${escape(capability)}">${capability}</option></select></label>`;
  return content.replace(/<label data-dct-agent-status>.*?<\/label>/, '')
    .replace(/(<select id="agent-category">.*?<\/select><\/label>)/, '$1' + selector)
    .replace(/<details class="agent-item"(?! data-status=)/g, `<details class="agent-item" data-status="${escape(capability)}"`)
    .replace('<figure class="diagram" id="arch-5"', '<figure class="diagram dct-rag" id="arch-5"');
}

export function industryFlywheel(t) {
  const stages = t([
    ['需求发现','需求与市场情报','客户需求画像','采购范围'],
    ['制造能力匹配','制造与匹配','供应商与工程规格','候选方案'],
    ['技术验证','验证与交付','测试证据与差距','PoC 计划'],
    ['商业转化','商业与决策','报价及商业假设','进入市场方案'],
    ['区域交付','验证与交付','项目与区域服务记录','本地交付计划'],
    ['知识沉淀','编排与治理','证据、指标与经验','可追溯知识'],
  ], [
    ['Demand discovery','Industry and market agents','Customer requirements','Procurement scope'],
    ['Manufacturing match','Manufacturing and matching agents','Supplier and engineering specs','Candidate options'],
    ['Technical validation','Validation and delivery agents','Test evidence and gaps','PoC plan'],
    ['Commercialization','Commercial decision agents','Quotes and assumptions','Market-entry plan'],
    ['Regional delivery','Validation and delivery agents','Project and regional delivery records','Local delivery plan'],
    ['Knowledge capture','Orchestration and governance agents','Evidence, metrics and lessons','Traceable knowledge'],
  ]);
  return `<figure class="diagram dct-flywheel" aria-labelledby="dct-flywheel-title"><figcaption id="dct-flywheel-title">${t('产业数据飞轮','Industrial Data Flywheel')}</figcaption><ol class="flow">
${stages.map(([name,agent,data,output]) => `<li><details><summary>${name}</summary><p>${agent}<br>${t('数据资产','Data')}: ${data}<br>${t('业务输出','Output')}: ${output}</p></details></li>`).join('')}
</ol></figure>`;
}

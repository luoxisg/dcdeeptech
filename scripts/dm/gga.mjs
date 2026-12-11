import { allianceBrand, allianceServices, sectorGrowth, markets } from './gga-data.mjs';
import { fields, scenarios } from '../../dm/assets/gga-model.mjs';

export function buildAlliance(page, { root, industries, t, escape }) {
  const local = values => t(...values);
  const status = t('拟议联盟 · 审阅预览','Proposed alliance · review preview');
  const navLinks = [
    ['',t('联盟概览','Alliance')],
    ['china/',t('企业国际增长中心','Enterprise Growth')],
    ['global/',t('全球产业智能中心','Global Intelligence')],
    ['services/',t('联合服务','Joint Services')],
    ['growth/',t('收益模拟','Growth Model')],
    ['markets/',t('海外市场','Markets')],
    ['governance/',t('商业权益保护','Governance')],
    ['join/',t('合作申请','Join')],
  ];
  const nav = `<nav class="wrap gga-subnav" aria-label="${t('联盟栏目','Alliance navigation')}">${navLinks.map(([path,label])=>`<a href="${root}alliance/${path}">${label}</a>`).join('')}</nav>`;
  const section = (title, content, extra = '') => `<section class="section ${extra}"><div class="wrap"><h2>${title}</h2>${content}</div></section>`;
  const actions = (links) => `<div class="actions">${links.map(([href,label])=>`<a class="button secondary" href="${root + href}">${label} ↗</a>`).join('')}</div>`;
  const cards = entries => `<div class="v2-grid gga-grid">${entries.map(([label,text])=>`<article class="card"><h3>${label}</h3><p>${text}</p></article>`).join('')}</div>`;
  const diagram = (number, title, nodes, cycle = false) => {
    const id = 'GGA-ARCH-' + String(number).padStart(2,'0');
    return `<figure class="diagram gga-diagram" id="${id}" aria-labelledby="${id}-title"><figcaption id="${id}-title"><span class="eyebrow">${id}</span> ${title}</figcaption>
<ol class="flow">${nodes.map(([label,copy])=>`<li><details><summary>${label}</summary><p>${copy}</p></details></li>`).join('')}</ol>
${cycle ? `<p class="loop-note">${t('交付与客户反馈回流到下一轮服务识别。','Delivery and client feedback inform the next service discovery cycle.')}</p>` : ''}</figure>`;
  };
  const proposed = t('双方职责、联合品牌授权、收益和客户权益须以正式协议为准。','Roles, co-brand authorization, revenue and customer rights are subject to a formal agreement.');
  const partnerLabel = t(allianceBrand.partnerName, allianceBrand.partnerNameEn + '（' + allianceBrand.partnerName + '）');
  const china = t('中新泰然投资公司拟参与企业服务、客户联络、能力评估及市场拓展。具体职责待双方确认。','Zhongxin Tairan Investment is a proposed collaborator in enterprise services, client engagement, capability assessment and market development. Responsibilities remain subject to agreement.');
  const global = t('DC Deep Tech 拟牵头新加坡国际运营，负责 DCT-IIOS、海外需求、技术销售、PoC 与区域交付。','DC Deep Tech is the proposed Singapore operating lead for DCT-IIOS, overseas demand, technical sales, PoCs and regional delivery.');
  const joint = t('双方共同设计服务、推进联合销售、登记项目，并按授权管理客户关系及收益。','Both operators propose to design services, develop sales, register deals and manage client relationships and revenue within granted permissions.');
  const support = t('拟议支持范围包括 JM-DI 九米数字基础设施、FZ-PS FOZL 专业服务、PH-MPO 菲律宾营销流程外包、DCT-TAC 与 DCT-AIS。','Proposed support covers JM-DI digital infrastructure, FZ-PS FOZL professional services, PH-MPO marketing process outsourcing, DCT-TAC and DCT-AIS.');
  const draft = (path,title,description,body,script = '', options = {}) =>
    page('alliance' + (path ? '/' + path : ''), title, description, nav + body, script, { alliance:true, ...options });
  const routeTitle = t('帮助科技企业拓展全球市场','Unlock New Revenue and New Global Markets.');
  const intro = t('以新加坡为运营枢纽，连接不同市场的科技企业、产业客户和交付伙伴，支持市场需求发现、工程验证及区域商业化。','Coordinated from Singapore, the proposed alliance connects technology companies, industrial buyers and delivery partners across markets, from demand discovery and engineering validation to commercialization.');
  const partnerBrand = allianceBrand.approvedPartnerLogo
    ? `<img src="${escape(allianceBrand.approvedPartnerLogo)}" alt="${escape(partnerLabel)}">`
    : escape(partnerLabel);
  const brands = `<div class="gga-brands"><a href="${root}alliance/global/"><img src="/dm/assets/brand/logo-horizontal.webp" alt="DC DEEPTECH" width="488" height="95"></a>
<span aria-hidden="true">×</span><a class="gga-china-brand" href="${root}alliance/china/">${partnerBrand}</a></div>`;
  const allianceHero = `<section class="subhero dark grid-bg gga-hero"><div class="wrap gga-hero-layout"><div>
${brands}<p class="eyebrow">GLOBAL GROWTH ALLIANCE</p><span class="status planned">${status}</span><h1>${routeTitle}</h1><p>${intro}</p>
${actions([['alliance/#operating-model',t('探索联合增长联盟','Explore the alliance')],['lab/export-readiness/',t('评估企业国际化机会','Assess export readiness')],['alliance/markets/',t('寻找海外产业市场','Explore overseas markets')],['alliance/join/',t('申请战略合作','Explore partnership')]])}
</div><figure class="gga-hero-model" aria-label="${t('双核心增长模式','Dual-core growth model')}">
<div class="gga-hero-operators">
<div><strong>${escape(partnerLabel)}</strong><span>${t('企业服务 · 企业准入','Enterprise services · onboarding')}</span></div>
<div><strong>DC Deep Tech</strong><span>${t('产业智能 · 国际运营','Industrial intelligence · Global operations')}</span></div>
</div>
<div class="gga-hero-bridge"><strong>Global Growth Alliance</strong><span>${t('技术底座：DCT-IIOS','Technology platform: DCT-IIOS')}</span></div>
<div class="gga-hero-outcomes"><strong>NEW REVENUE</strong><strong>NEW MARKETS</strong></div>
</figure></div></section>`;
  const industryFields = t(['全球技术供给','目标市场','AI 中台赋能','联合商业机会'],['Global technology supply','Target markets','Industrial AI support','Joint opportunities']);
  const miniMatrix = industries.map(item=>`<details class="card"><summary>${escape(item.name)}</summary>
<dl class="facts">${sectorGrowth[item.id].map((value,i)=>`<dt>${industryFields[i]}</dt><dd>${escape(local(value))}</dd>`).join('')}</dl>
${actions([['industries/' + (item.id === 'industrial' ? 'industrial-ai' : item.id) + '/',t('产业知识','Industry knowledge')],['lab/', 'AI Lab']])}</details>`).join('');
  const coreDiagram = diagram(1,t('双核心联合运营架构','Dual-core operating architecture'),[
    [t('企业服务协调','Enterprise services'),china],[t('共同运营层','Joint operations'),joint],
    [t('新加坡运营中心','Singapore operations'),global],[t('专业支持','Specialist support'),support],
    [t('联合产出','Joint outcomes'),t('新增服务收入、海外商机、区域伙伴与产业知识。','Service income, overseas opportunities, regional partnerships and industrial knowledge.')],
  ]);
  const flywheel = t([
    ['现有企业客户网络','从已授权存量关系识别服务空间。'],['AI 企业能力画像','了解产业、产品、技术成熟度及授权范围。'],
    ['国际化机会评估','选择目标市场、服务条件和验证方法。'],['新增服务销售','按范围确认一次性或持续运营服务。'],
    ['海外市场开发','研究采购、渠道及本地应用场景。'],['技术商业化','推进工程验证、PoC 和交付。'],
    ['国际项目收益','根据核准成本和合同记录贡献。'],['客户持续服务','将经验和证据归档，支持下一轮匹配。'],
  ],[
    ['Existing client portfolio','Identify services within authorized customer relationships.'],['AI company profiles','Review sector, product, readiness and permissions.'],
    ['International assessment','Select markets, service fit and validation options.'],['Service sales','Scope one-time and recurring services.'],
    ['Market development','Research procurement, channels and local use cases.'],['Technical commercialization','Advance engineering checks, PoCs and delivery.'],
    ['Project contribution','Record contribution against approved terms and costs.'],['Continuing service','Capture lessons and evidence for the next match.'],
  ]);
  draft('',t('国际化增长联盟','Global Growth Alliance'),intro,
    `<section class="section" id="operating-model"><div class="wrap"><h2>${t('两个运营核心，一个增长联盟','Two operating leads, one growth alliance')}</h2>
<div class="gga-dual"><article><h3>${escape(partnerLabel)}</h3><p>${china}</p></article><article><h3>Global Growth Alliance</h3><p>${joint}</p></article><article><h3>DC Deep Tech</h3><p>${global}</p></article></div>
<p>${proposed}</p>${coreDiagram}
${diagram(2,t('全球技术与产业市场对接','Global technology and industrial market access'),[
  [t('国际企业网络','International enterprise network'),china],['DCT-IIOS',t('将供给、需求和工程证据关联。','Connect supply, demand and engineering evidence.')],[t('海外市场','Overseas markets'),global],
])}</div></section>`
    + section(t('新的利润增长，新的海外市场','New Revenue. New Markets. Shared Growth.'),cards([
      ['New Revenue',t('国际化评估、研究、数字基础设施及落地服务形成一次性收入，持续销售运营与联合项目扩展客户价值。','Readiness, research, digital infrastructure and establishment support create scoped service income. Recurring sales operations and joint projects extend customer value.')],
      ['New Markets',t('以新加坡、柔佛、马来西亚和东盟为目标，通过 TAC、采购匹配、SI、渠道开发与交付拓展市场。','Target Singapore, Johor, Malaysia and ASEAN through TAC engagement, procurement matching, integrators, channels and delivery.')],
    ]) + diagram(3,t('新增利润增长引擎','Incremental revenue engine'),[flywheel[0],flywheel[2],flywheel[3],flywheel[6]])
      + diagram(4,t('海外市场拓展引擎','Overseas market engine'),[flywheel[2],flywheel[4],flywheel[5],flywheel[7]]), 'tinted')
    + section(t('企业客户生命周期价值','Customer lifecycle value'),diagram(5,t('企业客户生命周期价值飞轮','Customer lifecycle flywheel'),flywheel,true))
    + section(t('八大产业增长矩阵','Growth matrix for eight industries'),
      `<figure class="gga-matrix" id="GGA-ARCH-07"><figcaption class="eyebrow">GGA-ARCH-07</figcaption><div class="v2-grid">${miniMatrix}</div></figure>`, 'tinted'),
    '', { hero:allianceHero });

  const chinaModules = t([
    ['科技企业资源网络','依据授权维护各地企业服务网络。'],['企业客户组合分析','按产业、能力与需求分层。'],
    ['制造商技术画像','登记产品、验证资料、产能及出口准备度。'],['国际化服务识别','与现有客户确认目标市场和付费服务需求。'],
    ['企业增值运营','以评估、英文基础设施、海外销售和交付丰富服务触点。'],['跨市场资源协同','按项目授权与国际团队联动。'],
  ],[
    ['Enterprise network','Maintain authorized enterprise service relationships across markets.'],['Portfolio analysis','Segment companies by industry, capability and demand.'],
    ['Manufacturer profiling','Capture products, validation, capacity and export readiness.'],['Internationalization needs','Confirm target markets and paid service needs with clients.'],
    ['Value-added operations','Extend service touchpoints through readiness, digital infrastructure, sales and delivery.'],['Resource coordination','Work across teams under project-level authorization.'],
  ]);
  draft('china',t('帮助企业进入国际市场','Help Enterprises Enter Global Markets'),china,
    section(t('企业国际增长中心','Enterprise Growth Centre'),cards(chinaModules) + diagram(9,t('企业服务产品体系','Enterprise service system'),[
      [t('企业服务','Enterprise services'),china],[t('国际化能力评估与数字基础设施','Readiness and digital infrastructure'),chinaModules[3][1]],
      [t('海外产业销售与技术商业化','International technical sales'),global],[t('持续运营服务','Continuing operations'),chinaModules[4][1]],
    ]) + actions([['alliance/services/',t('查看联合服务','Joint services')],['lab/export-readiness/',t('运行成熟度评估','Run readiness assessment')]])));

  const modules = [
    ['Industrial Intelligence',t('产业需求、市场研究及客户画像。','Demand, market studies and buyer profiles.'),'A01 · A02 · A16 · A21'],
    ['AI Agent Orchestration',t('任务规划、工具调度及人工审批。','Task planning, tool orchestration and human review.'),'A00'],
    ['Industrial Knowledge Engine',t('RAG、GraphRAG、知识图谱和证据溯源。','RAG, GraphRAG, knowledge graphs and evidence traceability.'),'A07 · A08'],
    ['Engineering Intelligence',t('规格解析、工程计算、硬性匹配及 PoC。','Specification extraction, calculations, hard checks and PoCs.'),'A04 · A05 · A06 · A19'],
    ['Global Commercialization',t('海外客户、区域渠道、产业联盟及项目交付。','Overseas customers, channels, industry networks and delivery.'),'A03 · A10 · A11 · A17 · A23 · A24 · A27'],
  ];
  draft('global',t('全球产业智能中心','Global Industrial Intelligence Centre'),global,
    section(t('平台能力与验证入口','Platform capabilities and validation'),cards(modules.map(([label,copy,agents])=>[label,`${copy} ${agents} · Planned`]))
      + diagram(6,t('AI 产业智能中台联合赋能','Joint industrial intelligence enablement'),[
        [t('企业客户组合','Enterprise portfolio'),china],['DCT-Growth',t('拟议组合分析、评估、交叉销售与生命周期工作流。','Proposed portfolio analysis, readiness, cross-selling and lifecycle workflows.')],
        [t('国际化服务产品','Internationalization services'),joint],['DCT-Market',t('拟议需求映射、渠道开发、项目注册与收益追踪。','Proposed demand mapping, channel development, deal registration and revenue tracking.')],
        [t('海外需求、技术匹配与转化','Overseas demand, matching and conversion'),global],
      ]) + cards([
        ['DCT-Growth',t('复用规划能力 A03、A13、A14、A15、A18。组合洞察和生命周期流程属于拟议扩展。','Reuses planned A03, A13, A14, A15 and A18. Portfolio and lifecycle workflows are proposed extensions.')],
        ['DCT-Market',t('复用规划能力 A01、A02、A10、A17、A21、A22、A23、A24。项目授权、登记及收益追踪属于拟议扩展。','Reuses planned A01, A02, A10, A17, A21, A22, A23 and A24. Authorization, deal registration and revenue tracking are proposed extensions.')],
      ]) + actions([['platform/#agent','Agent Matrix'],['lab/rfq/','RFQ Simulation'],['lab/calculators/',t('工程计算器','Engineering Calculators')],['technology/proof/',t('证据与能力状态','Evidence & capability status')]])));

  const services = allianceServices.map(([id,title,audience,inputs,ai,human,deliverable,value,billing])=>`<article class="card gga-service" id="GGA-${id}">
<span class="eyebrow">GGA-${id} · ${t('拟议服务','Proposed service')}</span><h3>${local(title)}</h3>
<dl class="facts">${[
    [t('目标','Objective'),local(value)],[t('适用企业','For'),local(audience)],[t('输入资料','Inputs'),local(inputs)],[t('AI 中台','AI platform'),local(ai)],
    [t('人工服务','Human services'),local(human)],[t('交付物','Deliverables'),local(deliverable)],[t('双方职责','Responsibilities'),t('企业服务伙伴拟负责企业准入和授权资料；新加坡协调团队拟负责市场运营及证据审查。','Enterprise service partners may handle onboarding and authorized information. The Singapore coordination team may handle market operations and evidence review.')],
    [t('收费方式','Pricing model'),local(billing)+' · '+t('按服务范围评估','Scoped assessment')],
  ].map(([key,value])=>`<dt>${key}</dt><dd>${value}</dd>`).join('')}</dl>
  ${actions([['alliance/join/?service=GGA-'+id,t('了解申请路径','Explore the application route')]])}</article>`).join('');
  draft('services',t('联合国际化服务产品','Joint Internationalization Services'),proposed,
    section(t('共享国际销售部','Shared International Sales Department'),diagram(8,t('共享国际销售部架构','Shared international sales workflow'),[
      [t('产业情报与客户研究','Industry and account research'),global],
      [t('英文资料与重点客户营销','English materials and account outreach'),t('按企业目标、渠道及资料授权推进。','Work within the company’s market goals, channel scope and content permissions.')],
      [t('技术销售、报价与 PoC','Technical sales, quotation and PoC'),t('协调证据、匹配、客户会议及本地交付。','Coordinate evidence, matching, buyer meetings and local delivery.')],
      [t('持续管线运营','Recurring pipeline operations'),t('按阶段复盘线索、机会及后续动作。','Review leads, opportunities and next steps by stage.')],
    ]) + '<p><a href="#GGA-05">GGA-05 ↘</a></p>')
    + section(t('GGA-01 至 GGA-10','GGA-01 to GGA-10'),`<div class="v2-grid gga-grid">${services}</div>`,'tinted'));

  const inputs = fields.map(([id,zh,en,min,max,step])=>`<label>${t(zh,en)}<input type="number" name="${id}" min="${min}" max="${max}" step="${step}" value="${scenarios.base[id] ?? ''}" required ${id==='china'||id==='global' ? 'placeholder="%"' : ''}></label>`).join('');
  draft('growth',t('联合增长收益模拟器','Joint Growth Simulator'),
    t('商业测算假设 · 1,000 家为模拟默认基数。分配比例由演示者填写。','Illustrative assumptions. 1,000 enterprises is a model default. Enter allocation shares for the demonstration.'),
    section(t('情景参数','Scenario inputs'),`<div class="gga-model"><form id="gga-growth-form" class="v2-tool">
<label>${t('商业情景','Scenario')}<select name="scenario"><option value="conservative">${t('保守','Conservative')}</option><option value="base" selected>${t('基准','Base')}</option><option value="growth">${t('增长','Growth')}</option></select></label>
<div class="gga-inputs">${inputs}</div><p>${t('两个分配比例须合计 100%。测算以服务收入与扣除交付成本后的项目毛利为基数，演示第三方及固定成本分担。','Shares must total 100%. The demonstration allocates service revenue and project gross profit after delivery costs, then illustrates cost sharing.')}</p>
<button class="button primary">${t('重新测算','Calculate')}</button><p id="gga-growth-error" role="status"></p></form>
<div class="gga-results" id="GGA-ARCH-10"><span class="eyebrow">GGA-ARCH-10 · Simulation</span><div id="gga-growth-output" aria-live="polite"></div></div></div>`), 'gga-client.mjs');

  const marketLabels = t(['重点产业','目标客户','市场进入','已核实及待确认','本地资源','技术及合规要求'],['Priority sectors','Target clients','Market entry','Evidence & open items','Local resources','Engineering & compliance']);
  draft('markets',t('全球市场拓展中心','Global Market Development'),t('面向 B2B 工业项目、B2C 体验和企业 AI 服务的目标市场及拟议渠道。','Target markets and proposed pathways for B2B industrial projects, B2C trials and enterprise AI.'),section(t('区域合作网络','Regional market network'),
    `<figure class="diagram gga-diagram" id="GGA-ARCH-12"><figcaption>GGA-ARCH-12 · ${t('全球技术网络—新加坡—柔佛—菲律宾—东盟','Global technology network–Singapore–Johor–Philippines–ASEAN')}</figcaption>
<div class="gga-market-grid">${markets.map(([id,zh,en,...values])=>`<details class="card" id="${id}"><summary>${t(zh,en)}</summary><dl class="facts">
${values.slice(0,6).map((value,i)=>`<dt>${marketLabels[i]}</dt><dd>${local(value)}</dd>`).join('')}</dl><a class="text-link" href="${root + (values[6][0].startsWith('../') ? values[6][0].slice(3) : 'alliance/'+values[6][0])}">${t('查看相关资料与机会','Related resources and opportunities')} ↗</a></details>`).join('')}</div></figure>`
    + diagram(11,t('新加坡 TACs 市场开发网络','Singapore TAC market development network'),[
      [t('协会与会员研究','Association and member research'),t('研究行业及会员企业需求。','Research industries and member demand.')],
      [t('技术交流和本地 SI','Technical exchange and local integrators'),t('按行业匹配、组织技术交流及核验交付能力。','Match industries, run exchanges and validate delivery capability.')],
      [t('联合验证','Joint validation'),t('建立 PoC 目标、数据边界及责任。','Agree on PoC scope, data constraints and responsibilities.')],
    ]) + actions([['ecosystem/','Singapore TACs'],['ai-street/','Johor AI Street'],['partners/#opportunities',t('查看合作机会','View opportunities')]])));

  const rights = t([
    ['项目注册','记录来源、介绍时间、合作主体与项目归属。'],['客户关系保护','授权范围及保护期限经双方约定。'],
    ['双向禁止绕过','任何一方通过约定授权渠道推进客户交易。'],['收益透明','记录合同、收款、成本、分配依据及结算。'],
    ['数据治理','仅在授权范围内使用客户和工程资料。'],['联合项目管理','商定联络、销售、技术支持、知识产权及退出安排。'],
  ],[
    ['Deal registration','Record source, introduction time, parties and project ownership.'],['Customer relationship protection','Agree authorized scope and protection periods.'],
    ['Mutual non-circumvention','Each party works through agreed channels for covered deals.'],['Revenue transparency','Record contracts, collections, costs, allocations and settlements.'],
    ['Data governance','Limit customer and engineering information to authorized uses.'],['Joint opportunity management','Agree contacts, sales, technical support, IP and exit arrangements.'],
  ]);
  const timeline = t([
    ['第 1–15 天','核实资源、合作原则及产业，拟筛选 30 家企业。'],['第 16–30 天','拟评估 10 家企业，定义联合服务与验证付费意愿。'],
    ['第 31–60 天','争取 3 家付费试点，开展匹配及技术交流。'],['第 61–90 天','争取至少 1 个 RFQ 或 PoC，复盘成本及反馈，并作出 Go / No-Go 决策。'],
  ],[
    ['Days 1–15','Verify resources and principles, identify sectors and aim to screen 30 companies.'],['Days 16–30','Target 10 readiness assessments, define services and validate willingness to pay.'],
    ['Days 31–60','Aim for 3 paid pilots and begin matching and technical exchange.'],['Days 61–90','Aim for one RFQ or PoC, review cost and feedback, and decide go or no-go.'],
  ]);
  draft('governance',t('客户及商业权益保护','Customer and Commercial Rights'),proposed,
    section(t('拟议权益与数据机制','Proposed rights and data framework'),diagram(13,t('双方客户及商业权益保护','Mutual protection of customers and commercial rights'),rights)
      + diagram(14,t('联合项目运营及收益分配','Joint opportunity operations and allocation'),[rights[0],rights[5],rights[3]])
      + diagram(15,t('双运营工作台与数据权限','Dual workbenches and data permissions'),[
        [t('企业服务视图','Enterprise services view'),china],[t('经授权共享项目视图','Authorized joint project view'),rights[4][1]],[t('国际运营视图','Global operations view'),global],
      ]) + diagram(16,t('联合国际化 90 天试点路线','Proposed 90-day pilot roadmap'),timeline)));

  const intents = t(['新的海外市场','企业国际化服务','联合技术商业化','海外销售及渠道','产品场景验证','企业服务商战略合作'],
    ['New overseas markets','Enterprise internationalization services','Joint commercialization','Overseas sales and channels','Product scenario validation','Strategic enterprise-services collaboration']);
  const roles = t(['科技企业','企业服务机构','制造商','国际采购客户','AI 技术企业','系统集成商','产业联盟','海外经销商','场景运营伙伴','专业服务及营销外包机构'],
    ['Technology company','Enterprise service provider','Manufacturer','International buyer','AI company','System integrator','Industry association','Overseas distributor','Scenario partner','Professional or marketing services provider']);
  const selector = (name, labels) => `<select name="${name}" required>${labels.map((label,i)=>`<option value="${i}">${label}</option>`).join('')}</select>`;
  draft('join',t('联合合作申请','Alliance Partnership Enquiry'),t('联合受理尚未开放。请选择身份与方向，查看拟议对接路径。','Alliance intake is pending. Select a role and goal to preview the proposed routing.'),
    section(t('合作方向预览','Preview a partnership pathway'),`<form id="gga-enquiry" class="v2-tool" data-root="${root}">
<label>${t('合作身份','Partner role')}${selector('role',roles)}</label>
<label>${t('申请方向','Primary goal')}${selector('intent',intents)}</label>
<label>${t('联合服务','Joint service')}<select name="service"><option value="">${t('尚未选择','Undecided')}</option>${allianceServices.map(([id,title])=>`<option value="GGA-${id}">GGA-${id} · ${local(title)}</option>`).join('')}</select></label>
<p id="gga-enquiry-route" role="status"></p>
<a id="gga-enquiry-link" class="button secondary" href="${root}partners/#apply">${t('打开现有 DC Deep Tech 合作申请','Open existing DC Deep Tech application')} ↗</a>
<p>${t('本页仅预览路由，不收集联系人或资料。现有申请按原有流程处理。','This preview collects no contact or company details. Existing applications follow the existing intake process.')}</p></form>`),'gga-client.mjs');
}

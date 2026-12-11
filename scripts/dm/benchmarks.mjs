const benchmarks = [
  [
    ['B2B获客外包', 'B2B lead generation outsourcing'],
    'Callbox',
    ['合格线索、会议、营销活动', 'Qualified leads, meetings and marketing campaigns'],
    ['运营标杆', 'Operations benchmark'],
  ],
  [
    ['全流程销售外包', 'Full-cycle sales outsourcing'],
    'Konsyg',
    ['销售开发及销售周期支持', 'Sales development and sales cycle support'],
    ['产品化标杆', 'Service productization benchmark'],
  ],
  [
    ['市场进入与渠道', 'Market entry and channel development'],
    'Asia Market Entry',
    ['市场策略、伙伴招募、共享销售', 'Market strategy, partner recruitment and shared sales'],
    ['直接竞争', 'Direct competitor'],
  ],
  [
    ['国际技术商业化', 'International technology commercialization'],
    'Intralink',
    ['产业合作、当地商务开发', 'Industrial partnerships and local business development'],
    ['长期标杆', 'Long-term benchmark'],
  ],
  [
    ['工业代理与分销', 'Industrial representation and distribution'],
    'Melchers',
    ['产品代理、供应链和运营支持', 'Product representation, supply chain and operational support'],
    ['业务边界标杆', 'Business scope benchmark'],
  ],
  [
    ['空间及加速服务', 'Workspace and acceleration services'],
    'WeWork / German Accelerator',
    ['空间、社区、市场进入项目', 'Workspace, community and market entry programs'],
    ['资源共享标杆', 'Resource-sharing benchmark'],
  ],
];

export function benchmarkSection(t, escape) {
  const headers = [
    t('竞争类型', 'Competitive category'),
    t('代表标杆', 'Representative benchmark'),
    t('核心交付', 'Core deliverables'),
    t('对平台意义', 'Relevance to the platform'),
  ];
  return `<section class="section tinted" id="benchmarks"><div class="wrap">
<h2 id="benchmarks-title">${t('同业标杆','Peer benchmarks')}</h2>
<div class="table-wrap"><table aria-labelledby="benchmarks-title">
<thead><tr>${headers.map(label => `<th scope="col">${escape(label)}</th>`).join('')}</tr></thead>
<tbody>${benchmarks.map(([category, company, deliverables, relevance]) => `<tr>
<th scope="row">${escape(t(...category))}</th>
${[company, t(...deliverables), t(...relevance)].map((value, i) =>
    `<td><span class="matrix-label" aria-hidden="true">${escape(headers[i + 1])}</span><span>${escape(value)}</span></td>`).join('')}
</tr>`).join('\n')}</tbody>
</table></div></div></section>`;
}

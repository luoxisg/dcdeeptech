import { industries } from './industries.mjs';

export const assessments = [
  ['技术竞争力', 25], ['质量及认证', 15], ['国际价格竞争力', 15],
  ['海外技术支持', 15], ['制造交付能力', 10], ['外销数字基础', 10], ['商业合作意愿', 10],
];

export const assessmentGates = ['企业及产品真实性', '强制认证符合性', '重大安全、质量及知识产权风险已解决'];
export const decisionFactors = ['市场需求', '技术成熟度', '客户付费意愿', '竞争压力', '交付能力', '资金及运营风险'];
const round = value => Math.round(value * 10) / 10;

export function assessSupplier(values, gates) {
  const score = round(assessments.reduce((total, [, weight], index) => total + values[index] * weight / 100, 0));
  const status = gates.includes('fail') ? '否决' : gates.every(gate => gate === 'pass') ? '可进入人工评审' : '待审核';
  return { score, status };
}

const criteria = [
  { id: 'capacity', label: '冷却能力 (kW)', type: 'number', min: 1, max: 5000, weight: 25 },
  { id: 'power', label: '供电要求', options: ['380V 三相', '415V 三相'], weight: 10 },
  { id: 'mount', label: '安装方式', options: ['行间式', '机柜式'], weight: 10 },
  { id: 'fluid', label: '冷却液兼容性', options: ['去离子水', '水基乙二醇'], weight: 15 },
  { id: 'interface', label: '通信接口', options: ['Modbus TCP', 'BACnet/IP'], weight: 10 },
  { id: 'region', label: '区域交付能力', options: ['新加坡', '马来西亚', '东盟多国'], weight: 15 },
  { id: 'certificate', label: '必要认证证据', options: ['样本合规报告', '样本第三方试验报告'], weight: 15 },
];
const demoCandidate = (letter, values, fields = criteria) => ({
  name: 'Demo Supplier ' + letter, demo: true,
  evidence: Object.fromEntries(fields.flatMap(({ id }, index) => {
    const value = values[index];
    return value === null ? [] : [[id, { value, source: '模拟证据 ' + letter + String(index + 1).padStart(2, '0') }]];
  })),
});

const profiles = [
  ['智能宠物设备', '设备联网成功率 (%)', 95, 'Wi-Fi', 'BLE', '应用互通报告'],
  ['家庭机器人场景', '任务完成率 (%)', 90, '端侧执行', '云端协同', '停机验证记录'],
  ['PCB视觉检测', '线速 (件/分钟)', 80, 'PLC / OPC UA', 'MES REST API', '样件漏检与误报记录'],
  ['企业知识库Agent', '引用准确率 (%)', 95, '私有部署', '专属租户', '权限隔离测试记录'],
  ['居家安全提示', '事件送达率 (%)', 95, '社区值班台', '家属通知', '人工复核与授权记录'],
  ['多源告警融合', '事件关联准确率 (%)', 90, 'VMS', '独立事件中台', '样本复核记录'],
  ['家族档案检索', '授权命中率 (%)', 99, 'Private RAG', '离线归档', '来源及权限测试记录'],
];

export const demoRequirements = {
  aidc: { demo: true, title: '高密度数据中心CDU选型', fields: criteria,
    defaults: [800, '415V 三相', '行间式', '去离子水', 'Modbus TCP', '新加坡', '样本合规报告'],
    candidates: [
      demoCandidate('A', [900, '415V 三相', '行间式', '去离子水', 'Modbus TCP', '新加坡', '样本合规报告']),
      demoCandidate('B', [650, '380V 三相', '行间式', '水基乙二醇', 'BACnet/IP', '马来西亚', '样本第三方试验报告']),
      demoCandidate('C', [1000, '415V 三相', '行间式', null, 'Modbus TCP', '新加坡', null]),
    ],
    poc: '由工程负责人用目标冷却液在设计工况下验证热负荷、流量及压差，检查联锁、报警及失压响应。',
  },
};

industries.slice(1).forEach((industry, index) => {
  const [title, metric, target, integration, alternative, evidence] = profiles[index];
  const isRate = metric.endsWith('(%)');
  const fields = [
    { id: 'capacity', label: metric, type: 'number', min: 1, max: isRate ? 100 : 5000, weight: 40 },
    { id: 'interface', label: '集成方式', options: [integration, alternative], weight: 20 },
    { id: 'region', label: '交付区域', options: ['新加坡', '马来西亚'], weight: 20 },
    { id: 'certificate', label: '必要验证材料', options: [evidence], weight: 20 },
  ];
  demoRequirements[industry.id] = {
    demo: true, title, fields, defaults: [target, integration, '新加坡', evidence],
    candidates: [
      demoCandidate('A', [Math.min(fields[0].max, target + 5), integration, '新加坡', evidence], fields),
      demoCandidate('B', [target - 10, alternative, '马来西亚', evidence], fields),
      demoCandidate('C', [target, integration, '新加坡', null], fields),
    ],
    poc: '按目标使用环境定义可重现的验收样本，验证' + metric + '，请负责人复核' + evidence + '。',
  };
});

export function matchDemand(template, requirements) {
  return template.candidates.map(candidate => {
    const rows = template.fields.map((field, index) => {
      const want = requirements[index];
      const evidence = candidate.evidence[field.id];
      const status = !evidence?.source || evidence.value == null ? 'unknown' : (
        field.type === 'number' ? Number(evidence.value) >= Number(want) : evidence.value === want
      ) ? 'pass' : 'fail';
      return { label: field.label, want, value: evidence?.value, source: evidence?.source, status, weight: field.weight };
    });
    return {
      name: candidate.name, rows,
      score: rows.reduce((sum, row) => sum + (row.status === 'pass' ? row.weight : 0), 0),
      confidence: rows.reduce((sum, row) => sum + (row.status !== 'unknown' ? row.weight : 0), 0),
      status: rows.some(row => row.status === 'fail') ? '硬性否决' : rows.some(row => row.status === 'unknown') ? '缺证待审核' : '规则通过 · 待人工审核',
    };
  });
}

export function makeDecision([demand, maturity, payment, competition, delivery, risk]) {
  const score = round((demand * 25 + maturity * 15 + payment * 20 + (100 - competition) * 10 + delivery * 20 + (100 - risk) * 10) / 100);
  const outcome = score < 48 || risk >= 85 ? 'No-Go' : score >= 72 && maturity >= 65 && delivery >= 65 && risk <= 40 ? 'Go' : 'Conditional Go';
  return { score, outcome, pros: ['市场需求 ' + demand + ' / 100，付费意愿 ' + payment + ' / 100。', '技术成熟度 ' + maturity + ' / 100，交付能力 ' + delivery + ' / 100。'],
    cons: ['竞争压力 ' + competition + ' / 100，需核对报价与替代方案。', '资金及运营风险 ' + risk + ' / 100，需验证交付成本和现金流。'],
    gaps: ['客户访谈、付费验证和可比报价的来源及日期。', '测试报告、区域服务承诺及成本测算的证据等级。'] };
}

const radarExamples = [
  ['新加坡', '采购准备', '技术对接', '高密度机柜与CDU', '液冷接口、负载证据及本地调试'],
  ['马来西亚', '需求研究', '渠道合作', '智能喂食、饮水和门店体验', 'IoT互通及区域售后'],
  ['新加坡', '方案设计', '技术对接', '家庭清洁及巡检', '避障安全与紧凑空间'],
  ['越南', 'PoC', '联合验证', 'PCB缺陷检测及边缘推理', '样件覆盖和产线节拍'],
  ['新加坡', 'PoC', '联合验证', '企业知识库和工具调用', '授权引用及人工审批'],
  ['新加坡', '需求研究', '场景合作', '安心居家与社区提示', '适老交互和人工支持'],
  ['马来西亚', '方案设计', '技术对接', '多源事件融合', '视频平台集成、隐私和误报'],
  ['新加坡', '需求研究', '场景合作', '家族文献数字化', '多语言OCR、来源和成员授权'],
];
export const radar = industries.flatMap((industry, index) => {
  const [country, stage, type, need, trend] = radarExamples[index];
  return [
    { demo: true, industry: industry.id, country, stage, type, need, trend, partners: industry.partners },
    { demo: true, industry: industry.id, country: country === '新加坡' ? '马来西亚' : '新加坡',
      stage: '方案设计', type: '联合验证', need: industry.name + '区域交付验证', trend: industry.brief, partners: industry.partners },
  ];
});

export const mockProvider = Object.freeze({
  mode: 'mock',
  radar: () => radar,
  assess: assessSupplier,
  match: matchDemand,
  decide: makeDecision,
});

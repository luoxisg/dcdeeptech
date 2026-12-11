import { industries } from './industries.mjs';

const field = (id, label, type = 'text', required = true, options) => ({ id, label, type, required, options });
const organization = field('organization', '企业名称');
const region = field('region', '国家及地区');
const industry = field('industry', '所属产业', 'select', true, industries.map(item => item.name));
const email = field('email', '商务邮箱', 'email');
const contact = field('contact', '联系人及职务');
const capability = field('capability', '技术及服务能力', 'textarea');
const integration = field('integration', 'API及系统集成能力', 'textarea', false);
const coverage = field('coverage', '区域覆盖');
const experience = field('experience', '行业经验', 'textarea', false);
const resources = field('resources', '合作资源', 'textarea', false);
const proposal = field('proposal', '拟议合作方式', 'textarea');

const ecosystem = [organization, region, contact, email, industry];
export const partners = [
  { id: 'manufacturer', name: '制造商', en: 'Manufacturing Partners', value: '对接国际需求、技术验证与本地交付，规划外销准备及市场进入路径。',
    fields: [organization, region, field('website', '官方网站', 'url', false), contact, email, industry,
      field('products', '主要产品', 'textarea'), field('advantages', '技术优势', 'textarea'), field('markets', '已有海外市场', 'text', false),
      field('certifications', '国际认证情况', 'textarea', false), field('support', '本地技术支持能力', 'textarea'), field('goal', '合作目标', 'textarea')] },
  { id: 'buyer', name: '国际产业客户', en: 'Industrial Buyers', value: '将采购条件转化为可验证的技术约束，获得候选方案及PoC路径。',
    fields: [organization, region, industry, field('demand', '技术需求', 'textarea'), field('scenario', '应用场景', 'textarea'),
      field('stage', '项目阶段', 'select', true, ['需求研究', '方案设计', 'PoC', '采购准备']),
      field('purchase', '采购时间'), field('validation', '是否需要技术验证', 'select', true, ['需要', '待确认', '暂不需要']), field('email', '联系方式（商务邮箱）', 'email')] },
  { id: 'association', name: '产业协会', en: 'Trade Associations', value: '共研会员需求，组织技术研讨和可执行的联合PoC。',
    fields: [...ecosystem, capability, coverage, experience, resources, proposal, field('members', '会员服务与重点议题', 'textarea')] },
  { id: 'technology', name: 'AI技术企业', en: 'Technology Partners', value: '围绕RAG、知识图谱、多智能体与工具集成开展技术合作。',
    fields: [...ecosystem, capability, {...integration, required: true}, coverage, experience, resources, proposal, field('hosting', '支持的部署方式及数据边界', 'textarea')] },
  { id: 'delivery', name: '系统集成商', en: 'Delivery Partners', value: '参与本地设计、系统集成、工程验收与维保支持。',
    fields: [...ecosystem, capability, integration, coverage, experience, resources, proposal, field('acceptance', '工程验收及维保能力', 'textarea')] },
  { id: 'service', name: '专业服务商', en: 'Service Partners', value: '协作支持国际市场进入、法务财税及营销运营。',
    fields: [...ecosystem, capability, coverage, experience, resources, proposal, field('services', '专长及服务范围', 'textarea')] },
  { id: 'strategic', name: '战略投资及场景运营伙伴', en: 'Strategic & Scenario Partners', value: '共同定义场景验证、资源投入及商业可行性指标。',
    fields: [...ecosystem, capability, integration, coverage, experience, resources, proposal, field('site', '拟议场景及验证目标', 'textarea')] },
  { id: 'mpo', name: 'MPO服务商', en: 'PH-MPO', value: '提交工业B2B营销能力、交付模式及质量控制方案。',
    fields: [...ecosystem, capability, coverage, experience, proposal, field('services', '服务模式及质量控制', 'textarea')] },
];

export const maxLength = field => field.type === 'textarea' ? 1200 : 250;
export const demoPrivacy = '本表单用于本地流程演示。提交内容由当前服务校验，防重复指纹最多在进程内保留30分钟。申请资料不写入磁盘、不发送至CRM。请使用示例资料，避免提交证件、银行资料、商业秘密或完整图纸。';

export function validateApplication(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { errors: { form: '提交格式无效。' } };
  const partner = partners.find(item => item.id === body.type);
  if (!partner) return { errors: { type: '请选择合作类别。' } };
  const errors = {};
  if (body.consent !== true) errors.consent = '请阅读并同意数据使用说明。';
  const values = {};
  for (const entry of partner.fields) {
    const raw = body[entry.id];
    const value = typeof raw === 'string' ? raw.normalize('NFKC').trim() : '';
    if ((raw !== undefined && typeof raw !== 'string') || value.length > maxLength(entry) || /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(value)) {
      errors[entry.id] = '请输入有效且符合长度限制的内容。';
    } else if (!value && entry.required) {
      errors[entry.id] = '此字段为必填项。';
    } else if (value && entry.options && !entry.options.includes(value)) {
      errors[entry.id] = '请选择列表中的选项。';
    } else if (value && entry.type === 'email' && !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(value)) {
      errors[entry.id] = '请输入有效商务邮箱。';
    } else if (value && entry.type === 'url' && !safeWebsite(value)) {
      errors[entry.id] = '请输入有效的 HTTP 或 HTTPS 网址。';
    }
    values[entry.id] = value;
  }
  return { errors, application: { type: partner.id, ...values } };
}

function safeWebsite(value) {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password && Boolean(url.hostname);
  } catch {
    return false;
  }
}

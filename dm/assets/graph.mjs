export const demoGraph = {
  demo: true,
  nodes: [
    ['customer', 'Customer', '示例数据中心客户', '示例客户定义冷却容量、供电接口及验收边界。', 105, 80],
    ['demand', 'Demand', 'CDU采购需求', '样本RFQ要求800 kW冷却能力并核查接口。', 290, 75],
    ['opportunity', 'Opportunity', '液冷设备选型', '将样例需求转译为带证据的采购核查项。', 480, 65],
    ['epc', 'Organization', '示例EPC', '负责集成实施范围和机电接口。', 120, 235],
    ['consultant', 'Partner', '示例设计顾问', '核对设计条件、接口和工况。', 285, 210],
    ['cdu', 'Product', '样本 CDU', '模拟设备，规格来自实验室示例。', 475, 200],
    ['rack', 'Product', '样本机柜', '用于验证安装空间和外部接口。', 660, 95],
    ['ups', 'Product', '样本 UPS', '用于核对供配电和验收接口。', 670, 295],
    ['maker', 'Supplier', '示例液冷供应商', '虚构的液冷供应方。', 110, 380],
    ['si', 'Partner', '示例区域 SI', '模拟的新加坡集成和维保角色。', 280, 370],
    ['standard', 'Standard', '样本技术规范', '虚构的验收条款，用于展示关系。', 670, 200],
    ['poc', 'Project', '示例 PoC', '模拟现场验证，用于展示审查流程。', 475, 390],
    ['tech', 'Technology', '直冷技术', '示例技术分类，用于连通产品和方案。', 470, 300],
    ['solution', 'Solution', '示例液冷方案', '将机柜、CDU和供配电合并为验证范围。', 280, 285],
    ['evidence', 'Evidence', '样本测试记录', '合成试验记录，未进行真实设备测试。', 660, 395],
  ],
  edges: [
    ['customer', 'demand', 'REQUIRES'], ['demand', 'opportunity', 'MATCHES'], ['demand', 'cdu', 'MATCHES'],
    ['epc', 'solution', 'DELIVERS'], ['consultant', 'solution', 'SUPPORTED_BY'], ['maker', 'cdu', 'MANUFACTURES'],
    ['maker', 'rack', 'SUPPLIES'], ['cdu', 'rack', 'INTEGRATES_WITH'], ['cdu', 'standard', 'COMPLIES_WITH'],
    ['cdu', 'tech', 'SUPPORTED_BY'], ['solution', 'cdu', 'REQUIRES'], ['solution', 'ups', 'INTEGRATES_WITH'],
    ['si', 'poc', 'DELIVERS'], ['cdu', 'poc', 'VALIDATED_BY'], ['poc', 'evidence', 'SUPPORTED_BY'],
  ],
};

export const relations = {
  MANUFACTURES: '实体制造产品', SUPPLIES: '向供应链提供产品', REQUIRES: '提出需求或依赖条件',
  COMPLIES_WITH: '以证据核对规范条款', MATCHES: '匹配候选或商机', INTEGRATES_WITH: '需要验证系统接口',
  DELIVERS: '承担集成或项目交付', VALIDATED_BY: '通过项目或测试验证', SUPPORTED_BY: '由能力或证据支持',
};

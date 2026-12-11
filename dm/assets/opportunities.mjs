const rows = [
  ['AIDC-01','aidc','Singapore / Johor','manufacturer','Technology Partner Wanted','AIDC液冷及机柜合作','AIDC liquid cooling and racks','提供机柜机械及液路接口、压力测试与冷却液兼容性证据。','Provide rack mechanical and fluid interfaces, pressure test evidence and coolant compatibility.'],
  ['AIDC-02','aidc','Singapore / Johor','technology','Technology Partner Wanted','AIDC高密度供电技术合作','High-density AIDC power','说明额定功率、冗余、保护配合及故障隔离。','Document rated power, redundancy, protection coordination and fault isolation.'],
  ['VISION-01','industrial','Singapore','delivery','PoC Collaboration','工业视觉及自动化','Industrial vision and automation','以缺陷样本验证检出率、误报、节拍及PLC接口。','Use defect samples to validate detection, false rejects, cycle time and PLC interfaces.'],
  ['AGENT-01','agents','Singapore','technology','PoC Collaboration','企业智能体及GraphRAG','Enterprise agents and GraphRAG','验证访问控制、引用以及人工批准前的工具权限。','Verify access controls, citations and tool permissions before human approval.'],
  ['PET-01','pet','Johor','manufacturer','Scenario Partnership','智能宠物产品国际体验','Smart pet product trials','验证离线操作、传感器可靠性及清洗保养。','Verify offline operation, sensor reliability and cleaning procedures.'],
  ['ROBOT-01','robotics','Johor','strategic','Scenario Partnership','家用机器人场景验证','Home robotics trials','定义场景限制、急停和人工接管条件。','Define operating boundaries, emergency stop and human takeover conditions.'],
  ['SILVER-01','silver','Singapore / Johor','association','TAC Workshop','银发科技社区应用','Community assistive technology','提交非医疗使用边界、人工复核流程及隐私设计。','Describe non-medical use boundaries, human review and privacy design.'],
  ['SEC-01','security','Johor','delivery','Regional Delivery Partner','智慧街区安防','Smart district security','提供VMS互操作、误报复核和录像保留设置。','Provide VMS interoperability, alert review and video retention controls.'],
  ['HERITAGE-01','heritage','Singapore','technology','PoC Collaboration','家族传承数字化','Digital family heritage','使用授权样本验证权限隔离、来源追溯及开放格式导出。','Use authorized samples to verify access isolation, provenance and open-format export.'],
  ['MPO-01','industrial','Philippines','mpo','MPO Supplier Selection','菲律宾工业B2B营销供应商招募','Philippines industrial B2B marketing suppliers','说明工业术语审核、线索来源与同意管理、双语执行及质量评审。','Explain industrial terminology review, lead sourcing, consent management, bilingual delivery and quality review.'],
];

export const opportunities = rows.map(([id, industry, region, partnerType, category, zh, en, requirementsZh, requirementsEn]) => ({
  id, industry, region, partnerType, category, zh, en, requirementsZh, requirementsEn,
  verification: 'Proposed', status: 'Interest', source: 'DC Deep Tech', owner: 'DC Deep Tech',
  publishedDate: null, validUntil: null,
}));

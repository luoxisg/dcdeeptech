export const associations = [
  ['SGTech','SGTech','https://www.sgtech.org.sg/',['agents','industrial','security'],'Agent治理及私有部署','Agent governance and private deployment'],
  ['AutomationSG','AutomationSG','https://automationsg.org/',['industrial','robotics'],'机器视觉及机器人验收','Machine vision and robotics acceptance'],
  ['SMF','Singapore Manufacturing Federation','https://www.smfederation.org.sg/',['industrial','aidc'],'制造商能力与节拍验证','Manufacturing capability and throughput validation'],
  ['SPETA','Singapore Precision Engineering and Technology Association','https://www.speta.org.sg/',['industrial','aidc'],'精密制造与关键部件验证','Precision manufacturing and component validation'],
  ['AEIS','Association of Electronic Industries in Singapore','https://www.aeis.org.sg/',['industrial','aidc','security'],'电子检测及电气接口','Electronics inspection and electrical interfaces'],
  ['SBF','Singapore Business Federation','https://www.sbf.org.sg/',['industrial','agents'],'区域市场及会员需求研究','Regional markets and member demand research'],
  ['SCCCI','Singapore Chinese Chamber of Commerce & Industry','https://www.sccci.org.sg/',['industrial','heritage'],'跨境制造及文化档案','Cross-border manufacturing and cultural archives'],
  ['SGBC','Singapore Green Building Council','https://www.sgbc.sg/',['aidc','security'],'设施能效计量及楼宇接口','Facility energy metering and building interfaces'],
  ['SEAS','Sustainable Energy Association of Singapore','https://www.seas.org.sg/',['aidc'],'能源系统及备援验证','Energy systems and backup validation'],
  ['SLA','Singapore Logistics Association','https://www.sla.org.sg/',['industrial','agents'],'区域交付及追踪','Regional delivery and traceability'],
  ['SRA','Singapore Retailers Association','https://www.sra.org.sg/',['pet','robotics','silver','security'],'零售体验及现场支持','Retail experience and on-site support'],
  ['CEA','','',[],'机构全名及范围待确认','Organization and scope to be confirmed'],
  ['SFA','','',[],'机构全名及范围待确认','Organization and scope to be confirmed'],
];

export const scenarios = [
  ['智能零售','AI Smart Retail','验证多语言导购、可追溯商品信息和人工接管。','Validate multilingual assistance, traceable product details and human handoff.'],
  ['宠物科技体验','Pet Tech Experience','在受控条件下测试喂食、清洁和视频交互。','Test feeding, cleaning and video interaction under controlled conditions.'],
  ['家用机器人实验室','Home Robotics Lab','设置限制区域、急停及重复任务基准。','Define operating zones, emergency stop and repeatable tasks.'],
  ['银发科技','Silver Technology','与参与者定义非医疗辅助及人工响应流程。','Define non-medical assistance and human response with participants.'],
  ['智能体体验','AI Agent Experience','使用授权资料，检验证据引用、工具权限和审批。','Use authorized data to test citations, tool permissions and approvals.'],
  ['智能安防','Smart Security','核对设备兼容、误报复核、数据保留及访问规则。','Verify interoperability, false-alert review, retention and access rules.'],
  ['数字家族传承','Digital Family Heritage','使用虚构或公开授权资料验证档案治理。','Use fictional or openly licensed material to evaluate archive governance.'],
];

const dual=(zh,en)=>[zh,en];
export const tacDiagram = [
  ['V2-23',dual('TAC产业需求闭环','TAC demand network'),dual('协会及会员需求|技术研讨会|Agent匹配及制造商筛选|联合PoC|区域交付','Associations and member needs|Technical workshop|Agent matching and screening|Joint PoC|Regional delivery'),dual('拟议合作流程。机构参与、工作坊及联合PoC均需确认。','Proposed workflow. Participation, workshops and joint PoCs require confirmation.')],
];
export const streetDiagrams = [
  ['V2-24',dual('AI Street场景架构','AI Street scenario architecture'),dual('体验区与B2B预约|试验设计|现场支持|复盘与配置','Experience zones and B2B appointments|Trial design|On-site support|Review and configuration'),dual('拟议概念。实施前需核定场地、参与方和安全职责。','Proposed concept. Confirm venue, participants and safety responsibilities before implementation.')],
  ['V2-25',dual('产品体验反馈闭环','Product trial feedback loop'),dual('同意后参与|任务测试|故障及反馈|制造商修订','Consent and participation|Task test|Failures and feedback|Manufacturer revision'),dual('默认使用汇总反馈，个人记录按授权保存。','Use aggregated feedback by default. Keep personal records only with authorization.')],
  ['V2-26',dual('AI商户Agent','Merchant agent'),dual('商品知识|受控推荐|人工确认|线索归档','Product knowledge|Controlled recommendation|Human confirmation|Lead record'),dual('客服不得承诺未经确认的价格、库存或资质。','Do not issue unverified commitments about price, inventory or credentials.')],
  ['V2-27',dual('街区物联网','District IoT'),dual('摄像头与传感器|边缘网关|事件平台|人员响应','Cameras and sensors|Edge gateway|Event platform|Staff response'),dual('场景验证前需确定网络隔离、掉线处理及保留期限。','Scope network isolation, offline behavior and retention before trials.')],
  ['V2-28',dual('新加坡与全球产业商业化网络','Singapore and the global commercialization network'),dual('全球技术与制造能力|新加坡需求及治理|柔佛场景验证|区域交付','Global industrial partners|Singapore demand and governance|Johor validation|Regional delivery'),dual('拟议责任分工。正式合作以明确协议为准。','Proposed responsibilities. Formal collaboration depends on agreed terms.')],
];

export const research = [
  ['rack-power-cooling','aidc','高密度AI数据中心Rack、Power与Cooling架构','Rack, power and cooling in dense AI data centres','对照连接负载、供电拓扑及热设计边界。','Align connected load, distribution topology and thermal boundaries.',0],
  ['cdu-direct-to-chip','aidc','CDU与Direct-to-Chip工程选型','Engineering selection for CDU and direct-to-chip cooling','以两侧回路的设计点校核容量、流量、冗余及压力。','Select capacity, flow, redundancy and pressure against both loop operating points.',2],
  ['vlm-vision','industrial','VLM与传统机器视觉的技术边界','VLMs and conventional machine vision','从验收指标区分计量、外观分类及解释。','Separate metrology, cosmetic classification and explanation using acceptance criteria.',1],
  ['multi-agent-graphrag','agents','Multi-Agent与GraphRAG产业架构','Multi-agent and GraphRAG for industry','以证据质量和权限边界约束工具调用。','Constrain tool use with evidence quality and authorization.',1],
  ['home-robotics','robotics','家用机器人感知、决策与执行','Perception, decisions and action in home robotics','用可重复场景验证感知失效和安全接管。','Use repeatable scenarios to validate sensing failures and safe takeover.',2],
  ['pet-aiot','pet','AIoT与智能宠物产业链','AIoT and the smart pet supply chain','从喂食、活动识别与设备维护定义可验收规格。','Define acceptable specifications for feeding, activity and device maintenance.',0],
  ['assistive-living','silver','银发经济的智能生活辅助技术','Intelligent assistive living','以非医疗辅助、人机互动和服务接力为边界。','Scope non-medical support, interaction and human service handoffs.',0],
  ['private-heritage-graph','heritage','数字家族传承与私有AI知识图谱','Digital family heritage and private knowledge graphs','关注授权、实体歧义、来源和长期存档。','Focus on permission, entity ambiguity, provenance and long-term preservation.',2],
];

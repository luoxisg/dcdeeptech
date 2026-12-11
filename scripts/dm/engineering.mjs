export const references = {
  aidc:[['Open Compute Project · Advanced Cooling Solutions','https://www.opencompute.org/projects/advanced-cooling-solutions'],['ASHRAE TC 9.9','https://tc0909.ashraetcs.org/']],
  industrial:[['EMVA 1288','https://www.emva.org/standards-technology/emva-1288/'],['GenICam','https://www.emva.org/standards-technology/genicam/']],
  pet:[['NISTIR 8259A','https://csrc.nist.gov/pubs/ir/8259/a/final']],
  robotics:[['ROS 2 Navigation','https://docs.nav2.org/'],['ISO 13482','https://www.iso.org/standard/53820.html']],
  agents:[['Microsoft GraphRAG','https://microsoft.github.io/graphrag/'],['Model Context Protocol','https://modelcontextprotocol.io/']],
  silver:[['WHO · Assistive technology','https://www.who.int/health-topics/assistive-technology'],['Singapore HSA · Medical devices','https://www.hsa.gov.sg/medical-devices']],
  security:[['ONVIF profiles','https://www.onvif.org/profiles/'],['Singapore PDPC','https://www.pdpc.gov.sg/']],
  heritage:[['Library of Congress · Recommended Formats','https://www.loc.gov/preservation/resources/rfs/'],['FamilySearch GEDCOM','https://gedcom.io/']],
};

export const engineering = {
  aidc:[
    ['按负载动态响应、机柜连接负载、供回液温度、流量及压降定义设计工况；分别计算IT、泵和风机负载。','Define operating points by load transients, rack connected load, supply/return temperatures, flow and pressure drop. Account separately for IT, pumps and fans.'],
    ['交流UPS及配电成熟；48V属于机柜级配电选项。高压直流及SST需要项目专用的保护、隔离、连接器和维保验证。','AC UPS and distribution are established. 48 V is a rack-level option. HVDC and solid-state transformers require project-specific validation of protection, isolation, connectors and maintenance.'],
    ['CDU的设施侧与IT设备侧分别校核介质、水质、流量和压力。核对额定工况、露点控制、泵失效工况及漏液联锁。','Check media, water chemistry, flow and pressure independently on the facility and IT loops. Verify rated conditions, dew-point control, pump failure response and leak interlocks.'],
  ],
  industrial:[
    ['像素采样同时受视野、工作距离、镜头MTF和运动模糊约束。先用最小缺陷估算像素覆盖，再用实物确认。','Field of view, working distance, lens MTF and motion blur jointly constrain sampling. Estimate pixel coverage for the smallest defect and verify with physical samples.'],
    ['规则视觉适合稳定几何测量；深度学习用于变化外观；VLM可协助解释及复检，须单独验证节拍和一致性。','Rules-based vision suits stable geometry. Deep learning covers variable appearance. VLMs can assist explanation and review, with separate throughput and consistency testing.'],
    ['PoC分层抽取缺陷；FAT复现光照与触发时序；SAT验证整线吞吐、误剔率、PLC故障及人工旁路。','Stratify defects for PoC. Reproduce lighting and trigger timing at FAT. Validate line throughput, false rejects, PLC faults and manual bypass at SAT.'],
  ],
  pet:[
    ['按喂食误差、储粮条件、设备离线与断电恢复设计测试。','Specify feeding error, storage conditions, offline behavior and power-loss recovery.'],
    ['定时喂食和设备遥测已有成熟实现；行为推断依赖物种、环境、样本及基线。','Scheduled feeding and telemetry are established. Behavioral inference depends on species, environment, samples and baselines.'],
    ['用不同颗粒、湿度及重复出粮验证卡堵；视频保留和远程访问需明确授权。','Test jams across kibble shapes and humidity. Define consent for video retention and remote access.'],
  ],
  robotics:[
    ['核对转弯宽度、门槛越障、地面摩擦、定位漂移和碰撞停止距离。','Check turning clearance, threshold crossing, floor friction, localization drift and stopping distance.'],
    ['清洁机器人与通用具身机器人应分开评估；通用家务能力仍多处于研发或场景试点。','Evaluate cleaning appliances separately from general embodied robots. General household tasks remain largely research or context-specific pilots.'],
    ['用儿童和宠物替身测试停止、断网故障恢复及人工接管；记录试验环境。','Test stopping, offline recovery and human takeover with child and pet surrogates. Record test conditions.'],
  ],
  agents:[
    ['定义数据分级、检索权限、工具输入输出契约、最大步骤及审批角色。','Define data classification, retrieval access, tool contracts, step limits and approval roles.'],
    ['企业RAG可先验证受控语料；图遍历只有在实体识别和关系质量可测时才参与推理。','Start enterprise RAG with controlled corpora. Add graph traversal when entity resolution and relationship quality can be measured.'],
    ['用越权查询、陈旧证据和工具失败验证隔离、引用和回退；MCP连接需逐工具授权。','Use unauthorized queries, stale evidence and tool failures to validate isolation, citations and fallback. Authorize MCP access per tool.'],
  ],
  silver:[
    ['测试按钮触达、语音可懂度、告警确认延迟与断网后人工接力。','Test button reach, speech intelligibility, alert acknowledgment latency and human handoff during outages.'],
    ['居家提示和环境感知可按非医疗场景测试。医疗用途需按产品及实际宣称单独核实。','Test reminders and ambient sensing in non-medical use cases. Verify medical use separately based on the product and claims.'],
    ['和长者及照护人员共测漏报、误报及告警疲劳；把升级决策交给人工。','Evaluate missed events, nuisance alarms and alert fatigue with older users and caregivers. Keep escalation under human supervision.'],
  ],
  security:[
    ['按现有VMS、支持的ONVIF Profile、编码、时钟同步与事件字段建立兼容性矩阵。','Map VMS compatibility to ONVIF profiles, codecs, clock synchronization and event fields.'],
    ['视频规则及边缘推理可针对固定场景验证；跨源融合及VLM摘要需独立人工复核。','Validate video rules and edge inference for defined scenes. Review multimodal correlation and VLM summaries separately.'],
    ['以每摄像头小时误报、漏报及响应延迟测量；限定录像保留、调阅权限和人工响应流程。','Measure false alerts per camera-hour, misses and response delay. Define recording retention, viewer access and human response.'],
  ],
  heritage:[
    ['保留授权、档案校验和、原文引用及实体关系置信度；区分姓名异体和同名人物。','Preserve permission, checksums, source citations and relationship confidence. Distinguish name variants and people sharing a name.'],
    ['OCR与ASR结果需逐档校对，族谱关系及私有RAG仅在授权范围内展示。','Review OCR and ASR per record. Display genealogy relationships and private RAG only within the authorized scope.'],
    ['仅用虚构或公开授权材料演示；验证撤回、备份恢复及开放格式导出。','Use fictional or openly licensed demo materials. Verify revocation, backup restoration and open-format export.'],
  ],
};

const dual = (zh,en) => [zh,en];
export const aidcDiagrams = [
  ['V2-13',dual('AI数据中心全栈','AIDC full stack'),dual('算力设备|机柜集成|供配电与热管理|运维与验收','Compute|Rack integration|Power and thermal plant|Operations and acceptance'),dual('接口：供电、热负荷和资产标识必须从服务器映射至设施。','Interfaces: trace power, heat load and asset identity from server to facility.')],
  ['V2-14',dual('GPU服务器与高密度机柜','GPU server and high-density rack'),dual('GPU节点|服务器托盘|电力母线及歧管|柜级监控','GPU nodes|Server trays|Busbar and manifold|Rack monitoring'),dual('校核承载、供电端子、歧管净空和维修路径。','Verify loading, power terminals, manifold clearance and maintenance access.')],
  ['V2-15',dual('供配电拓扑','Distribution topology'),dual('中压开关设备|变压器|低压配电|母线或PDU','MV switchgear|Transformer|LV distribution|Busway or PDU'),dual('对齐短路额定值、接地、保护配合及选择性。','Coordinate fault ratings, earthing, protection and selectivity.')],
  ['V2-16',dual('UPS及冗余','UPS and redundancy'),dual('进线及配电|A路UPS及旁路|B路UPS及旁路|双电源负载','Incoming distribution|Feed A UPS and bypass|Feed B UPS and bypass|Dual-cord load'),dual('概念双路径示例。确认单路故障及维修旁路条件。','Conceptual dual paths. Verify feed failures and maintenance bypass conditions.')],
  ['V2-17',dual('AC、48V、HVDC与SST','AC, 48 V, HVDC and SST'),dual('交流基线|48V机柜电源架|HVDC专用配电|SST验证路线','AC baseline|48 V rack power shelf|Dedicated HVDC|SST validation'),dual('图中是不同技术选项；接口、保护与成熟度随项目而异。','These nodes are alternatives. Interfaces, protection and adoption maturity vary by project.')],
  ['V2-18',dual('Direct-to-Chip液冷','Direct-to-chip cooling'),dual('芯片热源|冷板|柜内歧管|CDU及排热','Chip heat|Cold plate|Rack manifold|CDU and heat rejection'),dual('气冷仍需覆盖未由液冷带走的余热。','Air cooling must handle residual heat outside the liquid-cooled fraction.')],
  ['V2-19',dual('CDU设施与技术双回路','CDU facility and technology loops'),dual('设施侧供回液|换热器隔离|技术侧泵与过滤|IT冷板负载','Facility supply / return|HX isolation|IT pump and filter|Cold plate load'),dual('两个流体回路通过换热器耦合；分别控制水质、压力和流量。','The heat exchanger couples two loops. Control fluid quality, pressure and flow independently.')],
  ['V2-20',dual('冷板、接头及冷却液','Cold plate, connector and coolant'),dual('送液歧管|快速接头|冷板通道|回液与检测','Supply manifold|Quick disconnect|Cold plate channels|Return and sensing'),dual('核对材质、密封兼容、流体电导率及断接泄漏。','Verify material and seal compatibility, conductivity and disconnect leakage.')],
  ['V2-21',dual('DCIM与BMS','DCIM and BMS'),dual('设备遥测|BMS/DCIM接入|告警关联|人工工单','Equipment telemetry|BMS / DCIM inputs|Alert correlation|Operator work order'),dual('核验测点质量、告警阈值和控制权限。','Verify data quality, thresholds and authority to issue commands.')],
  ['V2-22',dual('AIDC供需匹配与区域交付','AIDC matching and delivery'),dual('需求规格|接口与证据对照|FAT/SAT|区域交付与维保','Requirements|Interface and evidence check|FAT / SAT|Regional delivery and service'),dual('硬性条件和证据缺口由工程人员复核。','Engineers review mandatory constraints and missing evidence.')],
];

export const platformDiagrams = [
  ['V2-01',dual('Agent运行时','Agent runtime'),dual('任务队列|调度器与注册表|上下文及工具|人工审批','Task queue|Scheduler and registry|Context and tools|Human approval'),dual('规划：事件队列、重试、超时与状态机。','Planned: event queue, retry, timeout and state machine.')],
  ['V2-02',dual('多Agent通信','Multi-agent communication'),dual('Master分解|子任务A：检索|子任务B：规则|汇总与审批','Master decomposition|Task A: retrieval|Task B: rule checks|Aggregation and approval'),dual('消息契约：Task ID、Agent ID、输入输出Schema、证据、置信度、状态、审批。可并行收集证据，串行执行依赖任务；失败触发重试或回退。','Message contract: task ID, agent ID, I/O schemas, evidence, confidence, status and approval. Evidence may run in parallel, dependent tasks in sequence. Failures trigger retry or fallback.')],
  ['V2-03',dual('Industrial GraphRAG','Industrial GraphRAG'),dual('解析与实体消歧|结构化关系及向量索引|混合检索与图遍历|引用验证','Parsing and entity resolution|Relations and vector index|Hybrid retrieval and traversal|Citation verification'),dual('规划：元数据过滤、时间版本、证据重排及权限检查。现有交互图谱使用静态关系。','Planned: metadata filtering, time versioning, ranking and access controls. The current interactive graph uses static relationships.')],
  ['V2-04',dual('多模态资料理解','Multimodal document analysis'),dual('PDF、图片、图纸及表格|解析与提取|规格矩阵与缺口|来源定位','PDF, images, drawings and tables|Parse and extract|Specs and gaps|Source location'),dual('规划：样本验证各文件类型。复杂CAD解析尚待验证。','Planned: evaluate each format on samples. Complex CAD support remains unverified.')],
  ['V2-05',dual('工程规则与AI','Engineering reasoning'),dual('LLM辅助分类|确定性单位转换|强制门槛|否决或Unknown','LLM classification|Deterministic conversion|Mandatory thresholds|Rejection or Unknown'),dual('Beta：RFQ输入的硬性参数独立判定；模型输出无法覆盖否决。','Beta: entered RFQ rules are evaluated independently. Model output cannot override a rejection.')],
  ['V2-06',dual('AI评价体系','AI evaluation'),dual('标注测试集|执行与回归|证据与误通过率|审核与版本','Labeled dataset|Execution and regression|Evidence and false passes|Review and versioning'),dual('提取准确率、检索准确率及召回率、引用准确率、延迟、成本和人工复核率：Not Evaluated。','Extraction accuracy, retrieval precision/recall, citation accuracy, latency, cost and human-review rates: Not Evaluated.')],
  ['V2-07',dual('Agent执行控制台','Agent execution console'),dual('任务创建|工具调用|证据审查|完成或失败','Task creation|Tool call|Evidence review|Completion or failure'),dual('规划：权限控制下的真实事件、成本与审批摘要。示例回放标记为Simulation。','Planned: authorized task events, cost and approval summaries. Example replays are labeled Simulation.')],
  ['V2-08',dual('AI Provider架构','AI provider architecture'),dual('用户同意|服务端策略|Mock / OpenAI / Dify|Schema与规则验证','User consent|Server policy|Mock / OpenAI / Dify|Schema and rule validation'),dual('Beta：接口及回退已实现。外部服务需配置并实测。DCT Business API 保留为规划。','Beta: adapters and fallback are implemented. Configure and test external services. DCT Business API remains planned.')],
  ['V2-09',dual('产业机会市场','Opportunity marketplace'),dual('拟议合作主题|筛选及状态|机会编号|合作申请','Proposed themes|Filters and status|Opportunity ID|Application'),dual('Beta：发起方登记拟议主题，CRM保留机会关联。','Beta: proposed themes are listed and CRM retains opportunity attribution.')],
  ['V2-10',dual('合作申请与CRM','Application and CRM flow'),dual('同意与表单|验证及限流|SQLite事务|授权审核','Consent and form|Validation and rate limits|SQLite transaction|Authorized review'),dual('Beta：仅成功写入后返回申请编号。','Beta: the API issues a reference only after a successful write.')],
  ['V2-11',dual('数据权限及安全','Data access and security'),dual('静态站点|同源反向代理|管理员认证|受限数据库','Static site|Same-origin proxy|Admin authentication|Restricted database'),dual('Beta：单实例。生产需配置TLS、持久卷和管理员访问控制。','Beta: single instance. Production requires TLS, persistent storage and restricted admin access.')],
  ['V2-12',dual('产业商业化数据飞轮','Commercialization data loop'),dual('合作需求|技术验证|工程交付|证据反馈','Collaboration need|Validation|Engineering delivery|Evidence feedback'),dual('概念架构：证据经过权限与审核流程后才能复用。','Conceptual: evidence reuse depends on permissions and review.')],
];

export const aidcComponents = [
  ['Rack','Open Rack · 高密度机柜 · 结构 · 母线及连接器 · Rack PDU · 柜级监控 · 歧管及接头 · 综合集成','Open Rack · high-density enclosure · structure · busbar and connector · rack PDU · monitoring · manifold and connectors · integration',[
    ['柜体及托盘','Enclosure and trays','从设备包络、走线到地面承载核对载荷、槽位、公差和应力。查验静载及安装测试，确认机柜运输、吊装及本地集成空间。','Check loading, rack positions, tolerances and stress from equipment envelope and cable routing to floor loading. Review static-load and installation tests, transport, lifting and local integration access.'],
    ['母线与柜级配电','Busbar and rack distribution','站点电源至机架功率架或 PDU 的额定电压、电流、温升与故障保护应匹配。索取温升、接地及拔插试验，确认扭矩、备件及故障隔离。','Match voltage, current, temperature rise and protection from the facility feed to the power shelf or PDU. Request thermal-rise, grounding and mating tests and confirm torque, local spares and isolation.'],
  ]],
  ['Power','中压 · 变压器 · 开关柜 · UPS · PDU · Busway · Power Shelf · 48V · HVDC · SST · BESS · 电能质量','Medium voltage · transformer · switchgear · UPS · PDU · busway · power shelf · 48 V · HVDC · SST · BESS · power quality',[
    ['中压与低压保护','MV and LV protection','确认供电短路容量、变比、故障曲线、选择性及维护旁路；以保护配合计算、FAT及失电切换测试验证。','Confirm available fault current, transformer ratio, trip curves, selectivity and bypass. Verify by coordination studies, FAT and transfer tests.'],
    ['冗余及备援','Redundancy and backup','以关键负载曲线、时间及环境条件定义备援需求；确认等容量备用或独立双路径，并在计划维护和单点故障工况下实测。','Define backup using critical load profiles, duration and conditions. Verify equal-capacity standby or separate power paths during maintenance and single-failure cases.'],
  ]],
  ['Cooling','气冷 · 后门换热 · 芯片液冷 · 浸没 · CDU · 冷板 · 歧管 · 快速接头 · 换热器 · 泵 · 冷却液 · 水处理 · 漏液检测 · 温度监控','Air · rear-door heat exchange · direct-to-chip · immersion · CDU · cold plate · manifold · quick disconnect · heat exchanger · pump · coolant · water treatment · leak detection · monitoring',[
    ['CDU与换热器','CDU and heat exchanger','设施进出液接热源，技术侧歧管送达负载。指定温差、最大压力、流量及最小换热端差，验算泵余量并验证断泵及报警。采购时确认区域调试及维保。','The facility loop rejects heat and the technology manifold feeds IT equipment. Specify approach temperature, pressure and flow. Verify pump headroom, pump failure and alarms. Confirm regional commissioning and service.'],
    ['冷板与歧管','Cold plate and manifold','冷板定义热阻、压降及安装载荷；歧管核对支路流量与平衡。通过满负荷热试验、压差测试和堵塞工况验证设计。','Define cold-plate resistance, pressure drop and mounting load. Check branch flow and balance at the manifold. Verify full-load heat, pressure drop and blocked-branch behavior.'],
    ['快速接头与冷却液','Quick disconnect and coolant','确认配对、插拔空间、密封与介质相容。核对滴漏量、寿命、过滤、电导率和维护取样方案。测试漏液联锁及现场补液责任。','Confirm mating, disconnect clearance, seals and fluid compatibility. Check spill, life, filtration, conductivity and sampling. Verify leak interlocks and local refill responsibility.'],
  ]],
];

export const glossary = [
  ['CDU','冷却液分配单元，连接设施与IT冷却回路。','Coolant distribution unit connecting facility and IT cooling loops.','industries/aidc/'],
  ['DCIM / BMS','数据中心资产与能耗管理 / 楼宇设备控制及告警。','Data centre infrastructure management / building equipment control and alerts.','industries/aidc/'],
  ['FAT / SAT','出厂验收与现场验收，测试条件需要分别定义。','Factory and site acceptance tests, with distinct required operating conditions.','industries/industrial-ai/'],
  ['GraphRAG','结合知识图谱关系与检索增强的证据生成方法。','Retrieval-augmented generation using graph relationships as part of its evidence.','platform/runtime/#V2-03'],
  ['PUE','设施总能耗与 IT 能耗之比，必须指定计量边界。','Facility energy divided by IT energy over a defined metering boundary.','industries/aidc/'],
  ['RFQ','询价请求，可先拆解为强制、优先与交付约束。','Request for quotation, structured into mandatory, preferred and delivery constraints.','lab/rfq/'],
  ['SST','固态变压器，用于特定电力转换路线的验证。','Solid-state transformer evaluated in specific power conversion architectures.','industries/aidc/#V2-17'],
  ['VLM','视觉语言模型，可辅助解释并需验证准确性与节拍。','Vision-language model for assisted interpretation with accuracy and throughput validation.','insights/vlm-vision/'],
];

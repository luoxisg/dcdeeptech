/* ==========================================================================
   全虚构示例数据工厂（三大采购包：线束、装盒、视觉检测）
   声明：所有企业、联系人、邮箱、网址、报价均为 100% 虚构演示数据，不持久化真实资料
   ========================================================================== */
(function (global) {
  "use strict";

  // 演示固定参考汇率（明确标注非实时市场汇率）
  const DEMO_FX_TO_SGD = {
    SGD: 1.0,
    USD: 1.34,
    EUR: 1.46,
    CNY: 0.186
  };

  // 演示当前基准日期（用于 D+2 / D+5 / D+8~10 计算）
  const DEMO_TODAY = "2026-12-24";

  function createInitialState() {
    const packages = [
      {
        id: "PKG-HAR",
        code: "HAR",
        name: { zh: "线束组件包", en: "Harness Assembly" },
        fullName: {
          zh: "工业自动化高柔伺服线束组件（演示包）",
          en: "High-Flex Servo Harness Assembly (Demo)"
        },
        currentVersion: "Rev.2",
        budgetSgd: 145000,
        deadline: "2027-01-08",
        owner: { zh: "林工（演示）", en: "Eng. Lin (Demo)" },
        mustCriteria: [
          { id: "M-HAR-1", label: { zh: "UL/CSA 阻燃线缆认证", en: "UL/CSA Flame-Retardant Cert" } },
          { id: "M-HAR-2", label: { zh: "100% 导通与耐压测试报告", en: "100% Continuity & Hi-Pot Test" } },
          { id: "M-HAR-3", label: { zh: "≥500万次拖链弯折寿命验证", en: "≥5M Drag-Chain Flex Cycles" } }
        ],
        revisionHistory: [
          {
            version: "Rev.1",
            date: "2026-12-05",
            note: { zh: "初版线束清单与连接器 BOM 发布", en: "Initial harness BOM & connector list" }
          },
          {
            version: "Rev.2",
            date: "2026-12-16",
            note: {
              zh: "补充屏蔽层接地规范与 ≥500万次拖链测试 MUST 条款",
              en: "Added shield grounding spec & ≥5M flex-cycle MUST clause"
            }
          }
        ]
      },
      {
        id: "PKG-CAR",
        code: "CAR",
        name: { zh: "自动装盒包", en: "Auto Cartoner" },
        fullName: {
          zh: "高速伺服自动装盒机整线（演示包）",
          en: "High-Speed Servo Auto Cartoner Line (Demo)"
        },
        currentVersion: "Rev.3",
        budgetSgd: 420000,
        deadline: "2027-01-15",
        owner: { zh: "陈经理（演示）", en: "Mgr. Chen (Demo)" },
        mustCriteria: [
          { id: "M-CAR-1", label: { zh: "CE 安全联锁与急停合规", en: "CE Safety Interlock & E-Stop" } },
          { id: "M-CAR-2", label: { zh: "≥120 盒/分钟稳定节拍验证", en: "≥120 Cartons/Min Stability Proof" } },
          { id: "M-CAR-3", label: { zh: "现场 FAT + SAT 调试支持", en: "On-site FAT + SAT Commissioning" } }
        ],
        revisionHistory: [
          {
            version: "Rev.1",
            date: "2026-11-28",
            note: { zh: "初版装盒尺寸范围与节拍需求", en: "Initial carton size range & speed target" }
          },
          {
            version: "Rev.2",
            date: "2026-12-10",
            note: { zh: "增加在线称重剔除工位接口", en: "Added inline checkweigher reject interface" }
          },
          {
            version: "Rev.3",
            date: "2026-12-19",
            note: {
              zh: "明确 15 分钟快速换型工具要求与 SAT 验收标准",
              en: "Specified 15-min quick changeover & SAT acceptance criteria"
            }
          }
        ]
      },
      {
        id: "PKG-VIS",
        code: "VIS",
        name: { zh: "视觉检测包", en: "Vision Inspection" },
        fullName: {
          zh: "AI 线阵视觉缺陷检测系统（演示包）",
          en: "AI Line-Scan Vision Defect System (Demo)"
        },
        currentVersion: "Rev.2",
        budgetSgd: 210000,
        deadline: "2027-01-12",
        owner: { zh: "周工（演示）", en: "Eng. Zhou (Demo)" },
        mustCriteria: [
          { id: "M-VIS-1", label: { zh: "≤0.05mm 缺陷检出精度验证", en: "≤0.05mm Defect Detection Proof" } },
          { id: "M-VIS-2", label: { zh: "纯本地离线推理（禁云端回传）", en: "100% Offline Local Inference" } },
          { id: "M-VIS-3", label: { zh: "工业 IP65 防护与 24h 备件响应", en: "IP65 Enclosure & 24h Spares SLA" } }
        ],
        revisionHistory: [
          {
            version: "Rev.1",
            date: "2026-12-03",
            note: { zh: "初版相机分辨率与光源视野需求", en: "Initial camera resolution & FOV spec" }
          },
          {
            version: "Rev.2",
            date: "2026-12-17",
            note: {
              zh: "强约束本地离线推理与 IP65 防尘防水 MUST 条款",
              en: "Enforced offline-only inference & IP65 MUST clauses"
            }
          }
        ]
      }
    ];

    // 15 条全虚构“采购包 × 企业”寻源记录（覆盖 S0-S7、三组实验、跨包复用、送达未知、DNC、复杂偏离）
    const records = [
      // === 线束包 PKG-HAR (5 条) ===
      {
        id: "REC-HAR-01",
        pkgId: "PKG-HAR",
        companyKey: "starriver-wiretech",
        companyName: { zh: "星河精工线束（演示）", en: "StarRiver WireTech (Demo)" },
        domain: "starriver-demo.example.invalid",
        sourceUrl: "https://starriver-demo.example.invalid/industrial-harness",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "吴明（销售总监·虚构）", en: "Ming Wu (Sales Dir, Demo)" },
        contactEmail: "ming.wu@starriver-demo.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-B",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-16",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "已按 Rev.2 正式报价，三项 MUST 证明齐全，无商务偏离。",
          en: "Formal quote aligned to Rev.2; all 3 MUST proofs verified, clean commercial terms."
        }
      },
      {
        id: "REC-HAR-02",
        pkgId: "PKG-HAR",
        companyKey: "kestrel-cabling",
        companyName: { zh: "隼翼精密缆线（演示）", en: "Kestrel Precision Cabling (Demo)" },
        domain: "kestrel-demo.example.invalid",
        sourceUrl: "https://kestrel-demo.example.invalid/automation-cables",
        region: { zh: "马来西亚·槟城", en: "Penang, Malaysia" },
        contactName: { zh: "Tan Wei（应用工程·虚构）", en: "Wei Tan (App Eng, Demo)" },
        contactEmail: "wei.tan@kestrel-demo.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-C",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-16",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: true,
        crossPackage: false,
        notes: {
          zh: "报价最低但拖链寿命仅达 200万次（MUST-3 未过），且要求 60% 预付款偏离。",
          en: "Lowest price but flex life only 2M cycles (MUST-3 failed) + 60% upfront payment deviation."
        }
      },
      {
        id: "REC-HAR-03",
        pkgId: "PKG-HAR",
        companyKey: "northarc-interconnect",
        companyName: { zh: "北弧互连科技（演示）", en: "NorthArc Interconnect (Demo)" },
        domain: "northarc-demo.example.invalid",
        sourceUrl: "https://northarc-demo.example.invalid/products/harness",
        region: { zh: "中国·苏州", en: "Suzhou, China" },
        contactName: { zh: "赵雪（大客户·虚构）", en: "Xue Zhao (KAM, Demo)" },
        contactEmail: "xue.zhao@northarc-demo.example.invalid",
        stage: "S6",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-A",
        rfqVersionSent: "Rev.1",
        lastSentDate: "2026-12-10",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "仅提交 Rev.1 预算报价，缺耐压测试样表与 Rev.2 屏蔽层报价更新。",
          en: "Budgetary quote on Rev.1 only; missing Hi-Pot sample report & Rev.2 shield update."
        }
      },
      {
        id: "REC-HAR-04",
        pkgId: "PKG-HAR",
        companyKey: "meridian-loom",
        companyName: { zh: "经纬工业线束（演示）", en: "Meridian Loom Works (Demo)" },
        domain: "meridian-loom.example.invalid",
        sourceUrl: "https://meridian-loom.example.invalid/catalog",
        region: { zh: "越南·胡志明", en: "Ho Chi Minh, VN" },
        contactName: { zh: "Nguyen An（业务·虚构）", en: "An Nguyen (Sales, Demo)" },
        contactEmail: "an.nguyen@meridian-loom.example.invalid",
        stage: "S2",
        deliveryStatus: "unknown",
        replyType: "none",
        experimentArm: "EXP-A",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-21",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "外部发送已登记但无回执，处于“送达未知”独列，待 D+2 电话/备用通道核实。",
          en: "External send logged without receipt; isolated in Delivery Unknown pending D+2 verify."
        }
      },
      {
        id: "REC-HAR-05",
        pkgId: "PKG-HAR",
        companyKey: "coral-wire",
        companyName: { zh: "珊瑚特种线缆（演示）", en: "Coral Specialty Wire (Demo)" },
        domain: "coral-wire.example.invalid",
        sourceUrl: "https://coral-wire.example.invalid/industrial",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "待核实联系人", en: "Contact TBD" },
        contactEmail: "rfq@coral-wire.example.invalid",
        stage: "S0",
        deliveryStatus: "not_sent",
        replyType: "none",
        experimentArm: "EXP-C",
        rfqVersionSent: "",
        lastSentDate: "",
        dnc: false,
        dncReason: "",
        entityVerified: false,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "公开目录手工导入 S0 候选，需先执行“找人”策略确认报价接口人。",
          en: "Manually added from public directory to S0; needs Find Contact outreach."
        }
      },

      // === 装盒包 PKG-CAR (5 条) ===
      {
        id: "REC-CAR-01",
        pkgId: "PKG-CAR",
        companyKey: "nebula-mechatronics",
        companyName: { zh: "星云机电集成（演示）", en: "Nebula Mechatronics (Demo)" },
        domain: "nebula-mech.example.invalid",
        sourceUrl: "https://nebula-mech.example.invalid/packaging-lines",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "许志豪（方案经理·虚构）", en: "Zhihao Xu (Solutions, Demo)" },
        contactEmail: "zhihao.xu@nebula-mech.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-B",
        rfqVersionSent: "Rev.3",
        lastSentDate: "2026-12-19",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: true,
        notes: {
          zh: "跨包合规复用企业（同时参与装盒包与视觉检测包）。Rev.3 同版正式报价且三项 MUST 通过。",
          en: "Cross-package supplier (also in Vision package). Rev.3 formal quote, all 3 MUST passed."
        }
      },
      {
        id: "REC-CAR-02",
        pkgId: "PKG-CAR",
        companyKey: "alpine-pack-machinery",
        companyName: { zh: "阿尔卑斯包装机械（演示）", en: "AlpinePack Machinery (Demo)" },
        domain: "alpinepack-demo.example.invalid",
        sourceUrl: "https://alpinepack-demo.example.invalid/cartoners",
        region: { zh: "德国·斯图加特", en: "Stuttgart, Germany" },
        contactName: { zh: "Lukas Meyer（出口经理·虚构）", en: "Lukas Meyer (Export, Demo)" },
        contactEmail: "l.meyer@alpinepack-demo.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-B",
        rfqVersionSent: "Rev.3",
        lastSentDate: "2026-12-19",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: true,
        crossPackage: false,
        notes: {
          zh: "Rev.3 正式报价且 MUST 全过，但 SGD 折算超预算 12.9% 且交期偏长（22周），属复杂偏离。",
          en: "Rev.3 formal quote & MUST passed, but 12.9% over SGD budget and 22-wk lead time (complex deviation)."
        }
      },
      {
        id: "REC-CAR-03",
        pkgId: "PKG-CAR",
        companyKey: "verve-automation",
        companyName: { zh: "蔚维伺服装备（演示）", en: "Verve Servo Equipment (Demo)" },
        domain: "verve-equip.example.invalid",
        sourceUrl: "https://verve-equip.example.invalid/servo-cartoner",
        region: { zh: "中国·杭州", en: "Hangzhou, China" },
        contactName: { zh: "孙凯（华东总监·虚构）", en: "Kai Sun (Director, Demo)" },
        contactEmail: "kai.sun@verve-equip.example.invalid",
        stage: "S4",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-C",
        rfqVersionSent: "Rev.3",
        lastSentDate: "2026-12-20",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: true,
        crossPackage: false,
        notes: {
          zh: "正在澄清 15 分钟快速换型机构与 CE 联锁方案，尚未提交正式报价。",
          en: "Clarifying 15-min quick changeover tooling & CE interlock before formal quote."
        }
      },
      {
        id: "REC-CAR-04",
        pkgId: "PKG-CAR",
        companyKey: "pacific-boxline",
        companyName: { zh: "太平洋盒装系统（演示）", en: "Pacific BoxLine Systems (Demo)" },
        domain: "pacific-boxline.example.invalid",
        sourceUrl: "https://pacific-boxline.example.invalid/high-speed",
        region: { zh: "日本·大阪", en: "Osaka, Japan" },
        contactName: { zh: "Kenji Sato（海外部·虚构）", en: "Kenji Sato (Global, Demo)" },
        contactEmail: "k.sato@pacific-boxline.example.invalid",
        stage: "S2",
        deliveryStatus: "unknown",
        replyType: "none",
        experimentArm: "EXP-A",
        rfqVersionSent: "Rev.3",
        lastSentDate: "2026-12-20",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "外部发送至通用出口信箱后无送达回执，归入送达未知独列。",
          en: "Sent to export alias with no delivery confirmation; held in Delivery Unknown."
        }
      },
      {
        id: "REC-CAR-05",
        pkgId: "PKG-CAR",
        companyKey: "harbor-packtech",
        companyName: { zh: "海港智能包装（演示）", en: "Harbor PackTech (Demo)" },
        domain: "harbor-pack.example.invalid",
        sourceUrl: "https://harbor-pack.example.invalid/automation",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "Rachel Lim（业务·虚构）", en: "Rachel Lim (BD, Demo)" },
        contactEmail: "rachel.lim@harbor-pack.example.invalid",
        stage: "S1",
        deliveryStatus: "not_sent",
        replyType: "none",
        experimentArm: "EXP-C",
        rfqVersionSent: "",
        lastSentDate: "",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "主体与联系人核实完成（S1），待审核首邀模拟草稿后进行外部发送登记。",
          en: "Entity & contact verified (S1); ready for First Invite draft review."
        }
      },

      // === 视觉检测包 PKG-VIS (5 条) ===
      {
        id: "REC-VIS-01",
        pkgId: "PKG-VIS",
        companyKey: "nebula-mechatronics",
        companyName: { zh: "星云机电集成（演示）", en: "Nebula Mechatronics (Demo)" },
        domain: "nebula-mech.example.invalid",
        sourceUrl: "https://nebula-mech.example.invalid/vision-ai",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "郭琳（视觉事业部·虚构）", en: "Lin Guo (Vision BU, Demo)" },
        contactEmail: "lin.guo@nebula-mech.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-C",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-17",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: true,
        notes: {
          zh: "跨包合规共存记录（PKG-VIS × 星云机电）。Rev.2 正式报价，离线推理与 0.05mm 精度 MUST 全过。",
          en: "Cross-package record (PKG-VIS × Nebula). Rev.2 formal quote, offline & 0.05mm MUST passed."
        }
      },
      {
        id: "REC-VIS-02",
        pkgId: "PKG-VIS",
        companyKey: "lumina-optics-ai",
        companyName: { zh: "光曜工业视觉（演示）", en: "Lumina Optics AI (Demo)" },
        domain: "lumina-optics.example.invalid",
        sourceUrl: "https://lumina-optics.example.invalid/line-scan",
        region: { zh: "新加坡", en: "Singapore" },
        contactName: { zh: "David Koh（技术销售·虚构）", en: "David Koh (Tech Sales, Demo)" },
        contactEmail: "d.koh@lumina-optics.example.invalid",
        stage: "S7",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-B",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-17",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: true,
        crossPackage: false,
        notes: {
          zh: "模型授权需每季度回连云端校验，违反 MUST-2“纯本地离线推理”条款，禁推荐！",
          en: "License requires quarterly cloud ping, violating MUST-2 Offline Inference — blocked!"
        }
      },
      {
        id: "REC-VIS-03",
        pkgId: "PKG-VIS",
        companyKey: "prism-edge-vision",
        companyName: { zh: "棱镜边缘检测（演示）", en: "Prism Edge Vision (Demo)" },
        domain: "prism-edge.example.invalid",
        sourceUrl: "https://prism-edge.example.invalid/defect-inspection",
        region: { zh: "中国·深圳", en: "Shenzhen, China" },
        contactName: { zh: "周浩（方案架构·虚构）", en: "Hao Zhou (Architect, Demo)" },
        contactEmail: "hao.zhou@prism-edge.example.invalid",
        stage: "S5",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-B",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-18",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "已确认收到 Rev.2 更新包，预计 D+5 节拍内提交正式报价与样本测试图。",
          en: "Confirmed Rev.2 update; formal quote and sample defect images expected by D+5."
        }
      },
      {
        id: "REC-VIS-04",
        pkgId: "PKG-VIS",
        companyKey: "equator-vision",
        companyName: { zh: "赤道视觉科技（演示）", en: "Equator Vision Tech (Demo)" },
        domain: "equator-vis.example.invalid",
        sourceUrl: "https://equator-vis.example.invalid/systems",
        region: { zh: "马来西亚·吉隆坡", en: "Kuala Lumpur, MY" },
        contactName: { zh: "Farah Aziz（商务·虚构）", en: "Farah Aziz (Commercial, Demo)" },
        contactEmail: "f.aziz@equator-vis.example.invalid",
        stage: "S3",
        deliveryStatus: "confirmed",
        replyType: "substantive",
        experimentArm: "EXP-A",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-18",
        dnc: true,
        dncReason: "对方书面回复当前产线满载，明确要求本轮项目止联（DNC）。",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "已根据对方意愿设置止联 DNC，后续 D+5/D+8 提醒自动取消。",
          en: "Marked DNC per supplier request; subsequent follow-ups cancelled."
        }
      },
      {
        id: "REC-VIS-05",
        pkgId: "PKG-VIS",
        companyKey: "orion-sensorics",
        companyName: { zh: "猎户传感光学（演示）", en: "Orion Sensorics (Demo)" },
        domain: "orion-sensor.example.invalid",
        sourceUrl: "https://orion-sensor.example.invalid/machine-vision",
        region: { zh: "韩国·水原", en: "Suwon, Korea" },
        contactName: { zh: "Minho Park（销售·虚构）", en: "Minho Park (Sales, Demo)" },
        contactEmail: "m.park@orion-sensor.example.invalid",
        stage: "S2",
        deliveryStatus: "unknown",
        replyType: "auto_reply",
        experimentArm: "EXP-A",
        rfqVersionSent: "Rev.2",
        lastSentDate: "2026-12-22",
        dnc: false,
        dncReason: "",
        entityVerified: true,
        complexDeviation: false,
        crossPackage: false,
        notes: {
          zh: "仅触发年末假期自动回复且送达网关状态未知，不计入实质回复分子与确认送达分母。",
          en: "Year-end auto-reply only with unknown gateway status; excluded from substantive rate."
        }
      }
    ];

    // 报价单数据（含正式/预算区分、原币种与 SGD 折算、MUST 判定、缺项列表）
    const quotes = [
      {
        id: "QT-HAR-01",
        recordId: "REC-HAR-01",
        pkgId: "PKG-HAR",
        quoteType: "formal",
        rfqVersion: "Rev.2",
        currency: "SGD",
        originalAmount: 138500,
        sgdAmount: 138500,
        leadTimeWeeks: 6,
        warrantyMonths: 24,
        paymentTerms: { zh: "30% 预付 / 60% 发货 / 10% 验收", en: "30% Adv / 60% Ship / 10% SAT" },
        mustResults: { "M-HAR-1": "pass", "M-HAR-2": "pass", "M-HAR-3": "pass" },
        missingItems: [],
        deviations: { zh: "无重大偏离", en: "No major deviations" },
        complexDeviation: false,
        recommended: false,
        submittedDate: "2026-12-21"
      },
      {
        id: "QT-HAR-02",
        recordId: "REC-HAR-02",
        pkgId: "PKG-HAR",
        quoteType: "formal",
        rfqVersion: "Rev.2",
        currency: "USD",
        originalAmount: 92000,
        sgdAmount: Math.round(92000 * DEMO_FX_TO_SGD.USD), // 123,280
        leadTimeWeeks: 7,
        warrantyMonths: 12,
        paymentTerms: { zh: "60% 预付 / 40% 发货（商务偏离）", en: "60% Adv / 40% Ship (Deviation)" },
        mustResults: { "M-HAR-1": "pass", "M-HAR-2": "pass", "M-HAR-3": "fail" },
        missingItems: [
          { id: "GAP-1", text: { zh: "500万次拖链弯折第三方检测报告（当前仅提供200万次）", en: "5M flex-cycle lab report (only 2M provided)" }, resolved: false }
        ],
        deviations: {
          zh: "MUST-3 未过（仅 200万次）+ 预付款 60% 偏离标准 30%",
          en: "MUST-3 failed (2M only) + 60% upfront payment deviation"
        },
        complexDeviation: true,
        recommended: false,
        submittedDate: "2026-12-22"
      },
      {
        id: "QT-HAR-03",
        recordId: "REC-HAR-03",
        pkgId: "PKG-HAR",
        quoteType: "budgetary",
        rfqVersion: "Rev.1",
        currency: "CNY",
        originalAmount: 760000,
        sgdAmount: Math.round(760000 * DEMO_FX_TO_SGD.CNY), // 141,360
        leadTimeWeeks: 8,
        warrantyMonths: 18,
        paymentTerms: { zh: "待确认（缺项）", en: "TBD (Missing)" },
        mustResults: { "M-HAR-1": "pass", "M-HAR-2": "pending", "M-HAR-3": "pending" },
        missingItems: [
          { id: "GAP-2", text: { zh: "未对齐 Rev.2 屏蔽层接地增量报价", en: "Missing Rev.2 shield grounding delta price" }, resolved: false },
          { id: "GAP-3", text: { zh: "缺少 100% 耐压测试样表与付款条款确认", en: "Missing 100% Hi-Pot sample sheet & payment terms" }, resolved: false }
        ],
        deviations: { zh: "基于旧版 Rev.1 的预算报价，不可直接同版比价", en: "Legacy Rev.1 budgetary quote; not same-rev comparable" },
        complexDeviation: false,
        recommended: false,
        submittedDate: "2026-12-14"
      },
      {
        id: "QT-CAR-01",
        recordId: "REC-CAR-01",
        pkgId: "PKG-CAR",
        quoteType: "formal",
        rfqVersion: "Rev.3",
        currency: "SGD",
        originalAmount: 408000,
        sgdAmount: 408000,
        leadTimeWeeks: 14,
        warrantyMonths: 24,
        paymentTerms: { zh: "30% / 40% FAT / 30% SAT", en: "30% / 40% FAT / 30% SAT" },
        mustResults: { "M-CAR-1": "pass", "M-CAR-2": "pass", "M-CAR-3": "pass" },
        missingItems: [],
        deviations: { zh: "无重大偏离，满足 15 分钟快速换型", en: "Clean terms; meets 15-min changeover" },
        complexDeviation: false,
        recommended: false,
        submittedDate: "2026-12-22"
      },
      {
        id: "QT-CAR-02",
        recordId: "REC-CAR-02",
        pkgId: "PKG-CAR",
        quoteType: "formal",
        rfqVersion: "Rev.3",
        currency: "EUR",
        originalAmount: 325000,
        sgdAmount: Math.round(325000 * DEMO_FX_TO_SGD.EUR), // 474,500
        leadTimeWeeks: 22,
        warrantyMonths: 24,
        paymentTerms: { zh: "40% / 50% EXW / 10% SAT（超预算偏离）", en: "40% / 50% EXW / 10% SAT (Budget overrun)" },
        mustResults: { "M-CAR-1": "pass", "M-CAR-2": "pass", "M-CAR-3": "pass" },
        missingItems: [
          { id: "GAP-4", text: { zh: "两年易损吸盘备件包明细单价", en: "2-year wear-part suction cup itemized pricing" }, resolved: false }
        ],
        deviations: {
          zh: "SGD 折算超预算 12.9% 且交期 22 周超预期（属复杂偏离）",
          en: "12.9% over SGD budget & 22-week lead time (complex deviation)"
        },
        complexDeviation: true,
        recommended: false,
        submittedDate: "2026-12-23"
      },
      {
        id: "QT-VIS-01",
        recordId: "REC-VIS-01",
        pkgId: "PKG-VIS",
        quoteType: "formal",
        rfqVersion: "Rev.2",
        currency: "SGD",
        originalAmount: 198000,
        sgdAmount: 198000,
        leadTimeWeeks: 9,
        warrantyMonths: 24,
        paymentTerms: { zh: "30% / 40% FAT / 30% SAT", en: "30% / 40% FAT / 30% SAT" },
        mustResults: { "M-VIS-1": "pass", "M-VIS-2": "pass", "M-VIS-3": "pass" },
        missingItems: [],
        deviations: { zh: "完全离线边缘工控机推理，无偏离", en: "Fully offline edge IPC inference, clean terms" },
        complexDeviation: false,
        recommended: false,
        submittedDate: "2026-12-21"
      },
      {
        id: "QT-VIS-02",
        recordId: "REC-VIS-02",
        pkgId: "PKG-VIS",
        quoteType: "formal",
        rfqVersion: "Rev.2",
        currency: "USD",
        originalAmount: 136000,
        sgdAmount: Math.round(136000 * DEMO_FX_TO_SGD.USD), // 182,240
        leadTimeWeeks: 8,
        warrantyMonths: 18,
        paymentTerms: { zh: "30% / 50% / 20%", en: "30% / 50% / 20%" },
        mustResults: { "M-VIS-1": "pass", "M-VIS-2": "fail", "M-VIS-3": "pass" },
        missingItems: [
          { id: "GAP-5", text: { zh: "纯离线加密狗授权替代方案说明", en: "Offline hardware-dongle license alternative" }, resolved: false }
        ],
        deviations: {
          zh: "MUST-2 未过：每季度需联网校验 License（禁止推荐）",
          en: "MUST-2 failed: quarterly cloud license heartbeat (Blocked)"
        },
        complexDeviation: true,
        recommended: false,
        submittedDate: "2026-12-22"
      }
    ];

    // 模拟草稿列表（包含已审批态，便于一键测试 RFQ 改版失效！）
    const drafts = [
      {
        id: "DRF-01",
        recordId: "REC-HAR-03",
        pkgId: "PKG-HAR",
        strategy: "complete_info",
        status: "approved",
        approvedRfqVersion: "Rev.2",
        rfqVersionSnapshot: "Rev.2",
        approvedBy: "采购经理（演示）",
        approvedAt: "2026-12-23 14:20",
        invalidationReason: "",
        evidenceIds: ["EV-01", "EV-02", "EV-07"],
        subject: {
          zh: "[模拟草稿] 线束组件包 Rev.2 缺项补齐与版本对齐请求 — 北弧互连科技（演示）",
          en: "[SIMULATED DRAFT] Harness Rev.2 Gap Completion & Revision Alignment — NorthArc (Demo)"
        },
        body: {
          zh: "[模拟草稿 · 禁止外发 · 仅演示]\n您好 赵雪：\n感谢贵司就线束组件包提交的 Rev.1 预算报价。当前受控版本已更新至 Rev.2（见证据 [EV-01]），请协助补齐以下资料以便进入同版评审：\n1. 按 Rev.2 屏蔽层接地规范更新的正式分项报价；\n2. 100% 导通与耐压测试样表（见 [EV-02]）及付款条款说明（见 [EV-07]）。\n说明：本邮件仅为询价资料补齐核对，不构成任何授标或采购承诺。",
          en: "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear Xue Zhao,\nThank you for the Rev.1 budgetary quote on Harness Assembly. The controlled spec is now Rev.2 (ref [EV-01]). Please provide:\n1. Formal itemized quote aligned to Rev.2 shield grounding;\n2. 100% Continuity & Hi-Pot sample sheet (ref [EV-02]) and payment terms (ref [EV-07]).\nNote: This inquiry is strictly for information alignment and carries no award or volume commitment."
        }
      },
      {
        id: "DRF-02",
        recordId: "REC-CAR-03",
        pkgId: "PKG-CAR",
        strategy: "clarify",
        status: "draft",
        approvedRfqVersion: "",
        rfqVersionSnapshot: "Rev.3",
        approvedBy: "",
        approvedAt: "",
        invalidationReason: "",
        evidenceIds: ["EV-03", "EV-04"],
        subject: {
          zh: "[模拟草稿] 自动装盒包 Rev.3 快速换型与 CE 安全联锁澄清 — 蔚维伺服装备（演示）",
          en: "[SIMULATED DRAFT] Auto Cartoner Rev.3 Quick Changeover & CE Interlock Clarification — Verve (Demo)"
        },
        body: {
          zh: "[模拟草稿 · 禁止外发 · 仅演示]\n您好 孙凯：\n针对贵司在自动装盒包 Rev.3 中反馈的技术方案（见 [EV-03]），请补充澄清两项关键偏离：\n1. 15 分钟无工具换型的工装定位重复精度说明；\n2. 急停与安全门联锁是否具备第三方 CE 合规证书（见 [EV-04]）。\n说明：当前处于技术澄清阶段，不涉及任何授标意向或排他承诺。",
          en: "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear Kai Sun,\nRegarding your technical notes on Auto Cartoner Rev.3 (ref [EV-03]), please clarify two items:\n1. Positioning repeatability of the 15-min tool-less changeover;\n2. Third-party CE compliance certificate for E-Stop & guard interlocks (ref [EV-04]).\nNote: Technical clarification only; no award intent or exclusivity is implied."
        }
      },
      {
        id: "DRF-03",
        recordId: "REC-VIS-03",
        pkgId: "PKG-VIS",
        strategy: "chase_quote",
        status: "approved",
        approvedRfqVersion: "Rev.2",
        rfqVersionSnapshot: "Rev.2",
        approvedBy: "采购经理（演示）",
        approvedAt: "2026-12-23 16:45",
        invalidationReason: "",
        evidenceIds: ["EV-05", "EV-06"],
        subject: {
          zh: "[模拟草稿] D+5 催报提醒：视觉检测包 Rev.2 正式报价与离线验证 — 棱镜边缘检测（演示）",
          en: "[SIMULATED DRAFT] D+5 Quote Chase: Vision Rev.2 Formal Quote & Offline Proof — Prism Edge (Demo)"
        },
        body: {
          zh: "[模拟草稿 · 禁止外发 · 仅演示]\n您好 周浩：\n按双方确认的 D+5 节拍提醒，恳请于本周内提交视觉检测包 Rev.2 正式报价（见 [EV-05]），并附上纯本地离线推理部署架构图（见 [EV-06]）。\n说明：本提醒仅用于保障评标排期，不构成任何商业承诺。",
          en: "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear Hao Zhou,\nFollowing our D+5 milestone, kindly share your formal quote for Vision Inspection Rev.2 (ref [EV-05]) together with the offline local inference architecture (ref [EV-06]).\nNote: Schedule coordination only; no commercial commitment is made."
        }
      }
    ];

    // 模拟收件箱消息
    const inbox = [
      {
        id: "MSG-101",
        recordId: "REC-HAR-02",
        pkgId: "PKG-HAR",
        date: "2026-12-22 10:15",
        type: "substantive",
        subject: { zh: "Re: 线束组件包 Rev.2 正式报价（含拖链说明）", en: "Re: Harness Rev.2 Formal Quote (Flex Note)" },
        snippet: {
          zh: "已附上 USD 92,000 正式报价。坦诚说明：我司现有库存在 200万次弯折测试通过，500万次需定制护套；另希望付款为 60% 预付。",
          en: "Attached formal quote USD 92,000. Note: current stock passed 2M flex cycles (5M needs custom jacket); requesting 60% advance payment."
        },
        read: false
      },
      {
        id: "MSG-102",
        recordId: "REC-CAR-03",
        pkgId: "PKG-CAR",
        date: "2026-12-23 09:40",
        type: "substantive",
        subject: { zh: "Re: 自动装盒包 Rev.3 快速换型疑问", en: "Re: Auto Cartoner Rev.3 Changeover Query" },
        snippet: {
          zh: "15 分钟换型我们采用标尺刻度定位，是否允许使用单把内六角扳手微调？CE 联锁模块可提供欧标声明。",
          en: "Our 15-min changeover uses scale indicators; is a single hex wrench fine? CE safety interlock declaration available."
        },
        read: false
      },
      {
        id: "MSG-103",
        recordId: "REC-VIS-04",
        pkgId: "PKG-VIS",
        date: "2026-12-20 15:08",
        type: "substantive",
        subject: { zh: "Re: 视觉检测包 Rev.2 — 暂不参与并请止联", en: "Re: Vision Rev.2 — Decline & Please Do Not Follow Up" },
        snippet: {
          zh: "感谢邀请，我司 Q1 视觉工程资源已满载，暂无法承接离线线阵项目，请本轮停止后续跟进邮件（DNC）。",
          en: "Thanks for reaching out. Our Q1 vision engineering capacity is full; please stop further follow-ups for this tender (DNC)."
        },
        read: true
      },
      {
        id: "MSG-104",
        recordId: "REC-VIS-05",
        pkgId: "PKG-VIS",
        date: "2026-12-22 18:30",
        type: "auto_reply",
        subject: { zh: "自动回复：年末休假不在办公室 / Out of Office", en: "Auto-Reply: Year-End Holiday Out of Office" },
        snippet: {
          zh: "自动回复：本人休假至 2027-01-04，期间邮件无法及时查收（网关未返回送达确认）。",
          en: "Automated response: Out of office until 2027-01-04 (gateway delivery confirmation unknown)."
        },
        read: false
      },
      {
        id: "MSG-105",
        recordId: "REC-CAR-02",
        pkgId: "PKG-CAR",
        date: "2026-12-23 17:12",
        type: "substantive",
        subject: { zh: "Re: Auto Cartoner Rev.3 Formal Proposal (EUR 325k)", en: "Re: Auto Cartoner Rev.3 Formal Proposal (EUR 325k)" },
        snippet: {
          zh: "附上 Rev.3 正式方案 EUR 325,000，含新加坡现场 FAT+SAT，受伺服电机交期影响整机交期为 22 周。",
          en: "Attached Rev.3 formal proposal EUR 325,000 including Singapore FAT+SAT; lead time is 22 weeks due to servo drives."
        },
        read: false
      }
    ];

    // 跟进日历提醒（严格遵循 D+2 / D+5 / D+8~10 节拍）
    const reminders = [
      {
        id: "REM-01",
        recordId: "REC-HAR-04",
        pkgId: "PKG-HAR",
        cadence: "D+2",
        dueDate: "2026-12-23",
        status: "overdue",
        strategy: "find_contact",
        note: { zh: "送达未知独列：核实主邮箱是否拦截，必要时切换备用联系人", en: "Delivery Unknown: verify mail receipt or confirm alternate contact" }
      },
      {
        id: "REM-02",
        recordId: "REC-CAR-04",
        pkgId: "PKG-CAR",
        cadence: "D+2",
        dueDate: "2026-12-24",
        status: "today",
        strategy: "referral",
        note: { zh: "送达未知：出口通用信箱无回执，发起转介核实负责工程师", en: "Delivery Unknown: generic export inbox; request internal referral" }
      },
      {
        id: "REM-03",
        recordId: "REC-VIS-05",
        pkgId: "PKG-VIS",
        cadence: "D+2",
        dueDate: "2026-12-24",
        status: "today",
        strategy: "find_contact",
        note: { zh: "收到自动回复且送达未知：寻找假期代理联系人", en: "Auto-reply + unknown delivery: identify holiday backup contact" }
      },
      {
        id: "REM-04",
        recordId: "REC-VIS-03",
        pkgId: "PKG-VIS",
        cadence: "D+5",
        dueDate: "2026-12-24",
        status: "today",
        strategy: "chase_quote",
        note: { zh: "D+5 催报：跟进 Rev.2 正式报价与离线部署架构图", en: "D+5 Chase: follow up Rev.2 formal quote & offline architecture" }
      },
      {
        id: "REM-05",
        recordId: "REC-CAR-03",
        pkgId: "PKG-CAR",
        cadence: "D+5",
        dueDate: "2026-12-25",
        status: "upcoming",
        strategy: "clarify",
        note: { zh: "D+5 澄清闭环：回收 15 分钟换型与 CE 联锁书面回复", en: "D+5 Clarify: collect written reply on changeover & CE interlock" }
      },
      {
        id: "REM-06",
        recordId: "REC-HAR-03",
        pkgId: "PKG-HAR",
        cadence: "D+8-10",
        dueDate: "2026-12-24",
        status: "today",
        strategy: "complete_info",
        note: { zh: "D+8~10 冲刺：补齐 Rev.2 屏蔽层报价与耐压样表，否则降级备选", en: "D+8-10 Final push: collect Rev.2 shield delta & Hi-Pot sheet" }
      },
      {
        id: "REM-07",
        recordId: "REC-VIS-04",
        pkgId: "PKG-VIS",
        cadence: "D+5",
        dueDate: "2026-12-23",
        status: "cancelled_dnc",
        strategy: "chase_quote",
        note: { zh: "已因对方要求止联（DNC）自动作废", en: "Auto-cancelled due to supplier DNC request" }
      },
      {
        id: "REM-08",
        recordId: "REC-CAR-02",
        pkgId: "PKG-CAR",
        cadence: "D+8-10",
        dueDate: "2026-12-27",
        status: "upcoming",
        strategy: "complete_info",
        note: { zh: "D+8~10 补齐：回收 2 年易损吸盘备件包明细价格", en: "D+8-10 Gaps: obtain 2-year suction cup spare itemized pricing" }
      }
    ];

    // 知识库与可引用证据条目
    const kbItems = [
      {
        id: "EV-01",
        pkgId: "PKG-HAR",
        category: { zh: "受控规格", en: "Controlled Spec" },
        title: { zh: "线束组件包 Rev.2 屏蔽层与拖链寿命规范", en: "Harness Rev.2 Shielding & Drag-Chain Spec" },
        summary: {
          zh: "要求 360° 编织屏蔽接地，高柔段通过 ≥500万次拖链弯折测试（MUST-3）。",
          en: "Requires 360-deg braided shield grounding and ≥5M drag-chain flex cycles (MUST-3)."
        },
        updatedAt: "2026-12-16"
      },
      {
        id: "EV-02",
        pkgId: "PKG-HAR",
        category: { zh: "质量门禁", en: "Quality Gate" },
        title: { zh: "UL/CSA 线缆认证与 100% 导通耐压出厂检验清单", en: "UL/CSA Cert & 100% Continuity/Hi-Pot Checklist" },
        summary: {
          zh: "每批次需随货附带 UL/CSA 文件号及逐根 100% 导通耐压测试记录（MUST-1/2）。",
          en: "Every lot must include UL/CSA file numbers and 100% continuity/Hi-Pot logs (MUST-1/2)."
        },
        updatedAt: "2026-12-16"
      },
      {
        id: "EV-03",
        pkgId: "PKG-CAR",
        category: { zh: "受控规格", en: "Controlled Spec" },
        title: { zh: "自动装盒包 Rev.3 15 分钟快速换型与节拍要求", en: "Auto Cartoner Rev.3 15-Min Changeover & Speed" },
        summary: {
          zh: "连续运行节拍 ≥120 盒/分钟（MUST-2），产品规格换型时间不超过 15 分钟。",
          en: "Sustained ≥120 cartons/min (MUST-2) with changeover within 15 minutes."
        },
        updatedAt: "2026-12-19"
      },
      {
        id: "EV-04",
        pkgId: "PKG-CAR",
        category: { zh: "安全合规", en: "Safety Compliance" },
        title: { zh: "CE 安全门联锁、急停回路与 FAT/SAT 验收标准", en: "CE Guard Interlock, E-Stop & FAT/SAT Criteria" },
        summary: {
          zh: "必须符合 CE 机械指令安全联锁要求并提供新加坡现场 SAT 调试支持（MUST-1/3）。",
          en: "Must comply with CE safety interlock standards and provide Singapore SAT support (MUST-1/3)."
        },
        updatedAt: "2026-12-19"
      },
      {
        id: "EV-05",
        pkgId: "PKG-VIS",
        category: { zh: "受控规格", en: "Controlled Spec" },
        title: { zh: "视觉检测包 Rev.2 0.05mm 精度与 IP65 防护条款", en: "Vision Rev.2 0.05mm Accuracy & IP65 Spec" },
        summary: {
          zh: "在高速产线下稳定检出 ≤0.05mm 表面划伤/缺角，机箱满足 IP65 防护（MUST-1/3）。",
          en: "Detect ≤0.05mm surface defects at line speed with IP65 industrial enclosure (MUST-1/3)."
        },
        updatedAt: "2026-12-17"
      },
      {
        id: "EV-06",
        pkgId: "PKG-VIS",
        category: { zh: "数据安全", en: "Data Security" },
        title: { zh: "纯本地离线推理与禁止云端回传门禁", en: "100% Offline Inference & Zero Cloud Callback Gate" },
        summary: {
          zh: "产线视觉算法与授权必须完全离线运行，严禁周期性云端心跳或图像外传（MUST-2）。",
          en: "Vision inference & licensing must run 100% offline; cloud heartbeats or uploads fail MUST-2."
        },
        updatedAt: "2026-12-17"
      },
      {
        id: "EV-07",
        pkgId: "ALL",
        category: { zh: "外联规则", en: "Outreach Policy" },
        title: { zh: "六大策略草稿禁承诺与审批改版失效规范", en: "6-Strategy No-Commitment & Revision Invalidation SOP" },
        summary: {
          zh: "所有草稿仅作模拟参考并引用受控证据，严禁出现授标/保量/锁价承诺；RFQ 升版后旧版已审草稿自动失效。",
          en: "Drafts are simulated only, cite evidence, ban award/volume commitments, and auto-invalidate on RFQ revision."
        },
        updatedAt: "2026-12-18"
      },
      {
        id: "EV-08",
        pkgId: "ALL",
        category: { zh: "合规门禁", en: "Compliance Gate" },
        title: { zh: "移动端禁批（缺权限/复杂偏离）与 D+2/5/8-10 止联准则", en: "Mobile Approval Lock & D+2/5/8-10 DNC Rules" },
        summary: {
          zh: "缺审批权限或存在 MUST 未过/超预算/条款偏离时移动端严禁审批；收到 DNC 立即停止全部触达。",
          en: "Mobile approval is blocked for missing permissions or complex deviations; honor DNC immediately."
        },
        updatedAt: "2026-12-20"
      }
    ];

    // 审计与门禁拦截日志（演示统计用）
    const auditLogs = [
      {
        id: "AUD-01",
        time: "2026-12-23 16:45",
        type: "approval",
        level: "info",
        text: {
          zh: "模拟审批通过：DRF-03（棱镜边缘检测 · Rev.2 催报草稿）",
          en: "Sim approved: DRF-03 (Prism Edge · Rev.2 Chase Draft)"
        }
      },
      {
        id: "AUD-02",
        time: "2026-12-22 14:10",
        type: "must_block",
        level: "danger",
        text: {
          zh: "MUST 门禁拦截：光曜工业视觉（QT-VIS-02）未过 MUST-2（云端回连），禁止推荐",
          en: "MUST Gate Blocked: Lumina Optics (QT-VIS-02) failed MUST-2 (cloud ping)"
        }
      },
      {
        id: "AUD-03",
        time: "2026-12-22 11:30",
        type: "must_block",
        level: "danger",
        text: {
          zh: "MUST 门禁拦截：隼翼精密缆线（QT-HAR-02）未过 MUST-3（仅200万次），禁止推荐",
          en: "MUST Gate Blocked: Kestrel Cabling (QT-HAR-02) failed MUST-3 (2M cycles)"
        }
      },
      {
        id: "AUD-04",
        time: "2026-12-20 15:12",
        type: "dnc",
        level: "warn",
        text: {
          zh: "止联生效：赤道视觉科技（REC-VIS-04）标记 DNC，自动取消 REM-07",
          en: "DNC Applied: Equator Vision (REC-VIS-04) stopped; REM-07 auto-cancelled"
        }
      }
    ];

    // 三组实验定义
    const experiments = [
      {
        id: "EXP-A",
        name: { zh: "A组 · 常规对照", en: "Arm A · Control" },
        desc: {
          zh: "标准通用首邀话术 + 常规跟进",
          en: "Standard generic invite + baseline follow-up"
        }
      },
      {
        id: "EXP-B",
        name: { zh: "B组 · 证据前置", en: "Arm B · Evidence-First" },
        desc: {
          zh: "首邀挂载结构化 MUST 摘要 + D+2/5/8-10 精准节拍",
          en: "Structured MUST summary cited upfront + D+2/5/8-10 cadence"
        }
      },
      {
        id: "EXP-C",
        name: { zh: "C组 · 双语技术直达", en: "Arm C · Bilingual Tech Direct" },
        desc: {
          zh: "中英双语技术规格直达工程接口 + 找人/转介联动",
          en: "Bilingual spec directly to engineering + Find/Referral flow"
        }
      }
    ];

    // 预置 CSV 示例文本（故意包含：1条新增、1条同包重复、1条跨包合法复用、1条缺失字段异常）
    const sampleCsv = [
      "package_id,company_zh,company_en,source_url,contact_name,contact_email,region,experiment_arm",
      "PKG-HAR,星河精工线束（演示）,StarRiver WireTech (Demo),https://starriver-demo.example.invalid/duplicate,吴明,ming.wu@starriver-demo.example.invalid,新加坡,EXP-B",
      "PKG-HAR,星云机电集成（演示）,Nebula Mechatronics (Demo),https://nebula-mech.example.invalid/harness-bu,林杰（线束部·虚构）,jie.lin@nebula-mech.example.invalid,新加坡,EXP-B",
      "PKG-VIS,极光工业相机（演示）,Aurora LineCam (Demo),https://aurora-cam.example.invalid/industrial,陈安（虚构）,an.chen@aurora-cam.example.invalid,新加坡,EXP-C",
      "PKG-CAR,无效示例缺少网址,Invalid Missing URL,not-a-valid-url,测试,bad@example.invalid,新加坡,EXP-A"
    ].join("\n");

    // 预置模拟报价粘贴文本（含外币自动折算 SGD 与缺项识别测试）
    const sampleQuoteText = [
      "供应商: 棱镜边缘检测（演示） (REC-VIS-03)",
      "采购包: PKG-VIS",
      "RFQ版本: Rev.2",
      "报价类型: 正式报价 (Formal)",
      "总价: USD 146,000",
      "交期: 10 周",
      "质保: 24 个月",
      "条款说明: 支持 <=0.05mm 缺陷检出精度验证，纯本地离线推理（无云端回传），IP65 防护等级达标。",
      "备注: 付款条款暂未最终确认，24h 备件响应清单附件待补。"
    ].join("\n");

    return {
      lang: "zh",
      pkgFilter: "ALL",
      simRole: "buyer", // 默认“采购专员（缺审批权限）”，便于立即展示安全默认态与权限门禁
      stageFilter: "ALL",
      selectedRecordId: "REC-HAR-03",
      selectedDraftStrategy: "complete_info",
      kbQuery: "",
      lastDedupReport: null,
      packages: packages,
      records: records,
      quotes: quotes,
      drafts: drafts,
      inbox: inbox,
      reminders: reminders,
      kbItems: kbItems,
      auditLogs: auditLogs,
      experiments: experiments,
      sampleCsv: sampleCsv,
      sampleQuoteText: sampleQuoteText,
      demoToday: DEMO_TODAY,
      fxToSgd: DEMO_FX_TO_SGD
    };
  }

  global.VendorData = {
    createInitialState: createInitialState,
    DEMO_FX_TO_SGD: DEMO_FX_TO_SGD,
    DEMO_TODAY: DEMO_TODAY
  };
})(window);

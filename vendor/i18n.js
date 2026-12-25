/* ==========================================================================
   中英双语词典与格式化工具（无外部依赖）
   ========================================================================== */
(function (global) {
  "use strict";

  const I18N = {
    zh: {
      appTitle: "采购寻源与报价模拟工作台",
      appSubtitle: "多采购包合规寻源 · 规则草稿 · SGD 成本与资格门禁",
      demoBadge: "实查数据 · 2026-12-24",
      demoBannerText:
        "已加载 STI线缆(14) / SIT装盒扫码(47去重) / SKTes(22) 共 83 条实查供应商数据；纯前端内存运行，无自动外发能力。",
      demoBannerRight: "GitHub Pages /vendor/ 静态自包含",
      resetBtn: "恢复初始实查数据",
      resetDone: "已恢复 2026-12-24 初始供应商数据，所有临时操作已清空。",
      allPackages: "全部采购包",
      rolePrefix: "模拟角色：",
      roleBuyer: "采购专员（缺审批权限）",
      roleManager: "采购经理（模拟可审批）",
      roleHint: "仅界面演示切换，非真实身份认证",
      mobileModeBadge: "手机待办模式",
      desktopModeBadge: "桌面三栏模式",
      openMenu: "菜单",
      openDetail: "详情",
      close: "关闭",
      copyDeepLink: "复制深链",
      deepLinkCopied: "当前视图深链已复制到剪贴板",

      // 导航菜单
      navGroupCore: "工作台核心",
      navGroupOps: "寻源与报价流",
      navGroupGov: "治理与洞察",
      navTodo: "手机待办中心",
      navFunnel: "采购漏斗",
      navSourcing: "合法寻源与去重",
      navQueue: "联系队列",
      navRfq: "RFQ 活动",
      navRfqBuilder: "智能 RFQ 生成器",
      rfqBuilderTitle: "智能 RFQ 生成与精准投放",
      rfqBuilderDesc: "按结构化需求直接输出双语受控 RFQ、精准投放画像与库内候选匹配，同时一键导出规范格式 ChatGPT Prompt。",
      navInbox: "收件箱",
      navQuotes: "报价抽取与缺项",
      navCalendar: "跟进日历",
      navCompare: "比较与门禁",
      navKb: "知识库与证据",
      navAnalytics: "分析与三组实验",

      // 阶段定义 S0 - S7
      stages: {
        S0: { code: "S0", name: "候选", desc: "寻源导入待核实" },
        S1: { code: "S1", name: "核实", desc: "主体与联系人已核验" },
        S2: { code: "S2", name: "真实发送登记", desc: "外部发送后人工登记" },
        S3: { code: "S3", name: "回复", desc: "已收到供应商响应" },
        S4: { code: "S4", name: "澄清", desc: "技术/商务偏离澄清中" },
        S5: { code: "S5", name: "版本询价", desc: "对齐受控 RFQ 版本" },
        S6: { code: "S6", name: "预算/正式报价", desc: "已收回报价待补齐" },
        S7: { code: "S7", name: "同版可比与资格分列", desc: "版本对齐且资格独立评审" }
      },

      // 送达状态
      deliveryConfirmed: "确认送达",
      deliveryUnknown: "送达未知",
      deliveryBounced: "退信/失败",
      deliveryNotSent: "未发送",

      // 六大外联策略
      strategies: {
        find_contact: { name: "找人", desc: "定位报价/工程对接人" },
        first_invite: { name: "首邀", desc: "首次发出受控包邀请" },
        complete_info: { name: "补齐", desc: "催补缺项与资质文件" },
        chase_quote: { name: "催报", desc: "按节拍催促按期报价" },
        clarify: { name: "澄清", desc: "核对技术/商务偏离点" },
        referral: { name: "转介", desc: "请求内部转介或备选推荐" }
      },

      // 报价类型与状态
      quoteFormal: "正式报价",
      quoteBudgetary: "预算报价",
      dncBadge: "已止联 DNC",
      activeStatus: "跟进中",
      substantiveBadge: "实质回复",
      autoReplyBadge: "自动回复",
      bounceBadge: "退信",
      unknownReplyBadge: "送达未知",

      // 漏斗页
      funnelTitle: "采购寻源漏斗与送达健康度",
      funnelDesc:
        "按 S0–S7 全生命周期跟踪；送达未知独立成列，实质回复率严格按“确认送达 ∩ 实质回复 / 确认送达”计算。",
      kpiTotalRecords: "采购包×企业记录",
      kpiConfirmedDelivered: "确认送达基数",
      kpiUnknownDelivered: "送达未知（独列）",
      kpiSubstantiveRate: "实质回复率（交集口径）",
      kpiFormulaTip: "公式：|确认送达 ∩ 实质回复| ÷ |确认送达|",
      kpiComparableReady: "S7 同版可比且资格过关",
      unknownColTitle: "送达未知独列",
      unknownColDesc: "以下记录已登记外部发送，但无送达回执；不计入确认送达分母，需优先 D+2 核实。",
      markConfirmed: "标为确认送达",
      markBounced: "标为退信",
      markUnknown: "标为送达未知",
      advanceStage: "推进至下一阶段",
      stageFilterAll: "全部阶段",
      vendorCol: "采购包 × 企业",
      stageCol: "当前阶段",
      deliveryCol: "送达状态",
      replyCol: "回复性质",
      experimentCol: "跟进渠道",
      actionCol: "快捷操作",

      // 寻源去重页
      sourcingTitle: "合法寻源 URL / CSV 手工导入与去重",
      sourcingDesc:
        "仅支持人工录入公开合规网址或 CSV 文本（零爬虫、零外部请求）。严格按“采购包 × 企业”复合主键去重：同包重复拦截，跨包复用放行。",
      urlFormTitle: "合法公开 URL 手工登记",
      csvFormTitle: "CSV 批量粘贴导入与去重演练",
      loadSampleCsv: "填入示例 CSV（含重复与跨包）",
      runCsvImport: "执行去重校验并导入",
      submitUrlEntry: "登记至 S0 候选池",
      fieldPackage: "所属采购包",
      fieldCompanyZh: "企业名称（中文）",
      fieldCompanyEn: "企业名称（英文）",
      fieldSourceUrl: "合法公开来源 URL（仅记录文本，不发起网络请求）",
      fieldContactName: "联系人（可选）",
      fieldContactEmail: "联系邮箱",
      fieldRegion: "地区/国家",
      fieldExperiment: "分配实验组",
      dedupReportTitle: "最近一次去重校验报告",
      dedupAdded: "新增入池",
      dedupBlocked: "同包重复拦截",
      dedupCrossPkg: "跨包合规共存",
      dedupInvalid: "格式校验驳回",
      dedupRuleBanner:
        "去重键 = [采购包 ID] × [规范化企业名 / 主域名]。同一企业参与不同采购包（如装盒 + 视觉检测）自动允许共存并标注跨包复用。",

      // 联系队列与规则草稿
      queueTitle: "联系队列与六策略模拟草稿引擎",
      queueDesc:
        "选择企业即可在右侧检视器（或手机详情抽屉）切换六大策略生成模拟草稿。强制标示模拟、引用证据、拦截禁承诺、审批后改版自动失效。",
      simDraftTag: "模拟草稿 · 禁止外发",
      draftStatusDraft: "草稿待审",
      draftStatusApproved: "已模拟审批（有效）",
      draftStatusInvalidated: "改版/编辑已失效",
      draftStatusBlocked: "禁承诺拦截",
      draftStatusSentLogged: "已登记外部发送(S2)",
      evidenceCitations: "引用证据（点击跳转知识库）",
      guardrailPass: "禁承诺护栏通过：未检出授标/订单量/价格锁定承诺词。",
      guardrailFail: "禁承诺护栏拦截！检测到高风险承诺用语：",
      injectForbiddenBtn: "注入禁承诺词测试",
      cleanForbiddenBtn: "移除敏感承诺词",
      approveDraftBtn: "模拟审批通过",
      logExternalSendBtn: "登记外部已发送(S2)",
      copySimTextBtn: "复制模拟正文",
      mobileBlockBanner:
        "移动端禁批门禁已触发：当前存在缺权限或复杂偏离，移动端禁止执行审批，请切换桌面端并由具备审批权限的角色复核。",
      noPermBanner:
        "缺审批权限拦截：当前模拟角色为“采购专员”，无法执行审批操作；可切换上方模拟角色体验审批流程（纯演示，非真实权限）。",
      complexDevBanner:
        "复杂偏离提示：该记录存在 MUST 未过、超预算或商务条款偏离，移动端已强制禁批。",
      invalidatedBanner:
        "审批已失效：所属采购包 RFQ 已升版或草稿被修改（审批版本与当前受控版本不一致），必须重新核对证据并重新审批。",
      dncLockedBanner:
        "该供应商已标记“止联（DNC）”，系统已锁定草稿生成与后续外联登记。",

      // RFQ 活动页
      rfqTitle: "RFQ 活动、受控版本与改版联动",
      rfqDesc:
        "管理三采购包受控版本号与 MUST 硬性条款。触发“模拟发布新版本”后，基于旧版批准的草稿立即失效，旧版报价在比较表中降级为非同版可比。",
      bumpVersionBtn: "模拟发布新版本（触发改版失效）",
      currentVersion: "当前受控版本",
      budgetSgd: "演示预算（SGD）",
      mustCriteria: "MUST 必达硬性条款",
      versionHistory: "版本变更历史",
      revisionImpactNote: "旧版草稿自动失效 · 旧版报价标为版本滞后",

      // 收件箱
      inboxTitle: "模拟收件箱与回复分类",
      inboxDesc:
        "纯前端虚构消息流（无真实邮件收发）。支持标记实质回复（动态重算确认送达交集回复率）、登记止联或一键转入澄清草稿。",
      markSubstantiveBtn: "确认为实质回复",
      markAutoReplyBtn: "标为自动回复",
      triggerDncFromInbox: "按对方要求止联(DNC)",
      jumpToDraft: "去生成澄清/补齐草稿",

      // 报价抽取与缺项
      quotesTitle: "报价导入、规则抽取与缺项清单",
      quotesDesc:
        "粘贴模拟报价文本执行纯本地规则抽取：自动识别预算/正式报价、RFQ 版本、原币种折算 SGD 成本、MUST 条款状态与缺项清单。",
      quotePasteTitle: "模拟报价文本抽取工作台",
      loadSampleQuote: "填入示例报价文本（含缺项）",
      runQuoteExtract: "执行本地规则抽取并入库",
      missingItemsTitle: "缺项识别",
      noMissingItems: "无缺项，资料齐备",
      markMissingResolved: "标为已补齐",
      generateCompleteDraft: "生成补齐草稿",
      fxNote: "演示固定参考汇率（非实时市场价）：1 USD = 1.34 SGD · 1 EUR = 1.46 SGD · 1 CNY = 0.186 SGD",

      // 跟进日历
      calendarTitle: "跟进日历（D+2 / D+5 / D+8~10 节拍）与止联",
      calendarDesc:
        "标准化三段跟进提醒节拍。标记止联（DNC）后自动作废未执行提醒并阻断草稿；送达未知项优先归入 D+2 核实。",
      cadenceD2: "D+2 送达核实与阅读确认",
      cadenceD5: "D+5 首轮催报与缺项补齐",
      cadenceD8: "D+8~10 截止冲刺 / 转介升级",
      markDone: "标记已执行",
      toggleDnc: "设为止联(DNC)",
      resumeDnc: "解除止联(演示)",
      statusOverdue: "已逾期",
      statusToday: "今日到期",
      statusUpcoming: "即将到期",
      statusDone: "已完成",
      statusCancelledDnc: "止联已取消",

      // 比较与门禁
      compareTitle: "S7 同版可比与资格分列 · SGD 成本与 MUST 门禁",
      compareDesc:
        "严格拆分“同版可比指标（版本/SGD成本/交期/偏离）”与“资格分列（主体核验/MUST 硬性条款）”。任何 MUST 未过强制禁止推荐。",
      colGroupComparable: "同版可比区（版本对齐与 SGD 成本）",
      colGroupQualification: "资格分列区（主体资质与 MUST 门禁）",
      mustGateBlocked: "MUST 未过 · 禁止推荐",
      recommendBtn: "标记推荐候选",
      recommendedTag: "已标推荐（演示）",
      cancelRecommendBtn: "取消推荐",
      versionLagTag: "旧版滞后 · 不可同版比较",
      sameVersionTag: "同版对齐",
      budgetDelta: "预算偏差",
      complexDeviationTag: "复杂偏离",
      cleanDeviationTag: "无重大偏离",

      // 知识库
      kbTitle: "知识库、合规规则与可引用证据",
      kbDesc:
        "所有规则草稿均须引用以下受控证据条目。支持按关键词与采购包检索，并可新增内存演示证据条目。",
      kbSearchPlaceholder: "搜索证据编号、MUST 条款、话术规则...",
      kbAddBtn: "新增演示证据条目",

      // 分析与三组实验
      analyticsTitle: "三组对照实验、SGD 成本与合规分析",
      analyticsDesc:
        "实时基于当前工作台状态聚合：对比 A/B/C 三组外联实验（实质回复率严格按确认送达交集）、三采购包 SGD 成本区间与合规门禁拦截统计。",
      expChartTitle: "三组实验效果对比（确认送达交集实质回复率 vs 报价率）",
      sgdChartTitle: "三采购包 SGD 预算 vs 报价成本区间（千元 SGD）",
      funnelChartTitle: "S0–S7 阶段分布与送达健康度",
      complianceStatsTitle: "合规门禁与审计拦截汇总",

      // 手机待办中心
      todoTitle: "手机待办中心（审批门禁与加急动作）",
      todoDesc:
        "面向移动端的精简待办清单：汇总到期提醒、待审模拟草稿、送达未知核实与报价缺项。注意：缺权限及复杂偏离在移动端强制禁批。",
      todoEmpty: "当前筛选条件下暂无待办事项。",

      // 右栏检视器
      inspectorTitle: "上下文检视器",
      inspectorEmpty: "请在中间工作区点击任意采购包×企业、消息或报价记录查看完整上下文与操作。",
      auditLogTitle: "模拟审计与门禁轨迹",
      openInQueue: "在联系队列处理草稿"
    },

    en: {
      appTitle: "Vendor Sourcing & Quote Workbench",
      appSubtitle: "Multi-Package Sourcing · Rule Drafts · SGD Cost & Qualification Gate",
      demoBadge: "LIVE DATA · 2026-12-24",
      demoBannerText:
        "Loaded 83 deduplicated real vendor records across STI Cable (14), SIT Cartoning (47), and SKTes Laptop (22); in-memory UI only, no outbound sending.",
      demoBannerRight: "GitHub Pages /vendor/ Self-Contained",
      resetBtn: "Restore 2026-12-24 Data",
      resetDone: "Restored initial 2026-12-24 sourcing dataset.",
      allPackages: "All Packages",
      rolePrefix: "Sim Role: ",
      roleBuyer: "Buyer (No Approval Perm)",
      roleManager: "Procurement Mgr (Sim Approver)",
      roleHint: "UI simulation only, not real authentication",
      mobileModeBadge: "Mobile Todo Mode",
      desktopModeBadge: "Desktop 3-Pane",
      openMenu: "Menu",
      openDetail: "Inspector",
      close: "Close",
      copyDeepLink: "Copy Deep Link",
      deepLinkCopied: "Deep link copied to clipboard",

      navGroupCore: "Core Workbench",
      navGroupOps: "Sourcing & Quote Flow",
      navGroupGov: "Governance & Insights",
      navTodo: "Mobile Todo Hub",
      navFunnel: "Sourcing Funnel",
      navSourcing: "Lawful Sourcing & Dedup",
      navQueue: "Contact Queue",
      navRfq: "RFQ Campaigns",
      navRfqBuilder: "Smart RFQ Builder",
      rfqBuilderTitle: "Smart RFQ Generator & Precision Targeting",
      rfqBuilderDesc: "Generate controlled bilingual RFQs, supplier targeting profiles, and in-base matches directly—plus export a structured ChatGPT Prompt in one click.",
      navInbox: "Inbox",
      navQuotes: "Quote Extract & Gaps",
      navCalendar: "Follow-up Calendar",
      navCompare: "Compare & Gate",
      navKb: "Knowledge & Evidence",
      navAnalytics: "Analytics & 3 Experiments",

      stages: {
        S0: { code: "S0", name: "Candidate", desc: "Imported, pending check" },
        S1: { code: "S1", name: "Verified", desc: "Entity & contact verified" },
        S2: { code: "S2", name: "Sent Logged", desc: "Manual log after external send" },
        S3: { code: "S3", name: "Replied", desc: "Supplier response logged" },
        S4: { code: "S4", name: "Clarifying", desc: "Tech/commercial clarification" },
        S5: { code: "S5", name: "Versioned RFQ", desc: "Aligned to latest RFQ rev" },
        S6: { code: "S6", name: "Budget / Formal Quote", desc: "Quote received, gap check" },
        S7: { code: "S7", name: "Same-Rev & Qual Split", desc: "Comparable & qual gated" }
      },

      deliveryConfirmed: "Confirmed Delivered",
      deliveryUnknown: "Delivery Unknown",
      deliveryBounced: "Bounced",
      deliveryNotSent: "Not Sent",

      strategies: {
        find_contact: { name: "Find Contact", desc: "Locate quoting/engineering owner" },
        first_invite: { name: "First Invite", desc: "Initial controlled RFQ invite" },
        complete_info: { name: "Complete Gaps", desc: "Request missing docs/specs" },
        chase_quote: { name: "Chase Quote", desc: "Cadence-based quote follow-up" },
        clarify: { name: "Clarify", desc: "Resolve tech/commercial deviations" },
        referral: { name: "Referral", desc: "Ask for internal routing or peer" }
      },

      quoteFormal: "Formal Quote",
      quoteBudgetary: "Budgetary Quote",
      dncBadge: "DNC Stopped",
      activeStatus: "Active",
      substantiveBadge: "Substantive",
      autoReplyBadge: "Auto-Reply",
      bounceBadge: "Bounce",
      unknownReplyBadge: "Delivery Unknown",

      funnelTitle: "Sourcing Funnel & Delivery Health",
      funnelDesc:
        "S0–S7 lifecycle tracking. Delivery Unknown is isolated in its own column; Substantive Reply Rate is strictly |Confirmed Delivered ∩ Substantive Reply| ÷ |Confirmed Delivered|.",
      kpiTotalRecords: "Package × Company",
      kpiConfirmedDelivered: "Confirmed Delivered Base",
      kpiUnknownDelivered: "Delivery Unknown (Isolated)",
      kpiSubstantiveRate: "Substantive Reply Rate (Intersection)",
      kpiFormulaTip: "Formula: |Confirmed Delivered ∩ Substantive| ÷ |Confirmed Delivered|",
      kpiComparableReady: "S7 Comparable & MUST Passed",
      unknownColTitle: "Delivery Unknown (Isolated)",
      unknownColDesc:
        "Logged as externally sent without delivery confirmation; excluded from confirmed denominator until verified.",
      markConfirmed: "Mark Confirmed",
      markBounced: "Mark Bounced",
      markUnknown: "Mark Unknown",
      advanceStage: "Advance Stage",
      stageFilterAll: "All Stages",
      vendorCol: "Package × Vendor",
      stageCol: "Stage",
      deliveryCol: "Delivery",
      replyCol: "Reply Type",
      experimentCol: "Channel",
      actionCol: "Quick Action",

      sourcingTitle: "Lawful URL / CSV Manual Import & Dedup",
      sourcingDesc:
        "Manual lawful URL entry or CSV paste only (zero scraping, zero external fetch). Deduplicates by composite key Package × Company: same-package duplicates blocked, cross-package reuse allowed.",
      urlFormTitle: "Manual Lawful Public URL Entry",
      csvFormTitle: "CSV Paste Import & Dedup Simulator",
      loadSampleCsv: "Fill Sample CSV (With Dupes & Cross-Pkg)",
      runCsvImport: "Validate Dedup & Import",
      submitUrlEntry: "Add to S0 Candidates",
      fieldPackage: "Procurement Package",
      fieldCompanyZh: "Company Name (ZH)",
      fieldCompanyEn: "Company Name (EN)",
      fieldSourceUrl: "Lawful Public Source URL (Text only, no network call)",
      fieldContactName: "Contact Name (Optional)",
      fieldContactEmail: "Contact Email",
      fieldRegion: "Region / Country",
      fieldExperiment: "Experiment Arm",
      dedupReportTitle: "Latest Dedup Validation Report",
      dedupAdded: "Added",
      dedupBlocked: "Same-Pkg Blocked",
      dedupCrossPkg: "Cross-Pkg Allowed",
      dedupInvalid: "Invalid Rows",
      dedupRuleBanner:
        "Dedup Key = [Package ID] × [Normalized Company / Domain]. Same supplier across different packages (e.g., Cartoner + Vision) is allowed and tagged as Cross-Package Reuse.",

      queueTitle: "Contact Queue & 6-Strategy Simulated Drafts",
      queueDesc:
        "Select a record to draft across 6 strategies in the Inspector. Explicitly tagged Simulated, cites evidence, blocks commitments, and invalidates approval on RFQ revision.",
      simDraftTag: "SIMULATED DRAFT · NO OUTBOUND SEND",
      draftStatusDraft: "Draft Pending Approval",
      draftStatusApproved: "Sim Approved (Valid)",
      draftStatusInvalidated: "Invalidated (Rev/Edit)",
      draftStatusBlocked: "Blocked: Commitment",
      draftStatusSentLogged: "External Send Logged (S2)",
      evidenceCitations: "Cited Evidence (Click for KB)",
      guardrailPass: "No-Commitment Guardrail Passed: zero award/volume/price lock phrases detected.",
      guardrailFail: "No-Commitment Guardrail Blocked! Prohibited phrases found: ",
      injectForbiddenBtn: "Inject Forbidden Phrase",
      cleanForbiddenBtn: "Remove Forbidden Phrases",
      approveDraftBtn: "Sim Approve Draft",
      logExternalSendBtn: "Log External Send (S2)",
      copySimTextBtn: "Copy Sim Text",
      mobileBlockBanner:
        "Mobile Approval Blocked: Missing permission or complex deviation detected. Mobile approval is disabled; review on Desktop with approver role.",
      noPermBanner:
        "Permission Gate Blocked: Current simulated role (Buyer) lacks approval rights. Switch simulated role in header to test (UI demo only).",
      complexDevBanner:
        "Complex Deviation Flag: Record has failed MUST, budget overrun, or commercial exceptions; mobile approval is locked.",
      invalidatedBanner:
        "Approval Invalidated: Package RFQ revision changed or draft text was modified after approval. Re-verify evidence and re-approve.",
      dncLockedBanner:
        "Supplier is marked Do Not Contact (DNC). Drafting and outbound logging are locked.",

      rfqTitle: "RFQ Campaigns, Controlled Revisions & Invalidation",
      rfqDesc:
        "Manage controlled RFQ revisions and MUST clauses for all 3 packages. Publishing a new revision automatically invalidates prior approved drafts and flags older quotes as non-comparable.",
      bumpVersionBtn: "Publish New Revision (Trigger Invalidation)",
      currentVersion: "Current Revision",
      budgetSgd: "Demo Budget (SGD)",
      mustCriteria: "MUST Mandatory Criteria",
      versionHistory: "Revision History",
      revisionImpactNote: "Auto-invalidates old approved drafts & flags legacy quotes",

      inboxTitle: "Simulated Inbox & Reply Classification",
      inboxDesc:
        "Fictitious in-memory message stream (no real email transport). Classify substantive replies (recalculates intersection rate), log DNC, or jump to clarification drafts.",
      markSubstantiveBtn: "Mark Substantive",
      markAutoReplyBtn: "Mark Auto-Reply",
      triggerDncFromInbox: "Log DNC per Supplier",
      jumpToDraft: "Draft Clarify / Gap Fill",

      quotesTitle: "Quote Import, Rule Extraction & Missing Gaps",
      quotesDesc:
        "Paste simulated quote text for local rule extraction: detects Budgetary vs Formal quote, RFQ revision, SGD conversion, MUST pass/fail, and missing items.",
      quotePasteTitle: "Simulated Quote Rule Extractor",
      loadSampleQuote: "Load Sample Quote Text (With Gaps)",
      runQuoteExtract: "Extract Locally & Save",
      missingItemsTitle: "Missing Items",
      noMissingItems: "Complete — no gaps",
      markMissingResolved: "Mark Resolved",
      generateCompleteDraft: "Draft Gap Request",
      fxNote: "Fixed Demo FX (Non-live): 1 USD = 1.34 SGD · 1 EUR = 1.46 SGD · 1 CNY = 0.186 SGD",

      calendarTitle: "Follow-up Calendar (D+2 / D+5 / D+8–10) & DNC",
      calendarDesc:
        "Standardized three-step cadence. Setting DNC immediately cancels pending reminders and locks drafting; Delivery Unknown items prioritize D+2 checks.",
      cadenceD2: "D+2 Delivery & Receipt Check",
      cadenceD5: "D+5 First Quote Chase & Gaps",
      cadenceD8: "D+8–10 Final Push / Referral",
      markDone: "Mark Done",
      toggleDnc: "Set DNC",
      resumeDnc: "Lift DNC (Demo)",
      statusOverdue: "Overdue",
      statusToday: "Due Today",
      statusUpcoming: "Upcoming",
      statusDone: "Completed",
      statusCancelledDnc: "Cancelled (DNC)",

      compareTitle: "S7 Same-Revision Comparable & Qualification Split",
      compareDesc:
        "Separates Same-Revision Comparability (Rev / SGD Cost / Lead Time / Deviations) from Qualification (Entity & MUST Gate). Any failed MUST strictly blocks recommendation.",
      colGroupComparable: "Same-Revision Comparable (Version & SGD Cost)",
      colGroupQualification: "Qualification Split (Entity & MUST Gate)",
      mustGateBlocked: "MUST Failed · Rec Blocked",
      recommendBtn: "Mark Recommended",
      recommendedTag: "Recommended (Demo)",
      cancelRecommendBtn: "Unmark",
      versionLagTag: "Old Rev · Not Comparable",
      sameVersionTag: "Same Rev Aligned",
      budgetDelta: "vs Budget",
      complexDeviationTag: "Complex Deviation",
      cleanDeviationTag: "Clean Terms",

      kbTitle: "Knowledge Base, Rules & Citable Evidence",
      kbDesc:
        "All rule drafts must cite controlled evidence items below. Search by keyword or package, or add in-memory demo evidence.",
      kbSearchPlaceholder: "Search evidence ID, MUST clauses, strategy SOP...",
      kbAddBtn: "Add Demo Evidence",

      analyticsTitle: "3 Experiment Arms, SGD Cost & Compliance Analytics",
      analyticsDesc:
        "Live in-memory aggregation across 3 outreach experiment arms (intersection substantive reply rate), SGD cost envelopes, and guardrail blocks.",
      expChartTitle: "3-Arm Experiment Performance (Confirmed-Intersection Reply vs Quote Rate)",
      sgdChartTitle: "SGD Budget vs Quote Range by Package (SGD k)",
      funnelChartTitle: "S0–S7 Stage Distribution & Delivery Health",
      complianceStatsTitle: "Compliance Guardrails & Block Telemetry",

      todoTitle: "Mobile Todo Hub (Gated Actions & Alerts)",
      todoDesc:
        "Mobile-first prioritized action feed: due reminders, draft approvals, unknown deliveries, and quote gaps. Approvals with missing permissions or complex deviations are blocked on mobile.",
      todoEmpty: "No pending mobile todos under current filter.",

      inspectorTitle: "Context Inspector",
      inspectorEmpty: "Select any Package × Company, message, or quote in the workspace to inspect details and actions.",
      auditLogTitle: "Simulated Audit & Gate Log",
      openInQueue: "Open Draft in Queue"
    }
  };

  function getLang(state) {
    return state && state.lang === "en" ? "en" : "zh";
  }

  function t(state, path) {
    const lang = getLang(state);
    const parts = path.split(".");
    let cur = I18N[lang];
    for (let i = 0; i < parts.length; i++) {
      if (cur && Object.prototype.hasOwnProperty.call(cur, parts[i])) {
        cur = cur[parts[i]];
      } else {
        return path;
      }
    }
    return cur;
  }

  function bi(state, obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    const lang = getLang(state);
    return obj[lang] || obj.zh || obj.en || "";
  }

  function fmtSgd(num) {
    if (num == null || isNaN(num)) return "—";
    return "SGD " + Math.round(Number(num)).toLocaleString("en-US");
  }

  function fmtPct(ratio) {
    if (ratio == null || isNaN(ratio)) return "0.0%";
    return (ratio * 100).toFixed(1) + "%";
  }

  global.VendorI18N = {
    I18N: I18N,
    t: t,
    bi: bi,
    fmtSgd: fmtSgd,
    fmtPct: fmtPct
  };
})(window);

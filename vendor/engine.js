/* ==========================================================================
   核心业务规则引擎（纯前端内存状态机，零外部请求，无真实外发）
   涵盖：S0-S7 漏斗、送达未知独列、交集实质回复率、采购包×企业去重、
        六策略模拟草稿、禁承诺检测、审批后改版失效、报价抽取缺项、
        D+2/5/8-10 提醒止联、同版可比与资格分列、MUST 禁推荐、移动端禁批
   ========================================================================== */
(function (global) {
  "use strict";

  const STAGE_ORDER = ["S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7"];

  // 禁承诺敏感词词库（中英双语）
  const FORBIDDEN_PATTERNS = [
    { re: /保证中标/g, label: "保证中标" },
    { re: /承诺授标/g, label: "承诺授标" },
    { re: /确保下单/g, label: "确保下单" },
    { re: /承诺订单量/g, label: "承诺订单量" },
    { re: /锁定最终价格/g, label: "锁定最终价格" },
    { re: /一定采购/g, label: "一定采购" },
    { re: /guaranteed\s+award/gi, label: "guaranteed award" },
    { re: /promise\s+(?:the\s+)?contract/gi, label: "promise contract" },
    { re: /committed\s+volume/gi, label: "committed volume" },
    { re: /binding\s+order/gi, label: "binding order" },
    { re: /final\s+price\s+locked/gi, label: "final price locked" }
  ];

  function getPackage(state, pkgId) {
    return state.packages.find(function (p) { return p.id === pkgId; }) || null;
  }

  function getRecord(state, recordId) {
    return state.records.find(function (r) { return r.id === recordId; }) || null;
  }

  function getFilteredRecords(state, pkgFilter) {
    const f = pkgFilter || state.pkgFilter;
    if (!f || f === "ALL") return state.records.slice();
    return state.records.filter(function (r) { return r.pkgId === f; });
  }

  function getFilteredQuotes(state, pkgFilter) {
    const f = pkgFilter || state.pkgFilter;
    if (!f || f === "ALL") return state.quotes.slice();
    return state.quotes.filter(function (q) { return q.pkgId === f; });
  }

  function addAuditLog(state, type, level, textZh, textEn) {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    state.auditLogs.unshift({
      id: "AUD-" + String(state.auditLogs.length + 1).padStart(2, "0"),
      time: state.demoToday + " " + hh + ":" + mm,
      type: type,
      level: level,
      text: { zh: textZh, en: textEn }
    });
  }

  /* ---------------------- 1. 漏斗与交集实质回复率计算 ---------------------- */
  function computeFunnelMetrics(state, pkgFilter) {
    const recs = getFilteredRecords(state, pkgFilter);
    const stageCounts = {};
    STAGE_ORDER.forEach(function (s) { stageCounts[s] = 0; });

    const confirmedDelivered = [];
    const unknownDelivered = [];
    const bouncedList = [];
    const substantiveAll = [];
    const confirmedAndSubstantive = [];

    recs.forEach(function (r) {
      if (stageCounts[r.stage] !== undefined) stageCounts[r.stage] += 1;
      if (r.deliveryStatus === "confirmed") confirmedDelivered.push(r);
      if (r.deliveryStatus === "unknown") unknownDelivered.push(r);
      if (r.deliveryStatus === "bounced") bouncedList.push(r);
      if (r.replyType === "substantive") substantiveAll.push(r);
      // 实质回复率严格按“确认送达 ∩ 实质回复”交集计算
      if (r.deliveryStatus === "confirmed" && r.replyType === "substantive") {
        confirmedAndSubstantive.push(r);
      }
    });

    const confirmedCount = confirmedDelivered.length;
    const intersectionCount = confirmedAndSubstantive.length;
    const substantiveRate = confirmedCount > 0 ? intersectionCount / confirmedCount : 0;

    // 统计 S7 同版可比且资格（MUST）全部通过的记录数
    const quotes = getFilteredQuotes(state, pkgFilter);
    const comparableQualifiedIds = {};
    quotes.forEach(function (q) {
      const ev = evaluateComparisonRow(state, q);
      if (ev.comparable.isSameVersion && ev.qualification.allMustPassed && ev.qualification.entityVerified) {
        comparableQualifiedIds[q.recordId] = true;
      }
    });

    return {
      total: recs.length,
      stageCounts: stageCounts,
      confirmedDelivered: confirmedDelivered,
      unknownDelivered: unknownDelivered,
      bouncedList: bouncedList,
      substantiveAll: substantiveAll,
      confirmedAndSubstantive: confirmedAndSubstantive,
      substantiveRate: substantiveRate,
      comparableQualifiedCount: Object.keys(comparableQualifiedIds).length
    };
  }

  /* ---------------------- 2. 按“采购包 × 企业”复合去重 ---------------------- */
  function normalizeCompanyKey(nameZh, nameEn, url) {
    // 优先提取主域名（非通用后缀）或规范化企业名称
    let domainPart = "";
    if (url) {
      try {
        const match = String(url).trim().match(/^https?:\/\/([^\/\s]+)/i);
        if (match && match[1]) {
          domainPart = match[1].toLowerCase().replace(/^www\./, "").split(".")[0];
        }
      } catch (e) {
        domainPart = "";
      }
    }
    const raw = (nameEn || nameZh || domainPart || "")
      .toLowerCase()
      .replace(/（演示）|\(demo\)|ltd\.?|inc\.?|co\.?|corp\.?|科技有限公司|有限公司|科技|演示/gi, "")
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "")
      .trim();
    return raw || domainPart || "unknown-entity";
  }

  function isValidLawfulUrl(url) {
    return /^https?:\/\/[a-z0-9.-]+\.[a-z]{2,}(?:\/[^\s]*)?$/i.test(String(url || "").trim());
  }

  function extractDomain(url) {
    const m = String(url || "").trim().match(/^https?:\/\/([^\/\s]+)/i);
    return m ? m[1].toLowerCase() : "";
  }

  function importSourcingRows(state, rows) {
    const report = {
      added: [],
      blockedSamePkg: [],
      crossPackageAllowed: [],
      invalidRows: []
    };

    rows.forEach(function (row, idx) {
      const pkgId = String(row.pkgId || "").trim().toUpperCase();
      const companyZh = String(row.companyZh || "").trim();
      const companyEn = String(row.companyEn || "").trim() || companyZh;
      const sourceUrl = String(row.sourceUrl || "").trim();
      const pkg = getPackage(state, pkgId);

      if (!pkg || (!companyZh && !companyEn) || !isValidLawfulUrl(sourceUrl)) {
        report.invalidRows.push({
          rowIndex: idx + 1,
          raw: row,
          reason: {
            zh: "采购包无效、企业名为空或 URL 格式不合法（仅接受 http/https 公开网址）",
            en: "Invalid package, empty company name, or malformed http/https URL"
          }
        });
        return;
      }

      const normKey = normalizeCompanyKey(companyZh, companyEn, sourceUrl);
      const domain = extractDomain(sourceUrl);

      // 关键去重规则：按 采购包 × 企业（规范化键或主域名）判重
      const samePkgHit = state.records.find(function (r) {
        if (r.pkgId !== pkgId) return false;
        const rKey = normalizeCompanyKey(r.companyName.zh, r.companyName.en, r.sourceUrl);
        return rKey === normKey || (domain && r.domain && r.domain.toLowerCase() === domain);
      });

      if (samePkgHit) {
        report.blockedSamePkg.push({
          rowIndex: idx + 1,
          pkgId: pkgId,
          companyName: companyZh || companyEn,
          existingId: samePkgHit.id,
          reason: {
            zh: "命中同包复合主键（" + pkgId + " × " + normKey + "），已拦截重复入池",
            en: "Matched existing composite key (" + pkgId + " × " + normKey + "), blocked"
          }
        });
        return;
      }

      // 检查是否为跨包合法复用
      const otherPkgHit = state.records.find(function (r) {
        if (r.pkgId === pkgId) return false;
        const rKey = normalizeCompanyKey(r.companyName.zh, r.companyName.en, r.sourceUrl);
        return rKey === normKey || (domain && r.domain && r.domain.toLowerCase() === domain);
      });

      const newId = "REC-" + pkg.code + "-" + String(state.records.length + 1).padStart(2, "0");
      const newRecord = {
        id: newId,
        pkgId: pkgId,
        companyKey: normKey,
        companyName: { zh: companyZh || companyEn, en: companyEn || companyZh },
        domain: domain,
        sourceUrl: sourceUrl,
        region: { zh: row.region || "新加坡", en: row.region || "Singapore" },
        contactName: {
          zh: row.contactName || "待核实联系人",
          en: row.contactName || "Contact TBD"
        },
        contactEmail: row.contactEmail || ("demo@" + domain),
        stage: "S0",
        deliveryStatus: "not_sent",
        replyType: "none",
        experimentArm: ["EXP-A", "EXP-B", "EXP-C"].indexOf(row.experimentArm) >= 0 ? row.experimentArm : "EXP-B",
        rfqVersionSent: "",
        lastSentDate: "",
        dnc: false,
        dncReason: "",
        entityVerified: Boolean(otherPkgHit),
        complexDeviation: false,
        crossPackage: Boolean(otherPkgHit),
        notes: {
          zh: otherPkgHit
            ? "跨包合法复用导入（已在 " + otherPkgHit.pkgId + " 建档），进入 " + pkgId + " S0 候选。"
            : "通过合法公开 URL/CSV 手工去重导入 S0 候选池。",
          en: otherPkgHit
            ? "Cross-package reuse allowed (existing in " + otherPkgHit.pkgId + "), added to " + pkgId + " S0."
            : "Added via lawful URL/CSV manual dedup import to S0."
        }
      };

      if (otherPkgHit) {
        otherPkgHit.crossPackage = true;
        report.crossPackageAllowed.push({
          rowIndex: idx + 1,
          newId: newId,
          pkgId: pkgId,
          otherPkgId: otherPkgHit.pkgId,
          companyName: companyZh || companyEn
        });
      }

      state.records.unshift(newRecord);
      report.added.push(newRecord);
    });

    state.lastDedupReport = report;
    addAuditLog(
      state,
      "dedup",
      "info",
      "寻源去重完成：新增 " + report.added.length + " 条，同包拦截 " + report.blockedSamePkg.length + " 条，跨包放行 " + report.crossPackageAllowed.length + " 条",
      "Dedup completed: added " + report.added.length + ", blocked " + report.blockedSamePkg.length + ", cross-pkg " + report.crossPackageAllowed.length
    );
    return report;
  }

  function parseCsvText(csvText) {
    const lines = String(csvText || "")
      .split(/\r?\n/)
      .map(function (l) { return l.trim(); })
      .filter(Boolean);
    if (lines.length === 0) return [];

    const hasHeader = /package_id|company/i.test(lines[0]);
    const dataLines = hasHeader ? lines.slice(1) : lines;
    return dataLines.map(function (line) {
      const cols = line.split(",").map(function (c) { return c.trim(); });
      return {
        pkgId: cols[0] || "",
        companyZh: cols[1] || "",
        companyEn: cols[2] || "",
        sourceUrl: cols[3] || "",
        contactName: cols[4] || "",
        contactEmail: cols[5] || "",
        region: cols[6] || "",
        experimentArm: cols[7] || "EXP-B"
      };
    });
  }

  /* ---------------------- 3. 禁承诺检测与六策略模拟草稿 ---------------------- */
  function checkForbiddenCommitments(text) {
    const hits = [];
    const str = String(text || "");
    FORBIDDEN_PATTERNS.forEach(function (item) {
      item.re.lastIndex = 0;
      if (item.re.test(str)) {
        hits.push(item.label);
      }
    });
    return hits;
  }

  function hasComplexDeviation(state, record) {
    if (!record) return false;
    if (record.complexDeviation) return true;
    const pkg = getPackage(state, record.pkgId);
    const quote = state.quotes.find(function (q) { return q.recordId === record.id; });
    if (!quote) return false;
    if (quote.complexDeviation) return true;
    // 任一 MUST 失败或超预算 8% 以上视为复杂偏离
    const mustVals = Object.values(quote.mustResults || {});
    if (mustVals.indexOf("fail") >= 0) return true;
    if (pkg && quote.sgdAmount > pkg.budgetSgd * 1.08) return true;
    return false;
  }

  // 统一审批权限与移动端禁批门禁检查
  function evaluateApprovalGate(state, record, isMobileViewport) {
    const reasons = [];
    if (!record) {
      reasons.push({ code: "no_record", zh: "未选择有效记录", en: "No record selected" });
      return { allowed: false, reasons: reasons };
    }
    if (record.dnc) {
      reasons.push({ code: "dnc", zh: "该企业已止联（DNC），禁止审批与外联", en: "Supplier is DNC; approval locked" });
    }
    const missingPerm = state.simRole !== "manager";
    const complexDev = hasComplexDeviation(state, record);

    if (missingPerm) {
      reasons.push({
        code: "no_perm",
        zh: isMobileViewport
          ? "移动端缺审批权限禁批（当前模拟角色：采购专员）"
          : "缺审批权限（当前模拟角色：采购专员，仅演示非真实权限）",
        en: isMobileViewport
          ? "Mobile approval blocked: missing permission (Role: Buyer)"
          : "Missing approval permission (Sim Role: Buyer)"
      });
    }
    if (isMobileViewport && complexDev) {
      reasons.push({
        code: "mobile_complex",
        zh: "移动端禁批：存在复杂偏离（MUST 未过、超预算或条款例外），须切回桌面端复核",
        en: "Mobile approval blocked: complex deviation (MUST fail / overrun / exception); review on desktop"
      });
    }
    return {
      allowed: reasons.length === 0,
      missingPerm: missingPerm,
      complexDev: complexDev,
      isMobileViewport: Boolean(isMobileViewport),
      reasons: reasons
    };
  }

  function getOrCreateDraft(state, recordId, strategyKey) {
    let draft = state.drafts.find(function (d) {
      return d.recordId === recordId && d.strategy === strategyKey;
    });
    if (draft) return draft;

    const record = getRecord(state, recordId);
    if (!record) return null;
    const pkg = getPackage(state, record.pkgId);
    const quote = state.quotes.find(function (q) { return q.recordId === recordId; });
    const pkgEvidence = state.kbItems
      .filter(function (k) { return k.pkgId === record.pkgId || k.pkgId === "ALL"; })
      .slice(0, 3)
      .map(function (k) { return k.id; });

    const gapsTextZh = quote && quote.missingItems.length
      ? quote.missingItems.filter(function (m) { return !m.resolved; }).map(function (m) { return "- " + m.text.zh; }).join("\n")
      : "- 请补充最新受控版本分项报价与 MUST 证明文件";
    const gapsTextEn = quote && quote.missingItems.length
      ? quote.missingItems.filter(function (m) { return !m.resolved; }).map(function (m) { return "- " + m.text.en; }).join("\n")
      : "- Please attach itemized pricing & MUST compliance proofs for latest revision";

    const evRefs = pkgEvidence.map(function (id) { return "[" + id + "]"; }).join(" ");
    const templates = {
      find_contact: {
        subjectZh: "[模拟草稿] 寻源对接人确认：" + pkg.name.zh + " " + pkg.currentVersion + " — " + record.companyName.zh,
        subjectEn: "[SIMULATED DRAFT] Contact Verification: " + pkg.name.en + " " + pkg.currentVersion + " — " + record.companyName.en,
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.companyName.zh + " 团队：\n我方正在推进「" + pkg.fullName.zh + "（" + pkg.currentVersion + "）」合法寻源（引用证据 " + evRefs + "）。请问贵司负责工业报价与技术澄清的对接人姓名及联系邮箱？\n声明：本联络仅用于核实报价对接窗口，不构成任何商业或授标承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nHello " + record.companyName.en + " Team,\nWe are conducting lawful sourcing for " + pkg.fullName.en + " (" + pkg.currentVersion + ") (refs " + evRefs + "). Could you direct us to your quoting & engineering contact?\nNote: Contact verification only; no commercial or award commitment is implied."
      },
      first_invite: {
        subjectZh: "[模拟草稿] RFQ 首邀：" + pkg.name.zh + "（受控版 " + pkg.currentVersion + "）— " + record.companyName.zh,
        subjectEn: "[SIMULATED DRAFT] First RFQ Invite: " + pkg.name.en + " (" + pkg.currentVersion + ") — " + record.companyName.en,
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.contactName.zh + "：\n现诚邀贵司参与「" + pkg.fullName.zh + "」受控版本 " + pkg.currentVersion + " 询价（引用证据 " + evRefs + "），截止日期 " + pkg.deadline + "。请重点核对 MUST 硬性条款并反馈参与意向。\n声明：本邀请仅用于同版公平比价，不作任何中标或订单量承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear " + record.contactName.en + ",\nWe invite you to quote on " + pkg.fullName.en + " controlled " + pkg.currentVersion + " (refs " + evRefs + "), due " + pkg.deadline + ". Please confirm MUST criteria compliance and intent to bid.\nNote: Fair comparison inquiry only; no award or volume commitment is made."
      },
      complete_info: {
        subjectZh: "[模拟草稿] 报价缺项补齐请求：" + pkg.name.zh + " " + pkg.currentVersion + " — " + record.companyName.zh,
        subjectEn: "[SIMULATED DRAFT] Missing Info Completion: " + pkg.name.en + " " + pkg.currentVersion + " — " + record.companyName.en,
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.contactName.zh + "：\n为确保贵司报价可进入 " + pkg.currentVersion + " 同版评审（引用证据 " + evRefs + "），请协助补齐以下缺项：\n" + gapsTextZh + "\n声明：本邮件仅用于资料补齐，不代表入围或授标承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear " + record.contactName.en + ",\nTo align your submission to " + pkg.currentVersion + " (refs " + evRefs + "), please complete the missing items:\n" + gapsTextEn + "\nNote: Documentation completion only; no award or selection commitment."
      },
      chase_quote: {
        subjectZh: "[模拟草稿] 按节拍催报：" + pkg.name.zh + " " + pkg.currentVersion + "（截止 " + pkg.deadline + "）",
        subjectEn: "[SIMULATED DRAFT] Scheduled Quote Chase: " + pkg.name.en + " " + pkg.currentVersion + " (Due " + pkg.deadline + ")",
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.contactName.zh + "：\n按 D+5 / D+8~10 采购节拍提醒，恳请确认贵司是否可于 " + pkg.deadline + " 前提交 " + pkg.currentVersion + " 正式报价（引用证据 " + evRefs + "）。如暂不参与请告知，我们将立即止联（DNC）。\n声明：本提醒仅用于排期同步，不含任何商业承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear " + record.contactName.en + ",\nPer our D+5/D+8-10 cadence, kindly confirm if your " + pkg.currentVersion + " formal quote will arrive before " + pkg.deadline + " (refs " + evRefs + "). Let us know if you decline so we can set DNC.\nNote: Schedule check only; no commercial commitment."
      },
      clarify: {
        subjectZh: "[模拟草稿] 技术与商务偏离澄清：" + pkg.name.zh + " " + pkg.currentVersion + " — " + record.companyName.zh,
        subjectEn: "[SIMULATED DRAFT] Tech & Commercial Clarification: " + pkg.name.en + " " + pkg.currentVersion + " — " + record.companyName.en,
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.contactName.zh + "：\n就贵司在 " + pkg.name.zh + " " + pkg.currentVersion + " 中的技术及商务条款（引用证据 " + evRefs + "），请书面澄清 MUST 达标路径与交付偏离项，以便进入 S7 资格独立评审。\n声明：澄清沟通过程不构成任何授标或采购承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear " + record.contactName.en + ",\nRegarding your submission on " + pkg.name.en + " " + pkg.currentVersion + " (refs " + evRefs + "), please clarify MUST compliance path and commercial deviations for S7 review.\nNote: Clarification only; no award or order commitment."
      },
      referral: {
        subjectZh: "[模拟草稿] 内部对口转介请求：" + pkg.name.zh + " " + pkg.currentVersion + " — " + record.companyName.zh,
        subjectEn: "[SIMULATED DRAFT] Internal Routing / Referral Request: " + pkg.name.en + " " + pkg.currentVersion,
        bodyZh:
          "[模拟草稿 · 禁止外发 · 仅演示]\n您好 " + record.contactName.zh + "：\n如「" + pkg.fullName.zh + "（" + pkg.currentVersion + "）」超出贵部门覆盖范围（引用证据 " + evRefs + "），能否协助转介贵司对口事业部或推荐合资格同行？若不便参与我们将立即停止打扰。\n声明：仅作合规寻源咨询，不涉及任何商业承诺。",
        bodyEn:
          "[SIMULATED DRAFT · NO OUTBOUND SEND · DEMO ONLY]\nDear " + record.contactName.en + ",\nIf " + pkg.fullName.en + " (" + pkg.currentVersion + ") falls outside your BU (refs " + evRefs + "), could you route us internally or suggest a peer? Otherwise we will stop follow-ups.\nNote: Lawful sourcing inquiry only; no commitment."
      }
    };

    const tpl = templates[strategyKey] || templates.first_invite;
    draft = {
      id: "DRF-" + String(state.drafts.length + 1).padStart(2, "0"),
      recordId: recordId,
      pkgId: record.pkgId,
      strategy: strategyKey,
      status: "draft",
      approvedRfqVersion: "",
      rfqVersionSnapshot: pkg.currentVersion,
      approvedBy: "",
      approvedAt: "",
      invalidationReason: "",
      evidenceIds: pkgEvidence,
      subject: { zh: tpl.subjectZh, en: tpl.subjectEn },
      body: { zh: tpl.bodyZh, en: tpl.bodyEn }
    };
    state.drafts.unshift(draft);
    return draft;
  }

  function updateDraftBody(state, draftId, newText) {
    const draft = state.drafts.find(function (d) { return d.id === draftId; });
    if (!draft) return null;
    const lang = state.lang === "en" ? "en" : "zh";
    draft.body[lang] = newText;

    // 审批后修改草稿正文也会触发“审批后改版失效”
    if (draft.status === "approved") {
      draft.status = "invalidated";
      draft.invalidationReason = {
        zh: "草稿正文在模拟审批后被修改，原审批已自动失效，须重新审批。",
        en: "Draft text was edited after approval; prior approval auto-invalidated."
      };
      addAuditLog(
        state,
        "invalidation",
        "warn",
        "改版失效：" + draft.id + " 正文在审批后被修改，审批已失效",
        "Invalidated: " + draft.id + " edited after approval"
      );
    }
    return draft;
  }

  function approveDraft(state, draftId, isMobileViewport) {
    const draft = state.drafts.find(function (d) { return d.id === draftId; });
    if (!draft) return { ok: false, reason: "Draft not found" };
    const record = getRecord(state, draft.recordId);
    const pkg = getPackage(state, draft.pkgId);
    const gate = evaluateApprovalGate(state, record, isMobileViewport);

    if (!gate.allowed) {
      addAuditLog(
        state,
        isMobileViewport ? "mobile_block" : "perm_block",
        "danger",
        "审批拦截（" + draft.id + "）：" + gate.reasons.map(function (r) { return r.zh; }).join("；"),
        "Approval Blocked (" + draft.id + "): " + gate.reasons.map(function (r) { return r.en; }).join("; ")
      );
      return { ok: false, gate: gate };
    }

    const lang = state.lang === "en" ? "en" : "zh";
    const hits = checkForbiddenCommitments(draft.body[lang] + " " + draft.subject[lang]);
    if (hits.length > 0) {
      addAuditLog(
        state,
        "commitment_block",
        "danger",
        "禁承诺拦截（" + draft.id + "）：检出禁止词 [" + hits.join(", ") + "]",
        "Commitment Blocked (" + draft.id + "): detected [" + hits.join(", ") + "]"
      );
      return { ok: false, forbiddenHits: hits };
    }

    draft.status = "approved";
    draft.approvedRfqVersion = pkg.currentVersion;
    draft.rfqVersionSnapshot = pkg.currentVersion;
    draft.approvedBy = state.lang === "en" ? "Procurement Mgr (Sim)" : "采购经理（模拟）";
    draft.approvedAt = state.demoToday + " (Sim)";
    draft.invalidationReason = "";

    addAuditLog(
      state,
      "approval",
      "info",
      "模拟审批通过：" + draft.id + "（绑定受控版本 " + pkg.currentVersion + "）",
      "Sim Approved: " + draft.id + " (bound to " + pkg.currentVersion + ")"
    );
    return { ok: true, draft: draft };
  }

  // 登记“外部真实发送”（强调本系统不外发，仅在人工外部发送后登记为 S2）
  function logExternalSend(state, draftId, deliveryChoice) {
    const draft = state.drafts.find(function (d) { return d.id === draftId; });
    if (!draft) return { ok: false };
    const record = getRecord(state, draft.recordId);
    const pkg = getPackage(state, draft.pkgId);
    if (!record || record.dnc) return { ok: false };

    draft.status = "sent_logged";
    const curIdx = STAGE_ORDER.indexOf(record.stage);
    if (curIdx < 2) record.stage = "S2";
    record.rfqVersionSent = pkg.currentVersion;
    record.lastSentDate = state.demoToday;
    record.deliveryStatus = deliveryChoice || "unknown"; // 默认保守记为送达未知，直到确认回执

    // 自动补充 D+2 跟进提醒
    state.reminders.unshift({
      id: "REM-" + String(state.reminders.length + 1).padStart(2, "0"),
      recordId: record.id,
      pkgId: record.pkgId,
      cadence: "D+2",
      dueDate: "2026-12-26",
      status: "upcoming",
      strategy: record.deliveryStatus === "unknown" ? "find_contact" : "chase_quote",
      note: {
        zh: "外部发送登记后自动生成 D+2 核实提醒（" + pkg.currentVersion + "）",
        en: "Auto D+2 check created after external send log (" + pkg.currentVersion + ")"
      }
    });

    addAuditLog(
      state,
      "sent_log",
      "info",
      "登记外部已发送(S2)：" + record.companyName.zh + " · 版本 " + pkg.currentVersion + " · 送达=" + record.deliveryStatus,
      "Logged External Send (S2): " + record.companyName.en + " · " + pkg.currentVersion + " · delivery=" + record.deliveryStatus
    );
    return { ok: true };
  }

  /* ---------------------- 4. RFQ 升版与审批后改版失效联动 ---------------------- */
  function publishRfqRevision(state, pkgId, noteZh, noteEn) {
    const pkg = getPackage(state, pkgId);
    if (!pkg) return null;
    const oldVersion = pkg.currentVersion;
    const num = parseInt(oldVersion.replace(/[^0-9]/g, ""), 10) || 1;
    const newVersion = "Rev." + (num + 1);

    pkg.currentVersion = newVersion;
    pkg.revisionHistory.unshift({
      version: newVersion,
      date: state.demoToday,
      note: {
        zh: noteZh || "更新技术规格与 MUST 验收条款（模拟改版）",
        en: noteEn || "Updated technical spec & MUST acceptance clauses (Sim Rev)"
      }
    });

    // 联动 1：所有绑定旧版的已审批草稿自动失效
    let invalidatedCount = 0;
    state.drafts.forEach(function (d) {
      if (d.pkgId === pkgId && d.status === "approved" && d.approvedRfqVersion !== newVersion) {
        d.status = "invalidated";
        d.invalidationReason = {
          zh: "RFQ 已由 " + oldVersion + " 升版至 " + newVersion + "，原审批自动失效，请更新草稿后重审。",
          en: "RFQ revised from " + oldVersion + " to " + newVersion + "; prior approval auto-invalidated."
        };
        invalidatedCount += 1;
      }
    });

    // 联动 2：统计受影响的旧版报价数量
    let laggedQuotes = 0;
    state.quotes.forEach(function (q) {
      if (q.pkgId === pkgId && q.rfqVersion !== newVersion) {
        q.recommended = false; // 改版后自动撤回旧版推荐标志
        laggedQuotes += 1;
      }
    });

    addAuditLog(
      state,
      "rfq_revision",
      "warn",
      "RFQ 改版生效：" + pkg.name.zh + " " + oldVersion + " → " + newVersion + "；自动失效旧草稿 " + invalidatedCount + " 份，滞后报价 " + laggedQuotes + " 份",
      "RFQ Revised: " + pkg.name.en + " " + oldVersion + " → " + newVersion + "; invalidated " + invalidatedCount + " drafts, " + laggedQuotes + " quotes lagged"
    );

    return {
      pkg: pkg,
      oldVersion: oldVersion,
      newVersion: newVersion,
      invalidatedCount: invalidatedCount,
      laggedQuotes: laggedQuotes
    };
  }

  /* ---------------------- 5. 报价文本本地规则抽取与缺项识别 ---------------------- */
  function extractQuoteFromText(state, rawText, fallbackPkgId, fallbackRecordId) {
    const text = String(rawText || "");
    // 识别记录 ID 与采购包
    const recMatch = text.match(/REC-[A-Z]{3}-\d{2}/i);
    let recordId = recMatch ? recMatch[0].toUpperCase() : fallbackRecordId;
    let record = getRecord(state, recordId);

    const pkgMatch = text.match(/PKG-(?:HAR|CAR|VIS)/i);
    const pkgId = (record && record.pkgId) || (pkgMatch ? pkgMatch[0].toUpperCase() : fallbackPkgId || "PKG-VIS");
    const pkg = getPackage(state, pkgId);

    if (!record) {
      record = state.records.find(function (r) { return r.pkgId === pkgId; }) || state.records[0];
      recordId = record.id;
    }

    // 识别报价类型
    const isBudgetary = /预算|budgetary|rough|rom/i.test(text);
    const quoteType = isBudgetary ? "budgetary" : "formal";

    // 识别 RFQ 版本
    const revMatch = text.match(/Rev\.?\s*(\d+)/i);
    const rfqVersion = revMatch ? ("Rev." + revMatch[1]) : pkg.currentVersion;

    // 识别币种与金额
    const amtMatch = text.match(/(SGD|USD|EUR|CNY|RMB)\s*[:：]?\s*([0-9][0-9,]*(?:\.\d+)?)/i);
    let currency = "SGD";
    let originalAmount = pkg.budgetSgd;
    if (amtMatch) {
      currency = amtMatch[1].toUpperCase() === "RMB" ? "CNY" : amtMatch[1].toUpperCase();
      originalAmount = parseFloat(amtMatch[2].replace(/,/g, "")) || pkg.budgetSgd;
    }
    const rate = state.fxToSgd[currency] || 1.0;
    const sgdAmount = Math.round(originalAmount * rate);

    // 识别交期与质保
    const leadMatch = text.match(/(\d+)\s*(?:周|weeks?|wks?)/i);
    const leadTimeWeeks = leadMatch ? parseInt(leadMatch[1], 10) : 10;
    const warMatch = text.match(/(\d+)\s*(?:个月|months?|mos?)/i);
    const warrantyMonths = warMatch ? parseInt(warMatch[1], 10) : 12;

    // 缺项规则识别
    const missingItems = [];
    if (rfqVersion !== pkg.currentVersion) {
      missingItems.push({
        id: "GAP-" + Date.now() + "-1",
        text: {
          zh: "报价版本（" + rfqVersion + "）落后于当前受控版本（" + pkg.currentVersion + "）",
          en: "Quote version (" + rfqVersion + ") lags controlled revision (" + pkg.currentVersion + ")"
        },
        resolved: false
      });
    }
    if (/付款.*(?:待|未|缺|tbd)|missing.*payment/i.test(text) || !/付款|payment|30%|预付/i.test(text)) {
      missingItems.push({
        id: "GAP-" + Date.now() + "-2",
        text: { zh: "缺少明确付款里程碑条款", en: "Missing explicit payment milestone terms" },
        resolved: false
      });
    }
    if (/备件.*(?:待补|缺|未)|spares.*(?:tbd|missing)/i.test(text)) {
      missingItems.push({
        id: "GAP-" + Date.now() + "-3",
        text: { zh: "缺少 24h 备件响应清单与备件分项单价", en: "Missing 24h spares SLA list & itemized pricing" },
        resolved: false
      });
    }
    if (isBudgetary) {
      missingItems.push({
        id: "GAP-" + Date.now() + "-4",
        text: { zh: "当前仅为预算报价，需补交盖章正式报价单", en: "Budgetary only; formal signed quote required" },
        resolved: false
      });
    }

    // MUST 条款本地关键词判定
    const mustResults = {};
    let anyMustFail = false;
    pkg.mustCriteria.forEach(function (m, idx) {
      if (/不满足|未达标|云端回连|fail|cannot meet/i.test(text) && idx === 1) {
        mustResults[m.id] = "fail";
        anyMustFail = true;
      } else if (/待补|待确认|tbd/i.test(text) && idx === 2) {
        mustResults[m.id] = "pending";
      } else {
        mustResults[m.id] = "pass";
      }
    });

    const overBudget = sgdAmount > pkg.budgetSgd * 1.08;
    const complexDev = anyMustFail || overBudget;

    const newQuote = {
      id: "QT-" + pkg.code + "-" + String(state.quotes.length + 1).padStart(2, "0"),
      recordId: record.id,
      pkgId: pkg.id,
      quoteType: quoteType,
      rfqVersion: rfqVersion,
      currency: currency,
      originalAmount: originalAmount,
      sgdAmount: sgdAmount,
      leadTimeWeeks: leadTimeWeeks,
      warrantyMonths: warrantyMonths,
      paymentTerms: {
        zh: /付款.*(?:待|未)/i.test(text) ? "待确认（缺项）" : "按标准 30/40/30（抽取）",
        en: /payment.*(?:tbd|missing)|付款.*(?:待|未)/i.test(text) ? "TBD (Missing)" : "Standard 30/40/30 (Extracted)"
      },
      mustResults: mustResults,
      missingItems: missingItems,
      deviations: {
        zh: complexDev ? "超预算或 MUST 偏离（抽取标记）" : (missingItems.length ? "存在 " + missingItems.length + " 项待补缺项" : "无重大偏离"),
        en: complexDev ? "Budget overrun or MUST deviation" : (missingItems.length ? missingItems.length + " gap(s) to complete" : "Clean terms")
      },
      complexDeviation: complexDev,
      recommended: false,
      submittedDate: state.demoToday
    };

    // 替换同记录旧报价或新增，并推进供应商阶段至 S6 / S7
    const existingIdx = state.quotes.findIndex(function (q) { return q.recordId === record.id; });
    if (existingIdx >= 0) {
      state.quotes[existingIdx] = newQuote;
    } else {
      state.quotes.unshift(newQuote);
    }

    record.stage = (rfqVersion === pkg.currentVersion && quoteType === "formal" && missingItems.length === 0) ? "S7" : "S6";
    record.deliveryStatus = "confirmed";
    record.replyType = "substantive";
    record.rfqVersionSent = rfqVersion;
    if (complexDev) record.complexDeviation = true;

    addAuditLog(
      state,
      "quote_extract",
      "info",
      "报价本地抽取完成：" + newQuote.id + "（" + currency + " " + originalAmount.toLocaleString() + " ≈ SGD " + sgdAmount.toLocaleString() + "，缺项 " + missingItems.length + "）",
      "Quote extracted locally: " + newQuote.id + " (" + currency + " " + originalAmount.toLocaleString() + " ≈ SGD " + sgdAmount.toLocaleString() + ", " + missingItems.length + " gaps)"
    );
    return newQuote;
  }

  /* ---------------------- 6. S7 同版可比与资格分列 & MUST 禁推荐 ---------------------- */
  function evaluateComparisonRow(state, quote) {
    const pkg = getPackage(state, quote.pkgId);
    const record = getRecord(state, quote.recordId);
    const isSameVersion = Boolean(pkg && quote.rfqVersion === pkg.currentVersion);
    const isFormal = quote.quoteType === "formal";
    const unresolvedGaps = (quote.missingItems || []).filter(function (m) { return !m.resolved; }).length;
    const budgetDeltaRatio = pkg && pkg.budgetSgd > 0 ? (quote.sgdAmount - pkg.budgetSgd) / pkg.budgetSgd : 0;

    const mustStatuses = pkg.mustCriteria.map(function (m) {
      return {
        id: m.id,
        label: m.label,
        status: (quote.mustResults && quote.mustResults[m.id]) || "pending"
      };
    });
    const failedMusts = mustStatuses.filter(function (m) { return m.status === "fail"; });
    const pendingMusts = mustStatuses.filter(function (m) { return m.status === "pending"; });
    const allMustPassed = failedMusts.length === 0 && pendingMusts.length === 0;
    const entityVerified = Boolean(record && record.entityVerified);
    const isDnc = Boolean(record && record.dnc);
    const complexDev = hasComplexDeviation(state, record) || Boolean(quote.complexDeviation);

    const blockReasons = [];
    if (failedMusts.length > 0) {
      blockReasons.push({
        code: "must_fail",
        zh: "MUST 硬性条款未通过（" + failedMusts.map(function (m) { return m.id; }).join(", ") + "），严禁推荐",
        en: "MUST criteria failed (" + failedMusts.map(function (m) { return m.id; }).join(", ") + ") — recommendation blocked"
      });
    }
    if (pendingMusts.length > 0) {
      blockReasons.push({
        code: "must_pending",
        zh: "尚有 MUST 条款待核实（" + pendingMusts.length + "项），暂不可推荐",
        en: pendingMusts.length + " MUST criteria still pending verification"
      });
    }
    if (!isSameVersion) {
      blockReasons.push({
        code: "version_lag",
        zh: "非当前受控版本（" + quote.rfqVersion + " ≠ " + pkg.currentVersion + "），不具同版可比性",
        en: "Version lag (" + quote.rfqVersion + " ≠ " + pkg.currentVersion + "); not same-rev comparable"
      });
    }
    if (!isFormal) {
      blockReasons.push({
        code: "budgetary_only",
        zh: "仅为预算报价，须补齐正式报价后方可推荐",
        en: "Budgetary quote only; formal quote required"
      });
    }
    if (!entityVerified) {
      blockReasons.push({
        code: "unverified",
        zh: "企业主体资质尚未完成核验",
        en: "Supplier entity qualification unverified"
      });
    }
    if (isDnc) {
      blockReasons.push({
        code: "dnc",
        zh: "供应商已止联（DNC）",
        en: "Supplier marked DNC"
      });
    }

    return {
      pkg: pkg,
      record: record,
      quote: quote,
      comparable: {
        isSameVersion: isSameVersion,
        isFormal: isFormal,
        sgdAmount: quote.sgdAmount,
        budgetDeltaRatio: budgetDeltaRatio,
        leadTimeWeeks: quote.leadTimeWeeks,
        unresolvedGaps: unresolvedGaps,
        complexDev: complexDev
      },
      qualification: {
        entityVerified: entityVerified,
        mustStatuses: mustStatuses,
        failedMusts: failedMusts,
        pendingMusts: pendingMusts,
        allMustPassed: allMustPassed
      },
      canRecommend: blockReasons.length === 0,
      blockReasons: blockReasons
    };
  }

  /* ---------------------- 7. 止联（DNC）与跟进联动 ---------------------- */
  function setDncStatus(state, recordId, dncFlag, reason) {
    const record = getRecord(state, recordId);
    if (!record) return;
    record.dnc = Boolean(dncFlag);
    record.dncReason = dncFlag ? (reason || "手工标记止联（DNC）") : "";

    state.reminders.forEach(function (rem) {
      if (rem.recordId !== recordId) return;
      if (dncFlag && rem.status !== "done") {
        rem.status = "cancelled_dnc";
      } else if (!dncFlag && rem.status === "cancelled_dnc") {
        rem.status = "upcoming";
      }
    });

    if (dncFlag) {
      // 取消推荐标志
      state.quotes.forEach(function (q) {
        if (q.recordId === recordId) q.recommended = false;
      });
    }

    addAuditLog(
      state,
      "dnc",
      dncFlag ? "warn" : "info",
      (dncFlag ? "已设止联 DNC：" : "已解除止联（演示）：") + record.companyName.zh,
      (dncFlag ? "DNC Enabled: " : "DNC Lifted (Demo): ") + record.companyName.en
    );
  }

  /* ---------------------- 8. 三组实验与 SGD 成本分析引擎 ---------------------- */
  function computeAnalytics(state, pkgFilter) {
    const recs = getFilteredRecords(state, pkgFilter);
    const quotes = getFilteredQuotes(state, pkgFilter);

    const arms = state.experiments.map(function (exp) {
      const armRecs = recs.filter(function (r) { return r.experimentArm === exp.id; });
      const confirmed = armRecs.filter(function (r) { return r.deliveryStatus === "confirmed"; });
      const unknown = armRecs.filter(function (r) { return r.deliveryStatus === "unknown"; });
      const interSubstantive = confirmed.filter(function (r) { return r.replyType === "substantive"; });
      const quotedIds = {};
      quotes.forEach(function (q) { quotedIds[q.recordId] = q; });
      const quotedCount = armRecs.filter(function (r) { return Boolean(quotedIds[r.id]); }).length;

      // 计算该组同包报价对预算的平均偏差
      const deltas = [];
      armRecs.forEach(function (r) {
        const q = quotedIds[r.id];
        if (!q) return;
        const pkg = getPackage(state, q.pkgId);
        if (pkg && pkg.budgetSgd > 0) {
          deltas.push((q.sgdAmount - pkg.budgetSgd) / pkg.budgetSgd);
        }
      });
      const avgBudgetDelta = deltas.length
        ? deltas.reduce(function (a, b) { return a + b; }, 0) / deltas.length
        : null;

      return {
        id: exp.id,
        name: exp.name,
        desc: exp.desc,
        sampleCount: armRecs.length,
        confirmedCount: confirmed.length,
        unknownCount: unknown.length,
        intersectionSubstantive: interSubstantive.length,
        substantiveRate: confirmed.length > 0 ? interSubstantive.length / confirmed.length : 0,
        quotedCount: quotedCount,
        quoteRate: confirmed.length > 0 ? quotedCount / confirmed.length : 0,
        avgBudgetDelta: avgBudgetDelta
      };
    });

    // 三采购包 SGD 成本包络分析
    const sgdPackages = state.packages
      .filter(function (p) { return !pkgFilter || pkgFilter === "ALL" || p.id === pkgFilter; })
      .map(function (p) {
        const pkgQuotes = state.quotes.filter(function (q) { return q.pkgId === p.id; });
        const qualifiedQuotes = pkgQuotes.filter(function (q) {
          const ev = evaluateComparisonRow(state, q);
          return ev.comparable.isSameVersion && ev.qualification.allMustPassed;
        });
        const allAmounts = pkgQuotes.map(function (q) { return q.sgdAmount; });
        const qualAmounts = qualifiedQuotes.map(function (q) { return q.sgdAmount; });
        const minAll = allAmounts.length ? Math.min.apply(null, allAmounts) : null;
        const maxAll = allAmounts.length ? Math.max.apply(null, allAmounts) : null;
        const minQual = qualAmounts.length ? Math.min.apply(null, qualAmounts) : null;
        const savingSgd = minQual != null ? p.budgetSgd - minQual : null;

        return {
          pkgId: p.id,
          name: p.name,
          version: p.currentVersion,
          budgetSgd: p.budgetSgd,
          quoteCount: pkgQuotes.length,
          qualifiedCount: qualifiedQuotes.length,
          minAll: minAll,
          maxAll: maxAll,
          minQual: minQual,
          savingSgd: savingSgd
        };
      });

    // 合规门禁计数统计
    const compliance = {
      mustBlocks: state.quotes.filter(function (q) {
        return evaluateComparisonRow(state, q).qualification.failedMusts.length > 0;
      }).length,
      invalidatedDrafts: state.drafts.filter(function (d) { return d.status === "invalidated"; }).length,
      dncCount: recs.filter(function (r) { return r.dnc; }).length,
      unknownDeliveryCount: recs.filter(function (r) { return r.deliveryStatus === "unknown"; }).length,
      auditBlocks: state.auditLogs.filter(function (a) {
        return a.type === "mobile_block" || a.type === "perm_block" || a.type === "commitment_block" || a.type === "must_block";
      }).length
    };

    return {
      arms: arms,
      sgdPackages: sgdPackages,
      compliance: compliance
    };
  }

  /* ---------------------- 9. 手机端待办清单聚合 ---------------------- */
  function buildMobileTodos(state, isMobileViewport) {
    const todos = [];
    const recs = getFilteredRecords(state, state.pkgFilter);
    const recMap = {};
    recs.forEach(function (r) { recMap[r.id] = r; });

    // 1. 待审 / 失效模拟草稿（带移动端禁批实时检测）
    state.drafts.forEach(function (d) {
      if (!recMap[d.recordId]) return;
      if (d.status !== "draft" && d.status !== "invalidated") return;
      const rec = recMap[d.recordId];
      const gate = evaluateApprovalGate(state, rec, isMobileViewport);
      todos.push({
        id: "TODO-DRF-" + d.id,
        kind: "draft_approval",
        priority: gate.allowed ? "urgent" : "blocked",
        recordId: rec.id,
        pkgId: rec.pkgId,
        draftId: d.id,
        gate: gate,
        title: {
          zh: (d.status === "invalidated" ? "[改版重审] " : "[模拟待审] ") + rec.companyName.zh + " · " + d.strategy,
          en: (d.status === "invalidated" ? "[Re-Approve] " : "[Pending Sim] ") + rec.companyName.en + " · " + d.strategy
        },
        detail: d.subject
      });
    });

    // 2. 送达未知独列核实
    recs.filter(function (r) { return r.deliveryStatus === "unknown" && !r.dnc; }).forEach(function (r) {
      todos.push({
        id: "TODO-UNK-" + r.id,
        kind: "unknown_delivery",
        priority: "urgent",
        recordId: r.id,
        pkgId: r.pkgId,
        title: {
          zh: "[送达未知核实] " + r.companyName.zh,
          en: "[Verify Delivery Unknown] " + r.companyName.en
        },
        detail: {
          zh: "已登记外部发送但无回执，不计入确认送达交集，建议 D+2 核实。",
          en: "Sent logged without receipt; excluded from intersection rate until verified."
        }
      });
    });

    // 3. 逾期与今日到期跟进提醒（D+2 / D+5 / D+8~10）
    state.reminders.forEach(function (rem) {
      if (!recMap[rem.recordId]) return;
      if (rem.status !== "overdue" && rem.status !== "today") return;
      const rec = recMap[rem.recordId];
      todos.push({
        id: "TODO-REM-" + rem.id,
        kind: "reminder",
        priority: rem.status === "overdue" ? "urgent" : "normal",
        recordId: rec.id,
        pkgId: rec.pkgId,
        reminderId: rem.id,
        cadence: rem.cadence,
        title: {
          zh: "[" + rem.cadence + " " + (rem.status === "overdue" ? "逾期" : "今日") + "] " + rec.companyName.zh,
          en: "[" + rem.cadence + " " + (rem.status === "overdue" ? "Overdue" : "Today") + "] " + rec.companyName.en
        },
        detail: rem.note
      });
    });

    // 4. 报价缺项待补齐
    state.quotes.forEach(function (q) {
      if (!recMap[q.recordId]) return;
      const openGaps = (q.missingItems || []).filter(function (m) { return !m.resolved; });
      if (openGaps.length === 0) return;
      const rec = recMap[q.recordId];
      todos.push({
        id: "TODO-GAP-" + q.id,
        kind: "quote_gap",
        priority: "normal",
        recordId: rec.id,
        pkgId: rec.pkgId,
        quoteId: q.id,
        title: {
          zh: "[报价缺项 " + openGaps.length + "项] " + rec.companyName.zh,
          en: "[" + openGaps.length + " Quote Gap(s)] " + rec.companyName.en
        },
        detail: openGaps[0].text
      });
    });

    return todos;
  }

  global.VendorEngine = {
    STAGE_ORDER: STAGE_ORDER,
    getPackage: getPackage,
    getRecord: getRecord,
    getFilteredRecords: getFilteredRecords,
    getFilteredQuotes: getFilteredQuotes,
    addAuditLog: addAuditLog,
    computeFunnelMetrics: computeFunnelMetrics,
    normalizeCompanyKey: normalizeCompanyKey,
    isValidLawfulUrl: isValidLawfulUrl,
    importSourcingRows: importSourcingRows,
    parseCsvText: parseCsvText,
    checkForbiddenCommitments: checkForbiddenCommitments,
    hasComplexDeviation: hasComplexDeviation,
    evaluateApprovalGate: evaluateApprovalGate,
    getOrCreateDraft: getOrCreateDraft,
    updateDraftBody: updateDraftBody,
    approveDraft: approveDraft,
    logExternalSend: logExternalSend,
    publishRfqRevision: publishRfqRevision,
    extractQuoteFromText: extractQuoteFromText,
    evaluateComparisonRow: evaluateComparisonRow,
    setDncStatus: setDncStatus,
    computeAnalytics: computeAnalytics,
    buildMobileTodos: buildMobileTodos
  };
})(window);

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

  /* ---------------------- 10. 智能 RFQ 生成与精准投放引擎（Phase 1 纯本地） ---------------------- */
  const RFQ_MUST_PRESETS = [
    { id: "CERT_CE_UL", zh: "具备 CE / UL 或等效安规认证并可提供证书副本", en: "Valid CE / UL or equivalent safety certificate with copy" },
    { id: "ISO_9001", zh: "具备 ISO 9001 质量管理体系认证及出厂检验报告", en: "ISO 9001 QMS certified with outgoing QC report" },
    { id: "EN_DOCS_FAT", zh: "提供英文技术图纸、操作手册并支持远程/现场 FAT 验收", en: "English technical docs/manuals & remote/on-site FAT" },
    { id: "SG_DELIVERY", zh: "支持 DDP / CIF 新加坡交付及完整清关单证", en: "Supports DDP / CIF Singapore delivery with customs docs" },
    { id: "WARRANTY_12M", zh: "不少于 12 个月整机质保及关键易损件清单", en: "Minimum 12-month warranty with critical spares list" },
    { id: "OEM_DIRECT", zh: "原厂直供或授权系统集成商（须明确制造基地与产能）", en: "Direct OEM factory or authorized integrator (state plant)" }
  ];

  function buildDefaultRfqSpec(state, pkgId) {
    const pkg = pkgId && pkgId !== "CUSTOM" ? getPackage(state, pkgId) : null;
    if (pkg) {
      let defaultSpecs = "";
      let defaultPain = "";
      let defaultQty = "1 套 / 1 set";
      let defaultLead = 8;
      if (pkg.id === "PKG-HAR") {
        defaultSpecs = "线缆规格：26 条定制工业控制与传感器线束/套（含耐弯折/屏蔽层）\n工艺与检测：IPC/WHMA-A-620 Class 2，100% 导通与耐压测试\n认证要求：UL758 / RoHS 2.0 / 阻燃 VW-1\n交付包装：独立防静电标签分装，附出厂测试报告";
        defaultPain = "需要打样快、一致性高、支持小批量多品种的直供线束工厂，避免贸易商转手导致交期失控。";
        defaultQty = "100 套/月（26 条线缆/套）";
        defaultLead = 4;
      } else if (pkg.id === "PKG-CAR") {
        defaultSpecs = "设备功能：自动装盒机 + 在线条码/二维码扫码校验 + 不良品自动剔除\n目标产能：30–60 盒/分钟，支持多尺寸快速换型\n电气与气源：230V/50Hz（新加坡标准），PLC 品牌需注明\n安全防护：全封闭透明防护门 + 急停安全联锁";
        defaultPain = "需同时满足紧凑占地、英文 HMI 界面、新加坡本地可维护性以及清晰的分项报价（主机/模具/运费/调试）。";
        defaultQty = "1 套产线设备（含 2 套换型治具）";
        defaultLead = 8;
      } else if (pkg.id === "PKG-VIS") {
        defaultSpecs = "检测对象：精密工业件外观缺陷与尺寸在线视觉检测\n精度与节拍：重复精度 ≤ ±0.02mm，检测节拍 ≤ 1.5s/件\n光学与软件：需列明相机分辨率、镜头、光源方案及英文操作界面\n验收标准：出厂前完成 500 件样品误判率/漏检率 FAT 验证";
        defaultPain = "需原厂视觉集成商提供完整 BOM 明细与算法可维护方案，避免黑盒报价与后期二次开发隐性收费。";
        defaultQty = "1 套视觉检测工作站（含光学治具与软件授权）";
        defaultLead = 6;
      } else {
        defaultSpecs = "核心用途与技术参数：\n电气与安全标准（新加坡 230V/50Hz）：\n验收与 FAT 测试标准：";
        defaultPain = "需筛选具备出口经验的原厂直供供应商，确保报价分项透明、交期可控。";
        defaultQty = "1 套 / 1 set";
        defaultLead = 6;
      }
      const pkgMusts = (pkg.mustCriteria || []).map(function (m) { return m.id + ": " + m.label.zh; }).join("\n");
      return {
        pkgId: pkg.id,
        titleZh: pkg.fullName.zh,
        titleEn: pkg.fullName.en,
        deliveryLocation: "Singapore (新加坡工厂)",
        currency: "SGD",
        budgetAmount: String(pkg.budgetSgd || 30000),
        quantity: defaultQty,
        leadTimeWeeks: String(defaultLead),
        deadline: pkg.deadline || "2027-01-15",
        incoterms: "DDP Singapore",
        paymentTerms: "30% Deposit / 60% Pre-FAT / 10% Acceptance",
        warranty: "12 个月 / 12 months",
        scopeSpecs: defaultSpecs,
        painPoints: defaultPain,
        mustPresets: ["CERT_CE_UL", "EN_DOCS_FAT", "SG_DELIVERY", "OEM_DIRECT"],
        customMustText: pkgMusts,
        outputLang: "bilingual",
        channels: ["email", "wechat", "whatsapp"],
        vendorPreference: "factory_only",
        responseBoost3Min: true
      };
    }

    return {
      pkgId: "CUSTOM",
      titleZh: "新建工业设备/物料采购询价包",
      titleEn: "New Industrial Equipment / Material RFQ Package",
      deliveryLocation: "Singapore (新加坡)",
      currency: "SGD",
      budgetAmount: "25000",
      quantity: "1 套 / 1 set",
      leadTimeWeeks: "6",
      deadline: "2027-01-20",
      incoterms: "DDP Singapore",
      paymentTerms: "30% Deposit / 60% Before Shipment / 10% Acceptance",
      warranty: "12 个月 / 12 months",
      scopeSpecs: "核心用途与性能指标：\n尺寸/电气标准（230V 50Hz）：\n验收与测试标准：",
      painPoints: "希望筛选具备出口经验的原厂直供供应商，确保报价分项透明、交期可控。",
      mustPresets: ["CERT_CE_UL", "EN_DOCS_FAT", "SG_DELIVERY", "OEM_DIRECT"],
      customMustText: "",
      outputLang: "bilingual",
      channels: ["email", "wechat", "whatsapp"],
      vendorPreference: "factory_only",
      responseBoost3Min: true
    };
  }

  function getEffectiveMustList(spec) {
    const list = [];
    const presetMap = {};
    RFQ_MUST_PRESETS.forEach(function (p) { presetMap[p.id] = p; });
    (spec.mustPresets || []).forEach(function (id, idx) {
      if (presetMap[id]) {
        list.push({
          code: "M" + (idx + 1),
          zh: presetMap[id].zh,
          en: presetMap[id].en
        });
      }
    });
    const extraLines = String(spec.customMustText || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    extraLines.forEach(function (line) {
      list.push({
        code: "M" + (list.length + 1),
        zh: line,
        en: line
      });
    });
    return list;
  }

  function scoreRfqSpec(spec) {
    let score = 0;
    const checks = [];
    const titleOk = String(spec.titleZh || "").trim().length >= 4 || String(spec.titleEn || "").trim().length >= 4;
    if (titleOk) score += 15;
    checks.push({ ok: titleOk, weight: 15, zh: "明确采购标的与名称", en: "Clear RFQ item/package title" });

    const specsLen = String(spec.scopeSpecs || "").trim().length;
    const specsOk = specsLen >= 30;
    if (specsOk) score += 25;
    else if (specsLen >= 10) score += 12;
    checks.push({ ok: specsOk, weight: 25, zh: "核心技术规格与验收指标 ≥ 30 字", en: "Technical specs & acceptance criteria (>=30 chars)" });

    const qtyLeadOk = String(spec.quantity || "").trim().length > 0 && Number(spec.leadTimeWeeks) > 0;
    if (qtyLeadOk) score += 15;
    checks.push({ ok: qtyLeadOk, weight: 15, zh: "已明确数量与期望交期（周）", en: "Quantity & target lead time specified" });

    const commOk = String(spec.incoterms || "").trim().length > 0 && String(spec.deadline || "").trim().length > 0 && String(spec.paymentTerms || "").trim().length > 0;
    if (commOk) score += 15;
    checks.push({ ok: commOk, weight: 15, zh: "贸易条款、付款与截止日期齐全", en: "Incoterms, payment terms & deadline set" });

    const musts = getEffectiveMustList(spec);
    const mustOk = musts.length >= 2;
    if (mustOk) score += 15;
    else if (musts.length === 1) score += 8;
    checks.push({ ok: mustOk, weight: 15, zh: "至少设置 2 条 MUST 硬性门槛（防无效报价）", en: "At least 2 MUST gate criteria defined" });

    const boostOk = !!spec.responseBoost3Min;
    if (boostOk) score += 15;
    checks.push({ ok: boostOk, weight: 15, zh: "启用「3 分钟快速首回清单」提升实质回复率", en: "3-Minute Quick First-Reply checklist enabled" });

    const combinedText = [spec.titleZh, spec.titleEn, spec.scopeSpecs, spec.painPoints, spec.customMustText, spec.paymentTerms].join(" ");
    const forbiddenHits = checkForbiddenCommitments(combinedText);
    if (forbiddenHits.length > 0) {
      score = Math.max(0, score - 25);
    }

    return {
      score: Math.min(100, score),
      level: forbiddenHits.length > 0 ? "danger" : (score >= 85 ? "success" : (score >= 60 ? "warning" : "danger")),
      checks: checks,
      forbiddenHits: forbiddenHits,
      mustCount: musts.length
    };
  }

  function generateDirectRfqMarkdown(state, spec) {
    const pkg = spec.pkgId && spec.pkgId !== "CUSTOM" ? getPackage(state, spec.pkgId) : null;
    const rev = pkg ? pkg.currentVersion : "Rev.1";
    const rfqCode = (pkg ? pkg.id : "PKG-CUSTOM") + "-" + rev.replace(/\./g, "") + "-" + (state.demoToday || "2026-12-25");
    const musts = getEffectiveMustList(spec);
    const specLines = String(spec.scopeSpecs || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    const lang = spec.outputLang || "bilingual";
    const budgetStr = spec.budgetAmount ? (spec.currency + " " + Number(spec.budgetAmount).toLocaleString() + " (Reference Band / 参考预算口径)") : "Open / 开放竞价";
    const lines = [];

    if (lang === "zh") {
      lines.push("# 正式询价单（RFQ）｜" + (spec.titleZh || spec.titleEn));
      lines.push("");
      lines.push("> **询价编号**：`" + rfqCode + "` ｜ **交付地**：" + spec.deliveryLocation + " ｜ **贸易条款**：" + spec.incoterms + " ｜ **截止日期**：" + spec.deadline);
      lines.push("");
      lines.push("## 1. 项目需求与采购范围");
      lines.push("- **采购数量 / 规模**：" + spec.quantity);
      lines.push("- **期望交期**：" + spec.leadTimeWeeks + " 周内交付");
      lines.push("- **参考币种与预算口径**：" + budgetStr);
      if (spec.painPoints) lines.push("- **核心关注点 / 场景痛点**：" + spec.painPoints);
      lines.push("");
      lines.push("## 2. 核心技术规格与验收要求");
      specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
      lines.push("");
      lines.push("## 3. MUST 硬性准入门槛（不满足不进入同版比价）");
      lines.push("| 编号 | 硬性要求 | 供应商确认（满足/偏离说明） |");
      lines.push("| :--- | :--- | :--- |");
      musts.forEach(function (m) { lines.push("| " + m.code + " | " + m.zh + " | [ ] 满足 / [ ] 偏离：____ |"); });
      lines.push("");
      lines.push("## 4. 商务条款与统一报价回填表");
      lines.push("- **付款条件**：" + spec.paymentTerms);
      lines.push("- **质保要求**：" + spec.warranty);
      lines.push("- **报价要求**：请明确标注为**正式报价（Formal）**或**估算报价（Budgetary）**，并分项列明主机/物料价、备件/治具、新加坡运输清关费及税费。");
      lines.push("");
      lines.push("| 报价项 | 币种 | 单价 | 总价 | 交期（周） | 偏离或备注 |");
      lines.push("| :--- | :--- | ---: | ---: | ---: | :--- |");
      lines.push("| 1. 主设备 / 核心物料 | " + spec.currency + " | | | | |");
      lines.push("| 2. 备件 / 治具 / 培训 | " + spec.currency + " | | | | |");
      lines.push("| 3. 运输与清关（" + spec.incoterms + "） | " + spec.currency + " | | | | |");
      if (spec.responseBoost3Min) {
        lines.push("");
        lines.push("## 5. 3 分钟快速首回确认（请先回复以下 3 项，无需等完整方案）");
        lines.push("1. **是否可承接**：[ ] 原厂可做  [ ] 集成商可做  [ ] 暂不匹配（我们将立即停止打扰）");
        lines.push("2. **粗略价格区间与最快交期**：约 ________（" + spec.currency + "），交期约 ____ 周");
        lines.push("3. **是否需要补充图纸/样品信息**：________（预计完整正式报价提交日期：____）");
      }
      lines.push("");
      lines.push("---");
      lines.push("*合规声明：本询价单仅用于同版本公平技术与商务比价，不构成任何授标、采购数量或价格锁定承诺。*");
      return lines.join("\n");
    }

    if (lang === "en") {
      lines.push("# Request for Quotation (RFQ) | " + (spec.titleEn || spec.titleZh));
      lines.push("");
      lines.push("> **RFQ Ref**: `" + rfqCode + "` | **Delivery**: " + spec.deliveryLocation + " | **Incoterms**: " + spec.incoterms + " | **Due**: " + spec.deadline);
      lines.push("");
      lines.push("## 1. Scope & Delivery Summary");
      lines.push("- **Estimated Quantity**: " + spec.quantity);
      lines.push("- **Target Lead Time**: " + spec.leadTimeWeeks + " weeks");
      lines.push("- **Currency / Reference Band**: " + budgetStr);
      if (spec.painPoints) lines.push("- **Key Priorities**: " + spec.painPoints);
      lines.push("");
      lines.push("## 2. Key Technical Specifications");
      specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
      lines.push("");
      lines.push("## 3. Mandatory Gate Criteria (MUST — Required for Comparison)");
      lines.push("| ID | Mandatory Requirement | Compliance (Pass / Deviation) |");
      lines.push("| :--- | :--- | :--- |");
      musts.forEach(function (m) { lines.push("| " + m.code + " | " + m.en + " | [ ] Pass / [ ] Deviation: ____ |"); });
      lines.push("");
      lines.push("## 4. Commercial Terms & Standardized Quote Breakdown");
      lines.push("- **Payment Terms**: " + spec.paymentTerms);
      lines.push("- **Warranty**: " + spec.warranty);
      lines.push("- **Quote Classification**: Please clearly indicate **Formal Quote** vs **Budgetary Estimate**, itemized by base unit, spares/tooling, and freight/customs.");
      lines.push("");
      lines.push("| Line Item | Currency | Unit Price | Total | Lead Time (wks) | Deviations / Notes |");
      lines.push("| :--- | :--- | ---: | ---: | ---: | :--- |");
      lines.push("| 1. Main Equipment / Materials | " + spec.currency + " | | | | |");
      lines.push("| 2. Spares / Tooling / FAT | " + spec.currency + " | | | | |");
      lines.push("| 3. Freight & Customs (" + spec.incoterms + ") | " + spec.currency + " | | | | |");
      if (spec.responseBoost3Min) {
        lines.push("");
        lines.push("## 5. 3-Minute Quick First-Reply (Reply First Before Full Proposal)");
        lines.push("1. **Fit & Capability**: [ ] Direct OEM Factory  [ ] Integrator  [ ] Out of Scope (we will stop follow-ups)");
        lines.push("2. **Ballpark Price & Fastest Lead Time**: ~________ (" + spec.currency + "), ~____ weeks");
        lines.push("3. **Clarifications Needed & Formal Quote ETA**: ________ (ETA: ____)");
      }
      lines.push("");
      lines.push("---");
      lines.push("*Compliance Notice: This RFQ is issued solely for fair same-revision technical and commercial evaluation and implies no award, order volume, or price-lock commitment.*");
      return lines.join("\n");
    }

    // Bilingual (中英双语，最适合新加坡/中国跨境工业品寻源)
    lines.push("# 受控询价单 / Request for Quotation (RFQ)");
    lines.push("## " + (spec.titleZh || "") + " / " + (spec.titleEn || ""));
    lines.push("");
    lines.push("> **RFQ Ref**: `" + rfqCode + "` ｜ **交付地 Delivery**: " + spec.deliveryLocation + " ｜ **条款 Incoterms**: " + spec.incoterms + " ｜ **截止 Due**: " + spec.deadline);
    lines.push("");
    lines.push("### 1. 采购概要 / Procurement Summary");
    lines.push("- **数量 Quantity**：" + spec.quantity);
    lines.push("- **期望交期 Target Lead Time**：" + spec.leadTimeWeeks + " 周 / weeks");
    lines.push("- **币种与参考口径 Currency / Band**：" + budgetStr);
    lines.push("- **付款与质保 Commercial**：" + spec.paymentTerms + " ｜ 质保 Warranty: " + spec.warranty);
    if (spec.painPoints) lines.push("- **项目背景与重点 Context**：" + spec.painPoints);
    lines.push("");
    lines.push("### 2. 核心技术规格 / Technical Specifications");
    specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
    lines.push("");
    lines.push("### 3. MUST 硬性准入门槛 / Mandatory Gate Criteria");
    lines.push("| ID | 硬性要求 / Requirement | 供应商确认 / Compliance |");
    lines.push("| :--- | :--- | :--- |");
    musts.forEach(function (m) {
      const label = m.zh === m.en ? m.zh : (m.zh + " / " + m.en);
      lines.push("| " + m.code + " | " + label + " | [ ] 满足 Pass / [ ] 偏离 Dev: ____ |");
    });
    lines.push("");
    lines.push("### 4. 统一报价回填表 / Standardized Quote Breakdown");
    lines.push("请标明 **正式报价 (Formal)** 或 **预算报价 (Budgetary)**，并按以下分项报价以便同版横向对比：");
    lines.push("");
    lines.push("| 分项 Item | 币种 Cur | 总价 Total | 交期 Wks | 品牌/偏离 Notes |");
    lines.push("| :--- | :--- | ---: | ---: | :--- |");
    lines.push("| 1. 主设备/核心物料 Base Unit | " + spec.currency + " | | | |");
    lines.push("| 2. 治具/备件/FAT Tooling & FAT | " + spec.currency + " | | | |");
    lines.push("| 3. 运保与清关 Freight (" + spec.incoterms + ") | " + spec.currency + " | | | |");
    if (spec.responseBoost3Min) {
      lines.push("");
      lines.push("### 5. 3 分钟快速首回确认 / 3-Minute Quick First-Reply (Boosts Response Rate)");
      lines.push("为节省贵司时间，收到后请先回复以下 3 行，再提交完整正式报价：");
      lines.push("1. **匹配度 Fit**：[ ] 原厂直供 OEM  [ ] 系统集成商 Integrator  [ ] 不匹配 Out of Scope（告知后立即止联）");
      lines.push("2. **区间与交期 Ballpark**：约 ________ (" + spec.currency + ")，最快 ____ 周");
      lines.push("3. **缺项提问与报价日期 ETA**：需补充 ________，正式报价预计 ____ 提交");
    }
    lines.push("");
    lines.push("---");
    lines.push("*合规声明 Compliance Notice：本询价单仅用于同版本公平技术与商务比价，不构成任何授标、采购量或价格锁定承诺。This RFQ is for fair same-revision evaluation only and makes no award or volume commitment.*");
    return lines.join("\n");
  }

  function generateTargetingPlan(state, spec) {
    const pkg = spec.pkgId && spec.pkgId !== "CUSTOM" ? getPackage(state, spec.pkgId) : null;
    const titleWords = (spec.titleZh + " " + spec.titleEn + " " + spec.scopeSpecs).toLowerCase();
    const keywordsZh = [];
    const keywordsEn = [];
    if (spec.pkgId === "PKG-HAR" || titleWords.indexOf("线") >= 0 || titleWords.indexOf("cable") >= 0 || titleWords.indexOf("harness") >= 0) {
      keywordsZh.push("工业定制线束 源头工厂", "UL758 屏蔽控制线缆 OEM", "传感器线束 打样 深圳/苏州/新加坡");
      keywordsEn.push("\"custom industrial cable harness\" manufacturer UL758", "\"wire harness OEM\" ISO9001 Singapore export", "\"shielded sensor cable assembly\" factory");
    } else if (spec.pkgId === "PKG-CAR" || titleWords.indexOf("装盒") >= 0 || titleWords.indexOf("carton") >= 0 || titleWords.indexOf("扫码") >= 0) {
      keywordsZh.push("自动装盒机 扫码剔除 生产厂家", "立式/卧式装盒机 CE 出口新加坡", "包装产线 视觉读码集成 原厂");
      keywordsEn.push("\"automatic cartoning machine\" barcode verification OEM", "\"cartoner machine\" CE export Singapore factory", "\"cartoning packaging line\" reject system manufacturer");
    } else if (spec.pkgId === "PKG-VIS" || titleWords.indexOf("视觉") >= 0 || titleWords.indexOf("vision") >= 0 || titleWords.indexOf("aoi") >= 0) {
      keywordsZh.push("工业机器视觉外观检测 源头集成商", "光学缺陷检测工作站 非标自动化 原厂", "在线 AOI 视觉尺寸检测 英文界面");
      keywordsEn.push("\"machine vision inspection system\" OEM Singapore", "\"optical defect inspection workstation\" manufacturer", "\"automated visual inspection\" integrator FAT");
    } else {
      keywordsZh.push((spec.titleZh || "工业设备") + " 源头工厂 OEM", (spec.titleZh || "工业设备") + " CE 认证 出口新加坡");
      keywordsEn.push("\"" + (spec.titleEn || "industrial equipment") + "\" OEM manufacturer", "\"" + (spec.titleEn || "industrial equipment") + "\" CE export Singapore");
    }

    const exclusions = [
      "排除仅售标准现货、无法提供原厂车间视频/ISO 证书与 FAT 验收的纯贸易商",
      "排除无法提供英文技术资料或拒绝 DDP/CIF 新加坡出口单证的本地内销厂",
      "排除拒绝分项报价（一口价黑盒）或回避 MUST 硬性条款核对的供应商"
    ];

    const emailHook =
      "Subject / 主题：RFQ (" + (pkg ? pkg.currentVersion : "Rev.1") + ") – " + (spec.titleEn || spec.titleZh) + " | " + spec.incoterms + " (3-Min Quick Check)\n\n" +
      "您好 / Hello [Contact Name],\n" +
      "我方正在为新加坡项目寻源「" + (spec.titleZh || spec.titleEn) + "」（数量：" + spec.quantity + "，目标交期 " + spec.leadTimeWeeks + " 周，条款 " + spec.incoterms + "）。\n" +
      "鉴于贵司在该领域的原厂制造经验，诚邀先用 3 分钟回复以下 3 项，确认匹配后再发完整图纸：\n" +
      "1) 贵司是否为原厂直供且可承接？\n" +
      "2) 大致预算区间（" + spec.currency + "）与最快交期？\n" +
      "3) 提交正式报价前需要我方补充哪项参数？\n" +
      "（如暂不匹配请回复“不参与”，我方将立即停止打扰。本询价仅用于公平比价，不含授标或订单量承诺。）";

    const wechatHook =
      "您好，我是新加坡项目采购，目前在找「" + (spec.titleZh || spec.titleEn) + "」原厂（" + spec.quantity + "，" + spec.incoterms + "，期望 " + spec.leadTimeWeeks + " 周交期）。\n" +
      "方便先确认 3 件事吗？① 贵司工厂能做吗 ② 大概区间和最快交期 ③ 报价前需要我们提供什么资料？\n" +
      "合适的话我马上把完整 RFQ 发您邮箱，感谢！（不匹配告诉我一声即可，不打扰）";

    // 实时扫描现有 83 家实查供应商库，找出最匹配的投放候选（自动剔除已止联 DNC）
    const tokens = (spec.titleZh + " " + spec.titleEn + " " + spec.scopeSpecs)
      .toLowerCase()
      .split(/[\s,，。；;、:/()（）\-\n]+/)
      .filter(function (w) { return w.length >= 2; })
      .slice(0, 24);

    const matchedVendors = state.records
      .filter(function (r) { return !r.dnc; })
      .map(function (r) {
        let matchScore = 0;
        const reasons = [];
        if (pkg && r.pkgId === pkg.id) {
          matchScore += 50;
          reasons.push("同采购包实查命中");
        }
        const hay = [
          r.companyName && r.companyName.zh, r.companyName && r.companyName.en,
          r.scope, r.rawStatus, r.notes && r.notes.zh, r.region && r.region.zh
        ].filter(Boolean).join(" ").toLowerCase();
        let kwHits = 0;
        tokens.forEach(function (tk) {
          if (hay.indexOf(tk) >= 0) kwHits += 1;
        });
        if (kwHits > 0) {
          matchScore += Math.min(25, kwHits * 6);
          reasons.push("关键词匹配 " + kwHits + " 项");
        }
        if (typeof r.score === "number" && r.score > 0) {
          matchScore += Math.round(r.score * 0.25);
          reasons.push("实查评分 " + r.score + "分");
        } else if (String(r.score || "").toUpperCase().indexOf("A") === 0) {
          matchScore += 22;
          reasons.push("实查评级 " + r.score);
        }
        if (r.deliveryStatus === "confirmed") {
          matchScore += 10;
          reasons.push("渠道已确认可达");
        }
        if (r.replyType === "substantive") {
          matchScore += 8;
          reasons.push("历史有实质回复");
        }
        return { record: r, matchScore: matchScore, reasons: reasons };
      })
      .filter(function (item) { return item.matchScore >= 30; })
      .sort(function (a, b) { return b.matchScore - a.matchScore; })
      .slice(0, 8);

    return {
      vendorPreferenceLabel: spec.vendorPreference === "factory_only"
        ? "仅原厂制造工厂（严格剔除纯贸易商）"
        : "原厂工厂 + 授权系统集成商",
      keywordsZh: keywordsZh,
      keywordsEn: keywordsEn,
      exclusions: exclusions,
      cadence: [
        "D+0：邮件发送标准 RFQ + 微信/WhatsApp 发送 3 行短消息触达（双通道触达率提升 2x）",
        "D+2：核实「送达未知」名单，确认负责人邮箱/微信号，更新至确认送达基数",
        "D+5：针对已读未回或报价缺项供应商，触发「补齐 / 催报」六策略草稿",
        "D+8~10：截止前 48h 最终催报；明确婉拒者立即标记 DNC 止联"
      ],
      emailHook: emailHook,
      wechatHook: wechatHook,
      matchedVendors: matchedVendors
    };
  }

  function generateChatGptPrompt(state, spec) {
    const pkg = spec.pkgId && spec.pkgId !== "CUSTOM" ? getPackage(state, spec.pkgId) : null;
    const musts = getEffectiveMustList(spec);
    const inputPayload = {
      package_id: spec.pkgId || "CUSTOM",
      rfq_revision: pkg ? pkg.currentVersion : "Rev.1",
      title_zh: spec.titleZh,
      title_en: spec.titleEn,
      delivery_location: spec.deliveryLocation,
      incoterms: spec.incoterms,
      currency: spec.currency,
      reference_budget: spec.budgetAmount || "Open",
      quantity: spec.quantity,
      target_lead_time_weeks: Number(spec.leadTimeWeeks) || 6,
      quote_deadline: spec.deadline,
      payment_terms: spec.paymentTerms,
      warranty: spec.warranty,
      vendor_preference: spec.vendorPreference,
      target_channels: spec.channels || ["email", "wechat"],
      output_language: spec.outputLang || "bilingual",
      include_3min_quick_reply: !!spec.responseBoost3Min,
      technical_specs: String(spec.scopeSpecs || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean),
      pain_points_context: spec.painPoints || "",
      must_gate_criteria: musts.map(function (m) { return m.code + ": " + m.zh; })
    };

    return [
      "[ROLE]",
      "You are a Senior Industrial Procurement & Global Strategic Sourcing Specialist serving a Singapore-based hardware/automation buyer. Your goal is to write an unambiguous, factory-ready RFQ and precision outreach kit that maximizes substantive supplier reply rate and enforces apples-to-apples quote comparability.",
      "",
      "[OBJECTIVE]",
      "1. Refine the user's structured requirements below into an audit-ready RFQ (fill in any obvious missing engineering parameters as clearly marked `[BUYER TO CONFIRM]` placeholders — never invent binding tolerances silently).",
      "2. Design a precision supplier targeting pack to filter out trading houses and reach qualified direct factories/integrators.",
      "3. Maximize first-touch substantive response rate by keeping the opening concise and embedding a low-friction 3-Minute Quick First-Reply checklist.",
      "",
      "[STRUCTURED_INPUT_JSON]",
      "```json",
      JSON.stringify(inputPayload, null, 2),
      "```",
      "",
      "[COMPLIANCE_GUARDRAILS — STRICT]",
      "- NEVER include prohibited commercial commitment phrases (no 'guaranteed award', 'committed volume', 'final price locked', '保证中标', '承诺订单量', '锁定最终价格').",
      "- Explicitly require suppliers to label their quote as either `Formal Quote` or `Budgetary Estimate`, aligned to the stated RFQ revision.",
      "- Clearly separate Mandatory Gate Criteria (`MUST`) from commercial pricing so non-compliant quotes cannot be recommended.",
      "",
      "[RESPONSE_RATE_OPTIMIZATION_RULES]",
      "- Lead with scope, quantity, delivery destination (" + spec.deliveryLocation + "), and target lead time in the first 3 lines.",
      "- Provide a 3-Minute Quick First-Reply block (Fit / Ballpark Price & Lead Time / Clarifications & ETA) so busy factory engineers respond immediately.",
      "- Include a respectful opt-out / Do-Not-Contact (DNC) line to build trust and maintain clean response metrics.",
      "",
      "[REQUIRED_OUTPUT_FORMAT]",
      "Respond STRICTLY using the following 5 Markdown sections in order (language mode: `" + (spec.outputLang || "bilingual") + "`):",
      "",
      "## 1. Controlled RFQ Document",
      "(Complete RFQ ready to send, including Technical Specs table with any `[BUYER TO CONFIRM]` flags, Commercial Terms, and the 3-Minute Quick First-Reply block.)",
      "",
      "## 2. MUST Gate Verification Matrix",
      "(Markdown table with columns: `MUST ID | Requirement | Verification Evidence Required | Pass/Deviation`.)",
      "",
      "## 3. Standardized Quote Sheet Template",
      "(Itemized quote table aligned to `" + spec.currency + "` and `" + spec.incoterms + "` separating Base Unit, Tooling/Spares/FAT, Freight/Customs, Lead Time, and Payment Terms.)",
      "",
      "## 4. Precision Sourcing & Targeting Pack",
      "(Include: 5 English + 5 Chinese exact search queries for Google/Alibaba/1688/LinkedIn, 4 red flags to exclude trading houses, and D+0/D+2/D+5/D+8 channel cadence.)",
      "",
      "## 5. High-Response-Rate Outreach Scripts",
      "(Provide TWO copy-paste versions: (a) Concise B2B Email with high-open subject line, and (b) Short WeChat / WhatsApp first message under 120 words.)"
    ].join("\n");
  }

  function syncRfqToWorkbench(state, spec, rfqDocText, mode) {
    const musts = getEffectiveMustList(spec);
    if (mode === "new_pkg" || !spec.pkgId || spec.pkgId === "CUSTOM") {
      const idx = state.packages.length + 1;
      const newId = "PKG-NEW-" + idx;
      const newPkg = {
        id: newId,
        name: { zh: (spec.titleZh || "新建采购包").slice(0, 14), en: (spec.titleEn || "New Pkg " + idx).slice(0, 18) },
        fullName: { zh: spec.titleZh || ("新建采购包 " + idx), en: spec.titleEn || ("New RFQ Package " + idx) },
        currentVersion: "Rev.1",
        budgetSgd: Number(spec.budgetAmount) || 25000,
        deadline: spec.deadline || "2027-01-20",
        owner: { zh: "采购寻源组（RFQ生成器创建）", en: "Sourcing Team (RFQ Builder)" },
        mustCriteria: musts.slice(0, 4).map(function (m, i) {
          return { id: "M" + (i + 1), label: { zh: m.zh, en: m.en } };
        }),
        revisionHistory: [{
          version: "Rev.1",
          date: state.demoToday,
          note: {
            zh: "通过智能 RFQ 生成器创建首版受控询价单（" + spec.incoterms + "）",
            en: "Created Rev.1 via Smart RFQ Builder (" + spec.incoterms + ")"
          }
        }],
        latestRfqDocument: rfqDocText || ""
      };
      state.packages.push(newPkg);
      addAuditLog(
        state,
        "rfq_create",
        "info",
        "新建 RFQ 采购包：" + newPkg.id + "「" + newPkg.name.zh + "」Rev.1",
        "Created RFQ Package: " + newPkg.id + " (" + newPkg.name.en + ") Rev.1"
      );
      return { ok: true, mode: "new_pkg", pkg: newPkg, newVersion: "Rev.1", invalidatedCount: 0, laggedQuotes: 0 };
    }

    const pkg = getPackage(state, spec.pkgId);
    if (!pkg) return { ok: false };
    pkg.deadline = spec.deadline || pkg.deadline;
    if (Number(spec.budgetAmount) > 0 && spec.currency === "SGD") {
      pkg.budgetSgd = Number(spec.budgetAmount);
    }
    if (musts.length > 0) {
      pkg.mustCriteria = musts.slice(0, 5).map(function (m, i) {
        return { id: "M" + (i + 1), label: { zh: m.zh, en: m.en } };
      });
    }
    pkg.latestRfqDocument = rfqDocText || "";
    const revRes = publishRfqRevision(
      state,
      pkg.id,
      "通过智能 RFQ 生成器同步新版需求与 MUST 门槛（" + spec.incoterms + "）",
      "Synced revised RFQ & MUST gates via Smart RFQ Builder (" + spec.incoterms + ")"
    );
    return {
      ok: true,
      mode: "revise_pkg",
      pkg: pkg,
      newVersion: revRes ? revRes.newVersion : pkg.currentVersion,
      invalidatedCount: revRes ? revRes.invalidatedCount : 0,
      laggedQuotes: revRes ? revRes.laggedQuotes : 0
    };
  }

  global.VendorEngine = {
    STAGE_ORDER: STAGE_ORDER,
    RFQ_MUST_PRESETS: RFQ_MUST_PRESETS,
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
    buildMobileTodos: buildMobileTodos,
    buildDefaultRfqSpec: buildDefaultRfqSpec,
    scoreRfqSpec: scoreRfqSpec,
    generateDirectRfqMarkdown: generateDirectRfqMarkdown,
    generateTargetingPlan: generateTargetingPlan,
    generateChatGptPrompt: generateChatGptPrompt,
    syncRfqToWorkbench: syncRfqToWorkbench
  };
})(window);

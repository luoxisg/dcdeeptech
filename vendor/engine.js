/* ==========================================================================
   采购日常工作台 — 纯前端业务引擎（localStorage 自动持久化、83家数据归一化、
   简洁外联话术、智能 RFQ 生成器、报价折算与 CSV/Markdown 导出）
   ========================================================================== */
(function (global) {
  "use strict";

  const STORAGE_KEY = "vendor_workbench_state_v3";
  const STATUS_ORDER = ["new", "sent", "chatting", "quoted", "closed"];

  const RFQ_MUST_PRESETS = [
    { id: "CERT_CE_UL", zh: "具备 CE / UL 或等效安规认证并可提供证书副本", en: "Valid CE / UL or equivalent safety certificate with copy" },
    { id: "ISO_9001", zh: "具备 ISO 9001 质量管理体系认证及出厂检验报告", en: "ISO 9001 QMS certified with outgoing QC report" },
    { id: "EN_DOCS_FAT", zh: "提供英文技术图纸、操作手册并支持远程/现场 FAT 验收", en: "English technical docs/manuals & remote/on-site FAT" },
    { id: "SG_DELIVERY", zh: "支持 DDP / CIF 新加坡交付及完整清关单证", en: "Supports DDP / CIF Singapore delivery with customs docs" },
    { id: "WARRANTY_12M", zh: "不少于 12 个月整机质保及关键易损件清单", en: "Minimum 12-month warranty with critical spares list" },
    { id: "OEM_DIRECT", zh: "原厂直供或授权系统集成商（须明确制造基地与产能）", en: "Direct OEM factory or authorized integrator (state plant)" }
  ];

  /* ---------------------- 日期辅助 ---------------------- */
  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function addDaysIso(baseIso, days) {
    const base = baseIso ? new Date(baseIso + "T00:00:00") : new Date();
    if (isNaN(base.getTime())) return todayIso();
    base.setDate(base.getDate() + days);
    const y = base.getFullYear();
    const m = String(base.getMonth() + 1).padStart(2, "0");
    const day = String(base.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function diffDaysIso(targetIso, fromIso) {
    if (!targetIso) return null;
    const a = new Date(targetIso + "T00:00:00");
    const b = new Date((fromIso || todayIso()) + "T00:00:00");
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
    return Math.round((a.getTime() - b.getTime()) / 86400000);
  }

  /* ---------------------- 状态归一化与持久化 ---------------------- */
  function inferStatusFromRecord(rec) {
    if (rec.status && STATUS_ORDER.indexOf(rec.status) >= 0) return rec.status;
    if (rec.dnc) return "closed";
    const raw = String(rec.rawStatus || "");
    if (/否决|取消|淘汰|不参与|止联|拒绝|closed/i.test(raw)) return "closed";
    const st = String(rec.stage || "S0").toUpperCase();
    if (st === "S6" || st === "S7") return "quoted";
    if (st === "S3" || st === "S4" || st === "S5") return "chatting";
    if (st === "S2") return "sent";
    return "new";
  }

  function normalizeState(raw) {
    const s = raw && typeof raw === "object" ? raw : global.VendorData.createInitialState();
    if (!Array.isArray(s.packages)) s.packages = [];
    if (!Array.isArray(s.records)) s.records = [];
    if (!Array.isArray(s.quotes)) s.quotes = [];
    if (!s.fxToSgd || typeof s.fxToSgd !== "object") {
      s.fxToSgd = { SGD: 1.0, USD: 1.34, EUR: 1.46, CNY: 0.186 };
    }
    if (!s.lang) s.lang = "zh";
    if (!s.pkgFilter) s.pkgFilter = "ALL";
    const today = todayIso();

    // 将原始 reminders 映射到记录上的 nextFollowUpDate / nextFollowUpNote（仅首次迁移）
    const reminderByRec = {};
    if (Array.isArray(s.reminders)) {
      s.reminders.forEach(function (rem) {
        if (!rem || !rem.recordId || rem.status === "done" || rem.status === "cancelled_dnc") return;
        if (!reminderByRec[rem.recordId]) {
          reminderByRec[rem.recordId] = rem;
        }
      });
    }

    s.records.forEach(function (r) {
      if (!r.companyName || typeof r.companyName === "string") {
        const nm = String(r.companyName || r.id || "Unnamed");
        r.companyName = { zh: nm, en: nm };
      }
      if (!r.contactName || typeof r.contactName === "string") {
        const cn = String(r.contactName || "");
        r.contactName = { zh: cn, en: cn };
      }
      if (!r.region || typeof r.region === "string") {
        const rg = String(r.region || "");
        r.region = { zh: rg, en: rg };
      }
      if (!r.notes || typeof r.notes === "string") {
        const nt = String(r.notes || "");
        r.notes = { zh: nt, en: nt };
      }

      r.status = inferStatusFromRecord(r);
      r.dnc = r.status === "closed" ? true : Boolean(r.dnc);
      if (r.contactEmail === "—") r.contactEmail = "";

      if (!Array.isArray(r.followUps)) {
        r.followUps = [];
        const initNote = (r.notes && (r.notes.zh || r.notes.en)) || "";
        if (initNote && initNote !== "—") {
          r.followUps.push({
            id: "FU-INIT-" + r.id,
            date: s.demoToday || "2026-12-24",
            text: initNote
          });
        }
      }

      if (r.nextFollowUpDate === undefined) {
        const rem = reminderByRec[r.id];
        if (rem && !r.dnc) {
          r.nextFollowUpDate = rem.dueDate || addDaysIso(today, 1);
          r.nextFollowUpNote = (rem.note && (rem.note.zh || rem.note.en)) || "跟进报价进度";
        } else {
          r.nextFollowUpDate = "";
          r.nextFollowUpNote = "";
        }
      }
      if (!r.updatedAt) {
        r.updatedAt = r.lastSentDate || s.demoToday || "2026-12-24";
      }
    });

    s.quotes.forEach(function (q) {
      if (!q.incoterms) q.incoterms = "DDP Singapore";
      if (!q.currency) q.currency = "SGD";
      const rate = Number(s.fxToSgd[q.currency]) || 1.0;
      q.originalAmount = Number(q.originalAmount) || 0;
      q.sgdAmount = Math.round(q.originalAmount * rate);
      if (q.noteText === undefined) {
        q.noteText = (q.deviations && (q.deviations.zh || q.deviations.en)) || "";
      }
      if (!q.paymentTermsStr) {
        q.paymentTermsStr = typeof q.paymentTerms === "string"
          ? q.paymentTerms
          : ((q.paymentTerms && (q.paymentTerms.zh || q.paymentTerms.en)) || "30/60/10");
      }
      if (!q.mustResults || typeof q.mustResults !== "object") q.mustResults = {};
      if (!Array.isArray(q.missingItems)) q.missingItems = [];
    });

    // 确保有选中的记录
    if (!s.selectedRecordId || !s.records.some(function (r) { return r.id === s.selectedRecordId; })) {
      s.selectedRecordId = s.records[0] ? s.records[0].id : "";
    }

    s.schemaVersion = 3;
    return s;
  }

  function loadPersistedState() {
    try {
      const saved = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.packages) && Array.isArray(parsed.records)) {
          return normalizeState(parsed);
        }
      }
    } catch (err) {
      // 忽略本地存储异常，回退初始实查数据
    }
    return normalizeState(global.VendorData.createInitialState());
  }

  function saveState(state) {
    try {
      state.savedAt = new Date().toISOString();
      if (global.localStorage) {
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
      return true;
    } catch (err) {
      return false;
    }
  }

  function resetToInitialState(keepLang) {
    const fresh = normalizeState(global.VendorData.createInitialState());
    if (keepLang === "en" || keepLang === "zh") fresh.lang = keepLang;
    saveState(fresh);
    return fresh;
  }

  /* ---------------------- 基础查询 ---------------------- */
  function getPackage(state, pkgId) {
    return state.packages.find(function (p) { return p.id === pkgId; }) || null;
  }

  function getRecord(state, recordId) {
    return state.records.find(function (r) { return r.id === recordId; }) || null;
  }

  function getFilteredRecords(state, pkgFilter) {
    if (!pkgFilter || pkgFilter === "ALL") return state.records.slice();
    return state.records.filter(function (r) { return r.pkgId === pkgFilter; });
  }

  function getFilteredQuotes(state, pkgFilter) {
    if (!pkgFilter || pkgFilter === "ALL") return state.quotes.slice();
    return state.quotes.filter(function (q) { return q.pkgId === pkgFilter; });
  }

  function getBestQuoteForRecord(state, recordId) {
    const list = state.quotes.filter(function (q) { return q.recordId === recordId; });
    if (!list.length) return null;
    list.sort(function (a, b) { return (a.sgdAmount || 0) - (b.sgdAmount || 0); });
    return list[0];
  }

  function computeStatusCounts(records) {
    const counts = { ALL: records.length, new: 0, sent: 0, chatting: 0, quoted: 0, closed: 0 };
    records.forEach(function (r) {
      const st = STATUS_ORDER.indexOf(r.status) >= 0 ? r.status : "new";
      counts[st] += 1;
    });
    return counts;
  }

  function normalizeCompanyKey(name) {
    return String(name || "")
      .toLowerCase()
      .replace(/(股份有限公司|有限公司|科技有限公司|自动化设备|自动化|co\.?,?\s*ltd\.?|pte\.?\s*ltd\.?|inc\.?|corp\.?)/gi, "")
      .replace(/[\s\-_.,()（）/·]+/g, "")
      .trim();
  }

  function extractDomain(urlStr) {
    const s = String(urlStr || "").trim();
    if (!s) return "";
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : ("https://" + s));
      return u.hostname.replace(/^www\./i, "").toLowerCase();
    } catch (e) {
      return "";
    }
  }

  /* ---------------------- 供应商增删改与跟进记录 ---------------------- */
  function addVendor(state, payload) {
    const pkgId = payload.pkgId || (state.packages[0] && state.packages[0].id) || "PKG-CAR";
    const nameZh = String(payload.companyZh || payload.companyEn || "").trim();
    const nameEn = String(payload.companyEn || nameZh).trim();
    if (!nameZh) return { ok: false, reason: "empty_name" };

    const key = normalizeCompanyKey(nameZh);
    const samePkgDup = state.records.find(function (r) {
      return r.pkgId === pkgId && normalizeCompanyKey(r.companyName.zh) === key;
    });
    const otherPkgMatch = state.records.find(function (r) {
      return r.pkgId !== pkgId && normalizeCompanyKey(r.companyName.zh) === key;
    });

    if (samePkgDup && !payload.allowDuplicate) {
      return { ok: false, reason: "duplicate_same_pkg", existing: samePkgDup };
    }

    const pkg = getPackage(state, pkgId);
    const code = (pkg && pkg.code) ? pkg.code : "NEW";
    const id = "REC-" + code + "-" + String(state.records.length + 1).padStart(2, "0") + "-" + String(Date.now()).slice(-3);
    const today = todayIso();
    const initNote = String(payload.note || "").trim();

    const rec = {
      id: id,
      pkgId: pkgId,
      companyName: { zh: nameZh, en: nameEn },
      contactName: { zh: String(payload.contactName || "").trim(), en: String(payload.contactName || "").trim() },
      contactEmail: String(payload.contactEmail || "").trim(),
      phone: String(payload.phone || "").trim(),
      wechat: String(payload.wechat || "").trim(),
      region: { zh: String(payload.region || "").trim(), en: String(payload.region || "").trim() },
      sourceUrl: String(payload.sourceUrl || "").trim(),
      domain: extractDomain(payload.sourceUrl),
      scope: String(payload.scope || "").trim(),
      score: payload.score !== undefined && payload.score !== "" ? payload.score : "",
      status: payload.status && STATUS_ORDER.indexOf(payload.status) >= 0 ? payload.status : "new",
      dnc: payload.status === "closed",
      crossPackage: Boolean(otherPkgMatch),
      notes: { zh: initNote, en: initNote },
      followUps: initNote ? [{ id: "FU-" + Date.now(), date: today, text: initNote }] : [],
      nextFollowUpDate: String(payload.nextFollowUpDate || "").trim(),
      nextFollowUpNote: String(payload.nextFollowUpNote || "").trim(),
      updatedAt: today
    };

    if (otherPkgMatch) otherPkgMatch.crossPackage = true;
    state.records.unshift(rec);
    state.selectedRecordId = rec.id;
    saveState(state);
    return { ok: true, record: rec, crossPackage: Boolean(otherPkgMatch) };
  }

  function updateVendor(state, recordId, patch) {
    const rec = getRecord(state, recordId);
    if (!rec) return null;
    if (patch.companyZh !== undefined) {
      rec.companyName.zh = String(patch.companyZh).trim() || rec.companyName.zh;
      if (!rec.companyName.en) rec.companyName.en = rec.companyName.zh;
    }
    if (patch.companyEn !== undefined) {
      rec.companyName.en = String(patch.companyEn).trim() || rec.companyName.zh;
    }
    if (patch.contactName !== undefined) {
      const cn = String(patch.contactName).trim();
      rec.contactName = { zh: cn, en: cn };
    }
    if (patch.phone !== undefined) rec.phone = String(patch.phone).trim();
    if (patch.wechat !== undefined) rec.wechat = String(patch.wechat).trim();
    if (patch.contactEmail !== undefined) rec.contactEmail = String(patch.contactEmail).trim();
    if (patch.sourceUrl !== undefined) {
      rec.sourceUrl = String(patch.sourceUrl).trim();
      rec.domain = extractDomain(rec.sourceUrl);
    }
    if (patch.region !== undefined) {
      const rg = String(patch.region).trim();
      rec.region = { zh: rg, en: rg };
    }
    if (patch.scope !== undefined) rec.scope = String(patch.scope).trim();
    if (patch.score !== undefined) {
      const sVal = String(patch.score).trim();
      const num = Number(sVal);
      rec.score = sVal === "" ? "" : (!isNaN(num) && /^\d+(\.\d+)?$/.test(sVal) ? num : sVal);
    }
    if (patch.status !== undefined && STATUS_ORDER.indexOf(patch.status) >= 0) {
      rec.status = patch.status;
      rec.dnc = patch.status === "closed";
      if (rec.dnc) {
        rec.nextFollowUpDate = "";
        rec.nextFollowUpNote = "";
      }
    }
    if (patch.dnc !== undefined) {
      rec.dnc = Boolean(patch.dnc);
      if (rec.dnc) {
        rec.status = "closed";
        rec.nextFollowUpDate = "";
        rec.nextFollowUpNote = "";
      } else if (rec.status === "closed") {
        rec.status = "new";
      }
    }
    if (patch.nextFollowUpDate !== undefined) rec.nextFollowUpDate = String(patch.nextFollowUpDate || "").trim();
    if (patch.nextFollowUpNote !== undefined) rec.nextFollowUpNote = String(patch.nextFollowUpNote || "").trim();

    rec.updatedAt = todayIso();
    saveState(state);
    return rec;
  }

  function deleteVendor(state, recordId) {
    const idx = state.records.findIndex(function (r) { return r.id === recordId; });
    if (idx < 0) return false;
    state.records.splice(idx, 1);
    state.quotes = state.quotes.filter(function (q) { return q.recordId !== recordId; });
    if (state.selectedRecordId === recordId) {
      state.selectedRecordId = state.records[0] ? state.records[0].id : "";
    }
    saveState(state);
    return true;
  }

  function addFollowUpLog(state, recordId, text, nextDate, nextNote) {
    const rec = getRecord(state, recordId);
    if (!rec) return null;
    const cleanText = String(text || "").trim();
    const today = todayIso();
    if (cleanText) {
      if (!Array.isArray(rec.followUps)) rec.followUps = [];
      rec.followUps.unshift({
        id: "FU-" + Date.now() + "-" + Math.floor(Math.random() * 100),
        date: today,
        text: cleanText
      });
      rec.notes = { zh: cleanText, en: cleanText };
    }
    if (nextDate !== undefined) rec.nextFollowUpDate = String(nextDate || "").trim();
    if (nextNote !== undefined) rec.nextFollowUpNote = String(nextNote || "").trim();
    rec.updatedAt = today;
    saveState(state);
    return rec;
  }

  function deleteFollowUpLog(state, recordId, logId) {
    const rec = getRecord(state, recordId);
    if (!rec || !Array.isArray(rec.followUps)) return false;
    rec.followUps = rec.followUps.filter(function (f) { return f.id !== logId; });
    saveState(state);
    return true;
  }

  /* ---------------------- 今日跟进分组 ---------------------- */
  function buildFollowUpGroups(state, pkgFilter) {
    const today = todayIso();
    const recs = getFilteredRecords(state, pkgFilter).filter(function (r) {
      return !r.dnc && r.status !== "closed" && Boolean(r.nextFollowUpDate);
    });
    const overdue = [];
    const dueToday = [];
    const upcoming7 = [];
    const later = [];

    recs.forEach(function (r) {
      const diff = diffDaysIso(r.nextFollowUpDate, today);
      if (diff === null) return;
      const item = { record: r, diffDays: diff };
      if (diff < 0) overdue.push(item);
      else if (diff === 0) dueToday.push(item);
      else if (diff <= 7) upcoming7.push(item);
      else later.push(item);
    });

    const sortAsc = function (a, b) {
      return a.record.nextFollowUpDate.localeCompare(b.record.nextFollowUpDate);
    };
    overdue.sort(sortAsc);
    dueToday.sort(sortAsc);
    upcoming7.sort(sortAsc);
    later.sort(sortAsc);

    return {
      today: today,
      overdue: overdue,
      dueToday: dueToday,
      upcoming7: upcoming7,
      later: later,
      urgentCount: overdue.length + dueToday.length
    };
  }

  /* ---------------------- 4 组干净可用外联消息（无演示水印） ---------------------- */
  function buildOutreachMessage(state, recordId, tplKey) {
    const rec = getRecord(state, recordId);
    if (!rec) return { subject: "", body: "" };
    const pkg = getPackage(state, rec.pkgId) || {
      id: rec.pkgId,
      name: { zh: "采购项目", en: "Sourcing Project" },
      fullName: { zh: "新加坡项目采购询价", en: "Singapore Project RFQ" },
      deadline: addDaysIso(todayIso(), 10)
    };
    const isEn = state.lang === "en";
    const contact = (rec.contactName && (isEn ? rec.contactName.en : rec.contactName.zh)) || (isEn ? "Sales Team" : "负责人");
    const pkgTitle = isEn ? pkg.fullName.en : pkg.fullName.zh;

    if (tplKey === "wechat_3line") {
      return {
        subject: (isEn ? "Quick Inquiry: " : "采购询价：") + (isEn ? pkg.name.en : pkg.name.zh),
        body: isEn
          ? ("Hi " + contact + ", we are sourcing for " + pkgTitle + " (Singapore delivery). Could you confirm 3 quick points:\n1) Can your factory produce this directly?\n2) Rough ballpark price & fastest lead time?\n3) What specs/drawings do you need for a formal quote?\nIf out of scope, just let me know and we won't follow up. Thanks!")
          : ("您好 " + contact + "，我是新加坡项目采购，目前在寻源「" + pkgTitle + "」。方便先确认 3 个问题吗？\n1）贵司原厂能否承接？\n2）大致价格区间和最快交期？\n3）正式报价前需要我们补充哪些图纸/参数？\n合适的话我马上把完整 RFQ 发您邮箱，如暂不匹配告诉我一声即可，不打扰！")
      };
    }

    if (tplKey === "chase_quote") {
      return {
        subject: (isEn ? "Follow-up on RFQ Quote – " : "跟进报价进度 – ") + (isEn ? pkg.name.en : pkg.name.zh),
        body: isEn
          ? ("Dear " + contact + ",\n\nFollowing up on our RFQ for " + pkgTitle + " (target deadline: " + (pkg.deadline || "TBD") + ").\nCould you let us know if you need any further technical clarification, or share an estimated date for your quote (ballpark or formal)?\n\nBest regards,\nProcurement Team")
          : ("您好 " + contact + "：\n\n跟进一下此前发送的「" + pkgTitle + "」询价（目标截止：" + (pkg.deadline || "近期") + "）。\n请问目前评估是否顺利？如需我方补充任何图纸或技术参数请随时告知；若已有大概区间或预计报价日期，也麻烦回复一下，非常感谢！\n\n顺颂商祺\n项目采购组")
      };
    }

    if (tplKey === "clarify") {
      return {
        subject: (isEn ? "Quote Clarification & Missing Items – " : "报价澄清与缺项补齐 – ") + (isEn ? pkg.name.en : pkg.name.zh),
        body: isEn
          ? ("Dear " + contact + ",\n\nThank you for your quote on " + pkgTitle + ". To compare all bids fairly on the same baseline, could you please confirm/add:\n1) Itemized breakdown (unit price, tooling/spares, freight to Singapore)\n2) Payment milestones & warranty terms\n3) Lead time and key compliance certificates\n\nThank you!")
          : ("您好 " + contact + "：\n\n感谢贵司就「" + pkgTitle + "」提供的报价！为便于内部同口径横向比价，麻烦协助补充确认以下 3 项：\n1）分项报价明细（主机/单价、治具或备件、发往新加坡运保清关费）\n2）付款节点与质保期限\n3）最快交期及相关认证/测试报告说明\n\n感谢支持！")
      };
    }

    // 默认：first_invite 首轮询价
    return {
      subject: (isEn ? "RFQ Invitation: " : "采购询价邀请：") + (isEn ? pkg.name.en : pkg.name.zh) + " (Singapore Project)",
      body: isEn
        ? ("Dear " + contact + ",\n\nWe are currently sourcing suppliers for " + pkgTitle + " (delivery to Singapore, target quote deadline: " + (pkg.deadline || "TBD") + ").\n\nBefore preparing a full formal proposal, a quick 3-minute reply on the following would be greatly appreciated:\n1) Fit: Direct factory / Integrator / Out of scope\n2) Ballpark price band & estimated lead time\n3) Any clarifications needed to submit a formal quote\n\nPlease reply to this email or let us know if this falls outside your scope so we won't disturb you further.\n\nBest regards,\nProcurement Team")
        : ("您好 " + contact + "：\n\n我方正在为新加坡项目寻源「" + pkgTitle + "」（目标报价截止：" + (pkg.deadline || "近期") + "）。\n\n为节省贵司时间，收到后可先花 3 分钟回复以下 3 项，确认匹配后再推进完整报价：\n1）承接能力：原厂直供 / 系统集成商 / 暂不匹配\n2）大致预算区间与最快交期\n3）提交正式报价前需要我方补充的参数或图纸\n\n如暂不参与请回复告知，我们将不再打扰。感谢！")
    };
  }

  /* ---------------------- 禁承诺合规检查（仅作 RFQ 温和提醒） ---------------------- */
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

  function checkForbiddenCommitments(text) {
    const raw = String(text || "");
    const hits = [];
    FORBIDDEN_PATTERNS.forEach(function (p) {
      if (p.re.test(raw)) hits.push(p.label);
      p.re.lastIndex = 0;
    });
    return hits;
  }

  /* ---------------------- 采购包管理 ---------------------- */
  function createOrUpdatePackage(state, payload) {
    const existing = payload.id ? getPackage(state, payload.id) : null;
    const mustLines = String(payload.mustText || "")
      .split(/\r?\n/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);

    if (existing) {
      if (payload.nameZh) existing.name.zh = payload.nameZh.trim();
      if (payload.nameEn) existing.name.en = payload.nameEn.trim();
      if (payload.fullNameZh) existing.fullName.zh = payload.fullNameZh.trim();
      if (payload.fullNameEn) existing.fullName.en = payload.fullNameEn.trim();
      if (Number(payload.budgetSgd) > 0) existing.budgetSgd = Number(payload.budgetSgd);
      if (payload.deadline) existing.deadline = payload.deadline;
      if (mustLines.length > 0) {
        existing.mustCriteria = mustLines.map(function (line, i) {
          return { id: "M" + (i + 1), label: { zh: line, en: line } };
        });
      }
      saveState(state);
      return existing;
    }

    const idx = state.packages.length + 1;
    const newId = "PKG-NEW-" + idx;
    const nameZh = String(payload.nameZh || ("新采购包 " + idx)).trim();
    const nameEn = String(payload.nameEn || nameZh).trim();
    const pkg = {
      id: newId,
      code: "P" + idx,
      name: { zh: nameZh.slice(0, 16), en: nameEn.slice(0, 20) },
      fullName: { zh: String(payload.fullNameZh || nameZh).trim(), en: String(payload.fullNameEn || nameEn).trim() },
      currentVersion: "Rev.1",
      budgetSgd: Number(payload.budgetSgd) || 30000,
      deadline: payload.deadline || addDaysIso(todayIso(), 21),
      owner: { zh: "采购组", en: "Procurement" },
      mustCriteria: mustLines.length
        ? mustLines.map(function (line, i) { return { id: "M" + (i + 1), label: { zh: line, en: line } }; })
        : [{ id: "M1", label: { zh: "原厂直供并支持新加坡交付", en: "Direct OEM & Singapore delivery" } }],
      revisionHistory: [{ version: "Rev.1", date: todayIso(), note: { zh: "新建采购包", en: "Package created" } }],
      latestRfqDocument: ""
    };
    state.packages.push(pkg);
    saveState(state);
    return pkg;
  }

  /* ---------------------- 报价管理与文本辅助识别 ---------------------- */
  function recalculateAllQuoteSgd(state) {
    state.quotes.forEach(function (q) {
      const rate = Number(state.fxToSgd[q.currency]) || 1.0;
      q.sgdAmount = Math.round((Number(q.originalAmount) || 0) * rate);
    });
    saveState(state);
  }

  function saveQuote(state, payload) {
    const rec = getRecord(state, payload.recordId);
    if (!rec) return null;
    const pkg = getPackage(state, rec.pkgId);
    const currency = (payload.currency || "SGD").toUpperCase();
    const orig = Number(payload.originalAmount) || 0;
    const rate = Number(state.fxToSgd[currency]) || 1.0;
    const sgd = Math.round(orig * rate);
    const existing = payload.id ? state.quotes.find(function (q) { return q.id === payload.id; }) : null;

    const quoteData = {
      id: existing ? existing.id : ("QT-" + (pkg ? pkg.code : "NEW") + "-" + String(state.quotes.length + 1).padStart(2, "0") + "-" + String(Date.now()).slice(-3)),
      recordId: rec.id,
      pkgId: rec.pkgId,
      quoteType: payload.quoteType === "budgetary" ? "budgetary" : "formal",
      rfqVersion: payload.rfqVersion || (pkg ? pkg.currentVersion : "Rev.1"),
      currency: currency,
      originalAmount: orig,
      sgdAmount: sgd,
      incoterms: String(payload.incoterms || "DDP Singapore").trim(),
      leadTimeWeeks: Number(payload.leadTimeWeeks) || 6,
      warrantyMonths: Number(payload.warrantyMonths) || 12,
      paymentTermsStr: String(payload.paymentTermsStr || "30/60/10").trim(),
      paymentTerms: { zh: String(payload.paymentTermsStr || "30/60/10").trim(), en: String(payload.paymentTermsStr || "30/60/10").trim() },
      mustResults: payload.mustResults || (existing ? existing.mustResults : {}),
      missingItems: existing ? existing.missingItems : [],
      noteText: String(payload.noteText || "").trim(),
      deviations: { zh: String(payload.noteText || "无重大偏离").trim(), en: String(payload.noteText || "Clean").trim() },
      recommended: existing ? Boolean(existing.recommended) : Boolean(payload.recommended),
      submittedDate: existing ? existing.submittedDate : todayIso()
    };

    if (existing) {
      Object.assign(existing, quoteData);
    } else {
      state.quotes.unshift(quoteData);
    }

    if (rec.status !== "closed") {
      rec.status = "quoted";
      rec.updatedAt = todayIso();
    }
    saveState(state);
    return quoteData;
  }

  function deleteQuote(state, quoteId) {
    const idx = state.quotes.findIndex(function (q) { return q.id === quoteId; });
    if (idx < 0) return false;
    state.quotes.splice(idx, 1);
    saveState(state);
    return true;
  }

  function parseQuoteTextHelper(rawText) {
    const text = String(rawText || "");
    const amtMatch = text.match(/(SGD|USD|EUR|CNY|RMB)\s*[:：]?\s*([0-9][0-9,]*(?:\.\d+)?)/i);
    const leadMatch = text.match(/(\d+)\s*(?:周|weeks?|wks?)/i);
    const warMatch = text.match(/(\d+)\s*(?:个月|months?|mos?)/i);
    const incMatch = text.match(/\b(DDP|CIF|FOB|EXW|DAP)\b/i);
    const isBudgetary = /预算|估算|budgetary|rough|rom/i.test(text);
    return {
      currency: amtMatch ? (amtMatch[1].toUpperCase() === "RMB" ? "CNY" : amtMatch[1].toUpperCase()) : "SGD",
      originalAmount: amtMatch ? parseFloat(amtMatch[2].replace(/,/g, "")) : "",
      leadTimeWeeks: leadMatch ? parseInt(leadMatch[1], 10) : 6,
      warrantyMonths: warMatch ? parseInt(warMatch[1], 10) : 12,
      incoterms: incMatch ? (incMatch[1].toUpperCase() + (incMatch[1].toUpperCase() === "EXW" ? " Factory" : " Singapore")) : "DDP Singapore",
      quoteType: isBudgetary ? "budgetary" : "formal"
    };
  }

  /* ---------------------- CSV 导入 & 导出 / Markdown 导出 ---------------------- */
  function parseCsvText(csvText) {
    const lines = String(csvText || "").split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    if (!lines.length) return [];
    const first = lines[0].toLowerCase();
    const startIdx = (first.indexOf("company") >= 0 || first.indexOf("企业") >= 0 || first.indexOf("公司") >= 0) ? 1 : 0;
    const rows = [];
    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(",").map(function (c) { return c.trim().replace(/^"|"$/g, ""); });
      if (!cols[0] && !cols[1]) continue;
      // 支持两种列序：
      // 1) pkgId, companyZh, contactName, phone, wechat, email, region, sourceUrl, note
      // 2) companyZh, contactName, phone, wechat, email, region (若第 1 列不是 PKG- 开头)
      if (/^PKG-/i.test(cols[0])) {
        rows.push({
          pkgId: cols[0].toUpperCase(),
          companyZh: cols[1] || "",
          contactName: cols[2] || "",
          phone: cols[3] || "",
          wechat: cols[4] || "",
          contactEmail: cols[5] || "",
          region: cols[6] || "",
          sourceUrl: cols[7] || "",
          note: cols[8] || ""
        });
      } else {
        rows.push({
          pkgId: "",
          companyZh: cols[0] || "",
          contactName: cols[1] || "",
          phone: cols[2] || "",
          wechat: cols[3] || "",
          contactEmail: cols[4] || "",
          region: cols[5] || "",
          sourceUrl: cols[6] || "",
          note: cols[7] || ""
        });
      }
    }
    return rows;
  }

  function importVendorsFromCsv(state, csvText, defaultPkgId) {
    const rows = parseCsvText(csvText);
    const added = [];
    const skippedDup = [];
    const fallbackPkg = (defaultPkgId && defaultPkgId !== "ALL")
      ? defaultPkgId
      : (state.packages[0] ? state.packages[0].id : "PKG-CAR");

    rows.forEach(function (row) {
      if (!row.companyZh) return;
      const res = addVendor(state, Object.assign({}, row, { pkgId: row.pkgId || fallbackPkg }));
      if (res.ok) added.push(res.record);
      else if (res.reason === "duplicate_same_pkg") skippedDup.push(row.companyZh);
    });
    return { total: rows.length, added: added, skippedDup: skippedDup };
  }

  function csvCell(val) {
    const s = String(val == null ? "" : val).replace(/"/g, '""');
    return '"' + s + '"';
  }

  function exportVendorsCsv(state, pkgFilter) {
    const recs = getFilteredRecords(state, pkgFilter);
    const header = ["Package", "Company_ZH", "Company_EN", "Status", "Score", "Contact", "Phone", "WeChat", "Email", "Region", "Website", "Next_FollowUp", "Latest_Note"];
    const lines = [header.map(csvCell).join(",")];
    recs.forEach(function (r) {
      const latestNote = (r.followUps && r.followUps[0] && r.followUps[0].text) || (r.notes && r.notes.zh) || "";
      lines.push([
        r.pkgId,
        r.companyName.zh,
        r.companyName.en,
        r.status,
        r.score,
        r.contactName.zh,
        r.phone || "",
        r.wechat || "",
        r.contactEmail || "",
        r.region.zh || "",
        r.sourceUrl || "",
        r.nextFollowUpDate || "",
        latestNote
      ].map(csvCell).join(","));
    });
    return "\uFEFF" + lines.join("\n");
  }

  function exportQuotesCsv(state, pkgFilter) {
    const quotes = getFilteredQuotes(state, pkgFilter).slice().sort(function (a, b) {
      return (a.sgdAmount || 0) - (b.sgdAmount || 0);
    });
    const header = ["Package", "Vendor", "Quote_Type", "Currency", "Original_Amount", "SGD_Total", "Incoterms", "Lead_Time_Wks", "Payment", "Warranty_Mo", "Shortlisted", "Notes"];
    const lines = [header.map(csvCell).join(",")];
    quotes.forEach(function (q) {
      const rec = getRecord(state, q.recordId);
      lines.push([
        q.pkgId,
        rec ? rec.companyName.zh : q.recordId,
        q.quoteType,
        q.currency,
        q.originalAmount,
        q.sgdAmount,
        q.incoterms || "",
        q.leadTimeWeeks,
        q.paymentTermsStr || "",
        q.warrantyMonths || 12,
        q.recommended ? "YES" : "",
        q.noteText || ""
      ].map(csvCell).join(","));
    });
    return "\uFEFF" + lines.join("\n");
  }

  function exportQuotesMarkdown(state, pkgFilter) {
    const quotes = getFilteredQuotes(state, pkgFilter).slice().sort(function (a, b) {
      return (a.sgdAmount || 0) - (b.sgdAmount || 0);
    });
    const pkgObj = pkgFilter && pkgFilter !== "ALL" ? getPackage(state, pkgFilter) : null;
    const title = pkgObj ? (pkgObj.fullName.zh + " 报价对比表") : "全采购包报价对比表";
    const lines = [
      "# " + title,
      "",
      "> 导出日期：" + todayIso() + " ｜ 折算汇率：1 USD = " + state.fxToSgd.USD + " SGD · 1 EUR = " + state.fxToSgd.EUR + " SGD · 1 CNY = " + state.fxToSgd.CNY + " SGD",
      "",
      "| 排名 | 供应商 | 采购包 | SGD 总价 | 原币报价 | 条款 | 交期(周) | 类型 | 候选首选 | 备注 |",
      "| :--- | :--- | :--- | ---: | ---: | :--- | ---: | :--- | :---: | :--- |"
    ];
    quotes.forEach(function (q, idx) {
      const rec = getRecord(state, q.recordId);
      lines.push(
        "| " + (idx + 1) +
        " | " + (rec ? rec.companyName.zh : q.recordId) +
        " | " + q.pkgId +
        " | SGD " + Number(q.sgdAmount || 0).toLocaleString() +
        " | " + q.currency + " " + Number(q.originalAmount || 0).toLocaleString() +
        " | " + (q.incoterms || "-") +
        " | " + q.leadTimeWeeks +
        " | " + (q.quoteType === "formal" ? "正式" : "估算") +
        " | " + (q.recommended ? "★" : "") +
        " | " + String(q.noteText || "-").replace(/\|/g, "/") + " |"
      );
    });
    return lines.join("\n");
  }

  /* ---------------------- 智能 RFQ 生成与精准投放引擎 ---------------------- */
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
        defaultSpecs = "设备功能：自动装盒机 + 在线条码/二维码扫码校验 + 不良品自动剔除\n目标产能：30–60 盒/分钟，支持多尺寸快速换型\n场地与电气：占地 ≤ 2×2m，230V/50Hz（新加坡标准），PLC 品牌需注明\n安全防护：全封闭透明防护门 + 急停安全联锁";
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
        deadline: pkg.deadline || addDaysIso(todayIso(), 21),
        incoterms: "DDP Singapore",
        paymentTerms: "30% Deposit / 60% Pre-FAT / 10% Acceptance",
        warranty: "12 个月 / 12 months",
        scopeSpecs: defaultSpecs,
        painPoints: defaultPain,
        mustPresets: ["CERT_CE_UL", "EN_DOCS_FAT", "SG_DELIVERY", "OEM_DIRECT"],
        customMustText: pkgMusts,
        outputLang: "bilingual",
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
      deadline: addDaysIso(todayIso(), 21),
      incoterms: "DDP Singapore",
      paymentTerms: "30% Deposit / 60% Before Shipment / 10% Acceptance",
      warranty: "12 个月 / 12 months",
      scopeSpecs: "核心用途与性能指标：\n尺寸/电气标准（230V 50Hz）：\n验收与测试标准：",
      painPoints: "希望筛选具备出口经验的原厂直供供应商，确保报价分项透明、交期可控。",
      mustPresets: ["CERT_CE_UL", "EN_DOCS_FAT", "SG_DELIVERY", "OEM_DIRECT"],
      customMustText: "",
      outputLang: "bilingual",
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
        list.push({ code: "M" + (idx + 1), zh: presetMap[id].zh, en: presetMap[id].en });
      }
    });
    const extraLines = String(spec.customMustText || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    extraLines.forEach(function (line) {
      list.push({ code: "M" + (list.length + 1), zh: line, en: line });
    });
    return list;
  }

  function scoreRfqSpec(spec) {
    let score = 0;
    const checks = [];
    const titleOk = String(spec.titleZh || "").trim().length >= 4 || String(spec.titleEn || "").trim().length >= 4;
    if (titleOk) score += 15;
    checks.push({ ok: titleOk, weight: 15, zh: "明确采购标的名称", en: "Clear item/package title" });

    const specsLen = String(spec.scopeSpecs || "").trim().length;
    const specsOk = specsLen >= 30;
    if (specsOk) score += 25;
    else if (specsLen >= 10) score += 12;
    checks.push({ ok: specsOk, weight: 25, zh: "核心技术规格与验收指标 ≥ 30 字", en: "Technical specs (>=30 chars)" });

    const qtyLeadOk = String(spec.quantity || "").trim().length > 0 && Number(spec.leadTimeWeeks) > 0;
    if (qtyLeadOk) score += 15;
    checks.push({ ok: qtyLeadOk, weight: 15, zh: "已明确数量与期望交期", en: "Quantity & lead time set" });

    const commOk = String(spec.incoterms || "").trim().length > 0 && String(spec.deadline || "").trim().length > 0;
    if (commOk) score += 15;
    checks.push({ ok: commOk, weight: 15, zh: "交付条款与截止日期齐全", en: "Incoterms & deadline set" });

    const musts = getEffectiveMustList(spec);
    const mustOk = musts.length >= 2;
    if (mustOk) score += 15;
    else if (musts.length === 1) score += 8;
    checks.push({ ok: mustOk, weight: 15, zh: "至少 2 条 MUST 硬性门槛", en: "At least 2 MUST criteria" });

    const boostOk = !!spec.responseBoost3Min;
    if (boostOk) score += 15;
    checks.push({ ok: boostOk, weight: 15, zh: "启用「3 分钟快速首回清单」", en: "3-Min Quick First-Reply enabled" });

    const combinedText = [spec.titleZh, spec.titleEn, spec.scopeSpecs, spec.painPoints, spec.customMustText].join(" ");
    const forbiddenHits = checkForbiddenCommitments(combinedText);
    if (forbiddenHits.length > 0) score = Math.max(0, score - 25);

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
    const rfqCode = (pkg ? pkg.id : "PKG-CUSTOM") + "-" + rev.replace(/\./g, "") + "-" + todayIso();
    const musts = getEffectiveMustList(spec);
    const specLines = String(spec.scopeSpecs || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    const lang = spec.outputLang || "bilingual";
    const budgetStr = spec.budgetAmount ? (spec.currency + " " + Number(spec.budgetAmount).toLocaleString()) : "Open / 开放竞价";
    const lines = [];

    if (lang === "zh") {
      lines.push("# 询价单（RFQ）｜" + (spec.titleZh || spec.titleEn));
      lines.push("");
      lines.push("> **询价编号**：`" + rfqCode + "` ｜ **交付地**：" + spec.deliveryLocation + " ｜ **贸易条款**：" + spec.incoterms + " ｜ **截止日期**：" + spec.deadline);
      lines.push("");
      lines.push("## 1. 采购概要");
      lines.push("- **采购数量 / 规模**：" + spec.quantity);
      lines.push("- **期望交期**：" + spec.leadTimeWeeks + " 周内");
      lines.push("- **币种与参考预算**：" + budgetStr);
      if (spec.painPoints) lines.push("- **核心关注点**：" + spec.painPoints);
      lines.push("");
      lines.push("## 2. 核心技术规格与验收要求");
      specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
      lines.push("");
      lines.push("## 3. 必备准入门槛（MUST）");
      lines.push("| 编号 | 硬性要求 | 供应商确认（满足/偏离说明） |");
      lines.push("| :--- | :--- | :--- |");
      musts.forEach(function (m) { lines.push("| " + m.code + " | " + m.zh + " | [ ] 满足 / [ ] 偏离：____ |"); });
      lines.push("");
      lines.push("## 4. 商务条款与分项报价表");
      lines.push("- **付款条件**：" + spec.paymentTerms + " ｜ **质保**：" + spec.warranty);
      lines.push("");
      lines.push("| 报价分项 | 币种 | 单价 | 总价 | 交期(周) | 备注/偏离 |");
      lines.push("| :--- | :--- | ---: | ---: | ---: | :--- |");
      lines.push("| 1. 主设备 / 核心物料 | " + spec.currency + " | | | | |");
      lines.push("| 2. 治具 / 备件 / 培训 | " + spec.currency + " | | | | |");
      lines.push("| 3. 运保与清关（" + spec.incoterms + "） | " + spec.currency + " | | | | |");
      if (spec.responseBoost3Min) {
        lines.push("");
        lines.push("## 5. 3 分钟快速首回（收到请先回复以下 3 行）");
        lines.push("1. **承接匹配**：[ ] 原厂可做  [ ] 集成商可做  [ ] 暂不匹配（告知后不再打扰）");
        lines.push("2. **大致区间与最快交期**：约 ________（" + spec.currency + "），交期约 ____ 周");
        lines.push("3. **需补充资料与正式报价日期**：________（预计提交：____）");
      }
      return lines.join("\n");
    }

    if (lang === "en") {
      lines.push("# Request for Quotation (RFQ) | " + (spec.titleEn || spec.titleZh));
      lines.push("");
      lines.push("> **Ref**: `" + rfqCode + "` | **Delivery**: " + spec.deliveryLocation + " | **Incoterms**: " + spec.incoterms + " | **Due**: " + spec.deadline);
      lines.push("");
      lines.push("## 1. Scope Summary");
      lines.push("- **Quantity**: " + spec.quantity);
      lines.push("- **Target Lead Time**: " + spec.leadTimeWeeks + " weeks");
      lines.push("- **Currency / Reference Band**: " + budgetStr);
      if (spec.painPoints) lines.push("- **Key Priorities**: " + spec.painPoints);
      lines.push("");
      lines.push("## 2. Technical Specifications");
      specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
      lines.push("");
      lines.push("## 3. Mandatory Requirements (MUST)");
      lines.push("| ID | Requirement | Compliance (Pass / Deviation) |");
      lines.push("| :--- | :--- | :--- |");
      musts.forEach(function (m) { lines.push("| " + m.code + " | " + m.en + " | [ ] Pass / [ ] Deviation: ____ |"); });
      lines.push("");
      lines.push("## 4. Commercial Terms & Quote Breakdown");
      lines.push("- **Payment**: " + spec.paymentTerms + " | **Warranty**: " + spec.warranty);
      lines.push("");
      lines.push("| Line Item | Currency | Unit | Total | Lead (wks) | Notes |");
      lines.push("| :--- | :--- | ---: | ---: | ---: | :--- |");
      lines.push("| 1. Main Equipment / Materials | " + spec.currency + " | | | | |");
      lines.push("| 2. Tooling / Spares / FAT | " + spec.currency + " | | | | |");
      lines.push("| 3. Freight & Customs (" + spec.incoterms + ") | " + spec.currency + " | | | | |");
      if (spec.responseBoost3Min) {
        lines.push("");
        lines.push("## 5. 3-Minute Quick First-Reply");
        lines.push("1. **Fit**: [ ] Direct OEM Factory  [ ] Integrator  [ ] Out of Scope");
        lines.push("2. **Ballpark Price & Fastest Lead Time**: ~________ (" + spec.currency + "), ~____ weeks");
        lines.push("3. **Clarifications Needed & Formal Quote ETA**: ________ (ETA: ____)");
      }
      return lines.join("\n");
    }

    lines.push("# 询价单 / Request for Quotation (RFQ)");
    lines.push("## " + (spec.titleZh || "") + " / " + (spec.titleEn || ""));
    lines.push("");
    lines.push("> **Ref**: `" + rfqCode + "` ｜ **交付地 Delivery**: " + spec.deliveryLocation + " ｜ **条款 Incoterms**: " + spec.incoterms + " ｜ **截止 Due**: " + spec.deadline);
    lines.push("");
    lines.push("### 1. 采购概要 / Procurement Summary");
    lines.push("- **数量 Quantity**：" + spec.quantity);
    lines.push("- **期望交期 Target Lead Time**：" + spec.leadTimeWeeks + " 周 / weeks");
    lines.push("- **币种与参考口径 Currency / Band**：" + budgetStr);
    lines.push("- **付款与质保 Commercial**：" + spec.paymentTerms + " ｜ 质保 Warranty: " + spec.warranty);
    if (spec.painPoints) lines.push("- **关注重点 Priorities**：" + spec.painPoints);
    lines.push("");
    lines.push("### 2. 核心技术规格 / Technical Specifications");
    specLines.forEach(function (l, i) { lines.push((i + 1) + ". " + l); });
    lines.push("");
    lines.push("### 3. 必备准入门槛 / Mandatory Gate Criteria (MUST)");
    lines.push("| ID | 要求 / Requirement | 确认 / Compliance |");
    lines.push("| :--- | :--- | :--- |");
    musts.forEach(function (m) {
      const label = m.zh === m.en ? m.zh : (m.zh + " / " + m.en);
      lines.push("| " + m.code + " | " + label + " | [ ] 满足 Pass / [ ] 偏离 Dev: ____ |");
    });
    lines.push("");
    lines.push("### 4. 分项报价回填表 / Standardized Quote Breakdown");
    lines.push("| 分项 Item | 币种 Cur | 总价 Total | 交期 Wks | 备注 Notes |");
    lines.push("| :--- | :--- | ---: | ---: | :--- |");
    lines.push("| 1. 主设备/核心物料 Base Unit | " + spec.currency + " | | | |");
    lines.push("| 2. 治具/备件/FAT Tooling & FAT | " + spec.currency + " | | | |");
    lines.push("| 3. 运保与清关 Freight (" + spec.incoterms + ") | " + spec.currency + " | | | |");
    if (spec.responseBoost3Min) {
      lines.push("");
      lines.push("### 5. 3 分钟快速首回 / 3-Minute Quick First-Reply");
      lines.push("1. **匹配度 Fit**：[ ] 原厂 OEM  [ ] 集成商 Integrator  [ ] 不匹配 Out of Scope");
      lines.push("2. **大致区间与交期 Ballpark**：约 ________ (" + spec.currency + ")，最快 ____ 周");
      lines.push("3. **缺项提问与正式报价日期 ETA**：需补充 ________，预计 ____ 提交");
    }
    return lines.join("\n");
  }

  function generateTargetingPlan(state, spec) {
    const pkg = spec.pkgId && spec.pkgId !== "CUSTOM" ? getPackage(state, spec.pkgId) : null;
    const titleWords = (spec.titleZh + " " + spec.titleEn + " " + spec.scopeSpecs).toLowerCase();
    const keywordsZh = [];
    const keywordsEn = [];
    if (spec.pkgId === "PKG-HAR" || titleWords.indexOf("线") >= 0 || titleWords.indexOf("cable") >= 0 || titleWords.indexOf("harness") >= 0) {
      keywordsZh.push("工业定制线束 源头工厂", "UL758 屏蔽控制线缆 OEM", "IPC620 线束加工 深圳/苏州/新加坡");
      keywordsEn.push("\"custom industrial cable harness\" manufacturer UL758", "\"wire harness OEM\" IPC-A-620 Singapore export", "\"shielded sensor cable assembly\" factory");
    } else if (spec.pkgId === "PKG-CAR" || titleWords.indexOf("装盒") >= 0 || titleWords.indexOf("carton") >= 0 || titleWords.indexOf("扫码") >= 0) {
      keywordsZh.push("自动装盒机 扫码剔除 生产厂家", "紧凑型装盒机 CE 出口新加坡", "贴标读码包装线 原厂");
      keywordsEn.push("\"automatic cartoning machine\" barcode verification OEM", "\"compact cartoner machine\" CE export Singapore", "\"cartoning packaging line\" reject system manufacturer");
    } else if (spec.pkgId === "PKG-VIS" || titleWords.indexOf("视觉") >= 0 || titleWords.indexOf("vision") >= 0 || titleWords.indexOf("aoi") >= 0) {
      keywordsZh.push("工业机器视觉外观检测 源头集成商", "光学缺陷检测工作站 非标自动化 原厂", "在线 AOI 视觉尺寸检测 英文界面");
      keywordsEn.push("\"machine vision inspection system\" OEM Singapore", "\"optical defect inspection workstation\" manufacturer", "\"automated visual inspection\" integrator FAT");
    } else {
      keywordsZh.push((spec.titleZh || "工业设备") + " 源头工厂 OEM", (spec.titleZh || "工业设备") + " CE 认证 出口新加坡");
      keywordsEn.push("\"" + (spec.titleEn || "industrial equipment") + "\" OEM manufacturer", "\"" + (spec.titleEn || "industrial equipment") + "\" CE export Singapore");
    }

    const exclusions = [
      "排除仅售标准现货、无法提供原厂车间视频/ISO 证书与 FAT 验收的纯贸易商",
      "排除无法提供英文技术资料或拒绝 DDP/CIF 新加坡出口单证的内销厂",
      "排除拒绝分项报价（一口价黑盒）或回避 MUST 门槛核对的供应商"
    ];

    const emailHook =
      "Subject / 主题：RFQ – " + (spec.titleEn || spec.titleZh) + " | " + spec.incoterms + " (3-Min Quick Check)\n\n" +
      "您好 / Hello [Contact Name],\n" +
      "我方正在为新加坡项目寻源「" + (spec.titleZh || spec.titleEn) + "」（数量：" + spec.quantity + "，目标交期 " + spec.leadTimeWeeks + " 周，条款 " + spec.incoterms + "）。\n" +
      "诚邀先花 3 分钟回复以下 3 项，确认匹配后再发完整图纸：\n" +
      "1) 贵司是否为原厂直供且可承接？\n" +
      "2) 大致预算区间（" + spec.currency + "）与最快交期？\n" +
      "3) 正式报价前需要我方补充哪项参数？\n" +
      "（如暂不匹配告知一声即可，不再打扰。）";

    const wechatHook =
      "您好，我是新加坡项目采购，在找「" + (spec.titleZh || spec.titleEn) + "」原厂（" + spec.quantity + "，" + spec.incoterms + "，期望 " + spec.leadTimeWeeks + " 周交期）。\n" +
      "方便先确认 3 件事吗？① 贵司工厂能做吗 ② 大概区间和最快交期 ③ 报价前需要我们发什么资料？\n" +
      "合适的话我马上发完整 RFQ 给您，不匹配说一声即可不打扰！";

    const tokens = (spec.titleZh + " " + spec.titleEn + " " + spec.scopeSpecs)
      .toLowerCase()
      .split(/[\s,，。；;、:/()（）\-\n]+/)
      .filter(function (w) { return w.length >= 2; })
      .slice(0, 24);

    const matchedVendors = state.records
      .filter(function (r) { return !r.dnc && r.status !== "closed"; })
      .map(function (r) {
        let matchScore = 0;
        const reasons = [];
        if (pkg && r.pkgId === pkg.id) {
          matchScore += 50;
          reasons.push("同采购包实查");
        }
        const hay = [
          r.companyName && r.companyName.zh, r.companyName && r.companyName.en,
          r.scope, r.rawStatus, r.notes && r.notes.zh, r.region && r.region.zh
        ].filter(Boolean).join(" ").toLowerCase();
        let kwHits = 0;
        tokens.forEach(function (tk) { if (hay.indexOf(tk) >= 0) kwHits += 1; });
        if (kwHits > 0) {
          matchScore += Math.min(25, kwHits * 6);
          reasons.push("关键词匹配 " + kwHits + " 项");
        }
        if (typeof r.score === "number" && r.score > 0) {
          matchScore += Math.round(r.score * 0.25);
          reasons.push("评分 " + r.score);
        } else if (String(r.score || "").toUpperCase().indexOf("A") === 0) {
          matchScore += 22;
          reasons.push("评级 " + r.score);
        }
        if (r.status === "quoted" || r.status === "chatting") {
          matchScore += 12;
          reasons.push("历史有积极回复");
        }
        return { record: r, matchScore: matchScore, reasons: reasons };
      })
      .filter(function (item) { return item.matchScore >= 30; })
      .sort(function (a, b) { return b.matchScore - a.matchScore; })
      .slice(0, 8);

    return {
      vendorPreferenceLabel: spec.vendorPreference === "factory_only"
        ? "仅原厂制造工厂（过滤贸易商）"
        : "原厂工厂 + 授权系统集成商",
      keywordsZh: keywordsZh,
      keywordsEn: keywordsEn,
      exclusions: exclusions,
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
      output_language: spec.outputLang || "bilingual",
      include_3min_quick_reply: !!spec.responseBoost3Min,
      technical_specs: String(spec.scopeSpecs || "").split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean),
      priorities_context: spec.painPoints || "",
      must_gate_criteria: musts.map(function (m) { return m.code + ": " + m.zh; })
    };

    return [
      "[ROLE]",
      "You are a Senior Industrial Procurement & Strategic Sourcing Specialist serving a Singapore-based hardware/automation buyer. Write a crisp, factory-ready RFQ and precision outreach kit that maximizes substantive supplier reply rate and apples-to-apples comparability.",
      "",
      "[OBJECTIVE]",
      "1. Refine the structured input below into a ready-to-send RFQ (flag any missing critical engineering specs clearly as `[BUYER TO CONFIRM]`).",
      "2. Provide precision targeting search queries and trader-exclusion checks.",
      "3. Embed a low-friction 3-Minute Quick First-Reply checklist to boost first-touch reply rate.",
      "",
      "[STRUCTURED_INPUT_JSON]",
      "```json",
      JSON.stringify(inputPayload, null, 2),
      "```",
      "",
      "[COMPLIANCE_GUARDRAILS]",
      "- NEVER include binding award/volume/price-lock commitments ('guaranteed award', 'committed volume', '保证中标', '承诺订单量').",
      "- Require suppliers to specify Formal Quote vs Budgetary Estimate and separate freight/customs.",
      "",
      "[REQUIRED_OUTPUT_FORMAT]",
      "Respond strictly in these 5 Markdown sections (language: `" + (spec.outputLang || "bilingual") + "`):",
      "## 1. Ready-to-Send RFQ Document (with 3-Minute Quick First-Reply block)",
      "## 2. MUST Gate Verification Table (`ID | Requirement | Evidence Needed | Pass/Deviation`)",
      "## 3. Itemized Quote Sheet Template (`" + spec.currency + "`, `" + spec.incoterms + "`)",
      "## 4. Precision Sourcing Queries (5 EN + 5 ZH) & Trader-Exclusion Red Flags",
      "## 5. High-Response Outreach Scripts ((a) Concise B2B Email + (b) <120-word WeChat/WhatsApp)"
    ].join("\n");
  }

  function saveRfqToPackage(state, spec, rfqDocText, mode) {
    const musts = getEffectiveMustList(spec);
    if (mode === "new_pkg" || !spec.pkgId || spec.pkgId === "CUSTOM") {
      const pkg = createOrUpdatePackage(state, {
        nameZh: spec.titleZh,
        nameEn: spec.titleEn,
        fullNameZh: spec.titleZh,
        fullNameEn: spec.titleEn,
        budgetSgd: Number(spec.budgetAmount) || 25000,
        deadline: spec.deadline,
        mustText: musts.map(function (m) { return m.zh; }).join("\n")
      });
      pkg.latestRfqDocument = rfqDocText || "";
      saveState(state);
      return { ok: true, mode: "new_pkg", pkg: pkg };
    }

    const pkg = getPackage(state, spec.pkgId);
    if (!pkg) return { ok: false };
    const oldVer = pkg.currentVersion || "Rev.1";
    const num = parseInt(oldVer.replace(/[^0-9]/g, ""), 10) || 1;
    pkg.currentVersion = "Rev." + (num + 1);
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
    if (!Array.isArray(pkg.revisionHistory)) pkg.revisionHistory = [];
    pkg.revisionHistory.unshift({
      version: pkg.currentVersion,
      date: todayIso(),
      note: { zh: "通过 RFQ 生成器更新正文与条款", en: "Updated RFQ document & terms via RFQ Builder" }
    });
    saveState(state);
    return { ok: true, mode: "update_pkg", pkg: pkg };
  }

  global.VendorEngine = {
    STORAGE_KEY: STORAGE_KEY,
    STATUS_ORDER: STATUS_ORDER,
    RFQ_MUST_PRESETS: RFQ_MUST_PRESETS,
    todayIso: todayIso,
    addDaysIso: addDaysIso,
    diffDaysIso: diffDaysIso,
    normalizeState: normalizeState,
    loadPersistedState: loadPersistedState,
    saveState: saveState,
    resetToInitialState: resetToInitialState,
    getPackage: getPackage,
    getRecord: getRecord,
    getFilteredRecords: getFilteredRecords,
    getFilteredQuotes: getFilteredQuotes,
    getBestQuoteForRecord: getBestQuoteForRecord,
    computeStatusCounts: computeStatusCounts,
    addVendor: addVendor,
    updateVendor: updateVendor,
    deleteVendor: deleteVendor,
    addFollowUpLog: addFollowUpLog,
    deleteFollowUpLog: deleteFollowUpLog,
    buildFollowUpGroups: buildFollowUpGroups,
    buildOutreachMessage: buildOutreachMessage,
    checkForbiddenCommitments: checkForbiddenCommitments,
    createOrUpdatePackage: createOrUpdatePackage,
    recalculateAllQuoteSgd: recalculateAllQuoteSgd,
    saveQuote: saveQuote,
    deleteQuote: deleteQuote,
    parseQuoteTextHelper: parseQuoteTextHelper,
    parseCsvText: parseCsvText,
    importVendorsFromCsv: importVendorsFromCsv,
    exportVendorsCsv: exportVendorsCsv,
    exportQuotesCsv: exportQuotesCsv,
    exportQuotesMarkdown: exportQuotesMarkdown,
    buildDefaultRfqSpec: buildDefaultRfqSpec,
    scoreRfqSpec: scoreRfqSpec,
    generateDirectRfqMarkdown: generateDirectRfqMarkdown,
    generateTargetingPlan: generateTargetingPlan,
    generateChatGptPrompt: generateChatGptPrompt,
    saveRfqToPackage: saveRfqToPackage
  };
})(window);

/* ==========================================================================
   采购工作台 — 精简双语词典（中 / EN）
   ========================================================================== */
(function (global) {
  "use strict";

  const I18N = {
    zh: {
      appTitle: "采购工作台",
      allPackages: "全部采购包",
      savedLocally: "已自动保存",
      dataMenu: "数据与备份",
      exportVendorsCsv: "导出供应商 CSV",
      exportJsonBackup: "导出完整 JSON 备份",
      importJsonBackup: "导入恢复 JSON 备份",
      resetInitialData: "恢复初始 141 家实查数据（含 DeepFamily）",
      close: "关闭",
      cancel: "取消",
      confirm: "确认",
      save: "保存",
      edit: "编辑",
      delete: "删除",
      copy: "复制",

      // 4 大核心导航
      navVendors: "供应商",
      navFollowups: "今日跟进",
      navRfq: "RFQ 生成",
      navQuotes: "报价对比",

      // 5 真实采购状态
      statuses: {
        new: { label: "待联系", cls: "badge-neutral" },
        sent: { label: "已发询价", cls: "badge-accent" },
        chatting: { label: "沟通中", cls: "badge-warning" },
        quoted: { label: "已报价", cls: "badge-success" },
        closed: { label: "已淘汰/止联", cls: "badge-danger" }
      },

      // 4 常用外联话术
      templates: {
        first_invite: "首轮询价",
        wechat_3line: "微信3行破冰",
        chase_quote: "催报价",
        clarify: "补缺项澄清"
      }
    },
    en: {
      appTitle: "Vendor Workbench",
      allPackages: "All Packages",
      savedLocally: "Auto-saved",
      dataMenu: "Data & Backup",
      exportVendorsCsv: "Export Vendors CSV",
      exportJsonBackup: "Export Full JSON Backup",
      importJsonBackup: "Import JSON Backup",
      resetInitialData: "Restore Initial 141 Real Vendors",
      close: "Close",
      cancel: "Cancel",
      confirm: "Confirm",
      save: "Save",
      edit: "Edit",
      delete: "Delete",
      copy: "Copy",

      navVendors: "Vendors",
      navFollowups: "Follow-ups",
      navRfq: "RFQ Builder",
      navQuotes: "Quotes",

      statuses: {
        new: { label: "To Contact", cls: "badge-neutral" },
        sent: { label: "RFQ Sent", cls: "badge-accent" },
        chatting: { label: "In Discussion", cls: "badge-warning" },
        quoted: { label: "Quoted", cls: "badge-success" },
        closed: { label: "Closed / DNC", cls: "badge-danger" }
      },

      templates: {
        first_invite: "First RFQ Invite",
        wechat_3line: "3-Line WeChat",
        chase_quote: "Chase Quote",
        clarify: "Clarify Gaps"
      }
    }
  };

  function getNested(obj, path) {
    return path.split(".").reduce(function (acc, k) {
      return acc && acc[k] !== undefined ? acc[k] : undefined;
    }, obj);
  }

  function t(state, key) {
    const lang = state && state.lang === "en" ? "en" : "zh";
    const val = getNested(I18N[lang], key);
    if (val !== undefined) return val;
    const fb = getNested(I18N.zh, key);
    return fb !== undefined ? fb : key;
  }

  function bi(state, obj) {
    if (obj == null) return "";
    if (typeof obj === "string") return obj;
    const lang = state && state.lang === "en" ? "en" : "zh";
    return obj[lang] || obj.zh || obj.en || "";
  }

  function fmtSgd(amount) {
    if (amount == null || isNaN(amount)) return "—";
    return "SGD " + Math.round(Number(amount)).toLocaleString("en-US");
  }

  global.VendorI18N = {
    I18N: I18N,
    t: t,
    bi: bi,
    fmtSgd: fmtSgd
  };
})(window);

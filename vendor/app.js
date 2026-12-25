/* ==========================================================================
   采购寻源与报价模拟工作台 — 主控制器、Hash 路由与深链、PC三栏/手机待办视图
   纯原生 JS 自包含，零外部请求，状态仅存内存（不持久化真实业务资料）
   ========================================================================== */
(function (global) {
  "use strict";

  const I18N = global.VendorI18N;
  const Data = global.VendorData;
  const Engine = global.VendorEngine;
  const Charts = global.VendorCharts;

  // 内联精简 SVG 图标集合（零外部图标依赖）
  const ICONS = {
    todo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    funnel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
    sourcing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    queue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>',
    rfq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>',
    quotes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    compare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    kb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    analytics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    notice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
    collapseLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15 9 12 12 15 15"/></svg>',
    collapseRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="13 9 16 12 13 15"/></svg>',
    drawer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="15" y1="4" x2="15" y2="20"/></svg>',
    alertInfo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7L19 3z"/></svg>'
  };

  const VALID_ROUTES = [
    "todo", "funnel", "sourcing", "queue", "rfq", "rfq-builder",
    "inbox", "quotes", "calendar", "compare", "kb", "analytics"
  ];

  // 纯内存状态（不写入浏览器持久化存储）
  let state = Data.createInitialState();
  let currentRoute = "funnel";
  let mobileMenuOpen = false;
  let mobileInspectorOpen = false;
  let mobileBannerDismissed = false;
  let mobileDropdownOpen = ""; // "" | "pkg" | "filter" | "sort" | "rfq_preset" (Vant DropdownMenu)
  let desktopSiderCollapsed = false; // AntD ProLayout 可折叠侧栏
  let desktopDrawerOpen = false;     // AntD 右侧滑出 Drawer（默认收起以释放全宽主工作区）
  let desktopBannerDismissed = false;
  let desktopDrawerTab = "overview"; // "overview" | "draft" | "audit"
  let tableDensity = "middle";       // "large" | "middle" | "small" (AntD ProTable 密度)
  let tablePage = 1;
  let tablePageSize = 20;            // 20 | 50 | 0(全部)
  let queueStatusFilter = "ALL"; // "ALL" | "confirmed" | "unknown" | "drafted" | "dnc"
  let listSortBy = "default"; // "default" | "score_desc" | "stage_desc"
  let globalSearchQuery = "";
  let compareViewMode = "matrix"; // "matrix" | "cards" on mobile
  let sourcingActiveTab = "url";  // "url" | "csv" on mobile
  let quotePasteOpen = false;     // collapsed by default on mobile
  let inspectorMobileTab = "overview"; // "overview" | "draft" | "audit"
  let pendingConfirmAction = null;
  let sourcingCsvBuffer = state.sampleCsv;
  let quotePasteBuffer = state.sampleQuoteText;
  let quoteFilterPkg = "ALL";
  let inboxFilterType = "ALL";
  let rfqBuilderSpec = Engine.buildDefaultRfqSpec(state, "PKG-CAR");
  let rfqBuilderOutputTab = "direct"; // "direct" | "targeting" | "prompt" | "sync"
  let rfqBuilderMobilePane = "form";  // "form" | "output"
  let rfqSyncPasteBuffer = "";

  function isMobileViewport() {
    return window.innerWidth <= 960;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function t(key) {
    return I18N.t(state, key);
  }

  function bi(obj) {
    return I18N.bi(state, obj);
  }

  function toast(msg, kind) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast " + (kind || "");
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3600);
  }

  function scrollPageToTop() {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    } catch (e) {
      window.scrollTo(0, 0);
    }
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }

  function scoreRankValue(score) {
    if (typeof score === "number") return score;
    const s = String(score || "").trim().toUpperCase();
    if (!s) return -1;
    const num = parseFloat(s);
    if (!isNaN(num)) return num;
    if (s === "A+") return 95;
    if (s === "A") return 90;
    if (s === "A-") return 85;
    if (s === "B+") return 80;
    if (s === "B") return 75;
    if (s === "C") return 60;
    return 0;
  }

  function sortRecordsForList(recs) {
    if (listSortBy === "default") return recs;
    return recs.slice().sort(function (a, b) {
      if (listSortBy === "score_desc") {
        return scoreRankValue(b.score) - scoreRankValue(a.score);
      }
      if (listSortBy === "stage_desc") {
        return Engine.STAGE_ORDER.indexOf(b.stage) - Engine.STAGE_ORDER.indexOf(a.stage);
      }
      return 0;
    });
  }

  function paginateRecords(recs) {
    if (tablePageSize <= 0 || recs.length <= tablePageSize) {
      return { items: recs, page: 1, totalPages: 1, start: recs.length ? 1 : 0, end: recs.length };
    }
    const totalPages = Math.max(1, Math.ceil(recs.length / tablePageSize));
    const safePage = Math.min(Math.max(1, tablePage), totalPages);
    tablePage = safePage;
    const startIdx = (safePage - 1) * tablePageSize;
    return {
      items: recs.slice(startIdx, startIdx + tablePageSize),
      page: safePage,
      totalPages: totalPages,
      start: startIdx + 1,
      end: Math.min(recs.length, startIdx + tablePageSize)
    };
  }

  function renderDesktopPagination(totalCount) {
    if (totalCount === 0) return "";
    const isEn = state.lang === "en";
    const p = paginateRecords(new Array(totalCount));
    const pageButtons = [];
    for (let i = 1; i <= p.totalPages; i++) {
      pageButtons.push(
        '<button type="button" class="ant-page-btn ' + (i === p.page ? "active" : "") + '" data-action="set-table-page" data-page="' + i + '">' + i + "</button>"
      );
    }
    return (
      '<div class="ant-pagination-bar">' +
      '<span class="ant-pagination-total">' +
      esc(isEn
        ? ("Showing " + p.start + "–" + p.end + " of " + totalCount + " items")
        : ("第 " + p.start + "–" + p.end + " 条 / 共 " + totalCount + " 条")) +
      "</span>" +
      '<div class="ant-pagination-controls">' +
      (p.totalPages > 1
        ? '<button type="button" class="ant-page-btn" ' + (p.page <= 1 ? "disabled" : "") + ' data-action="set-table-page" data-page="' + (p.page - 1) + '">‹</button>' +
          pageButtons.join("") +
          '<button type="button" class="ant-page-btn" ' + (p.page >= p.totalPages ? "disabled" : "") + ' data-action="set-table-page" data-page="' + (p.page + 1) + '">›</button>'
        : "") +
      '<select class="ant-page-size-select" data-action="set-table-pagesize" aria-label="' + esc(isEn ? "Page size" : "每页条数") + '">' +
      '<option value="20" ' + (tablePageSize === 20 ? "selected" : "") + ">" + esc(isEn ? "20 / page" : "20 条/页") + "</option>" +
      '<option value="50" ' + (tablePageSize === 50 ? "selected" : "") + ">" + esc(isEn ? "50 / page" : "50 条/页") + "</option>" +
      '<option value="0" ' + (tablePageSize === 0 ? "selected" : "") + ">" + esc(isEn ? "All" : "全部显示") + "</option>" +
      "</select>" +
      "</div></div>"
    );
  }

  function renderDesktopProTableToolbar(opts) {
    const isEn = state.lang === "en";
    const filterHtml = opts.filterHtml || "";
    return (
      '<div class="ant-pro-toolbar">' +
      '<div class="ant-pro-toolbar-left">' +
      '<span class="card-title">' + esc(opts.title) + "</span>" +
      '<span class="ant-count-tag">' + esc(opts.countLabel) + "</span>" +
      "</div>" +
      '<div class="ant-pro-toolbar-right">' +
      filterHtml +
      '<select class="ant-mini-select" data-action="set-list-sort-select" aria-label="' + esc(isEn ? "Sort" : "排序方式") + '">' +
      '<option value="default" ' + (listSortBy === "default" ? "selected" : "") + ">" + esc(isEn ? "Sort: Default" : "排序：默认实查") + "</option>" +
      '<option value="score_desc" ' + (listSortBy === "score_desc" ? "selected" : "") + ">" + esc(isEn ? "Sort: Top Score" : "排序：评分高→低") + "</option>" +
      '<option value="stage_desc" ' + (listSortBy === "stage_desc" ? "selected" : "") + ">" + esc(isEn ? "Sort: Top Stage" : "排序：阶段高→低") + "</option>" +
      "</select>" +
      '<div class="ant-density-group" role="group" aria-label="' + esc(isEn ? "Table density" : "表格密度") + '">' +
      [
        { key: "large", lbl: isEn ? "Relaxed" : "宽松" },
        { key: "middle", lbl: isEn ? "Default" : "中等" },
        { key: "small", lbl: isEn ? "Compact" : "紧凑" }
      ].map(function (d) {
        return '<button type="button" class="ant-density-btn ' + (tableDensity === d.key ? "active" : "") + '" data-action="set-table-density" data-density="' + d.key + '">' + esc(d.lbl) + "</button>";
      }).join("") +
      "</div></div></div>"
    );
  }

  function renderDesktopPageTabsHtml() {
    const pkgCounts = {};
    state.records.forEach(function (r) {
      pkgCounts[r.pkgId] = (pkgCounts[r.pkgId] || 0) + 1;
    });
    const tabs = [{ id: "ALL", label: t("allPackages"), count: state.records.length }].concat(
      state.packages.map(function (p) {
        return { id: p.id, label: bi(p.name) + " " + p.currentVersion, count: pkgCounts[p.id] || 0 };
      })
    );
    return (
      '<div class="ant-page-tabs" role="tablist" aria-label="' + esc(state.lang === "en" ? "Package Filter" : "采购包切换") + '">' +
      tabs.map(function (tab) {
        const active = state.pkgFilter === tab.id;
        return (
          '<button type="button" class="ant-page-tab ' + (active ? "active" : "") + '" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-action="set-pkg" data-pkg="' + tab.id + '">' +
          '<span>' + esc(tab.label) + "</span>" +
          '<span class="ant-tab-count">' + tab.count + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>"
    );
  }

  function matchesGlobalSearch(rec, extraText) {
    const q = (globalSearchQuery || "").trim().toLowerCase();
    if (!q) return true;
    const parts = [];
    if (rec) {
      parts.push(
        rec.id,
        rec.companyName && rec.companyName.zh,
        rec.companyName && rec.companyName.en,
        rec.contactName && rec.contactName.zh,
        rec.contactName && rec.contactName.en,
        rec.contactEmail,
        rec.phone,
        rec.wechat,
        rec.region && rec.region.zh,
        rec.scope,
        rec.rawStatus,
        rec.stage,
        rec.notes && rec.notes.zh,
        rec.notes && rec.notes.en
      );
    }
    if (extraText) parts.push(extraText);
    return parts.filter(Boolean).join(" ").toLowerCase().indexOf(q) >= 0;
  }

  function renderSearchBarHtml(matchedCount, totalCount) {
    const q = globalSearchQuery || "";
    const placeholder = state.lang === "en"
      ? "Search vendor, contact, phone, WeChat, status..."
      : "搜索供应商、联系人、电话、微信、状态、范围…";
    const countLabel = q.trim()
      ? (state.lang === "en" ? (matchedCount + " / " + totalCount) : ("命中 " + matchedCount + " / " + totalCount))
      : (state.lang === "en" ? (totalCount + " total") : ("共 " + totalCount + " 条"));
    return (
      '<div class="search-bar-wrap">' +
      '<div class="search-input-shell">' +
      '<span class="search-icon" aria-hidden="true">' + ICONS.search + "</span>" +
      '<input id="global-search-input" class="search-input" type="search" value="' + esc(q) + '" placeholder="' + esc(placeholder) + '" autocomplete="off" />' +
      (q ? '<button type="button" class="search-clear-btn" data-action="clear-search" aria-label="' + esc(state.lang === "en" ? "Clear search" : "清空搜索") + '">✕</button>' : "") +
      "</div>" +
      '<span class="search-count-pill">' + esc(countLabel) + "</span>" +
      "</div>"
    );
  }

  /* ---------------------- Hash 路由与深链管理 ---------------------- */
  function parseHash() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw || raw === "/") {
      return { route: isMobileViewport() ? "todo" : "funnel", params: {} };
    }
    const parts = raw.split("?");
    const route = parts[0].replace(/^\/+/, "").toLowerCase();
    const params = {};
    if (parts[1]) {
      parts[1].split("&").forEach(function (pair) {
        const kv = pair.split("=");
        if (kv[0]) {
          params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
        }
      });
    }
    return {
      route: VALID_ROUTES.indexOf(route) >= 0 ? route : (isMobileViewport() ? "todo" : "funnel"),
      params: params
    };
  }

  function navigate(route, params) {
    const r = VALID_ROUTES.indexOf(route) >= 0 ? route : "funnel";
    const queryParts = [];
    const p = params || {};
    const pkgVal = p.pkg !== undefined ? p.pkg : (state.pkgFilter !== "ALL" ? state.pkgFilter : "");
    if (pkgVal && pkgVal !== "ALL") queryParts.push("pkg=" + encodeURIComponent(pkgVal));
    if (p.record) queryParts.push("record=" + encodeURIComponent(p.record));
    if (p.strategy) queryParts.push("strategy=" + encodeURIComponent(p.strategy));
    if (p.stage && p.stage !== "ALL") queryParts.push("stage=" + encodeURIComponent(p.stage));
    if (p.q) queryParts.push("q=" + encodeURIComponent(p.q));

    const targetHash = "#/" + r + (queryParts.length ? "?" + queryParts.join("&") : "");
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    } else {
      applyHashAndRender();
    }
  }

  function applyHashAndRender() {
    const prevRoute = currentRoute;
    const prevPkg = state.pkgFilter;
    const parsed = parseHash();
    currentRoute = parsed.route;

    if (parsed.params.pkg) {
      const validPkg = parsed.params.pkg === "ALL" || Engine.getPackage(state, parsed.params.pkg);
      if (validPkg) state.pkgFilter = parsed.params.pkg;
    } else if (parsed.route === "kb" && parsed.params.q) {
      // 知识库按证据 ID/关键词深链跳转时，未指定采购包则自动跨包检索，避免因先前筛选隐藏目标证据
      state.pkgFilter = "ALL";
    }
    if (parsed.params.record && Engine.getRecord(state, parsed.params.record)) {
      state.selectedRecordId = parsed.params.record;
    }
    if (parsed.params.strategy && I18N.I18N.zh.strategies[parsed.params.strategy]) {
      state.selectedDraftStrategy = parsed.params.strategy;
    }
    if (parsed.params.stage) {
      state.stageFilter = parsed.params.stage;
    }
    if (parsed.params.q !== undefined) {
      state.kbQuery = parsed.params.q;
    }
    if (parsed.params.lang === "en" || parsed.params.lang === "zh") {
      state.lang = parsed.params.lang;
    }

    mobileMenuOpen = false;
    mobileDropdownOpen = "";
    if (currentRoute !== prevRoute || state.pkgFilter !== prevPkg) {
      tablePage = 1;
    }
    renderAll();

    // P0 修复：切换页面或采购包时立即重置滚动位置，彻底避免串页滚动
    if (currentRoute !== prevRoute || state.pkgFilter !== prevPkg) {
      scrollPageToTop();
    }
  }

  function copyCurrentDeepLink() {
    const url = window.location.href;
    copyTextToClipboard(url, t("deepLinkCopied"));
  }

  function fallbackCopyText(text, successMsg) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      toast(successMsg, "success");
    } catch (e) {
      toast(state.lang === "en" ? "Please select and copy from the text box." : "请在文本框中手动全选复制。", "info");
    }
  }

  function copyTextToClipboard(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(successMsg, "success");
      }).catch(function () {
        fallbackCopyText(text, successMsg);
      });
    } else {
      fallbackCopyText(text, successMsg);
    }
  }

  function downloadMarkdownFile(filename, content) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ---------------------- 辅助徽章渲染 ---------------------- */
  function deliveryBadge(status) {
    if (status === "confirmed") return '<span class="badge badge-success">' + esc(t("deliveryConfirmed")) + "</span>";
    if (status === "unknown") return '<span class="badge badge-unknown">' + esc(t("deliveryUnknown")) + "</span>";
    if (status === "bounced") return '<span class="badge badge-danger">' + esc(t("deliveryBounced")) + "</span>";
    return '<span class="badge badge-neutral">' + esc(t("deliveryNotSent")) + "</span>";
  }

  function deliveryStatusDot(status) {
    if (status === "confirmed") return '<span class="ant-status-badge"><span class="ant-status-dot success"></span>' + esc(t("deliveryConfirmed")) + "</span>";
    if (status === "unknown") return '<span class="ant-status-badge"><span class="ant-status-dot unknown"></span>' + esc(t("deliveryUnknown")) + "</span>";
    if (status === "bounced") return '<span class="ant-status-badge"><span class="ant-status-dot danger"></span>' + esc(t("deliveryBounced")) + "</span>";
    return '<span class="ant-status-badge"><span class="ant-status-dot neutral"></span>' + esc(t("deliveryNotSent")) + "</span>";
  }

  function replyBadge(replyType) {
    if (replyType === "substantive") return '<span class="badge badge-accent">' + esc(t("substantiveBadge")) + "</span>";
    if (replyType === "auto_reply") return '<span class="badge badge-warning">' + esc(t("autoReplyBadge")) + "</span>";
    if (replyType === "bounce") return '<span class="badge badge-danger">' + esc(t("bounceBadge")) + "</span>";
    return '<span class="badge badge-neutral">—</span>';
  }

  function pkgShortBadge(pkgId) {
    const p = Engine.getPackage(state, pkgId);
    if (!p) return "";
    return '<span class="badge badge-neutral">' + esc(bi(p.name)) + " " + esc(p.currentVersion) + "</span>";
  }

  function renderRoleSelectHtml() {
    return (
      '<select class="role-select" data-action="set-role" aria-label="' + esc(t("roleHint")) + '" title="' + esc(t("roleHint")) + '">' +
      '<option value="buyer" ' + (state.simRole === "buyer" ? "selected" : "") + ">" + esc(t("rolePrefix") + t("roleBuyer")) + "</option>" +
      '<option value="manager" ' + (state.simRole === "manager" ? "selected" : "") + ">" + esc(t("rolePrefix") + t("roleManager")) + "</option>" +
      "</select>"
    );
  }

  /* ---------------------- Vant 移动端下拉筛选栏 (DropdownMenu) ---------------------- */
  function renderMobileVantDropdownBar() {
    const isEn = state.lang === "en";
    const pkgCounts = {};
    state.records.forEach(function (r) {
      pkgCounts[r.pkgId] = (pkgCounts[r.pkgId] || 0) + 1;
    });
    const currentPkgObj = state.pkgFilter === "ALL" ? null : Engine.getPackage(state, state.pkgFilter);
    const pkgLabel = currentPkgObj
      ? bi(currentPkgObj.name)
      : (isEn ? "All Packages (" + state.records.length + ")" : "全部包 (" + state.records.length + ")");

    const items = [];
    if (currentRoute === "rfq-builder") {
      const presetPkg = rfqBuilderSpec.pkgId && rfqBuilderSpec.pkgId !== "CUSTOM"
        ? Engine.getPackage(state, rfqBuilderSpec.pkgId)
        : null;
      const presetLbl = presetPkg
        ? (isEn ? "Preset: " : "模板: ") + bi(presetPkg.name)
        : (isEn ? "Preset: Custom" : "模板: 自定义新建");
      items.push({ key: "rfq_preset", label: presetLbl, active: rfqBuilderSpec.pkgId !== "CUSTOM" });
      items.push({
        key: "filter",
        label: rfqBuilderMobilePane === "form"
          ? (isEn ? "View: Input Form" : "模式: 填需求")
          : (isEn ? "View: Outputs (4)" : "模式: 看结果 (4项)"),
        active: rfqBuilderMobilePane === "output"
      });
    } else {
      items.push({ key: "pkg", label: pkgLabel, active: state.pkgFilter !== "ALL" });
    }

    // 路由上下文筛选菜单
    if (currentRoute === "funnel") {
      const stageLbl = state.stageFilter === "ALL"
        ? (isEn ? "All Stages" : "全部阶段")
        : (state.stageFilter + " " + I18N.t(state, "stages." + state.stageFilter).name);
      items.push({ key: "filter", label: stageLbl, active: state.stageFilter !== "ALL" });
    } else if (currentRoute === "queue") {
      const qLabels = {
        ALL: isEn ? "All Status" : "全部状态",
        confirmed: t("deliveryConfirmed"),
        unknown: t("deliveryUnknown"),
        drafted: isEn ? "Has Draft" : "已有草稿",
        dnc: t("dncBadge")
      };
      items.push({ key: "filter", label: qLabels[queueStatusFilter] || qLabels.ALL, active: queueStatusFilter !== "ALL" });
    } else if (currentRoute === "inbox") {
      const inLbl = inboxFilterType === "ALL"
        ? (isEn ? "All Types" : "全部消息")
        : (inboxFilterType === "substantive" ? t("substantiveBadge") : t("autoReplyBadge"));
      items.push({ key: "filter", label: inLbl, active: inboxFilterType !== "ALL" });
    } else if (currentRoute === "compare") {
      items.push({
        key: "filter",
        label: compareViewMode === "matrix" ? (isEn ? "Matrix View" : "横向矩阵") : (isEn ? "Card View" : "卡片视图"),
        active: false
      });
    } else if (currentRoute === "todo") {
      items.push({
        key: "filter",
        label: state.simRole === "manager" ? (isEn ? "Role: Mgr" : "角色: 经理") : (isEn ? "Role: Buyer" : "角色: 专员"),
        active: state.simRole === "manager"
      });
    } else if (currentRoute === "sourcing") {
      items.push({
        key: "filter",
        label: sourcingActiveTab === "url" ? (isEn ? "Manual URL" : "手工 URL") : (isEn ? "Bulk CSV" : "CSV 导入"),
        active: false
      });
    }

    // 排序菜单（漏斗与队列支持按评分/阶段排序）
    if (currentRoute === "funnel" || currentRoute === "queue") {
      const sortLabels = {
        default: isEn ? "Default Sort" : "默认排序",
        score_desc: isEn ? "Top Score" : "评分高→低",
        stage_desc: isEn ? "Top Stage" : "阶段高→低"
      };
      items.push({ key: "sort", label: sortLabels[listSortBy] || sortLabels.default, active: listSortBy !== "default" });
    }

    // 构建展开面板内容
    let panelHtml = "";
    if (mobileDropdownOpen) {
      let options = [];
      if (mobileDropdownOpen === "rfq_preset") {
        state.packages.forEach(function (p) {
          options.push({
            action: "rfq-load-preset-direct", attr: 'data-pkg="' + p.id + '"',
            label: p.id + " · " + bi(p.name) + " (" + p.currentVersion + ")",
            selected: rfqBuilderSpec.pkgId === p.id
          });
        });
        options.push({
          action: "rfq-load-preset-direct", attr: 'data-pkg="CUSTOM"',
          label: isEn ? "Custom Blank RFQ Package" : "自定义空白新建采购包",
          selected: rfqBuilderSpec.pkgId === "CUSTOM"
        });
      } else if (mobileDropdownOpen === "pkg") {
        options.push({
          action: "set-pkg", attr: 'data-pkg="ALL"',
          label: (isEn ? "All Packages" : "全部采购包") + " (" + state.records.length + ")",
          selected: state.pkgFilter === "ALL"
        });
        state.packages.forEach(function (p) {
          options.push({
            action: "set-pkg", attr: 'data-pkg="' + p.id + '"',
            label: bi(p.name) + " · " + p.currentVersion + " (" + (pkgCounts[p.id] || 0) + ")",
            selected: state.pkgFilter === p.id
          });
        });
      } else if (mobileDropdownOpen === "filter") {
        if (currentRoute === "rfq-builder") {
          options = [
            { action: "rfq-set-mobile-pane", attr: 'data-pane="form"', label: isEn ? "1. Input Requirements" : "1. 填写采购需求与 MUST", selected: rfqBuilderMobilePane === "form" },
            { action: "rfq-set-mobile-pane", attr: 'data-pane="output"', label: isEn ? "2. View Outputs (RFQ / Targeting / GPT)" : "2. 查看直出 RFQ / 精准投放 / GPT Prompt", selected: rfqBuilderMobilePane === "output" }
          ];
        } else if (currentRoute === "funnel") {
          const m = Engine.computeFunnelMetrics(state, state.pkgFilter);
          options.push({ action: "set-stage-filter", attr: 'data-stage="ALL"', label: t("stageFilterAll") + " (" + m.total + ")", selected: state.stageFilter === "ALL" });
          Engine.STAGE_ORDER.forEach(function (code) {
            options.push({
              action: "set-stage-filter", attr: 'data-stage="' + code + '"',
              label: code + " · " + I18N.t(state, "stages." + code).name + " (" + m.stageCounts[code] + ")",
              selected: state.stageFilter === code
            });
          });
        } else if (currentRoute === "queue") {
          [
            { val: "ALL", lbl: isEn ? "All Status" : "全部状态" },
            { val: "confirmed", lbl: t("deliveryConfirmed") },
            { val: "unknown", lbl: t("deliveryUnknown") },
            { val: "drafted", lbl: isEn ? "Has Draft" : "已有模拟草稿" },
            { val: "dnc", lbl: t("dncBadge") }
          ].forEach(function (o) {
            options.push({ action: "set-queue-filter", attr: 'data-status="' + o.val + '"', label: o.lbl, selected: queueStatusFilter === o.val });
          });
        } else if (currentRoute === "inbox") {
          [
            { val: "ALL", lbl: isEn ? "All Messages" : "全部消息" },
            { val: "substantive", lbl: t("substantiveBadge") },
            { val: "auto_reply", lbl: t("autoReplyBadge") }
          ].forEach(function (o) {
            options.push({ action: "set-inbox-filter", attr: 'data-type="' + o.val + '"', label: o.lbl, selected: inboxFilterType === o.val });
          });
        } else if (currentRoute === "compare") {
          options = [
            { action: "set-compare-mode", attr: 'data-mode="matrix"', label: isEn ? "Side-by-Side Matrix (Recommended)" : "横向对比矩阵（推荐）", selected: compareViewMode === "matrix" },
            { action: "set-compare-mode", attr: 'data-mode="cards"', label: isEn ? "Compact Card List" : "紧凑卡片视图", selected: compareViewMode === "cards" }
          ];
        } else if (currentRoute === "todo") {
          options = [
            { action: "set-role-direct", attr: 'data-role="buyer"', label: t("roleBuyer") + (isEn ? " (Approval Locked)" : "（缺审批权限）"), selected: state.simRole === "buyer" },
            { action: "set-role-direct", attr: 'data-role="manager"', label: t("roleManager") + (isEn ? " (Demo)" : "（模拟审批）"), selected: state.simRole === "manager" }
          ];
        } else if (currentRoute === "sourcing") {
          options = [
            { action: "set-sourcing-tab", attr: 'data-tab="url"', label: isEn ? "Manual URL Entry" : "手工录入 URL", selected: sourcingActiveTab === "url" },
            { action: "set-sourcing-tab", attr: 'data-tab="csv"', label: isEn ? "Bulk CSV Import" : "CSV 批量导入", selected: sourcingActiveTab === "csv" }
          ];
        }
      } else if (mobileDropdownOpen === "sort") {
        options = [
          { action: "set-list-sort", attr: 'data-sort="default"', label: isEn ? "Default Order" : "默认实查顺序", selected: listSortBy === "default" },
          { action: "set-list-sort", attr: 'data-sort="score_desc"', label: isEn ? "Highest Score First" : "综合评分由高到低", selected: listSortBy === "score_desc" },
          { action: "set-list-sort", attr: 'data-sort="stage_desc"', label: isEn ? "Furthest Stage First" : "推进阶段由高到低", selected: listSortBy === "stage_desc" }
        ];
      }

      panelHtml =
        '<div class="van-dropdown-backdrop" data-action="close-dropdown"></div>' +
        '<div class="van-dropdown-panel" role="menu">' +
        options.map(function (opt) {
          return (
            '<button type="button" class="van-dropdown-option ' + (opt.selected ? "selected" : "") + '" role="menuitem" data-action="' + opt.action + '" ' + opt.attr + ">" +
            '<span>' + esc(opt.label) + "</span>" +
            (opt.selected ? '<span class="van-check-icon">' + ICONS.check + "</span>" : "") +
            "</button>"
          );
        }).join("") +
        "</div>";
    }

    return (
      '<div class="van-dropdown-wrap">' +
      '<div class="van-dropdown-bar">' +
      items.map(function (it) {
        const isOpen = mobileDropdownOpen === it.key;
        return (
          '<button type="button" class="van-dropdown-trigger ' + (isOpen ? "open" : "") + (it.active ? " filtered" : "") + '" data-action="toggle-dropdown" data-menu="' + it.key + '" aria-expanded="' + (isOpen ? "true" : "false") + '">' +
          '<span class="van-dropdown-label">' + esc(it.label) + "</span>" +
          '<span class="van-dropdown-caret">' + ICONS.chevron + "</span>" +
          "</button>"
        );
      }).join("") +
      "</div>" +
      panelHtml +
      "</div>"
    );
  }

  /* ---------------------- 顶部演示条 & Header & 导航 ---------------------- */
  function renderBannerAndHeader() {
    const mobile = isMobileViewport();
    const banner = document.getElementById("demo-banner");
    const routeTitles = {
      todo: t("navTodo"), funnel: t("navFunnel"), sourcing: t("navSourcing"),
      queue: t("navQueue"), rfq: t("navRfq"), "rfq-builder": t("navRfqBuilder"), inbox: t("navInbox"),
      quotes: t("navQuotes"), calendar: t("navCalendar"), compare: t("navCompare"),
      kb: t("navKb"), analytics: t("navAnalytics")
    };

    if ((mobile && mobileBannerDismissed) || (!mobile && desktopBannerDismissed)) {
      banner.classList.add("hidden");
    } else {
      banner.classList.remove("hidden");
      if (mobile) {
        const shortNotice = state.lang === "en"
          ? "2026-12-24 · 83 real vendors · in-memory UI"
          : "2026-12-24 实查数据 · 83家 · 仅本地内存";
        banner.innerHTML =
          '<div class="van-notice-bar">' +
          '<span class="van-notice-icon" aria-hidden="true">' + ICONS.notice + "</span>" +
          '<span class="demo-banner-compact-text">' + esc(shortNotice) + "</span>" +
          '<button type="button" class="banner-dismiss-btn" data-action="dismiss-banner" aria-label="' + esc(t("close")) + '">✕</button>' +
          "</div>";
      } else {
        banner.innerHTML =
          '<div class="demo-banner-left">' +
          '<span class="ant-alert-icon" aria-hidden="true">' + ICONS.alertInfo + "</span>" +
          '<span class="demo-pill">' + esc(t("demoBadge")) + "</span>" +
          "<span>" + esc(t("demoBannerText")) + "</span>" +
          "</div>" +
          '<div class="demo-banner-right">' +
          '<span>' + esc(t("desktopModeBadge")) + "</span>" +
          "<span>·</span>" +
          "<span>" + esc(t("demoBannerRight")) + "</span>" +
          '<button type="button" class="ant-alert-close" data-action="dismiss-desktop-banner" aria-label="' + esc(t("close")) + '">✕</button>' +
          "</div>";
      }
    }

    const header = document.getElementById("app-header");
    const langToggleHtml =
      '<div class="lang-toggle" role="group" aria-label="' + esc(state.lang === "en" ? "Language" : "语言切换") + '">' +
      '<button class="' + (state.lang === "zh" ? "active" : "") + '" data-action="set-lang" data-lang="zh">中</button>' +
      '<button class="' + (state.lang === "en" ? "active" : "") + '" data-action="set-lang" data-lang="en">EN</button>' +
      "</div>";

    if (mobile) {
      // Vant 风格：单行 NavBar (48px) + Vant DropdownMenu 下拉筛选条 (44px)
      header.innerHTML =
        '<div class="header-top-row van-nav-bar">' +
        '<div class="header-brand">' +
        '<div class="brand-mark">VW</div>' +
        '<div style="min-width:0;flex:1">' +
        '<div class="brand-title">' + esc(routeTitles[currentRoute] || t("appTitle")) + "</div>" +
        "</div>" +
        "</div>" +
        '<div class="header-quick-actions">' +
        langToggleHtml +
        '<button class="btn btn-sm van-nav-detail-btn" data-action="toggle-mobile-inspector">' + esc(t("openDetail")) + "</button>" +
        "</div>" +
        "</div>" +
        renderMobileVantDropdownBar();
      return;
    }

    // Ant Design ProLayout 顶栏：折叠触发 + 品牌 + 面包屑 | 全局控件 + 详情抽屉开关
    const selectedRec = Engine.getRecord(state, state.selectedRecordId);
    const drawerBtnLabel = state.lang === "en" ? "Inspector Drawer" : "检视抽屉";
    header.innerHTML =
      '<div class="ant-header-left">' +
      '<button type="button" class="ant-icon-btn" data-action="toggle-sider" aria-label="' + esc(state.lang === "en" ? "Toggle Sidebar" : "折叠或展开侧边栏") + '" title="' + esc(state.lang === "en" ? "Toggle Sidebar" : "折叠/展开侧边栏") + '">' +
      (desktopSiderCollapsed ? ICONS.collapseRight : ICONS.collapseLeft) +
      "</button>" +
      '<div class="header-brand">' +
      '<div class="brand-mark">VW</div>' +
      '<div class="brand-title">' + esc(t("appTitle")) + "</div>" +
      "</div>" +
      '<nav class="ant-breadcrumb" aria-label="Breadcrumb">' +
      '<span class="ant-breadcrumb-sep">/</span>' +
      '<span class="ant-breadcrumb-current">' + esc(routeTitles[currentRoute] || t("navFunnel")) + "</span>" +
      "</nav>" +
      "</div>" +
      '<div class="header-controls">' +
      renderRoleSelectHtml() +
      '<div class="lang-toggle" role="group" aria-label="' + esc(state.lang === "en" ? "Language" : "语言切换") + '">' +
      '<button class="' + (state.lang === "zh" ? "active" : "") + '" data-action="set-lang" data-lang="zh">中文</button>' +
      '<button class="' + (state.lang === "en" ? "active" : "") + '" data-action="set-lang" data-lang="en">EN</button>' +
      "</div>" +
      '<button class="btn btn-sm" data-action="copy-deeplink">' + esc(t("copyDeepLink")) + "</button>" +
      '<button class="btn btn-sm btn-warning" data-action="reset-demo">' + esc(t("resetBtn")) + "</button>" +
      '<button class="btn btn-sm ' + (desktopDrawerOpen ? "btn-primary" : "ant-drawer-trigger-btn") + '" data-action="toggle-desktop-drawer" title="' + esc(selectedRec ? bi(selectedRec.companyName) : drawerBtnLabel) + '">' +
      ICONS.drawer +
      "<span>" + esc(drawerBtnLabel) + "</span>" +
      "</button>" +
      "</div>";
  }

  function renderLeftSidebar() {
    const mobile = isMobileViewport();
    const sidebar = document.getElementById("left-sidebar");
    sidebar.className = "left-sidebar" + (mobileMenuOpen ? " open" : "") + (!mobile && desktopSiderCollapsed ? " collapsed" : "");

    const metrics = Engine.computeFunnelMetrics(state, state.pkgFilter);
    const todos = Engine.buildMobileTodos(state, mobile);
    const unreadInbox = state.inbox.filter(function (m) {
      return !m.read && (state.pkgFilter === "ALL" || m.pkgId === state.pkgFilter);
    }).length;
    const dueRem = state.reminders.filter(function (r) {
      return (r.status === "overdue" || r.status === "today") && (state.pkgFilter === "ALL" || r.pkgId === state.pkgFilter);
    }).length;
    const openGaps = state.quotes.reduce(function (acc, q) {
      if (state.pkgFilter !== "ALL" && q.pkgId !== state.pkgFilter) return acc;
      return acc + q.missingItems.filter(function (m) { return !m.resolved; }).length;
    }, 0);
    const invalidatedDrafts = state.drafts.filter(function (d) {
      return d.status === "invalidated" && (state.pkgFilter === "ALL" || d.pkgId === state.pkgFilter);
    }).length;

    const groups = [
      {
        label: t("navGroupCore"),
        items: [
          { route: "todo", icon: ICONS.todo, label: t("navTodo"), badge: todos.length, badgeCls: todos.length ? "warn" : "" },
          { route: "funnel", icon: ICONS.funnel, label: t("navFunnel"), badge: metrics.total, badgeCls: "" },
          { route: "sourcing", icon: ICONS.sourcing, label: t("navSourcing"), badge: "", badgeCls: "" }
        ]
      },
      {
        label: t("navGroupOps"),
        items: [
          { route: "queue", icon: ICONS.queue, label: t("navQueue"), badge: invalidatedDrafts ? (invalidatedDrafts + "!") : "", badgeCls: invalidatedDrafts ? "danger" : "" },
          { route: "rfq", icon: ICONS.rfq, label: t("navRfq"), badge: state.packages.length, badgeCls: "" },
          { route: "rfq-builder", icon: ICONS.sparkle, label: t("navRfqBuilder"), badge: "NEW", badgeCls: "warn" },
          { route: "inbox", icon: ICONS.inbox, label: t("navInbox"), badge: unreadInbox || "", badgeCls: unreadInbox ? "warn" : "" },
          { route: "quotes", icon: ICONS.quotes, label: t("navQuotes"), badge: openGaps || "", badgeCls: openGaps ? "warn" : "" },
          { route: "calendar", icon: ICONS.calendar, label: t("navCalendar"), badge: dueRem || "", badgeCls: dueRem ? "danger" : "" }
        ]
      },
      {
        label: t("navGroupGov"),
        items: [
          { route: "compare", icon: ICONS.compare, label: t("navCompare"), badge: "", badgeCls: "" },
          { route: "kb", icon: ICONS.kb, label: t("navKb"), badge: state.kbItems.length, badgeCls: "" },
          { route: "analytics", icon: ICONS.analytics, label: t("navAnalytics"), badge: "3", badgeCls: "" }
        ]
      }
    ];

    const drawerHeaderHtml = mobile
      ? '<div class="drawer-header">' +
        '<div class="header-brand"><div class="brand-mark">VW</div><div class="brand-title">' + esc(state.lang === "en" ? "Menu & Controls" : "功能导航与设置") + "</div></div>" +
        '<button class="btn btn-sm drawer-close-btn" data-action="close-drawers" aria-label="' + esc(t("close")) + '">✕</button>' +
        "</div>" +
        '<div class="drawer-tools-card">' +
        '<div class="nav-group-label" style="padding:0 0 6px">' + esc(state.lang === "en" ? "Workbench Controls" : "工作台控制") + "</div>" +
        renderRoleSelectHtml() +
        '<div class="drawer-tools-actions mt-6">' +
        '<button class="btn btn-sm" data-action="copy-deeplink">' + esc(t("copyDeepLink")) + "</button>" +
        '<button class="btn btn-sm btn-warning" data-action="reset-demo">' + esc(t("resetBtn")) + "</button>" +
        "</div></div>"
      : "";

    sidebar.innerHTML =
      drawerHeaderHtml +
      groups.map(function (g) {
        return (
          '<div class="ant-nav-group"><div class="nav-group-label">' + esc(g.label) + '</div><ul class="nav-list">' +
          g.items.map(function (item) {
            return (
              '<li><button class="nav-item ' + (currentRoute === item.route ? "active" : "") + '" data-action="nav" data-route="' + item.route + '" title="' + esc(item.label) + '">' +
              '<span class="nav-item-main">' + item.icon + '<span class="nav-item-label">' + esc(item.label) + "</span></span>" +
              (item.badge !== "" ? '<span class="nav-badge ' + item.badgeCls + '">' + esc(item.badge) + "</span>" : "") +
              "</button></li>"
            );
          }).join("") +
          "</ul></div>"
        );
      }).join("") +
      '<div class="sidebar-card">' +
      '<div class="sidebar-card-title"><span>' + esc(state.lang === "en" ? "Live Intersection KPI" : "实时交集口径") + "</span>" +
      '<span class="badge badge-accent">2026-12-24</span></div>' +
      '<div class="sidebar-stat-row"><span>' + esc(t("kpiConfirmedDelivered")) + "</span><strong>" + metrics.confirmedDelivered.length + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(t("kpiUnknownDelivered")) + '</span><strong style="color:var(--unknown)">' + metrics.unknownDelivered.length + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(state.lang === "en" ? "Confirmed ∩ Reply" : "确认送达∩实质回复") + "</span><strong>" + metrics.confirmedAndSubstantive.length + " (" + I18N.fmtPct(metrics.substantiveRate) + ")</strong></div>" +
      "</div>" +
      (!mobile
        ? '<button type="button" class="ant-sider-collapse-footer" data-action="toggle-sider" title="' + esc(state.lang === "en" ? "Collapse / Expand Menu" : "收起或展开导航") + '">' +
          (desktopSiderCollapsed ? ICONS.collapseRight : ICONS.collapseLeft) +
          '<span class="nav-item-label">' + esc(state.lang === "en" ? "Collapse Menu" : "收起侧边栏") + "</span></button>"
        : "");
  }

  function renderMobileBottomNav() {
    const nav = document.getElementById("mobile-bottom-nav");
    const todos = Engine.buildMobileTodos(state, isMobileViewport());
    const dueRem = state.reminders.filter(function (r) {
      return r.status === "overdue" || r.status === "today";
    }).length;

    const directRoutes = ["todo", "funnel", "queue", "calendar"];
    const tabs = [
      { route: "todo", icon: ICONS.todo, label: state.lang === "en" ? "Todo" : "待办", dot: todos.length },
      { route: "funnel", icon: ICONS.funnel, label: state.lang === "en" ? "Funnel" : "漏斗", dot: 0 },
      { route: "queue", icon: ICONS.queue, label: state.lang === "en" ? "Queue" : "队列", dot: 0 },
      { route: "calendar", icon: ICONS.calendar, label: state.lang === "en" ? "Follow" : "跟进", dot: dueRem },
      { route: "_menu", icon: ICONS.menu, label: state.lang === "en" ? "More" : "更多", dot: 0 }
    ];

    nav.innerHTML = tabs.map(function (tab) {
      const isActive = tab.route === "_menu"
        ? (mobileMenuOpen || directRoutes.indexOf(currentRoute) < 0)
        : (!mobileMenuOpen && tab.route === currentRoute);
      return (
        '<button class="mobile-nav-btn ' + (isActive ? "active" : "") + '" data-action="' + (tab.route === "_menu" ? "toggle-mobile-menu" : "nav") + '" data-route="' + tab.route + '">' +
        tab.icon +
        "<span>" + esc(tab.label) + "</span>" +
        (tab.dot > 0 ? '<span class="mobile-nav-dot">' + tab.dot + "</span>" : "") +
        "</button>"
      );
    }).join("");
  }

  /* ---------------------- 视图 0：手机待办中心 (#/todo) ---------------------- */
  function renderTodoView() {
    const mobile = isMobileViewport();
    const allTodos = Engine.buildMobileTodos(state, mobile);
    const todos = allTodos.filter(function (item) {
      const rec = Engine.getRecord(state, item.recordId);
      return matchesGlobalSearch(rec, (item.title && item.title.zh) + " " + (item.title && item.title.en) + " " + (item.detail && item.detail.zh));
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("todoTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("todoDesc")) + "</p>") +
      "</div>" +
      '<div class="view-actions">' +
      '<span class="badge ' + (mobile ? "badge-danger" : "badge-accent") + '">' + esc(mobile ? (state.simRole === "manager" ? (state.lang === "en" ? "Mgr" : "经理") : (state.lang === "en" ? "Buyer" : "专员")) : t("desktopModeBadge")) + "</span>" +
      (mobile ? '<button class="btn btn-sm" data-action="quick-toggle-role">' + esc(state.lang === "en" ? "Switch Role" : "切角色") + "</button>" : '<button class="btn btn-sm" data-action="nav" data-route="funnel">' + esc(t("navFunnel")) + "</button>") +
      "</div></div>" +
      renderSearchBarHtml(todos.length, allTodos.length) +
      (mobile
        ? '<div class="callout callout-warning compact-callout"><strong>⚠</strong><div>' + esc(state.lang === "en" ? "Mobile gate: approval locked for missing perm or complex deviation." : "移动端门禁：缺审批权限或存在复杂偏离时禁止审批。") + "</div></div>"
        : '<div class="callout callout-info"><strong>ℹ</strong><div>' +
          esc(state.lang === "en"
            ? "Resize viewport ≤960px to test strict mobile approval lock for missing permissions or complex deviations."
            : "将浏览器窗口缩窄至 ≤960px 手机视口，即可实时触发“缺权限及复杂偏离移动端禁批”强制门禁。") +
          "</div></div>") +
      (todos.length === 0
        ? '<div class="card text-muted">' + esc(globalSearchQuery.trim() ? (state.lang === "en" ? "No matching todo items." : "未找到匹配的待办事项。") : t("todoEmpty")) + "</div>"
        : '<div class="todo-list">' +
          todos.map(function (item) {
            let actionHtml = "";
            if (item.kind === "draft_approval") {
              const gate = item.gate;
              actionHtml =
                '<div class="card-action-row">' +
                '<button class="btn btn-sm btn-success" ' + (!gate.allowed ? "disabled" : "") + ' data-action="approve-draft" data-draft="' + item.draftId + '">' +
                esc(t("approveDraftBtn")) +
                "</button>" +
                '<button class="btn btn-sm" data-action="inspect-record" data-record="' + item.recordId + '" data-tab="draft">' + esc(t("openDetail")) + "</button>" +
                "</div>" +
                (!gate.allowed
                  ? '<div class="callout callout-danger compact-callout" style="margin:6px 0 0"><strong>⛔</strong><div>' +
                    gate.reasons.map(function (r) { return esc(bi(r)); }).join(" · ") +
                    "</div></div>"
                  : "");
            } else if (item.kind === "unknown_delivery") {
              actionHtml =
                '<div class="card-action-row">' +
                '<button class="btn btn-sm btn-primary" data-action="set-delivery" data-record="' + item.recordId + '" data-delivery="confirmed">' + esc(t("markConfirmed")) + "</button>" +
                '<button class="btn btn-sm btn-danger-outline" data-action="set-delivery" data-record="' + item.recordId + '" data-delivery="bounced">' + esc(t("markBounced")) + "</button>" +
                "</div>";
            } else if (item.kind === "reminder") {
              actionHtml =
                '<div class="card-action-row">' +
                '<button class="btn btn-sm btn-primary" data-action="done-reminder" data-rem="' + item.reminderId + '">' + esc(t("markDone")) + "</button>" +
                '<button class="btn btn-sm" data-action="inspect-record" data-record="' + item.recordId + '">' + esc(t("openDetail")) + "</button>" +
                "</div>";
            } else if (item.kind === "quote_gap") {
              actionHtml =
                '<div class="card-action-row">' +
                '<button class="btn btn-sm btn-primary" data-action="draft-gap" data-record="' + item.recordId + '">' + esc(t("generateCompleteDraft")) + "</button>" +
                '<button class="btn btn-sm" data-action="nav" data-route="quotes">' + esc(t("navQuotes")) + "</button>" +
                "</div>";
            }

            return (
              '<div class="todo-card ' + item.priority + '" data-action="inspect-record" data-record="' + item.recordId + '">' +
              '<div class="compact-card-head">' +
              '<div class="fw-700 compact-card-title">' + esc(bi(item.title)) + "</div>" +
              pkgShortBadge(item.pkgId) +
              "</div>" +
              '<div class="compact-card-sub">' + esc(bi(item.detail)) + "</div>" +
              actionHtml +
              "</div>"
            );
          }).join("") +
          "</div>")
    );
  }

  /* ---------------------- 视图 1：漏斗与送达未知独列 (#/funnel) ---------------------- */
  function renderFunnelView() {
    const mobile = isMobileViewport();
    const metrics = Engine.computeFunnelMetrics(state, state.pkgFilter);
    const stageRecs = Engine.getFilteredRecords(state, state.pkgFilter).filter(function (r) {
      return state.stageFilter === "ALL" || r.stage === state.stageFilter;
    });
    const recs = sortRecordsForList(stageRecs.filter(function (r) { return matchesGlobalSearch(r); }));

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("funnelTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("funnelDesc")) + "</p>") +
      "</div>" +
      '<div class="view-actions">' +
      '<button class="btn btn-sm btn-primary" data-action="nav" data-route="sourcing">+ ' + esc(t("navSourcing")) + "</button>" +
      "</div></div>" +
      renderSearchBarHtml(recs.length, stageRecs.length) +
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiTotalRecords")) + '</div><div class="kpi-value">' + metrics.total + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Unique Package × Company" : "按采购包×企业复合去重") + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiConfirmedDelivered")) + '</div><div class="kpi-value">' + metrics.confirmedDelivered.length + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Denominator for reply rate" : "实质回复率有效分母") + "</div></div>" +
      '<div class="kpi-card highlight-unknown"><div class="kpi-label" style="color:var(--unknown)">' + esc(t("kpiUnknownDelivered")) + '</div><div class="kpi-value" style="color:var(--unknown)">' + metrics.unknownDelivered.length + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Isolated column, excluded" : "独立成列，不混入确认送达") + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiSubstantiveRate")) + '</div><div class="kpi-value" style="color:var(--accent)">' + esc(I18N.fmtPct(metrics.substantiveRate)) + '</div><div class="kpi-meta">' + esc(metrics.confirmedAndSubstantive.length + " ÷ " + metrics.confirmedDelivered.length) + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiComparableReady")) + '</div><div class="kpi-value" style="color:var(--success)">' + metrics.comparableQualifiedCount + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Same-Rev + All MUST Pass" : "同版对齐且 MUST 全过") + "</div></div>" +
      "</div>" +
      '<div class="card mb-12"><div class="chart-box">' + Charts.renderFunnelSvg(state, metrics) + "</div></div>" +
      '<div class="funnel-layout">' +
      '<div><div class="stage-grid">' +
      Engine.STAGE_ORDER.map(function (code) {
        const st = I18N.t(state, "stages." + code);
        const active = state.stageFilter === code;
        return (
          '<div class="stage-card ' + (active ? "active" : "") + '" data-action="set-stage-filter" data-stage="' + (active ? "ALL" : code) + '">' +
          '<div class="flex-between"><span class="stage-code">' + code + '</span><span class="stage-count">' + metrics.stageCounts[code] + "</span></div>" +
          '<div class="stage-name">' + esc(st.name) + "</div>" +
          '<div class="stage-sub">' + esc(st.desc) + "</div>" +
          "</div>"
        );
      }).join("") +
      "</div></div>" +
      '<div class="unknown-column">' +
      '<div class="unknown-column-title"><span>' + esc(t("unknownColTitle")) + '</span><span class="badge badge-unknown">' + metrics.unknownDelivered.length + "</span></div>" +
      '<div class="text-xs text-secondary">' + esc(t("unknownColDesc")) + "</div>" +
      (metrics.unknownDelivered.length === 0
        ? '<div class="text-xs text-muted">' + esc(state.lang === "en" ? "None currently." : "当前无送达未知记录。") + "</div>"
        : metrics.unknownDelivered.map(function (u) {
            return (
              '<div class="unknown-item" data-action="inspect-record" data-record="' + u.id + '">' +
              '<div class="fw-700">' + esc(bi(u.companyName)) + "</div>" +
              '<div class="text-xs text-muted mt-6">' + esc(u.pkgId + " · " + u.stage + " · " + (u.lastSentDate || "—")) + "</div>" +
              '<div class="flex-row mt-6">' +
              '<button class="btn btn-xs btn-success" data-action="set-delivery" data-record="' + u.id + '" data-delivery="confirmed">' + esc(t("markConfirmed")) + "</button>" +
              '<button class="btn btn-xs btn-danger-outline" data-action="set-delivery" data-record="' + u.id + '" data-delivery="bounced">' + esc(t("markBounced")) + "</button>" +
              "</div></div>"
            );
          }).join("")) +
      "</div></div>" +
      '<div class="card">' +
      (mobile
        ? '<div class="toolbar">' +
          '<div class="card-title">' + esc(state.lang === "en" ? "Package × Company Records" : "采购包 × 企业明细") + " (" + recs.length + ")</div>" +
          '<div class="filter-group">' +
          '<button class="pill-btn ' + (state.stageFilter === "ALL" ? "active" : "") + '" data-action="set-stage-filter" data-stage="ALL">' + esc(t("stageFilterAll")) + "</button>" +
          "</div></div>" +
          (recs.length === 0
            ? '<div class="text-muted text-sm">' + esc(state.lang === "en" ? "No matching vendors." : "未找到匹配的供应商记录。") + "</div>"
            : '<div class="mobile-record-list">' +
              recs.map(function (r) {
                const selected = state.selectedRecordId === r.id;
                const stInfo = I18N.t(state, "stages." + r.stage);
                const canAdvance = Engine.STAGE_ORDER.indexOf(r.stage) < 7 && !r.dnc;
                const metaContact = [bi(r.contactName), r.phone || r.wechat || (r.contactEmail !== "—" ? r.contactEmail : "")].filter(Boolean).join(" · ");
                return (
                  '<div class="mobile-record-card ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
                  '<div class="compact-card-head">' +
                  '<div class="fw-700 compact-card-title">' + esc(bi(r.companyName)) + "</div>" +
                  '<div class="compact-head-pills">' +
                  (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? "p" : "分") : "")) + "</span>" : "") +
                  '<span class="badge badge-accent">' + esc(r.stage + " " + stInfo.name) + "</span>" +
                  "</div></div>" +
                  '<div class="compact-inline-meta">' +
                  pkgShortBadge(r.pkgId) +
                  deliveryBadge(r.deliveryStatus) +
                  (r.replyType && r.replyType !== "none" ? replyBadge(r.replyType) : "") +
                  (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
                  (r.rawStatus ? '<span class="compact-status-text">' + esc(r.rawStatus) + "</span>" : "") +
                  "</div>" +
                  (metaContact ? '<div class="compact-card-sub">' + esc(metaContact) + "</div>" : "") +
                  '<div class="card-action-row">' +
                  (canAdvance ? '<button class="btn btn-sm" data-action="advance-stage" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Advance" : "推进阶段") + "</button>" : "") +
                  '<button class="btn btn-sm btn-primary" data-action="open-queue-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Draft" : "六策略拟稿") + "</button>" +
                  "</div></div>"
                );
              }).join("") +
              "</div>")
        : (function () {
            const pageData = paginateRecords(recs);
            const stageSelectHtml =
              '<select class="ant-mini-select" data-action="set-stage-filter-select" aria-label="' + esc(t("stageCol")) + '">' +
              '<option value="ALL" ' + (state.stageFilter === "ALL" ? "selected" : "") + ">" + esc(t("stageFilterAll")) + "</option>" +
              Engine.STAGE_ORDER.map(function (c) {
                return '<option value="' + c + '" ' + (state.stageFilter === c ? "selected" : "") + ">" + esc(c + " · " + I18N.t(state, "stages." + c).name) + "</option>";
              }).join("") +
              "</select>";
            return (
              renderDesktopProTableToolbar({
                title: state.lang === "en" ? "Package × Company Records" : "采购包 × 企业明细",
                countLabel: recs.length + (state.lang === "en" ? " records" : " 家"),
                filterHtml: stageSelectHtml
              }) +
              '<div class="table-wrap"><table class="data-table ant-density-' + esc(tableDensity) + '"><thead><tr>' +
              "<th>" + esc(t("vendorCol")) + "</th>" +
              "<th>" + esc(t("stageCol")) + "</th>" +
              "<th>" + esc(t("deliveryCol")) + "</th>" +
              "<th>" + esc(t("replyCol")) + "</th>" +
              "<th>" + esc(t("experimentCol")) + "</th>" +
              "<th>" + esc(t("actionCol")) + "</th>" +
              "</tr></thead><tbody>" +
              (pageData.items.length === 0
                ? '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:28px">' + esc(state.lang === "en" ? "No matching vendors." : "未找到匹配的供应商记录。") + "</td></tr>"
                : pageData.items.map(function (r) {
                    const selected = state.selectedRecordId === r.id;
                    const stInfo = I18N.t(state, "stages." + r.stage);
                    const canAdvance = Engine.STAGE_ORDER.indexOf(r.stage) < 7 && !r.dnc;
                    return (
                      '<tr class="clickable ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
                      '<td><div class="fw-700">' + esc(bi(r.companyName)) + "</div>" +
                      '<div class="flex-row mt-6">' + pkgShortBadge(r.pkgId) +
                      (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? " pts" : "分") : "")) + "</span>" : "") +
                      (r.rawStatus ? '<span class="badge badge-neutral">' + esc(r.rawStatus) + "</span>" : "") +
                      (r.crossPackage ? '<span class="badge badge-accent">' + esc(state.lang === "en" ? "Cross-Pkg" : "跨包复用") + "</span>" : "") +
                      (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
                      (Engine.hasComplexDeviation(state, r) ? '<span class="badge badge-warning">' + esc(t("complexDeviationTag")) + "</span>" : "") +
                      "</div></td>" +
                      '<td><span class="badge badge-accent">' + r.stage + " · " + esc(stInfo.name) + "</span></td>" +
                      "<td>" + deliveryStatusDot(r.deliveryStatus) + "</td>" +
                      "<td>" + replyBadge(r.replyType) + "</td>" +
                      '<td><span class="cell-mono">' + esc(r.experimentArm) + "</span></td>" +
                      '<td><div class="ant-link-actions">' +
                      '<button type="button" class="ant-link-btn" data-action="inspect-record" data-record="' + r.id + '" data-tab="overview">' + esc(state.lang === "en" ? "Details" : "详情") + "</button>" +
                      (canAdvance ? '<span class="ant-link-sep"></span><button type="button" class="ant-link-btn" data-action="advance-stage" data-record="' + r.id + '">' + esc(t("advanceStage")) + "</button>" : "") +
                      '<span class="ant-link-sep"></span><button type="button" class="ant-link-btn primary" data-action="open-queue-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Draft" : "拟稿") + "</button>" +
                      "</div></td></tr>"
                    );
                  }).join("")) +
              "</tbody></table></div>" +
              renderDesktopPagination(recs.length)
            );
          })()) +
      "</div>"
    );
  }

  /* ---------------------- 视图 2：合法寻源 URL / CSV 手工导入去重 (#/sourcing) ---------------------- */
  function renderSourcingView() {
    const mobile = isMobileViewport();
    const rep = state.lastDedupReport;

    const urlCardHtml =
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("urlFormTitle")) + "</h2></div>" +
      '<form id="url-sourcing-form" class="form-grid">' +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldPackage")) + '</label><select class="select" name="pkgId">' +
      state.packages.map(function (p) {
        return '<option value="' + p.id + '">' + esc(p.id + " · " + bi(p.name)) + "</option>";
      }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldExperiment")) + '</label><select class="select" name="experimentArm">' +
      '<option value="EXP-A">EXP-A</option><option value="EXP-B" selected>EXP-B</option><option value="EXP-C">EXP-C</option></select></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(t("fieldCompanyZh")) + '</label><input class="input" name="companyZh" required placeholder="如：深圳某某精密科技" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(t("fieldSourceUrl")) + '</label><input class="input" name="sourceUrl" required placeholder="https://vendor.example.com" /></div>' +
      (mobile
        ? '<details class="form-field full mobile-optional-fields">' +
          '<summary class="mobile-optional-summary">' + esc(state.lang === "en" ? "+ Optional fields (EN Name, Contact, Email, Region)" : "+ 展开选填项（英文名 / 联系人 / 邮箱 / 地区）") + "</summary>" +
          '<div class="form-grid mt-10">' +
          '<div class="form-field full"><label class="form-label">' + esc(t("fieldCompanyEn")) + '</label><input class="input" name="companyEn" placeholder="Optional EN name" /></div>' +
          '<div class="form-field"><label class="form-label">' + esc(t("fieldContactName")) + '</label><input class="input" name="contactName" placeholder="联系人" /></div>' +
          '<div class="form-field"><label class="form-label">' + esc(t("fieldRegion")) + '</label><input class="input" name="region" value="新加坡 / Singapore" /></div>' +
          '<div class="form-field full"><label class="form-label">' + esc(t("fieldContactEmail")) + '</label><input class="input" name="contactEmail" placeholder="sales@vendor.com" /></div>' +
          "</div></details>"
        : '<div class="form-field"><label class="form-label">' + esc(t("fieldCompanyEn")) + '</label><input class="input" name="companyEn" placeholder="e.g., Precision Tech Ltd" /></div>' +
          '<div class="form-field"><label class="form-label">' + esc(t("fieldContactName")) + '</label><input class="input" name="contactName" placeholder="联系人" /></div>' +
          '<div class="form-field"><label class="form-label">' + esc(t("fieldContactEmail")) + '</label><input class="input" name="contactEmail" placeholder="sales@vendor.com" /></div>' +
          '<div class="form-field"><label class="form-label">' + esc(t("fieldRegion")) + '</label><input class="input" name="region" value="新加坡 / Singapore" /></div>') +
      '<div class="form-field full"><button type="submit" class="btn btn-primary mobile-btn-full">' + esc(t("submitUrlEntry")) + "</button></div>" +
      "</form></div>";

    const csvCardHtml =
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("csvFormTitle")) + '</h2>' +
      '<button class="btn btn-xs" data-action="fill-sample-csv">' + esc(t("loadSampleCsv")) + "</button></div>" +
      '<textarea id="csv-import-input" class="textarea" style="min-height:' + (mobile ? "140px" : "190px") + '">' + esc(sourcingCsvBuffer) + "</textarea>" +
      '<div class="flex-between mt-10">' +
      '<span class="text-xs text-muted csv-cols-hint">Cols: package_id,company_zh,company_en,source_url,contact_name,contact_email,region,experiment_arm</span>' +
      '<button class="btn btn-primary ' + (mobile ? "mobile-btn-full" : "") + '" data-action="run-csv-import">' + esc(t("runCsvImport")) + "</button>" +
      "</div></div>";

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("sourcingTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("sourcingDesc")) + "</p>") +
      "</div></div>" +
      '<div class="callout callout-info compact-callout"><strong>🔒</strong><div>' + esc(t("dedupRuleBanner")) + "</div></div>" +
      (mobile
        ? '<div class="seg-tabs mb-12" role="tablist">' +
          '<button class="seg-tab ' + (sourcingActiveTab === "url" ? "active" : "") + '" data-action="set-sourcing-tab" data-tab="url">' + esc(state.lang === "en" ? "Manual URL" : "手工录入 URL") + "</button>" +
          '<button class="seg-tab ' + (sourcingActiveTab === "csv" ? "active" : "") + '" data-action="set-sourcing-tab" data-tab="csv">' + esc(state.lang === "en" ? "Bulk CSV" : "CSV 批量导入") + "</button>" +
          "</div>" +
          (sourcingActiveTab === "url" ? urlCardHtml : csvCardHtml)
        : '<div class="form-grid">' + urlCardHtml + csvCardHtml + "</div>") +
      (rep
        ? '<div class="card mt-14">' +
          '<div class="card-header"><h2 class="card-title">' + esc(t("dedupReportTitle")) + "</h2></div>" +
          '<div class="kpi-grid">' +
          '<div class="kpi-card"><div class="kpi-label">' + esc(t("dedupAdded")) + '</div><div class="kpi-value text-success">' + rep.added.length + "</div></div>" +
          '<div class="kpi-card"><div class="kpi-label">' + esc(t("dedupBlocked")) + '</div><div class="kpi-value text-danger">' + rep.blockedSamePkg.length + "</div></div>" +
          '<div class="kpi-card"><div class="kpi-label">' + esc(t("dedupCrossPkg")) + '</div><div class="kpi-value" style="color:var(--accent)">' + rep.crossPackageAllowed.length + "</div></div>" +
          '<div class="kpi-card"><div class="kpi-label">' + esc(t("dedupInvalid")) + '</div><div class="kpi-value text-warning">' + rep.invalidRows.length + "</div></div>" +
          "</div>" +
          (rep.blockedSamePkg.length
            ? '<div class="callout callout-danger"><strong>⛔ ' + esc(t("dedupBlocked")) + ':</strong><div>' +
              rep.blockedSamePkg.map(function (b) {
                return "#" + b.rowIndex + " " + esc(b.companyName) + " — " + esc(bi(b.reason));
              }).join("<br/>") + "</div></div>"
            : "") +
          (rep.crossPackageAllowed.length
            ? '<div class="callout callout-success"><strong>✓ ' + esc(t("dedupCrossPkg")) + ':</strong><div>' +
              rep.crossPackageAllowed.map(function (c) {
                return "#" + c.rowIndex + " " + esc(c.companyName) + " → " + esc(c.pkgId) + " (已存在 " + esc(c.otherPkgId) + "，按采购包×企业放行)";
              }).join("<br/>") + "</div></div>"
            : "") +
          (rep.invalidRows.length
            ? '<div class="callout callout-warning"><strong>⚠ ' + esc(t("dedupInvalid")) + ':</strong><div>' +
              rep.invalidRows.map(function (inv) {
                return "#" + inv.rowIndex + " — " + esc(bi(inv.reason));
              }).join("<br/>") + "</div></div>"
            : "") +
          "</div>"
        : "")
    );
  }

  /* ---------------------- 视图 3：联系队列 (#/queue) ---------------------- */
  function renderQueueView() {
    const pkgRecs = Engine.getFilteredRecords(state, state.pkgFilter);
    const statusRecs = pkgRecs.filter(function (r) {
      if (queueStatusFilter === "ALL") return true;
      if (queueStatusFilter === "confirmed") return r.deliveryStatus === "confirmed";
      if (queueStatusFilter === "unknown") return r.deliveryStatus === "unknown";
      if (queueStatusFilter === "drafted") return state.drafts.some(function (d) { return d.recordId === r.id; });
      if (queueStatusFilter === "dnc") return !!r.dnc;
      return true;
    });
    const allRecs = statusRecs;
    const recs = sortRecordsForList(allRecs.filter(function (r) { return matchesGlobalSearch(r); }));
    const mobile = isMobileViewport();

    function getDraftBadge(r) {
      const drf = state.drafts.find(function (d) { return d.recordId === r.id; });
      if (!drf) return '<span class="badge badge-neutral">' + esc(state.lang === "en" ? "Not drafted" : "未生成") + "</span>";
      if (drf.status === "approved") return '<span class="badge badge-success">' + esc(t("draftStatusApproved")) + " (" + esc(drf.approvedRfqVersion) + ")</span>";
      if (drf.status === "invalidated") return '<span class="badge badge-danger">' + esc(t("draftStatusInvalidated")) + "</span>";
      if (drf.status === "sent_logged") return '<span class="badge badge-accent">' + esc(t("draftStatusSentLogged")) + "</span>";
      return '<span class="badge badge-sim">' + esc(t("draftStatusDraft")) + "</span>";
    }

    function formatContactLine(r) {
      const parts = [bi(r.contactName)];
      if (r.contactEmail && r.contactEmail !== "—") parts.push(r.contactEmail);
      if (r.phone) parts.push("☎ " + r.phone);
      if (r.wechat) parts.push("WeChat: " + r.wechat);
      return parts.join(" · ");
    }

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("queueTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("queueDesc")) + "</p>") +
      "</div></div>" +
      renderSearchBarHtml(recs.length, allRecs.length) +
      (mobile
        ? (recs.length === 0
            ? '<div class="card text-muted">' + esc(state.lang === "en" ? "No matching vendors." : "未找到匹配的供应商记录。") + "</div>"
            : '<div class="mobile-record-list">' +
              recs.map(function (r) {
                const selected = state.selectedRecordId === r.id;
                return (
                  '<div class="mobile-record-card ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
                  '<div class="compact-card-head">' +
                  '<div class="fw-700 compact-card-title">' + esc(bi(r.companyName)) + "</div>" +
                  '<div class="compact-head-pills">' +
                  (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? "p" : "分") : "")) + "</span>" : "") +
                  '<span class="badge badge-accent">' + esc(r.stage) + "</span>" +
                  "</div></div>" +
                  '<div class="compact-card-sub">' + esc(formatContactLine(r)) + "</div>" +
                  '<div class="compact-inline-meta">' +
                  pkgShortBadge(r.pkgId) +
                  deliveryBadge(r.deliveryStatus) +
                  getDraftBadge(r) +
                  (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
                  "</div>" +
                  '<div class="card-action-row">' +
                  '<button class="btn btn-sm btn-primary" data-action="inspect-record" data-record="' + r.id + '" data-tab="draft">' + esc(state.lang === "en" ? "6-Strategy Draft" : "打开六策略草稿") + "</button>" +
                  '<button class="btn btn-sm" data-action="inspect-record" data-record="' + r.id + '" data-tab="overview">' + esc(t("openDetail")) + "</button>" +
                  "</div></div>"
                );
              }).join("") +
              "</div>")
        : (function () {
            const pageData = paginateRecords(recs);
            const isEn = state.lang === "en";
            const statusSelectHtml =
              '<select class="ant-mini-select" data-action="set-queue-filter-select" aria-label="' + esc(t("deliveryCol")) + '">' +
              '<option value="ALL" ' + (queueStatusFilter === "ALL" ? "selected" : "") + ">" + esc(isEn ? "Status: All" : "状态：全部") + "</option>" +
              '<option value="confirmed" ' + (queueStatusFilter === "confirmed" ? "selected" : "") + ">" + esc(t("deliveryConfirmed")) + "</option>" +
              '<option value="unknown" ' + (queueStatusFilter === "unknown" ? "selected" : "") + ">" + esc(t("deliveryUnknown")) + "</option>" +
              '<option value="drafted" ' + (queueStatusFilter === "drafted" ? "selected" : "") + ">" + esc(isEn ? "Has Draft" : "已有模拟草稿") + "</option>" +
              '<option value="dnc" ' + (queueStatusFilter === "dnc" ? "selected" : "") + ">" + esc(t("dncBadge")) + "</option>" +
              "</select>";
            return (
              '<div class="card">' +
              renderDesktopProTableToolbar({
                title: t("queueTitle"),
                countLabel: recs.length + (isEn ? " records" : " 家"),
                filterHtml: statusSelectHtml
              }) +
              '<div class="table-wrap"><table class="data-table ant-density-' + esc(tableDensity) + '"><thead><tr>' +
              "<th>" + esc(t("vendorCol")) + "</th>" +
              "<th>" + esc(t("stageCol")) + "</th>" +
              "<th>" + esc(t("deliveryCol")) + "</th>" +
              "<th>" + esc(isEn ? "Latest Sim Draft" : "最新模拟草稿状态") + "</th>" +
              "<th>" + esc(t("actionCol")) + "</th>" +
              "</tr></thead><tbody>" +
              (pageData.items.length === 0
                ? '<tr><td colspan="5" class="text-muted" style="text-align:center;padding:28px">' + esc(isEn ? "No matching vendors." : "未找到匹配的供应商记录。") + "</td></tr>"
                : pageData.items.map(function (r) {
                    const selected = state.selectedRecordId === r.id;
                    return (
                      '<tr class="clickable ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
                      '<td><div class="fw-700">' + esc(bi(r.companyName)) + "</div>" +
                      '<div class="text-xs text-muted">' + esc(formatContactLine(r)) + "</div>" +
                      '<div class="flex-row mt-6">' + pkgShortBadge(r.pkgId) +
                      (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (isEn ? " pts" : "分") : "")) + "</span>" : "") +
                      (r.rawStatus ? '<span class="badge badge-neutral">' + esc(r.rawStatus) + "</span>" : "") +
                      (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
                      (Engine.hasComplexDeviation(state, r) ? '<span class="badge badge-warning">' + esc(t("complexDeviationTag")) + "</span>" : "") +
                      "</div></td>" +
                      '<td><span class="badge badge-accent">' + r.stage + "</span></td>" +
                      "<td>" + deliveryStatusDot(r.deliveryStatus) + "</td>" +
                      "<td>" + getDraftBadge(r) + "</td>" +
                      '<td><div class="ant-link-actions">' +
                      '<button type="button" class="ant-link-btn" data-action="inspect-record" data-record="' + r.id + '" data-tab="overview">' + esc(isEn ? "Profile" : "档案") + "</button>" +
                      '<span class="ant-link-sep"></span>' +
                      '<button type="button" class="ant-link-btn primary" data-action="inspect-record" data-record="' + r.id + '" data-tab="draft">' + esc(isEn ? "6-Strategy Draft" : "六策略拟稿") + "</button>" +
                      "</div></td></tr>"
                    );
                  }).join("")) +
              "</tbody></table></div>" +
              renderDesktopPagination(recs.length) +
              "</div>"
            );
          })())
    );
  }

  /* ---------------------- 视图 4：RFQ 活动与改版失效 (#/rfq) ---------------------- */
  function renderRfqView() {
    const isEn = state.lang === "en";
    const pkgs = state.packages.filter(function (p) {
      return state.pkgFilter === "ALL" || p.id === state.pkgFilter;
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("rfqTitle")) + '</h1><p class="view-desc">' + esc(t("rfqDesc")) + "</p></div>" +
      '<div class="view-actions">' +
      '<button class="btn btn-sm btn-primary" data-action="nav" data-route="rfq-builder">+ ' + esc(t("navRfqBuilder")) + "</button>" +
      "</div></div>" +
      pkgs.map(function (p) {
        const pkgRecs = state.records.filter(function (r) { return r.pkgId === p.id; });
        const approvedDrafts = state.drafts.filter(function (d) { return d.pkgId === p.id && d.status === "approved"; });
        const pkgQuotes = state.quotes.filter(function (q) { return q.pkgId === p.id; });
        const alignedQuotes = pkgQuotes.filter(function (q) { return q.rfqVersion === p.currentVersion; }).length;

        return (
          '<div class="card">' +
          '<div class="card-header">' +
          '<div><h2 class="card-title">' + esc(bi(p.fullName)) + ' <span class="badge badge-accent">' + esc(p.currentVersion) + "</span></h2>" +
          '<div class="card-subtitle">' + esc(p.id) + " · " + esc(t("budgetSgd")) + ": <strong>" + esc(I18N.fmtSgd(p.budgetSgd)) + "</strong> · " +
          esc(isEn ? "Deadline: " : "截止：") + esc(p.deadline) + " · " + esc(bi(p.owner)) + "</div></div>" +
          '<div class="flex-row">' +
          '<span class="badge badge-neutral">' + esc(isEn ? "Approved Drafts: " : "有效已审草稿：") + approvedDrafts.length + "</span>" +
          '<span class="badge badge-success">' + esc(isEn ? "Same-Rev Quotes: " : "同版报价：") + alignedQuotes + "/" + pkgQuotes.length + "</span>" +
          '<button class="btn btn-xs" data-action="rfq-open-builder-for-pkg" data-pkg="' + p.id + '">' + esc(isEn ? "Open in RFQ Builder" : "在生成器编辑") + "</button>" +
          "</div></div>" +
          '<div class="form-grid">' +
          '<div><div class="fw-700 text-sm mb-8">' + esc(t("mustCriteria")) + "</div>" +
          p.mustCriteria.map(function (m) {
            return '<div class="text-sm mb-8"><span class="badge badge-danger">' + esc(m.id) + "</span> " + esc(bi(m.label)) + "</div>";
          }).join("") +
          "</div>" +
          '<div><div class="fw-700 text-sm mb-8">' + esc(t("versionHistory")) + "</div>" +
          '<div class="timeline">' +
          p.revisionHistory.map(function (h) {
            return '<div class="timeline-item"><strong>' + esc(h.version) + "</strong> (" + esc(h.date) + ") — " + esc(bi(h.note)) + "</div>";
          }).join("") +
          "</div></div></div>" +
          (p.latestRfqDocument
            ? '<details class="mobile-optional-fields mt-10">' +
              '<summary class="mobile-optional-summary">' + esc(isEn ? "View Synced Controlled RFQ Document (" + p.currentVersion + ")" : "查看已同步的受控 RFQ 正文（" + p.currentVersion + "）") + "</summary>" +
              '<pre class="rfq-doc-preview mt-10">' + esc(p.latestRfqDocument) + "</pre>" +
              "</details>"
            : "") +
          '<div class="callout callout-warning mt-10" style="margin-bottom:0;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
          '<div><strong>⚡ ' + esc(t("revisionImpactNote")) + "</strong><div class='text-xs'>" +
          esc(isEn
            ? "Publishing next revision will invalidate " + approvedDrafts.length + " approved draft(s) and mark " + pkgRecs.length + " suppliers for S5 re-alignment."
            : "点击升版将立即使本包 " + approvedDrafts.length + " 份已审批草稿自动失效，并将旧版报价标为版本滞后。") +
          "</div></div>" +
          '<button class="btn btn-danger" data-action="bump-rfq" data-pkg="' + p.id + '">' + esc(t("bumpVersionBtn")) + "</button>" +
          "</div></div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 4.5：智能 RFQ 生成与精准投放 (#/rfq-builder) ---------------------- */
  function renderRfqScoreBarInner(scoreInfo) {
    const isEn = state.lang === "en";
    const scoreCls = scoreInfo.level === "success" ? "badge-success" : (scoreInfo.level === "warning" ? "badge-warning" : "badge-danger");
    const guardHtml = scoreInfo.forbiddenHits.length > 0
      ? '<span class="badge badge-danger">⛔ ' + esc((isEn ? "Forbidden phrases: " : "检出禁承诺词：") + scoreInfo.forbiddenHits.join(", ")) + "</span>"
      : '<span class="badge badge-success">✓ ' + esc(isEn ? "Zero Forbidden Commitments" : "无禁承诺违规词") + "</span>";
    return (
      '<span class="rfq-score-pill badge ' + scoreCls + '">' +
      esc((isEn ? "Readiness Score: " : "回复率完整度：") + scoreInfo.score + " / 100") +
      "</span>" +
      guardHtml +
      '<span class="badge badge-neutral">' + esc((isEn ? "MUST Gates: " : "MUST 门槛：") + scoreInfo.mustCount) + "</span>"
    );
  }

  function renderRfqScoreChecklistInner(scoreInfo) {
    const isEn = state.lang === "en";
    return (
      '<div class="rfq-check-head">' +
      '<span class="fw-700 text-sm">' + esc(isEn ? "Response-Rate Readiness Checklist" : "精准投放与回复率诊断清单") + "</span>" +
      '<strong class="' + (scoreInfo.level === "success" ? "text-success" : (scoreInfo.level === "warning" ? "text-warning" : "text-danger")) + '">' + scoreInfo.score + "/100</strong>" +
      "</div>" +
      (scoreInfo.forbiddenHits.length > 0
        ? '<div class="callout callout-danger compact-callout mt-6"><strong>⛔</strong><div>' +
          esc((isEn ? "Remove prohibited commitment phrases: " : "请移除以下禁承诺违规词（已扣 25 分）：") + scoreInfo.forbiddenHits.join("、")) +
          "</div></div>"
        : "") +
      '<ul class="rfq-check-list">' +
      scoreInfo.checks.map(function (c) {
        return (
          '<li class="' + (c.ok ? "ok" : "miss") + '">' +
          '<span class="rfq-check-dot">' + (c.ok ? "✓" : "○") + "</span>" +
          '<span>' + esc(isEn ? c.en : c.zh) + "</span>" +
          '<span class="rfq-check-weight">+' + c.weight + "</span>" +
          "</li>"
        );
      }).join("") +
      "</ul>"
    );
  }

  function renderRfqSyncGuardrailInner() {
    const isEn = state.lang === "en";
    const text = (rfqSyncPasteBuffer || "").trim();
    const hits = text ? Engine.checkForbiddenCommitments(text) : [];
    const targetPkg = rfqBuilderSpec.pkgId && rfqBuilderSpec.pkgId !== "CUSTOM"
      ? Engine.getPackage(state, rfqBuilderSpec.pkgId)
      : null;
    const canRevise = Boolean(targetPkg) && hits.length === 0;
    const canCreateNew = hits.length === 0;

    return (
      (hits.length > 0
        ? '<div class="callout callout-danger compact-callout mt-10"><strong>⛔</strong><div>' +
          esc((isEn ? "Blocked! Prohibited commitment phrases found in pasted RFQ: " : "同步拦截：粘贴的 RFQ 文本检出禁承诺违规词：") + hits.join("、")) +
          "</div></div>"
        : (text
            ? '<div class="callout callout-success compact-callout mt-10"><strong>✓</strong><div>' +
              esc(isEn ? "Compliance check passed (" + text.length + " chars). Ready to sync into Controlled RFQ Workbench." : "合规校验通过（共 " + text.length + " 字），可安全写入受控 RFQ 工作台。") +
              "</div></div>"
            : '<div class="text-xs text-muted mt-10">' +
              esc(isEn ? "Tip: Paste ChatGPT's refined RFQ above, or click 'Fill from Direct RFQ' to sync the built-in template." : "提示：可将 ChatGPT 精修后的 RFQ 粘贴到上方，或点击「填入当前直出 RFQ」直接使用内置模板同步。") +
              "</div>")) +
      '<div class="flex-row mt-10">' +
      '<button type="button" class="btn btn-primary" ' + (!canRevise ? "disabled" : "") + ' data-action="rfq-sync-workbench" data-mode="revise_pkg">' +
      esc(targetPkg
        ? (isEn ? "Sync & Revise " + targetPkg.id + " (" + targetPkg.currentVersion + "→Next)" : "同步并升版 " + targetPkg.id + "（" + targetPkg.currentVersion + "→新版）")
        : (isEn ? "Select Existing Package to Revise" : "选择已有包才可升版")) +
      "</button>" +
      '<button type="button" class="btn btn-success" ' + (!canCreateNew ? "disabled" : "") + ' data-action="rfq-sync-workbench" data-mode="new_pkg">' +
      esc(isEn ? "Create as New Package (PKG-NEW)" : "创建为新采购包（PKG-NEW）") +
      "</button>" +
      "</div>"
    );
  }

  function renderRfqOutputPaneInner(scoreInfo) {
    const isEn = state.lang === "en";
    const directMd = Engine.generateDirectRfqMarkdown(state, rfqBuilderSpec);
    const targeting = Engine.generateTargetingPlan(state, rfqBuilderSpec);
    const gptPrompt = Engine.generateChatGptPrompt(state, rfqBuilderSpec);

    if (rfqBuilderOutputTab === "direct") {
      const langBadge = rfqBuilderSpec.outputLang === "zh"
        ? (isEn ? "Chinese" : "中文版")
        : (rfqBuilderSpec.outputLang === "en" ? "English" : (isEn ? "Bilingual ZH/EN" : "中英双语版"));
      return (
        '<div class="rfq-pane-toolbar">' +
        '<div class="flex-row">' +
        '<span class="badge badge-accent">' + esc(langBadge) + "</span>" +
        '<span class="text-xs text-muted">' + esc(isEn ? "Zero external API · Instant local generation" : "纯本地规则直出 · 零外部调用 · 立即可发") + "</span>" +
        "</div>" +
        '<div class="flex-row">' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="rfq-copy-direct">' + esc(isEn ? "Copy RFQ" : "复制标准 RFQ") + "</button>" +
        '<button type="button" class="btn btn-sm" data-action="rfq-download-md">' + esc(isEn ? "Download .md" : "下载 .md") + "</button>" +
        "</div></div>" +
        (scoreInfo.forbiddenHits.length > 0
          ? '<div class="callout callout-danger compact-callout"><strong>⛔</strong><div>' +
            esc((isEn ? "Warning: Forbidden commitment phrases detected in inputs: " : "警告：当前输入含禁承诺违规词，请清理后再外发：") + scoreInfo.forbiddenHits.join("、")) +
            "</div></div>"
          : "") +
        '<textarea id="rfq-direct-output" class="textarea rfq-code-output" readonly>' + esc(directMd) + "</textarea>"
      );
    }

    if (rfqBuilderOutputTab === "targeting") {
      return (
        '<div class="rfq-targeting-stack">' +
        // 1. 理想供应商画像与排除信号
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8"><span class="fw-700 text-sm">' + esc(isEn ? "1. Ideal Factory Profile & Trader Exclusions" : "1. 精准画像与防贸易商排除规则") + '</span><span class="badge badge-accent">' + esc(targeting.vendorPreferenceLabel) + "</span></div>" +
        '<ul class="rfq-bullet-list">' +
        targeting.exclusions.map(function (ex) { return "<li>" + esc(ex) + "</li>"; }).join("") +
        "</ul></div>" +
        // 2. 双语检索关键词
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8"><span class="fw-700 text-sm">' + esc(isEn ? "2. Precision Search Queries (Google / 1688 / Alibaba)" : "2. 双语精准寻源检索词（Google / 1688 / Alibaba）") + '</span>' +
        '<button type="button" class="btn btn-xs" data-action="rfq-copy-keywords">' + esc(isEn ? "Copy Queries" : "复制全部检索词") + "</button></div>" +
        '<div class="rfq-kw-chips">' +
        targeting.keywordsZh.map(function (kw) { return '<span class="rfq-kw-chip">' + esc(kw) + "</span>"; }).join("") +
        targeting.keywordsEn.map(function (kw) { return '<span class="rfq-kw-chip en">' + esc(kw) + "</span>"; }).join("") +
        "</div></div>" +
        // 3. 投放触达脚本（Email + WeChat/WhatsApp）
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8"><span class="fw-700 text-sm">' + esc(isEn ? "3. High-Response-Rate First-Touch Scripts" : "3. 高回复率首轮触达脚本（双通道）") + "</span></div>" +
        '<div class="rfq-script-grid">' +
        '<div class="rfq-script-box">' +
        '<div class="flex-between mb-8"><span class="badge badge-accent">Email</span><button type="button" class="btn btn-xs" data-action="rfq-copy-email">' + esc(isEn ? "Copy Email" : "复制邮件脚本") + "</button></div>" +
        '<pre class="rfq-script-pre">' + esc(targeting.emailHook) + "</pre>" +
        "</div>" +
        '<div class="rfq-script-box">' +
        '<div class="flex-between mb-8"><span class="badge badge-success">WeChat / WhatsApp</span><button type="button" class="btn btn-xs" data-action="rfq-copy-wechat">' + esc(isEn ? "Copy Short Msg" : "复制微信/WA短消息") + "</button></div>" +
        '<pre class="rfq-script-pre">' + esc(targeting.wechatHook) + "</pre>" +
        "</div></div></div>" +
        // 4. 投放节奏
        '<div class="rfq-subcard">' +
        '<div class="fw-700 text-sm mb-8">' + esc(isEn ? "4. Recommended D+0 / D+2 / D+5 / D+8 Cadence" : "4. 推荐投放与追进节奏（对齐工作台跟进日历）") + "</div>" +
        '<div class="timeline">' +
        targeting.cadence.map(function (c) { return '<div class="timeline-item">' + esc(c) + "</div>"; }).join("") +
        "</div></div>" +
        // 5. 现有 83 家实查库实时匹配候选
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8">' +
        '<span class="fw-700 text-sm">' + esc(isEn ? "5. Live Match from 83 Real Vendors (DNC Excluded)" : "5. 库内 83 家实查供应商实时匹配（已自动剔除 DNC 止联）") + "</span>" +
        '<span class="badge badge-success">' + esc((isEn ? "Top " : "命中 ") + targeting.matchedVendors.length) + "</span>" +
        "</div>" +
        (targeting.matchedVendors.length === 0
          ? '<div class="text-xs text-muted">' + esc(isEn ? "No high-score matches in current database for these keywords. Use the search queries above to source new vendors in #/sourcing." : "当前 83 家库中暂无高分匹配企业，请使用上方检索词寻源后在「合法寻源」录入。") + "</div>"
          : '<div class="rfq-match-list">' +
            targeting.matchedVendors.map(function (m) {
              const r = m.record;
              return (
                '<div class="rfq-match-item">' +
                '<div class="rfq-match-main">' +
                '<div class="flex-row">' +
                '<span class="fw-700 text-sm">' + esc(bi(r.companyName)) + "</span>" +
                pkgShortBadge(r.pkgId) +
                '<span class="badge badge-success">' + esc((isEn ? "Match " : "匹配 ") + m.matchScore) + "</span>" +
                deliveryBadge(r.deliveryStatus) +
                "</div>" +
                '<div class="text-xs text-secondary mt-6">' + esc(m.reasons.join(" · ")) + "</div>" +
                "</div>" +
                '<div class="rfq-match-actions">' +
                '<button type="button" class="btn btn-xs" data-action="inspect-record" data-record="' + r.id + '">' + esc(isEn ? "Details" : "档案") + "</button>" +
                '<button type="button" class="btn btn-xs btn-primary" data-action="open-queue-record" data-record="' + r.id + '" data-strategy="first_invite">' + esc(isEn ? "Draft Invite" : "六策略拟稿") + "</button>" +
                "</div></div>"
              );
            }).join("") +
            "</div>") +
        "</div></div>"
      );
    }

    if (rfqBuilderOutputTab === "prompt") {
      return (
        '<div class="callout callout-info compact-callout"><strong>🤖</strong><div>' +
        esc(isEn
          ? "Copy this structured prompt into ChatGPT (or any LLM) to polish technical details, expand search queries, and tailor scripts. Then paste the result into the 'Sync Workbench' tab."
          : "一键复制下方规范 Prompt 粘贴给 ChatGPT，可获得 5 段标准精修输出（受控 RFQ + MUST 矩阵 + 报价表 + 精准检索词 + 邮件/微信话术）；完成后切到「回填同步」即可写回工作台。") +
        "</div></div>" +
        '<div class="rfq-pane-toolbar">' +
        '<div class="flex-row">' +
        '<span class="badge badge-accent">JSON + 5-Section Schema</span>' +
        '<span class="text-xs text-muted">' + esc(gptPrompt.length + (isEn ? " chars" : " 字符")) + "</span>" +
        "</div>" +
        '<button type="button" class="btn btn-sm btn-primary" data-action="rfq-copy-prompt">' + esc(isEn ? "Copy Prompt for ChatGPT" : "一键复制给 ChatGPT") + "</button>" +
        "</div>" +
        '<textarea id="rfq-prompt-output" class="textarea rfq-code-output" readonly>' + esc(gptPrompt) + "</textarea>"
      );
    }

    // Tab 4: 回填同步
    return (
      '<div class="callout callout-warning compact-callout"><strong>🔄</strong><div>' +
      esc(isEn
        ? "Paste your ChatGPT-refined RFQ below (or load the built-in Direct RFQ) to revise the selected package to Rev.N+1 or create a new in-memory package in #/rfq."
        : "将 ChatGPT 精修后的 RFQ 粘贴到下方（或一键填入当前直出 RFQ），即可直接同步至「RFQ 活动与改版」：升版当前采购包会自动触发旧审批草稿改版失效，也可新建独立采购包。") +
      "</div></div>" +
      '<div class="rfq-pane-toolbar">' +
      '<span class="fw-700 text-sm">' + esc(isEn ? "Refined RFQ Markdown Buffer" : "待同步的受控 RFQ 正文") + "</span>" +
      '<div class="flex-row">' +
      '<button type="button" class="btn btn-xs" data-action="rfq-fill-sync-from-direct">' + esc(isEn ? "Fill from Direct RFQ" : "填入当前直出 RFQ") + "</button>" +
      '<button type="button" class="btn btn-xs" data-action="rfq-clear-sync">' + esc(isEn ? "Clear" : "清空") + "</button>" +
      "</div></div>" +
      '<textarea id="rfq-sync-paste" class="textarea rfq-code-output" placeholder="' + esc(isEn ? "Paste ChatGPT refined RFQ markdown here..." : "在此粘贴 ChatGPT 输出的 RFQ 正文，或点击上方「填入当前直出 RFQ」...") + '">' + esc(rfqSyncPasteBuffer) + "</textarea>" +
      '<div id="rfq-sync-guardrail">' + renderRfqSyncGuardrailInner() + "</div>"
    );
  }

  function refreshRfqBuilderLiveRegions() {
    if (currentRoute !== "rfq-builder") return;
    const scoreInfo = Engine.scoreRfqSpec(rfqBuilderSpec);
    const barEl = document.getElementById("rfq-score-bar");
    if (barEl) barEl.innerHTML = renderRfqScoreBarInner(scoreInfo);
    const checkEl = document.getElementById("rfq-score-checklist");
    if (checkEl) checkEl.innerHTML = renderRfqScoreChecklistInner(scoreInfo);
    const outEl = document.getElementById("rfq-output-pane-inner");
    if (outEl && rfqBuilderOutputTab !== "sync") {
      outEl.innerHTML = renderRfqOutputPaneInner(scoreInfo);
    } else if (rfqBuilderOutputTab === "sync") {
      const guardEl = document.getElementById("rfq-sync-guardrail");
      if (guardEl) guardEl.innerHTML = renderRfqSyncGuardrailInner();
    }
  }

  function renderRfqBuilderView() {
    const mobile = isMobileViewport();
    const isEn = state.lang === "en";
    const scoreInfo = Engine.scoreRfqSpec(rfqBuilderSpec);

    const secondaryFieldsHtml =
      '<div class="form-grid mt-10">' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Delivery Location" : "交付地点") + '</label><input class="input" data-rfq-field="deliveryLocation" value="' + esc(rfqBuilderSpec.deliveryLocation) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Incoterms" : "贸易条款") + '</label><select class="select" data-rfq-field="incoterms">' +
      ["DDP Singapore", "CIF Singapore", "FOB Shenzhen", "EXW Factory"].map(function (inc) {
        return '<option value="' + inc + '" ' + (rfqBuilderSpec.incoterms === inc ? "selected" : "") + ">" + esc(inc) + "</option>";
      }).join("") +
      "</select></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Payment Terms" : "付款里程碑") + '</label><input class="input" data-rfq-field="paymentTerms" value="' + esc(rfqBuilderSpec.paymentTerms) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Warranty" : "质保要求") + '</label><input class="input" data-rfq-field="warranty" value="' + esc(rfqBuilderSpec.warranty) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Output Language" : "RFQ 输出语言") + '</label><select class="select" data-rfq-field="outputLang">' +
      '<option value="bilingual" ' + (rfqBuilderSpec.outputLang === "bilingual" ? "selected" : "") + ">" + esc(isEn ? "Bilingual (ZH + EN)" : "中英双语（推荐跨境）") + "</option>" +
      '<option value="zh" ' + (rfqBuilderSpec.outputLang === "zh" ? "selected" : "") + ">" + esc(isEn ? "Chinese Only" : "纯中文版") + "</option>" +
      '<option value="en" ' + (rfqBuilderSpec.outputLang === "en" ? "selected" : "") + ">" + esc(isEn ? "English Only" : "纯英文版") + "</option>" +
      "</select></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Supplier Type Preference" : "目标供应商画像") + '</label><select class="select" data-rfq-field="vendorPreference">' +
      '<option value="factory_only" ' + (rfqBuilderSpec.vendorPreference === "factory_only" ? "selected" : "") + ">" + esc(isEn ? "Direct OEM Factories Only (Exclude Traders)" : "仅原厂制造工厂（严格过滤纯贸易商）") + "</option>" +
      '<option value="factory_or_integrator" ' + (rfqBuilderSpec.vendorPreference === "factory_or_integrator" ? "selected" : "") + ">" + esc(isEn ? "Factories + Authorized Integrators" : "原厂工厂 + 授权系统集成商") + "</option>" +
      "</select></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Scenario Priorities / Pain Points" : "项目核心痛点与关注重点") + '</label><textarea class="textarea rfq-small-textarea" data-rfq-field="painPoints">' + esc(rfqBuilderSpec.painPoints) + "</textarea></div>" +
      '<div class="form-field full">' +
      '<label class="rfq-checkbox-pill ' + (rfqBuilderSpec.responseBoost3Min ? "checked" : "") + '">' +
      '<input type="checkbox" data-rfq-field="responseBoost3Min" ' + (rfqBuilderSpec.responseBoost3Min ? "checked" : "") + " />" +
      '<span><strong>' + esc(isEn ? "Enable 3-Minute Quick First-Reply Checklist" : "嵌入「3 分钟快速首回确认清单」") + "</strong> · " +
      esc(isEn ? "Boosts factory substantive reply rate" : "显著提升工厂首轮回复率") + "</span></label></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Mandatory MUST Gate Presets" : "MUST 硬性门槛勾选（不满足禁推荐）") + "</label>" +
      '<div class="rfq-must-grid">' +
      Engine.RFQ_MUST_PRESETS.map(function (m) {
        const isChecked = (rfqBuilderSpec.mustPresets || []).indexOf(m.id) >= 0;
        return (
          '<label class="rfq-must-option ' + (isChecked ? "checked" : "") + '">' +
          '<input type="checkbox" data-action="rfq-toggle-must" data-must-id="' + m.id + '" ' + (isChecked ? "checked" : "") + " />" +
          '<span>' + esc(isEn ? m.en : m.zh) + "</span></label>"
        );
      }).join("") +
      "</div></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Custom MUST Clauses (1 per line)" : "补充自定义 MUST 条款（每行一条）") + '</label><textarea class="textarea rfq-small-textarea" data-rfq-field="customMustText" placeholder="' + esc(isEn ? "e.g., Must support offline local storage..." : "例如：须支持本地离线部署，不得强制云端回连") + '">' + esc(rfqBuilderSpec.customMustText) + "</textarea></div>" +
      "</div>";

    const formPaneHtml =
      '<div class="rfq-form-col">' +
      '<div class="card">' +
      '<div class="card-header">' +
      '<h2 class="card-title">' + esc(isEn ? "1. Requirement Intake" : "1. 采购需求与门槛录入") + "</h2>" +
      '<select class="ant-mini-select rfq-preset-select" data-action="rfq-load-preset" aria-label="' + esc(isEn ? "Load Package Preset" : "导入采购包模板") + '">' +
      state.packages.map(function (p) {
        return '<option value="' + p.id + '" ' + (rfqBuilderSpec.pkgId === p.id ? "selected" : "") + ">" + esc(p.id + " · " + bi(p.name)) + "</option>";
      }).join("") +
      '<option value="CUSTOM" ' + (rfqBuilderSpec.pkgId === "CUSTOM" ? "selected" : "") + ">" + esc(isEn ? "CUSTOM · New Blank RFQ" : "自定义 · 新建空白采购包") + "</option>" +
      "</select></div>" +
      '<div class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "RFQ Title (Chinese)" : "采购标的名称（中文）") + '</label><input class="input" data-rfq-field="titleZh" value="' + esc(rfqBuilderSpec.titleZh) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "RFQ Title (English)" : "采购标的名称（英文）") + '</label><input class="input" data-rfq-field="titleEn" value="' + esc(rfqBuilderSpec.titleEn) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Quantity / Scale" : "采购数量 / 规模") + '</label><input class="input" data-rfq-field="quantity" value="' + esc(rfqBuilderSpec.quantity) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Target Lead Time (wks)" : "期望交期（周）") + '</label><input class="input" type="number" min="1" max="52" data-rfq-field="leadTimeWeeks" value="' + esc(rfqBuilderSpec.leadTimeWeeks) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Currency" : "报价币种") + '</label><select class="select" data-rfq-field="currency">' +
      ["SGD", "USD", "EUR", "CNY"].map(function (cur) {
        return '<option value="' + cur + '" ' + (rfqBuilderSpec.currency === cur ? "selected" : "") + ">" + cur + "</option>";
      }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn ? "Reference Budget" : "参考预算金额") + '</label><input class="input" type="number" min="0" data-rfq-field="budgetAmount" value="' + esc(rfqBuilderSpec.budgetAmount) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Quote Deadline" : "报价截止日期") + '</label><input class="input" type="date" data-rfq-field="deadline" value="' + esc(rfqBuilderSpec.deadline) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn ? "Core Technical Specs & Acceptance Criteria" : "核心技术规格与验收指标") + '</label><textarea class="textarea rfq-spec-textarea" data-rfq-field="scopeSpecs">' + esc(rfqBuilderSpec.scopeSpecs) + "</textarea></div>" +
      "</div>" +
      (mobile
        ? '<details class="mobile-optional-fields mt-10">' +
          '<summary class="mobile-optional-summary">' + esc(isEn ? "+ Commercial Terms, Language & MUST Gates (" + scoreInfo.mustCount + ")" : "+ 展开商务条款、语言与 MUST 硬性门槛（已选 " + scoreInfo.mustCount + " 项）") + "</summary>" +
          secondaryFieldsHtml +
          "</details>"
        : secondaryFieldsHtml) +
      "</div>" +
      '<div class="card" id="rfq-score-checklist">' + renderRfqScoreChecklistInner(scoreInfo) + "</div>" +
      "</div>";

    const outputTabs = [
      { key: "direct", label: isEn ? "Direct RFQ" : "直出标准 RFQ" },
      { key: "targeting", label: isEn ? "Targeting & Match" : "精准投放 & 匹配" },
      { key: "prompt", label: isEn ? "ChatGPT Prompt" : "ChatGPT 规范 Prompt" },
      { key: "sync", label: isEn ? "Sync Workbench" : "回填同步" }
    ];

    const outputPaneHtml =
      '<div class="rfq-output-col">' +
      '<div class="card rfq-output-sticky">' +
      '<div class="rfq-output-tabs" role="tablist">' +
      outputTabs.map(function (tb) {
        const active = rfqBuilderOutputTab === tb.key;
        return (
          '<button type="button" class="rfq-output-tab ' + (active ? "active" : "") + '" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-action="rfq-set-output-tab" data-tab="' + tb.key + '">' +
          esc(tb.label) +
          "</button>"
        );
      }).join("") +
      "</div>" +
      '<div id="rfq-output-pane-inner">' + renderRfqOutputPaneInner(scoreInfo) + "</div>" +
      "</div></div>";

    const mobileActionBarHtml = mobile
      ? '<div class="rfq-mobile-action-bar">' +
        '<button type="button" class="btn btn-sm rfq-mobile-sec-btn" data-action="rfq-copy-prompt">' + esc(isEn ? "Copy GPT Prompt" : "复制 GPT Prompt") + "</button>" +
        (rfqBuilderMobilePane === "form"
          ? '<button type="button" class="btn btn-sm btn-primary rfq-mobile-pri-btn" data-action="rfq-set-mobile-pane" data-pane="output">' + esc(isEn ? "View Outputs & Copy" : "查看生成结果") + "</button>"
          : '<button type="button" class="btn btn-sm btn-primary rfq-mobile-pri-btn" data-action="rfq-copy-direct">' + esc(isEn ? "Copy Direct RFQ" : "复制直出 RFQ") + "</button>") +
        "</div>"
      : "";

    return (
      '<div class="rfq-builder-wrap">' +
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("rfqBuilderTitle")) + "</h1>" +
      (mobile ? "" : '<p class="view-desc">' + esc(t("rfqBuilderDesc")) + "</p>") +
      "</div>" +
      (!mobile
        ? '<div class="view-actions">' +
          '<button type="button" class="btn btn-sm" data-action="rfq-copy-prompt">' + esc(isEn ? "Copy ChatGPT Prompt" : "复制 GPT Prompt") + "</button>" +
          '<button type="button" class="btn btn-sm" data-action="rfq-download-md">' + esc(isEn ? "Download .md" : "下载 .md") + "</button>" +
          '<button type="button" class="btn btn-sm btn-primary" data-action="rfq-copy-direct">' + esc(isEn ? "Copy Direct RFQ" : "复制直出 RFQ") + "</button>" +
          "</div>"
        : "") +
      "</div>" +
      '<div class="rfq-score-bar mb-12" id="rfq-score-bar">' + renderRfqScoreBarInner(scoreInfo) + "</div>" +
      (mobile
        ? '<div class="seg-tabs rfq-mobile-subtabs mb-12" role="tablist">' +
          '<button type="button" class="seg-tab ' + (rfqBuilderMobilePane === "form" ? "active" : "") + '" data-action="rfq-set-mobile-pane" data-pane="form">' + esc(isEn ? "1. Requirements" : "1. 填需求") + "</button>" +
          '<button type="button" class="seg-tab ' + (rfqBuilderMobilePane === "output" ? "active" : "") + '" data-action="rfq-set-mobile-pane" data-pane="output">' + esc(isEn ? "2. Outputs (4)" : "2. 看结果 (4项)") + "</button>" +
          "</div>" +
          (rfqBuilderMobilePane === "form" ? formPaneHtml : outputPaneHtml)
        : '<div class="rfq-builder-grid">' + formPaneHtml + outputPaneHtml + "</div>") +
      mobileActionBarHtml +
      "</div>"
    );
  }

  /* ---------------------- 视图 5：模拟收件箱 (#/inbox) ---------------------- */
  function renderInboxView() {
    const mobile = isMobileViewport();
    const baseItems = state.inbox.filter(function (m) {
      const okPkg = state.pkgFilter === "ALL" || m.pkgId === state.pkgFilter;
      const okType = inboxFilterType === "ALL" || m.type === inboxFilterType;
      return okPkg && okType;
    });
    const items = baseItems.filter(function (m) {
      const rec = Engine.getRecord(state, m.recordId);
      return matchesGlobalSearch(rec, bi(m.subject) + " " + bi(m.snippet));
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("inboxTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("inboxDesc")) + "</p>") +
      "</div>" +
      '<div class="filter-group">' +
      ["ALL", "substantive", "auto_reply"].map(function (tp) {
        const lbl = tp === "ALL" ? (state.lang === "en" ? "All" : "全部") : (tp === "substantive" ? t("substantiveBadge") : t("autoReplyBadge"));
        return '<button class="pill-btn ' + (inboxFilterType === tp ? "active" : "") + '" data-action="set-inbox-filter" data-type="' + tp + '">' + esc(lbl) + "</button>";
      }).join("") +
      "</div></div>" +
      renderSearchBarHtml(items.length, baseItems.length) +
      (items.length === 0
        ? '<div class="card text-muted">' + esc(state.lang === "en" ? "No matching messages." : "未找到匹配的消息。") + "</div>"
        : items.map(function (m) {
            const rec = Engine.getRecord(state, m.recordId);
            return (
              '<div class="card compact-card">' +
              '<div class="compact-card-head">' +
              '<div class="fw-700 compact-card-title">' + esc(bi(m.subject)) + " " +
              (!m.read ? '<span class="badge badge-accent">' + esc(state.lang === "en" ? "Unread" : "未读") + "</span>" : "") + "</div>" +
              '<span class="text-xs text-muted">' + esc(m.date) + "</span>" +
              "</div>" +
              '<div class="compact-inline-meta">' + replyBadge(m.type) + pkgShortBadge(m.pkgId) +
              '<span class="compact-status-text">' + esc(rec ? bi(rec.companyName) : m.recordId) + "</span></div>" +
              '<p class="compact-card-sub" style="margin:4px 0 8px">' + esc(bi(m.snippet)) + "</p>" +
              '<div class="card-action-row">' +
              '<button class="btn btn-xs btn-success" data-action="inbox-classify" data-msg="' + m.id + '" data-type="substantive">' + esc(t("markSubstantiveBtn")) + "</button>" +
              '<button class="btn btn-xs" data-action="inbox-classify" data-msg="' + m.id + '" data-type="auto_reply">' + esc(t("markAutoReplyBtn")) + "</button>" +
              '<button class="btn btn-xs btn-danger-outline" data-action="inbox-dnc" data-msg="' + m.id + '">' + esc(t("triggerDncFromInbox")) + "</button>" +
              '<button class="btn btn-xs btn-primary" data-action="open-queue-record" data-record="' + m.recordId + '" data-strategy="clarify">' + esc(t("jumpToDraft")) + "</button>" +
              "</div></div>"
            );
          }).join(""))
    );
  }

  /* ---------------------- 视图 6：报价导入抽取与缺项 (#/quotes) ---------------------- */
  function renderQuotesView() {
    const mobile = isMobileViewport();
    const quotes = Engine.getFilteredQuotes(state, state.pkgFilter);
    const pasteBoxHtml =
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("quotePasteTitle")) + '</h2>' +
      '<div class="flex-row">' +
      '<button class="btn btn-xs" data-action="fill-sample-quote">' + esc(t("loadSampleQuote")) + "</button>" +
      (mobile ? '<button class="btn btn-xs" data-action="toggle-quote-paste">' + esc(state.lang === "en" ? "Hide" : "收起") + "</button>" : "") +
      "</div></div>" +
      '<textarea id="quote-paste-input" class="textarea" style="min-height:130px">' + esc(quotePasteBuffer) + "</textarea>" +
      '<div class="flex-between mt-10">' +
      '<span class="text-xs text-muted">' + esc(state.lang === "en" ? "Pure local regex/rule parser; supports SGD/USD/EUR/CNY & auto gap detection." : "纯本地规则抽取，支持 SGD/USD/EUR/CNY 自动折算与缺项识别。") + "</span>" +
      '<button class="btn btn-primary ' + (mobile ? "mobile-btn-full" : "") + '" data-action="run-quote-extract">' + esc(t("runQuoteExtract")) + "</button>" +
      "</div></div>";

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("quotesTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("quotesDesc")) + "</p>") +
      "</div>" +
      (mobile ? '<div class="view-actions"><button class="btn btn-sm btn-primary" data-action="toggle-quote-paste">' + esc(quotePasteOpen ? (state.lang === "en" ? "Hide Extractor" : "收起抽取框") : (state.lang === "en" ? "+ Paste Quote" : "+ 粘贴抽取新报价")) + "</button></div>" : "") +
      "</div>" +
      '<div class="callout callout-info compact-callout"><strong>💱</strong><div>' + esc(t("fxNote")) + "</div></div>" +
      (!mobile || quotePasteOpen ? pasteBoxHtml : "") +
      quotes.map(function (q) {
        const rec = Engine.getRecord(state, q.recordId);
        const pkg = Engine.getPackage(state, q.pkgId);
        const isSameVer = pkg && q.rfqVersion === pkg.currentVersion;
        const openGaps = q.missingItems.filter(function (m) { return !m.resolved; });

        return (
          '<div class="card compact-card">' +
          '<div class="compact-card-head">' +
          '<div class="fw-700 compact-card-title">' + esc(rec ? bi(rec.companyName) : q.recordId) + ' <span class="cell-mono text-muted text-xs">(' + esc(q.id) + ")</span></div>" +
          '<strong style="color:var(--accent);white-space:nowrap">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</strong>" +
          "</div>" +
          '<div class="compact-inline-meta">' +
          pkgShortBadge(q.pkgId) +
          '<span class="badge ' + (q.quoteType === "formal" ? "badge-success" : "badge-warning") + '">' + esc(q.quoteType === "formal" ? t("quoteFormal") : t("quoteBudgetary")) + "</span>" +
          '<span class="badge ' + (isSameVer ? "badge-accent" : "badge-danger") + '">' + esc(q.rfqVersion) + (isSameVer ? "" : " ⚠") + "</span>" +
          '<span class="compact-status-text">' + esc(q.currency + " " + q.originalAmount.toLocaleString() + " · " + q.leadTimeWeeks + (state.lang === "en" ? "w" : "周")) + "</span>" +
          "</div>" +
          '<div class="compact-card-sub">' + esc(bi(q.paymentTerms)) + "</div>" +
          '<div class="mt-6">' +
          (q.missingItems.length === 0
            ? '<span class="badge badge-success">✓ ' + esc(t("noMissingItems")) + "</span>"
            : q.missingItems.map(function (gap) {
                return (
                  '<div class="flex-between mb-8" style="background:var(--bg-subtle);padding:6px 10px;border-radius:6px">' +
                  '<span class="text-xs" style="' + (gap.resolved ? "text-decoration:line-through;color:var(--text-muted)" : "") + '">' + esc(bi(gap.text)) + "</span>" +
                  (!gap.resolved
                    ? '<button class="btn btn-xs" data-action="resolve-gap" data-quote="' + q.id + '" data-gap="' + gap.id + '">' + esc(t("markMissingResolved")) + "</button>"
                    : '<span class="badge badge-success">✓</span>') +
                  "</div>"
                );
              }).join("")) +
          "</div>" +
          '<div class="card-action-row">' +
          '<button class="btn btn-xs btn-primary" data-action="draft-gap" data-record="' + q.recordId + '">' + esc(t("generateCompleteDraft")) + "</button>" +
          '<button class="btn btn-xs" data-action="nav" data-route="compare">' + esc(t("navCompare")) + "</button>" +
          "</div></div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 7：跟进日历 D+2/5/8-10 与止联 (#/calendar) ---------------------- */
  function renderCalendarView() {
    const mobile = isMobileViewport();
    const baseRems = state.reminders.filter(function (r) {
      return state.pkgFilter === "ALL" || r.pkgId === state.pkgFilter;
    });
    const rems = baseRems.filter(function (r) {
      const rec = Engine.getRecord(state, r.recordId);
      return matchesGlobalSearch(rec, bi(r.note) + " " + r.cadence);
    });
    const cols = [
      { key: "D+2", title: t("cadenceD2"), badgeCls: "badge-unknown" },
      { key: "D+5", title: t("cadenceD5"), badgeCls: "badge-warning" },
      { key: "D+8-10", title: t("cadenceD8"), badgeCls: "badge-danger" }
    ];

    function statusBadge(st) {
      if (st === "overdue") return '<span class="badge badge-danger">' + esc(t("statusOverdue")) + "</span>";
      if (st === "today") return '<span class="badge badge-warning">' + esc(t("statusToday")) + "</span>";
      if (st === "done") return '<span class="badge badge-success">' + esc(t("statusDone")) + "</span>";
      if (st === "cancelled_dnc") return '<span class="badge badge-neutral">' + esc(t("statusCancelledDnc")) + "</span>";
      return '<span class="badge badge-accent">' + esc(t("statusUpcoming")) + "</span>";
    }

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("calendarTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("calendarDesc")) + "</p>") +
      "</div>" +
      '<div class="badge badge-neutral">' + esc((state.lang === "en" ? "Today: " : "基准日：") + state.demoToday) + "</div>" +
      "</div>" +
      renderSearchBarHtml(rems.length, baseRems.length) +
      '<div class="cadence-grid">' +
      cols.map(function (col) {
        const items = rems.filter(function (r) { return r.cadence === col.key; });
        return (
          '<div class="cadence-col">' +
          '<div class="cadence-header"><span class="fw-700 text-sm">' + esc(col.title) + '</span><span class="badge ' + col.badgeCls + '">' + items.length + "</span></div>" +
          (items.length === 0
            ? '<div class="text-xs text-muted">—</div>'
            : items.map(function (rem) {
                const rec = Engine.getRecord(state, rem.recordId);
                const isDnc = rec && rec.dnc;
                const cls = isDnc || rem.status === "cancelled_dnc" ? "dnc" : rem.status;
                return (
                  '<div class="reminder-item ' + cls + '" data-action="inspect-record" data-record="' + rem.recordId + '">' +
                  '<div class="compact-card-head"><span class="fw-700 text-sm">' + esc(rec ? bi(rec.companyName) : rem.recordId) + "</span>" + statusBadge(rem.status) + "</div>" +
                  '<div class="text-xs text-muted">' + esc(rem.pkgId + " · " + rem.dueDate) + "</div>" +
                  '<div class="compact-card-sub">' + esc(bi(rem.note)) + "</div>" +
                  '<div class="card-action-row">' +
                  (rem.status !== "done" && !isDnc
                    ? '<button class="btn btn-xs btn-success" data-action="done-reminder" data-rem="' + rem.id + '">' + esc(t("markDone")) + "</button>"
                    : "") +
                  (!isDnc
                    ? '<button class="btn btn-xs btn-primary" data-action="open-queue-record" data-record="' + rem.recordId + '" data-strategy="' + rem.strategy + '">' + esc(state.lang === "en" ? "Draft" : "拟稿") + "</button>"
                    : "") +
                  '<button class="btn btn-xs ' + (isDnc ? "btn-warning" : "btn-danger-outline") + '" data-action="toggle-dnc" data-record="' + rem.recordId + '">' +
                  esc(isDnc ? t("resumeDnc") : t("toggleDnc")) +
                  "</button>" +
                  "</div></div>"
                );
              }).join("")) +
          "</div>"
        );
      }).join("") +
      "</div>"
    );
  }

  /* ---------------------- 视图 8：比较与 MUST 门禁 (#/compare) ---------------------- */
  function renderCompareView() {
    const allQuotes = Engine.getFilteredQuotes(state, state.pkgFilter);
    const quotes = allQuotes.filter(function (q) {
      const rec = Engine.getRecord(state, q.recordId);
      return matchesGlobalSearch(rec, q.id + " " + bi(q.deviations) + " " + bi(q.paymentTerms));
    });
    const mobile = isMobileViewport();

    function renderMobileCompareMatrix(list) {
      if (list.length === 0) {
        return '<div class="card text-muted">' + esc(state.lang === "en" ? "No matching quotes to compare." : "当前筛选下暂无可比报价。") + "</div>";
      }
      const rowsData = list.map(function (q) {
        const ev = Engine.evaluateComparisonRow(state, q);
        const gate = Engine.evaluateApprovalGate(state, ev.record, mobile);
        const deltaPct = (ev.comparable.budgetDeltaRatio * 100).toFixed(1) + "%";
        const deltaCls = ev.comparable.budgetDeltaRatio > 0 ? "text-danger" : "text-success";
        return {
          q: q,
          ev: ev,
          gate: gate,
          deltaStr: (ev.comparable.budgetDeltaRatio > 0 ? "+" : "") + deltaPct,
          deltaCls: deltaCls,
          canClickRec: ev.canRecommend && gate.allowed
        };
      });

      return (
        '<div class="matrix-hint">' +
        esc(state.lang === "en"
          ? "← Swipe horizontally to compare " + list.length + " quotes side-by-side →"
          : "← 左右滑动横向对比 " + list.length + " 家报价（首列指标固定） →") +
        "</div>" +
        '<div class="mobile-matrix-wrap"><table class="mobile-compare-matrix">' +
        "<thead><tr>" +
        '<th class="matrix-sticky-col">' + esc(state.lang === "en" ? "Metric" : "对比项") + "</th>" +
        rowsData.map(function (item) {
          const name = item.ev.record ? bi(item.ev.record.companyName) : item.q.recordId;
          return (
            '<th class="matrix-vendor-col ' + (state.selectedRecordId === item.q.recordId ? "selected" : "") + '" data-action="inspect-record" data-record="' + item.q.recordId + '">' +
            '<div class="matrix-vendor-name">' + esc(name) + "</div>" +
            '<div class="mt-6">' + pkgShortBadge(item.q.pkgId) + "</div>" +
            "</th>"
          );
        }).join("") +
        "</tr></thead><tbody>" +
        // Row 1: SGD 折算价与预算差
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "SGD Cost" : "SGD 报价") + "</th>" +
        rowsData.map(function (item) {
          return (
            '<td class="matrix-vendor-col">' +
            '<div class="fw-700" style="font-size:14px">' + esc(I18N.fmtSgd(item.q.sgdAmount)) + "</div>" +
            '<div class="text-xs text-muted">' + esc(item.q.currency + " " + item.q.originalAmount.toLocaleString()) + "</div>" +
            '<div class="text-xs fw-700 ' + item.deltaCls + '">' + esc(item.deltaStr + " " + t("budgetDelta")) + "</div>" +
            "</td>"
          );
        }).join("") +
        "</tr>" +
        // Row 2: 版本与类型
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "Rev / Type" : "版本/类型") + "</th>" +
        rowsData.map(function (item) {
          return (
            '<td class="matrix-vendor-col">' +
            '<div><span class="badge ' + (item.ev.comparable.isSameVersion ? "badge-success" : "badge-danger") + '">' + esc(item.q.rfqVersion + " · " + (item.ev.comparable.isSameVersion ? (state.lang === "en" ? "Same" : "同版") : (state.lang === "en" ? "Lag" : "滞后"))) + "</span></div>" +
            '<div class="mt-6"><span class="badge ' + (item.ev.comparable.isFormal ? "badge-accent" : "badge-warning") + '">' + esc(item.ev.comparable.isFormal ? t("quoteFormal") : t("quoteBudgetary")) + "</span></div>" +
            "</td>"
          );
        }).join("") +
        "</tr>" +
        // Row 3: 交期 / 缺项
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "Lead / Gap" : "交期/缺项") + "</th>" +
        rowsData.map(function (item) {
          return (
            '<td class="matrix-vendor-col">' +
            '<div class="fw-700">' + esc(item.q.leadTimeWeeks + (state.lang === "en" ? " wks" : " 周")) + "</div>" +
            '<div class="text-xs ' + (item.ev.comparable.unresolvedGaps ? "text-warning" : "text-success") + '">' +
            esc(item.ev.comparable.unresolvedGaps ? (item.ev.comparable.unresolvedGaps + (state.lang === "en" ? " gap(s)" : " 项缺失")) : (state.lang === "en" ? "0 gaps" : "无缺项")) + "</div>" +
            "</td>"
          );
        }).join("") +
        "</tr>" +
        // Row 4: MUST 核验
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "MUST Gate" : "MUST 核验") + "</th>" +
        rowsData.map(function (item) {
          return (
            '<td class="matrix-vendor-col"><div class="matrix-must-stack">' +
            item.ev.qualification.mustStatuses.map(function (m) {
              const cls = m.status === "pass" ? "badge-success" : (m.status === "fail" ? "badge-danger" : "badge-warning");
              const sym = m.status === "pass" ? "✓" : (m.status === "fail" ? "✕" : "?");
              return '<span class="badge ' + cls + '">' + sym + " " + esc(m.id) + "</span>";
            }).join("") +
            "</div></td>"
          );
        }).join("") +
        "</tr>" +
        // Row 5: 偏离摘要
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "Deviations" : "关键偏离") + "</th>" +
        rowsData.map(function (item) {
          return (
            '<td class="matrix-vendor-col">' +
            '<span class="badge ' + (item.ev.comparable.complexDev ? "badge-warning" : "badge-success") + '">' + esc(item.ev.comparable.complexDev ? t("complexDeviationTag") : t("cleanDeviationTag")) + "</span>" +
            '<div class="text-xs text-secondary mt-6">' + esc(bi(item.q.deviations)) + "</div>" +
            "</td>"
          );
        }).join("") +
        "</tr>" +
        // Row 6: 推荐门禁操作
        '<tr><th class="matrix-sticky-col">' + esc(state.lang === "en" ? "Decision" : "推荐门禁") + "</th>" +
        rowsData.map(function (item) {
          const q = item.q;
          const ev = item.ev;
          const gate = item.gate;
          return (
            '<td class="matrix-vendor-col">' +
            (q.recommended
              ? '<div class="mb-8"><span class="badge badge-success">★ ' + esc(t("recommendedTag")) + "</span></div>" +
                '<button class="btn btn-sm mobile-btn-full" data-action="toggle-recommend" data-quote="' + q.id + '">' + esc(t("cancelRecommendBtn")) + "</button>"
              : '<button class="btn btn-sm btn-primary mobile-btn-full" ' + (!item.canClickRec ? "disabled" : "") + ' data-action="toggle-recommend" data-quote="' + q.id + '">' +
                esc(t("recommendBtn")) + "</button>" +
                (!item.canClickRec
                  ? '<div class="text-xs text-danger mt-6">' +
                    (ev.blockReasons.length ? esc(bi(ev.blockReasons[0])) : esc(bi(gate.reasons[0]))) + "</div>"
                  : "")) +
            "</td>"
          );
        }).join("") +
        "</tr></tbody></table></div>"
      );
    }

    function renderMobileCompareCards(list) {
      if (list.length === 0) {
        return '<div class="card text-muted">' + esc(state.lang === "en" ? "No matching quotes." : "当前筛选下暂无报价。") + "</div>";
      }
      return (
        '<div class="mobile-record-list">' +
        list.map(function (q) {
          const ev = Engine.evaluateComparisonRow(state, q);
          const gate = Engine.evaluateApprovalGate(state, ev.record, mobile);
          const deltaPct = (ev.comparable.budgetDeltaRatio * 100).toFixed(1) + "%";
          const deltaCls = ev.comparable.budgetDeltaRatio > 0 ? "text-danger" : "text-success";
          const canClickRec = ev.canRecommend && gate.allowed;
          return (
            '<div class="mobile-compare-card ' + (state.selectedRecordId === q.recordId ? "selected" : "") + '" data-action="inspect-record" data-record="' + q.recordId + '">' +
            '<div class="compact-card-head">' +
            '<div class="fw-700 compact-card-title">' + esc(ev.record ? bi(ev.record.companyName) : q.recordId) + "</div>" +
            '<div class="text-right"><strong style="color:var(--accent)">' + esc(I18N.fmtSgd(q.sgdAmount)) + '</strong> <span class="text-xs fw-700 ' + deltaCls + '">' + esc((ev.comparable.budgetDeltaRatio > 0 ? "+" : "") + deltaPct) + "</span></div>" +
            "</div>" +
            '<div class="compact-inline-meta">' +
            pkgShortBadge(q.pkgId) +
            '<span class="badge ' + (ev.comparable.isSameVersion ? "badge-success" : "badge-danger") + '">' + esc(q.rfqVersion) + "</span>" +
            '<span class="badge ' + (ev.comparable.isFormal ? "badge-accent" : "badge-warning") + '">' + esc(ev.comparable.isFormal ? t("quoteFormal") : t("quoteBudgetary")) + "</span>" +
            ev.qualification.mustStatuses.map(function (m) {
              const cls = m.status === "pass" ? "badge-success" : (m.status === "fail" ? "badge-danger" : "badge-warning");
              const sym = m.status === "pass" ? "✓" : (m.status === "fail" ? "✕" : "?");
              return '<span class="badge ' + cls + '">' + sym + " " + esc(m.id) + "</span>";
            }).join("") +
            "</div>" +
            '<div class="compact-card-sub">' + esc(bi(q.deviations)) + "</div>" +
            '<div class="card-action-row">' +
            (q.recommended
              ? '<button class="btn btn-sm" data-action="toggle-recommend" data-quote="' + q.id + '">★ ' + esc(t("cancelRecommendBtn")) + "</button>"
              : '<button class="btn btn-sm btn-primary" ' + (!canClickRec ? "disabled" : "") + ' data-action="toggle-recommend" data-quote="' + q.id + '">' + esc(t("recommendBtn")) + "</button>") +
            '<button class="btn btn-sm" data-action="inspect-record" data-record="' + q.recordId + '">' + esc(t("openDetail")) + "</button>" +
            "</div>" +
            (!q.recommended && !canClickRec
              ? '<div class="text-xs text-danger mt-6">' + (ev.blockReasons.length ? esc(bi(ev.blockReasons[0])) : esc(bi(gate.reasons[0]))) + "</div>"
              : "") +
            "</div>"
          );
        }).join("") +
        "</div>"
      );
    }

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("compareTitle")) + '</h1>' +
      (mobile ? "" : '<p class="view-desc">' + esc(t("compareDesc")) + "</p>") +
      "</div></div>" +
      renderSearchBarHtml(quotes.length, allQuotes.length) +
      '<div class="callout callout-danger compact-callout"><strong>🛡</strong><div>' +
      esc(state.lang === "en"
        ? "Hard Gate: Failed/pending MUST or non-formal/legacy quote disables Recommendation."
        : "硬性门禁：MUST 未过/待核实、非正式或旧版报价强制禁推；移动端同步禁批。") +
      "</div></div>" +
      (mobile
        ? '<div class="seg-tabs mb-12" role="tablist">' +
          '<button class="seg-tab ' + (compareViewMode === "matrix" ? "active" : "") + '" data-action="set-compare-mode" data-mode="matrix">' + esc(state.lang === "en" ? "Side-by-Side Matrix" : "横向对比矩阵") + "</button>" +
          '<button class="seg-tab ' + (compareViewMode === "cards" ? "active" : "") + '" data-action="set-compare-mode" data-mode="cards">' + esc(state.lang === "en" ? "Card List" : "卡片视图") + "</button>" +
          "</div>" +
          (compareViewMode === "matrix" ? renderMobileCompareMatrix(quotes) : renderMobileCompareCards(quotes))
        : '<div class="card"><div class="table-wrap"><table class="data-table"><thead>' +
          '<tr>' +
          '<th rowspan="2">' + esc(t("vendorCol")) + "</th>" +
          '<th colspan="4" class="th-group-comparable">' + esc(t("colGroupComparable")) + "</th>" +
          '<th colspan="3" class="th-group-qualification">' + esc(t("colGroupQualification")) + "</th>" +
          "</tr><tr>" +
          '<th class="th-group-comparable">' + esc(state.lang === "en" ? "Rev & Type" : "版本与类型") + "</th>" +
          '<th class="th-group-comparable">' + esc(state.lang === "en" ? "SGD Cost & Delta" : "SGD 成本与预算差") + "</th>" +
          '<th class="th-group-comparable">' + esc(state.lang === "en" ? "Lead / Gaps" : "交期 / 缺项") + "</th>" +
          '<th class="th-group-comparable">' + esc(state.lang === "en" ? "Deviations" : "商务/技术偏离") + "</th>" +
          '<th class="th-group-qualification">' + esc(state.lang === "en" ? "Entity Qual" : "主体核验") + "</th>" +
          '<th class="th-group-qualification">' + esc(state.lang === "en" ? "MUST Criteria" : "MUST 逐条核验") + "</th>" +
          '<th class="th-group-qualification">' + esc(state.lang === "en" ? "Recommendation Gate" : "推荐门禁") + "</th>" +
          "</tr></thead><tbody>" +
          quotes.map(function (q) {
            const ev = Engine.evaluateComparisonRow(state, q);
            const gate = Engine.evaluateApprovalGate(state, ev.record, mobile);
            const deltaPct = (ev.comparable.budgetDeltaRatio * 100).toFixed(1) + "%";
            const deltaCls = ev.comparable.budgetDeltaRatio > 0 ? "text-danger" : "text-success";
            const canClickRec = ev.canRecommend && gate.allowed;

            return (
              '<tr class="clickable ' + (state.selectedRecordId === q.recordId ? "selected" : "") + '" data-action="inspect-record" data-record="' + q.recordId + '">' +
              '<td><div class="fw-700">' + esc(ev.record ? bi(ev.record.companyName) : q.recordId) + "</div>" +
              '<div class="mt-6">' + pkgShortBadge(q.pkgId) + "</div></td>" +
              // 同版可比区
              '<td><div><span class="badge ' + (ev.comparable.isSameVersion ? "badge-success" : "badge-danger") + '">' +
              esc(q.rfqVersion + " · " + (ev.comparable.isSameVersion ? t("sameVersionTag") : t("versionLagTag"))) + "</span></div>" +
              '<div class="mt-6"><span class="badge ' + (ev.comparable.isFormal ? "badge-accent" : "badge-warning") + '">' +
              esc(ev.comparable.isFormal ? t("quoteFormal") : t("quoteBudgetary")) + "</span></div></td>" +
              '<td class="cell-num"><div class="fw-700">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</div>" +
              '<div class="text-xs text-muted">' + esc(q.currency + " " + q.originalAmount.toLocaleString()) + "</div>" +
              '<div class="text-xs fw-700 ' + deltaCls + '">' + esc((ev.comparable.budgetDeltaRatio > 0 ? "+" : "") + deltaPct + " " + t("budgetDelta")) + "</div></td>" +
              '<td><div>' + esc(q.leadTimeWeeks + (state.lang === "en" ? " wks" : " 周")) + "</div>" +
              '<div class="text-xs ' + (ev.comparable.unresolvedGaps ? "text-warning" : "text-success") + '">' +
              esc(ev.comparable.unresolvedGaps ? (ev.comparable.unresolvedGaps + (state.lang === "en" ? " gap(s)" : " 缺项")) : (state.lang === "en" ? "0 gaps" : "无缺项")) + "</div></td>" +
              '<td><span class="badge ' + (ev.comparable.complexDev ? "badge-warning" : "badge-success") + '">' +
              esc(ev.comparable.complexDev ? t("complexDeviationTag") : t("cleanDeviationTag")) + "</span>" +
              '<div class="text-xs text-secondary mt-6">' + esc(bi(q.deviations)) + "</div></td>" +
              // 资格分列区
              '<td><span class="badge ' + (ev.qualification.entityVerified ? "badge-success" : "badge-warning") + '">' +
              esc(ev.qualification.entityVerified ? (state.lang === "en" ? "Verified" : "已核验") : (state.lang === "en" ? "Pending" : "待核验")) + "</span></td>" +
              '<td>' + ev.qualification.mustStatuses.map(function (m) {
                const cls = m.status === "pass" ? "badge-success" : (m.status === "fail" ? "badge-danger" : "badge-warning");
                const sym = m.status === "pass" ? "✓" : (m.status === "fail" ? "✕" : "?");
                return '<div style="margin-bottom:4px"><span class="badge ' + cls + '">' + sym + " " + esc(m.id) + "</span></div>";
              }).join("") + "</td>" +
              '<td>' +
              (q.recommended
                ? '<div><span class="badge badge-success">★ ' + esc(t("recommendedTag")) + "</span></div>" +
                  '<button class="btn btn-xs mt-6" data-action="toggle-recommend" data-quote="' + q.id + '">' + esc(t("cancelRecommendBtn")) + "</button>"
                : (ev.qualification.failedMusts.length > 0
                    ? '<div class="badge badge-danger">⛔ ' + esc(t("mustGateBlocked")) + "</div>"
                    : "") +
                  '<button class="btn btn-xs btn-primary mt-6" ' + (!canClickRec ? "disabled" : "") + ' data-action="toggle-recommend" data-quote="' + q.id + '">' +
                  esc(t("recommendBtn")) + "</button>" +
                  (!canClickRec
                    ? '<div class="text-xs text-danger mt-6">' +
                      (ev.blockReasons.length ? esc(bi(ev.blockReasons[0])) : esc(bi(gate.reasons[0]))) + "</div>"
                    : "")) +
              "</td></tr>"
            );
          }).join("") +
          "</tbody></table></div></div>")
    );
  }

  /* ---------------------- 视图 9：知识库与可引用证据 (#/kb) ---------------------- */
  function renderKbView() {
    const q = (state.kbQuery || "").trim().toLowerCase();
    const list = state.kbItems.filter(function (item) {
      const okPkg = state.pkgFilter === "ALL" || item.pkgId === "ALL" || item.pkgId === state.pkgFilter;
      if (!okPkg) return false;
      if (!q) return true;
      const hay = (item.id + " " + item.title.zh + " " + item.title.en + " " + item.summary.zh + " " + item.summary.en).toLowerCase();
      return hay.indexOf(q) >= 0;
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("kbTitle")) + '</h1><p class="view-desc">' + esc(t("kbDesc")) + "</p></div>" +
      "</div>" +
      '<div class="card mb-12">' +
      '<div class="toolbar" style="margin-bottom:0">' +
      '<input id="kb-search-input" class="input" style="max-width:360px" value="' + esc(state.kbQuery) + '" placeholder="' + esc(t("kbSearchPlaceholder")) + '" />' +
      '<button class="btn btn-sm btn-primary" data-action="open-add-kb">+ ' + esc(t("kbAddBtn")) + "</button>" +
      "</div></div>" +
      list.map(function (item) {
        return (
          '<div class="card">' +
          '<div class="flex-between">' +
          '<div><span class="badge badge-accent cell-mono">' + esc(item.id) + '</span> <span class="fw-700">' + esc(bi(item.title)) + "</span></div>" +
          '<div class="flex-row"><span class="badge badge-neutral">' + esc(bi(item.category)) + '</span><span class="badge badge-neutral">' + esc(item.pkgId) + '</span><span class="text-xs text-muted">' + esc(item.updatedAt) + "</span></div>" +
          "</div>" +
          '<p class="text-sm text-secondary mt-6" style="margin-bottom:0">' + esc(bi(item.summary)) + "</p>" +
          "</div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 10：分析与三组实验 (#/analytics) ---------------------- */
  function renderAnalyticsView() {
    const an = Engine.computeAnalytics(state, state.pkgFilter);
    const metrics = Engine.computeFunnelMetrics(state, state.pkgFilter);
    const mobile = isMobileViewport();

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("analyticsTitle")) + '</h1><p class="view-desc">' + esc(t("analyticsDesc")) + "</p></div>" +
      "</div>" +
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">' + esc(state.lang === "en" ? "MUST Gate Blocks" : "MUST 禁推荐数") + '</div><div class="kpi-value text-danger">' + an.compliance.mustBlocks + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(state.lang === "en" ? "Invalidated Drafts" : "改版失效草稿") + '</div><div class="kpi-value text-warning">' + an.compliance.invalidatedDrafts + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(state.lang === "en" ? "DNC Stopped" : "已止联企业") + '</div><div class="kpi-value">' + an.compliance.dncCount + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(state.lang === "en" ? "Guardrail Audit Blocks" : "累计门禁拦截") + '</div><div class="kpi-value" style="color:var(--accent)">' + an.compliance.auditBlocks + "</div></div>" +
      "</div>" +
      '<div class="chart-grid">' +
      '<div class="card"><div class="card-header"><h2 class="card-title">' + esc(t("expChartTitle")) + '</h2></div><div class="chart-box">' + Charts.renderExperimentChartSvg(state, an.arms) + "</div></div>" +
      '<div class="card"><div class="card-header"><h2 class="card-title">' + esc(t("sgdChartTitle")) + '</h2></div><div class="chart-box">' + Charts.renderSgdCostChartSvg(state, an.sgdPackages) + "</div></div>" +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(state.lang === "en" ? "3-Arm Experiment Breakdown (Confirmed-Delivery Intersection)" : "三组实验明细表（严格按确认送达交集口径）") + "</h2></div>" +
      (mobile
        ? '<div class="mobile-record-list">' +
          an.arms.map(function (a) {
            const deltaStr = a.avgBudgetDelta == null ? "—" : ((a.avgBudgetDelta > 0 ? "+" : "") + (a.avgBudgetDelta * 100).toFixed(1) + "%");
            return (
              '<div class="mobile-arm-card">' +
              '<div class="fw-700 mobile-card-title">' + esc(bi(a.name)) + "</div>" +
              '<div class="text-xs text-muted mt-6">' + esc(bi(a.desc)) + "</div>" +
              '<div class="mobile-arm-metrics mt-10">' +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Samples" : "样本数") + '</span><strong>' + a.sampleCount + "</strong></div>" +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(t("deliveryConfirmed")) + '</span><strong>' + a.confirmedCount + "</strong></div>" +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(t("deliveryUnknown")) + '</span><strong style="color:var(--unknown)">' + a.unknownCount + "</strong></div>" +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Substantive" : "实质回复率") + '</span><strong style="color:var(--accent)">' + esc(I18N.fmtPct(a.substantiveRate)) + " (" + a.intersectionSubstantive + "/" + a.confirmedCount + ")</strong></div>" +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Quoted" : "报价转化率") + '</span><strong>' + esc(I18N.fmtPct(a.quoteRate)) + " (" + a.quotedCount + "/" + a.confirmedCount + ")</strong></div>" +
              '<div class="mobile-arm-metric"><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Avg SGD Δ" : "平均预算差") + '</span><strong>' + esc(deltaStr) + "</strong></div>" +
              "</div></div>"
            );
          }).join("") +
          "</div>"
        : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          "<th>" + esc(state.lang === "en" ? "Experiment Arm" : "实验组") + "</th>" +
          '<th class="cell-num">' + esc(state.lang === "en" ? "Samples" : "样本数") + "</th>" +
          '<th class="cell-num">' + esc(t("deliveryConfirmed")) + "</th>" +
          '<th class="cell-num">' + esc(t("deliveryUnknown")) + "</th>" +
          '<th class="cell-num">' + esc(t("kpiSubstantiveRate")) + "</th>" +
          '<th class="cell-num">' + esc(state.lang === "en" ? "Quoted / Conf" : "报价转化率") + "</th>" +
          '<th class="cell-num">' + esc(state.lang === "en" ? "Avg SGD Delta" : "平均 SGD 预算差") + "</th>" +
          "</tr></thead><tbody>" +
          an.arms.map(function (a) {
            const deltaStr = a.avgBudgetDelta == null ? "—" : ((a.avgBudgetDelta > 0 ? "+" : "") + (a.avgBudgetDelta * 100).toFixed(1) + "%");
            return (
              "<tr>" +
              '<td><div class="fw-700">' + esc(bi(a.name)) + '</div><div class="text-xs text-muted">' + esc(bi(a.desc)) + "</div></td>" +
              '<td class="cell-num">' + a.sampleCount + "</td>" +
              '<td class="cell-num">' + a.confirmedCount + "</td>" +
              '<td class="cell-num" style="color:var(--unknown);font-weight:700">' + a.unknownCount + "</td>" +
              '<td class="cell-num fw-700" style="color:var(--accent)">' + esc(I18N.fmtPct(a.substantiveRate)) + " (" + a.intersectionSubstantive + "/" + a.confirmedCount + ")</td>" +
              '<td class="cell-num">' + esc(I18N.fmtPct(a.quoteRate)) + " (" + a.quotedCount + "/" + a.confirmedCount + ")</td>" +
              '<td class="cell-num">' + esc(deltaStr) + "</td>" +
              "</tr>"
            );
          }).join("") +
          "</tbody></table></div>") +
      "</div>" +
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("funnelChartTitle")) + '</h2></div>' +
      '<div class="chart-box">' + Charts.renderFunnelSvg(state, metrics) + "</div></div>"
    );
  }

  /* ---------------------- 右栏：上下文检视器（PC AntD Drawer / 手机 Vant Bottom Sheet） ---------------------- */
  function renderRightInspector() {
    const mobile = isMobileViewport();
    const panel = document.getElementById("right-inspector");
    const isOpen = mobile ? mobileInspectorOpen : desktopDrawerOpen;
    panel.className = "right-inspector" + (isOpen ? " open" : "");

    const rec = Engine.getRecord(state, state.selectedRecordId) || state.records[0];
    if (!rec) {
      panel.innerHTML = '<div class="text-muted" style="padding:16px">' + esc(t("inspectorEmpty")) + "</div>";
      return;
    }

    const pkg = Engine.getPackage(state, rec.pkgId);
    const draft = Engine.getOrCreateDraft(state, rec.id, state.selectedDraftStrategy);
    const lang = state.lang === "en" ? "en" : "zh";
    const draftText = draft.body[lang];
    const forbiddenHits = Engine.checkForbiddenCommitments(draftText + " " + draft.subject[lang]);
    const gate = Engine.evaluateApprovalGate(state, rec, mobile);

    const strategyKeys = ["find_contact", "first_invite", "complete_info", "chase_quote", "clarify", "referral"];
    let draftStatusBadge = '<span class="badge badge-sim">' + esc(t("draftStatusDraft")) + "</span>";
    let draftBoxCls = "draft-box";
    if (forbiddenHits.length > 0) {
      draftStatusBadge = '<span class="badge badge-danger">' + esc(t("draftStatusBlocked")) + "</span>";
      draftBoxCls = "draft-box invalidated";
    } else if (draft.status === "invalidated") {
      draftStatusBadge = '<span class="badge badge-danger">' + esc(t("draftStatusInvalidated")) + "</span>";
      draftBoxCls = "draft-box invalidated";
    } else if (draft.status === "approved") {
      draftStatusBadge = '<span class="badge badge-success">' + esc(t("draftStatusApproved")) + " (" + esc(draft.approvedRfqVersion) + ")</span>";
      draftBoxCls = "draft-box approved";
    } else if (draft.status === "sent_logged") {
      draftStatusBadge = '<span class="badge badge-accent">' + esc(t("draftStatusSentLogged")) + "</span>";
      draftBoxCls = "draft-box approved";
    }

    const canApprove = gate.allowed && forbiddenHits.length === 0 && !rec.dnc;

    const overviewSectionHtml =
      '<div class="inspector-section">' +
      '<div class="' + (mobile ? "kv-list" : "ant-descriptions") + '">' +
      '<div class="kv-k">ID</div><div class="kv-v cell-mono">' + esc(rec.id) + "</div>" +
      (rec.rawStatus ? '<div class="kv-k">' + esc(state.lang === "en" ? "Status" : "实查状态") + '</div><div class="kv-v">' + esc(rec.rawStatus) + "</div>" : "") +
      (rec.score !== undefined && rec.score !== "" ? '<div class="kv-k">' + esc(state.lang === "en" ? "Score" : "综合评分") + '</div><div class="kv-v fw-700">' + esc(rec.score) + "</div>" : "") +
      (rec.scope && rec.scope !== "-" ? '<div class="kv-k">' + esc(state.lang === "en" ? "Scope" : "范围") + '</div><div class="kv-v">' + esc(rec.scope) + "</div>" : "") +
      '<div class="kv-k">' + esc(state.lang === "en" ? "Contact" : "联系人") + '</div><div class="kv-v">' + esc(bi(rec.contactName)) + "</div>" +
      '<div class="kv-k">' + esc(state.lang === "en" ? "Email" : "联系邮箱") + '</div><div class="kv-v cell-mono">' + esc(rec.contactEmail || "—") + "</div>" +
      (rec.phone ? '<div class="kv-k">' + esc(state.lang === "en" ? "Phone" : "电话") + '</div><div class="kv-v cell-mono">' + esc(rec.phone) + "</div>" : "") +
      (rec.wechat ? '<div class="kv-k">' + esc(state.lang === "en" ? "WeChat" : "微信") + '</div><div class="kv-v cell-mono">' + esc(rec.wechat) + "</div>" : "") +
      (rec.region && bi(rec.region) && bi(rec.region) !== "—" ? '<div class="kv-k">' + esc(state.lang === "en" ? "Location" : "地点") + '</div><div class="kv-v">' + esc(bi(rec.region)) + "</div>" : "") +
      (rec.sourceUrl ? '<div class="kv-k">' + esc(state.lang === "en" ? "Source URL" : "寻源网址") + '</div><div class="kv-v cell-mono">' + esc(rec.sourceUrl) + "</div>" : "") +
      '<div class="kv-k">' + esc(state.lang === "en" ? "RFQ Sent" : "已发版本") + '</div><div class="kv-v">' + esc(rec.rfqVersionSent || "—") + " / " + esc(pkg.currentVersion) + "</div>" +
      '<div class="kv-k">' + esc(state.lang === "en" ? "Channel" : "跟进渠道") + '</div><div class="kv-v cell-mono">' + esc(rec.experimentArm) + "</div>" +
      "</div>" +
      '<div class="text-xs text-secondary mt-10">' + esc(bi(rec.notes)) + "</div>" +
      (mobile
        ? '<div class="flex-row mt-10">' +
          '<button class="btn btn-xs" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="unknown">' + esc(t("markUnknown")) + "</button>" +
          '<button class="btn btn-xs btn-danger-outline" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="bounced">' + esc(t("markBounced")) + "</button>" +
          "</div>"
        : '<div class="flex-row mt-10">' +
          '<button class="btn btn-sm ' + (rec.dnc ? "btn-warning" : "btn-danger-outline") + '" data-action="toggle-dnc" data-record="' + rec.id + '">' +
          esc(rec.dnc ? t("resumeDnc") : t("toggleDnc")) + "</button>" +
          '<button class="btn btn-sm" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="confirmed">' + esc(t("markConfirmed")) + "</button>" +
          '<button class="btn btn-sm" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="unknown">' + esc(t("markUnknown")) + "</button>" +
          '<button class="btn btn-sm btn-danger-outline" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="bounced">' + esc(t("markBounced")) + "</button>" +
          "</div>") +
      "</div>";

    const draftSectionHtml =
      '<div class="inspector-section">' +
      '<div class="inspector-heading"><span>' + esc(state.lang === "en" ? "6-Strategy Simulated Draft" : "六策略规则模拟草稿") + "</span>" +
      '<span class="badge badge-sim">' + esc(t("simDraftTag")) + "</span></div>" +
      '<div class="strategy-grid">' +
      strategyKeys.map(function (sk) {
        const stObj = I18N.t(state, "strategies." + sk);
        return (
          '<button class="strategy-btn ' + (state.selectedDraftStrategy === sk ? "active" : "") + '" data-action="set-strategy" data-strategy="' + sk + '" title="' + esc(stObj.desc) + '">' +
          esc(stObj.name) + "</button>"
        );
      }).join("") +
      "</div>" +
      (rec.dnc
        ? '<div class="callout callout-danger"><strong>⛔</strong><div>' + esc(t("dncLockedBanner")) + "</div></div>"
        : '<div class="' + draftBoxCls + '">' +
          '<div class="flex-between mb-8">' + draftStatusBadge + '<span class="text-xs cell-mono">' + esc(draft.id + " · " + pkg.currentVersion) + "</span></div>" +
          (draft.status === "invalidated"
            ? '<div class="callout callout-danger"><strong>⚠</strong><div>' + esc(bi(draft.invalidationReason) || t("invalidatedBanner")) + "</div></div>"
            : "") +
          '<div class="text-xs fw-700 mb-8">' + esc(bi(draft.subject)) + "</div>" +
          '<textarea id="inspector-draft-body" class="textarea" data-draft="' + draft.id + '" style="min-height:' + (mobile ? "115px" : "190px") + '">' + esc(draftText) + "</textarea>" +
          (forbiddenHits.length > 0
            ? '<div class="callout callout-danger mt-6" style="margin-bottom:6px"><strong>⛔</strong><div>' + esc(t("guardrailFail")) + " <strong>" + esc(forbiddenHits.join(" / ")) + "</strong></div></div>"
            : '<div class="callout callout-success mt-6" style="margin-bottom:6px"><strong>✓</strong><div>' + esc(t("guardrailPass")) + "</div></div>") +
          (!gate.allowed
            ? '<div class="callout callout-warning mt-6" style="margin-bottom:6px"><strong>🔒</strong><div>' +
              gate.reasons.map(function (r) { return esc(bi(r)); }).join("<br/>") + "</div></div>"
            : "") +
          '<div class="mt-6"><div class="text-xs text-muted mb-8">' + esc(t("evidenceCitations")) + '</div><div class="flex-row">' +
          draft.evidenceIds.map(function (evId) {
            return '<button class="evidence-chip" data-action="jump-kb" data-ev="' + evId + '">📎 ' + esc(evId) + "</button>";
          }).join("") +
          "</div></div>" +
          '<div class="flex-row mt-10">' +
          '<button class="btn btn-xs btn-danger-outline" data-action="inject-forbidden" data-draft="' + draft.id + '">' + esc(t("injectForbiddenBtn")) + "</button>" +
          (forbiddenHits.length > 0
            ? '<button class="btn btn-xs" data-action="clean-forbidden" data-draft="' + draft.id + '">' + esc(t("cleanForbiddenBtn")) + "</button>"
            : "") +
          "</div></div>") +
      "</div>";

    const auditSectionHtml =
      '<div class="inspector-section">' +
      '<div class="inspector-heading"><span>' + esc(t("auditLogTitle")) + "</span><span>" + state.auditLogs.length + "</span></div>" +
      '<div class="timeline">' +
      state.auditLogs.slice(0, 12).map(function (a) {
        return '<div class="timeline-item ' + esc(a.level) + '"><div class="text-xs text-muted">' + esc(a.time) + "</div><div>" + esc(bi(a.text)) + "</div></div>";
      }).join("") +
      "</div></div>";

    if (mobile) {
      let stickyActionsHtml = "";
      if (inspectorMobileTab === "overview") {
        stickyActionsHtml =
          '<button class="btn van-action-ghost ' + (rec.dnc ? "btn-warning" : "btn-danger-outline") + '" data-action="toggle-dnc" data-record="' + rec.id + '">' +
          esc(rec.dnc ? (state.lang === "en" ? "Un-DNC" : "解除止联") : (state.lang === "en" ? "DNC" : "设为止联")) + "</button>" +
          '<button class="btn van-action-ghost btn-success" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="confirmed">' + esc(state.lang === "en" ? "Confirm" : "确认送达") + "</button>" +
          '<button class="btn van-action-cta btn-primary" data-action="set-inspector-tab" data-tab="draft">' + esc(state.lang === "en" ? "6-Strategy Draft" : "六策略拟稿") + "</button>";
      } else if (inspectorMobileTab === "draft") {
        if (rec.dnc) {
          stickyActionsHtml =
            '<button class="btn van-action-ghost" data-action="set-inspector-tab" data-tab="overview">' + esc(state.lang === "en" ? "Profile" : "返回档案") + "</button>" +
            '<button class="btn van-action-cta btn-warning" data-action="toggle-dnc" data-record="' + rec.id + '">' + esc(t("resumeDnc")) + "</button>";
        } else {
          stickyActionsHtml =
            '<button class="btn van-action-ghost" data-action="copy-draft-text" data-draft="' + draft.id + '">' + esc(state.lang === "en" ? "Copy" : "复制") + "</button>" +
            '<button class="btn van-action-pill-left btn-success" ' + (!canApprove ? "disabled" : "") + ' data-action="approve-draft" data-draft="' + draft.id + '">' + esc(state.lang === "en" ? "Approve" : "模拟审批") + "</button>" +
            '<button class="btn van-action-pill-right btn-primary" ' + (draft.status !== "approved" ? "disabled" : "") + ' data-action="log-external-send" data-draft="' + draft.id + '">' + esc(state.lang === "en" ? "Log Send" : "登记外发") + "</button>";
        }
      } else {
        stickyActionsHtml =
          '<button class="btn van-action-ghost" data-action="close-drawers">' + esc(t("close")) + "</button>" +
          '<button class="btn van-action-cta btn-primary" data-action="set-inspector-tab" data-tab="draft">' + esc(state.lang === "en" ? "6-Strategy Draft" : "六策略拟稿") + "</button>";
      }

      const activeBodyHtml =
        inspectorMobileTab === "draft" ? draftSectionHtml :
        (inspectorMobileTab === "audit" ? auditSectionHtml : overviewSectionHtml);

      panel.innerHTML =
        '<div class="van-sheet-handle" aria-hidden="true"><span></span></div>' +
        '<div class="inspector-header-bar">' +
        '<div class="inspector-title-col">' +
        '<div class="fw-700 inspector-company-title">' + esc(bi(rec.companyName)) + "</div>" +
        '<div class="compact-inline-meta" style="margin-top:4px">' +
        pkgShortBadge(rec.pkgId) +
        '<span class="badge badge-accent">' + esc(rec.stage) + "</span>" +
        deliveryBadge(rec.deliveryStatus) +
        (rec.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
        "</div></div>" +
        '<button class="btn btn-sm drawer-close-btn" data-action="close-drawers" aria-label="' + esc(t("close")) + '">✕</button>' +
        "</div>" +
        '<div class="van-tabs inspector-tabs" role="tablist">' +
        '<button class="van-tab ' + (inspectorMobileTab === "overview" ? "active" : "") + '" role="tab" aria-selected="' + (inspectorMobileTab === "overview" ? "true" : "false") + '" data-action="set-inspector-tab" data-tab="overview">' + esc(state.lang === "en" ? "Profile" : "档案与联系") + "</button>" +
        '<button class="van-tab ' + (inspectorMobileTab === "draft" ? "active" : "") + '" role="tab" aria-selected="' + (inspectorMobileTab === "draft" ? "true" : "false") + '" data-action="set-inspector-tab" data-tab="draft">' + esc(state.lang === "en" ? "Draft" : "六策略草稿") + "</button>" +
        '<button class="van-tab ' + (inspectorMobileTab === "audit" ? "active" : "") + '" role="tab" aria-selected="' + (inspectorMobileTab === "audit" ? "true" : "false") + '" data-action="set-inspector-tab" data-tab="audit">' + esc((state.lang === "en" ? "Log (" : "轨迹 (") + state.auditLogs.length + ")") + "</button>" +
        "</div>" +
        '<div class="inspector-body-scroll">' + activeBodyHtml + "</div>" +
        '<div class="inspector-sticky-actions van-action-bar">' + stickyActionsHtml + "</div>";
      return;
    }

    // PC 端 Ant Design Drawer（560px 右侧滑出抽屉 + 下划线 Tabs + Descriptions + 底部操作栏）
    const activeDesktopBody =
      desktopDrawerTab === "draft" ? draftSectionHtml :
      (desktopDrawerTab === "audit" ? auditSectionHtml : overviewSectionHtml);
    let desktopFooterHtml = "";
    if (desktopDrawerTab === "draft" && !rec.dnc) {
      desktopFooterHtml =
        '<button class="btn" data-action="copy-draft-text" data-draft="' + draft.id + '">' + esc(t("copySimTextBtn")) + "</button>" +
        '<button class="btn btn-success" ' + (!canApprove ? "disabled" : "") + ' data-action="approve-draft" data-draft="' + draft.id + '">' + esc(t("approveDraftBtn")) + "</button>" +
        '<button class="btn btn-primary" ' + (draft.status !== "approved" ? "disabled" : "") + ' data-action="log-external-send" data-draft="' + draft.id + '">' + esc(t("logExternalSendBtn")) + "</button>";
    } else if (desktopDrawerTab === "overview") {
      desktopFooterHtml =
        '<button class="btn" data-action="close-drawers">' + esc(t("close")) + "</button>" +
        '<button class="btn btn-primary" data-action="set-desktop-drawer-tab" data-tab="draft">' + esc(state.lang === "en" ? "Open 6-Strategy Draft" : "进入六策略拟稿") + "</button>";
    } else {
      desktopFooterHtml =
        '<button class="btn" data-action="close-drawers">' + esc(t("close")) + "</button>" +
        '<button class="btn btn-primary" data-action="set-desktop-drawer-tab" data-tab="draft">' + esc(state.lang === "en" ? "6-Strategy Draft" : "六策略拟稿") + "</button>";
    }

    panel.innerHTML =
      '<div class="ant-drawer-header">' +
      '<div class="ant-drawer-title-wrap">' +
      '<div class="ant-drawer-title">' + esc(bi(rec.companyName)) + "</div>" +
      '<div class="flex-row mt-6">' +
      pkgShortBadge(rec.pkgId) +
      '<span class="badge badge-accent">' + esc(rec.stage) + "</span>" +
      deliveryStatusDot(rec.deliveryStatus) +
      (rec.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
      "</div></div>" +
      '<button type="button" class="ant-icon-btn" data-action="close-drawers" aria-label="' + esc(t("close")) + '">✕</button>' +
      "</div>" +
      '<div class="ant-drawer-tabs" role="tablist">' +
      '<button type="button" class="ant-drawer-tab ' + (desktopDrawerTab === "overview" ? "active" : "") + '" role="tab" aria-selected="' + (desktopDrawerTab === "overview" ? "true" : "false") + '" data-action="set-desktop-drawer-tab" data-tab="overview">' + esc(state.lang === "en" ? "Profile & Contact" : "供应商档案") + "</button>" +
      '<button type="button" class="ant-drawer-tab ' + (desktopDrawerTab === "draft" ? "active" : "") + '" role="tab" aria-selected="' + (desktopDrawerTab === "draft" ? "true" : "false") + '" data-action="set-desktop-drawer-tab" data-tab="draft">' + esc(state.lang === "en" ? "6-Strategy Draft" : "六策略拟稿") + "</button>" +
      '<button type="button" class="ant-drawer-tab ' + (desktopDrawerTab === "audit" ? "active" : "") + '" role="tab" aria-selected="' + (desktopDrawerTab === "audit" ? "true" : "false") + '" data-action="set-desktop-drawer-tab" data-tab="audit">' + esc((state.lang === "en" ? "Audit Log (" : "审计轨迹 (") + state.auditLogs.length + ")") + "</button>" +
      "</div>" +
      '<div class="ant-drawer-body">' + activeDesktopBody + "</div>" +
      '<div class="ant-drawer-footer">' + desktopFooterHtml + "</div>";
  }

  /* ---------------------- 主工作区路由渲染 ---------------------- */
  function renderMainWorkspace() {
    const main = document.getElementById("main-workspace");
    let html = "";
    switch (currentRoute) {
      case "todo": html = renderTodoView(); break;
      case "funnel": html = renderFunnelView(); break;
      case "sourcing": html = renderSourcingView(); break;
      case "queue": html = renderQueueView(); break;
      case "rfq": html = renderRfqView(); break;
      case "rfq-builder": html = renderRfqBuilderView(); break;
      case "inbox": html = renderInboxView(); break;
      case "quotes": html = renderQuotesView(); break;
      case "calendar": html = renderCalendarView(); break;
      case "compare": html = renderCompareView(); break;
      case "kb": html = renderKbView(); break;
      case "analytics": html = renderAnalyticsView(); break;
      default: html = renderFunnelView(); break;
    }
    const prefix = (isMobileViewport() || currentRoute === "rfq-builder") ? "" : renderDesktopPageTabsHtml();
    main.innerHTML = prefix + html;
  }

  function renderBackdrop() {
    const mobile = isMobileViewport();
    const bd = document.getElementById("drawer-backdrop");
    const modalRoot = document.getElementById("modal-root");
    const hasDrawer = mobile ? (mobileMenuOpen || mobileInspectorOpen) : desktopDrawerOpen;
    const hasModal = modalRoot && !modalRoot.classList.contains("hidden");
    if (hasDrawer) {
      bd.classList.remove("hidden");
    } else {
      bd.classList.add("hidden");
    }
    document.body.classList.toggle("drawer-open", hasDrawer || hasModal);
    document.body.classList.toggle("sider-collapsed", !mobile && desktopSiderCollapsed);
    document.body.classList.toggle("banner-dismissed", !mobile && desktopBannerDismissed);
  }

  function renderAll() {
    const isEn = state.lang === "en";
    document.documentElement.lang = isEn ? "en" : "zh-CN";
    const sidebarEl = document.getElementById("left-sidebar");
    const inspectorEl = document.getElementById("right-inspector");
    const mobileNavEl = document.getElementById("mobile-bottom-nav");
    if (sidebarEl) sidebarEl.setAttribute("aria-label", isEn ? "Main Navigation" : "主导航");
    if (inspectorEl) inspectorEl.setAttribute("aria-label", isEn ? "Context Inspector" : "上下文详情检视器");
    if (mobileNavEl) mobileNavEl.setAttribute("aria-label", isEn ? "Mobile Navigation" : "移动端导航");

    renderBannerAndHeader();
    renderLeftSidebar();
    renderMainWorkspace();
    renderRightInspector();
    renderMobileBottomNav();
    renderBackdrop();
  }

  /* ---------------------- 模态框（PC AntD Modal.confirm / 手机 Vant Dialog） ---------------------- */
  function openConfirmModal(opts) {
    const root = document.getElementById("modal-root");
    pendingConfirmAction = opts.onConfirm || null;
    root.classList.remove("hidden");
    root.classList.add("is-confirm");
    if (isMobileViewport()) {
      const confirmCls = opts.danger ? "van-dialog-confirm danger" : "van-dialog-confirm";
      root.innerHTML =
        '<div class="modal-panel confirm-modal-panel van-dialog" role="alertdialog" aria-modal="true">' +
        '<div class="van-dialog-header">' + esc(opts.title) + "</div>" +
        '<div class="van-dialog-message">' + esc(opts.message) + "</div>" +
        '<div class="van-dialog-footer">' +
        '<button type="button" class="van-dialog-btn van-dialog-cancel" data-action="close-modal">' + esc(state.lang === "en" ? "Cancel" : "取消") + "</button>" +
        '<button type="button" class="van-dialog-btn ' + confirmCls + '" data-action="confirm-modal-ok">' + esc(opts.confirmLabel || (state.lang === "en" ? "Confirm" : "确认")) + "</button>" +
        "</div></div>";
    } else {
      const btnCls = opts.danger ? "btn-danger" : "btn-primary";
      root.innerHTML =
        '<div class="modal-panel ant-confirm-modal" role="alertdialog" aria-modal="true">' +
        '<div class="ant-confirm-body">' +
        '<span class="ant-confirm-icon ' + (opts.danger ? "danger" : "warn") + '" aria-hidden="true">!</span>' +
        '<div class="ant-confirm-content">' +
        '<div class="ant-confirm-title">' + esc(opts.title) + "</div>" +
        '<div class="ant-confirm-desc">' + esc(opts.message) + "</div>" +
        "</div></div>" +
        '<div class="ant-confirm-btns">' +
        '<button type="button" class="btn" data-action="close-modal">' + esc(state.lang === "en" ? "Cancel" : "取消") + "</button>" +
        '<button type="button" class="btn ' + btnCls + '" data-action="confirm-modal-ok">' + esc(opts.confirmLabel || (state.lang === "en" ? "Confirm" : "确认")) + "</button>" +
        "</div></div>";
    }
    renderBackdrop();
  }

  function openAddKbModal() {
    const root = document.getElementById("modal-root");
    pendingConfirmAction = null;
    root.classList.remove("hidden");
    root.classList.remove("is-confirm");
    root.innerHTML =
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(t("kbAddBtn")) + '</h3>' +
      '<button class="btn btn-sm drawer-close-btn" data-action="close-modal" aria-label="' + esc(t("close")) + '">✕</button></div>' +
      '<form id="add-kb-form" class="form-grid">' +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldPackage")) + '</label><select class="select" name="pkgId">' +
      '<option value="ALL">ALL</option>' +
      state.packages.map(function (p) { return '<option value="' + p.id + '">' + esc(p.id) + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(state.lang === "en" ? "Category" : "分类") + '</label><input class="input" name="cat" value="受控规格 / Spec" required /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(state.lang === "en" ? "Title" : "标题") + '</label><input class="input" name="title" required placeholder="如：防静电包装与验收补充说明（演示）" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(state.lang === "en" ? "Summary" : "证据内容摘要") + '</label><textarea class="textarea" name="summary" required></textarea></div>' +
      '<div class="form-field full flex-row"><button type="submit" class="btn btn-primary">' + esc(state.lang === "en" ? "Save (In-Memory)" : "保存到内存知识库") + '</button>' +
      '<button type="button" class="btn" data-action="close-modal">' + esc(t("close")) + "</button></div>" +
      "</form></div>";
    renderBackdrop();
  }

  function closeModal() {
    const root = document.getElementById("modal-root");
    pendingConfirmAction = null;
    root.classList.add("hidden");
    root.classList.remove("is-confirm");
    root.innerHTML = "";
    renderBackdrop();
  }

  /* ---------------------- 全局事件委托 ---------------------- */
  document.addEventListener("click", function (e) {
    const target = e.target.closest("[data-action]");
    if (!target) {
      if (e.target.id === "drawer-backdrop") {
        mobileMenuOpen = false;
        mobileInspectorOpen = false;
        desktopDrawerOpen = false;
        mobileDropdownOpen = "";
        renderAll();
      } else if (e.target.id === "modal-root") {
        closeModal();
      }
      return;
    }

    const action = target.getAttribute("data-action");
    // 防止表格/卡片内按钮冒泡触发整行点击
    if (target.tagName === "BUTTON" && action !== "inspect-record") {
      e.stopPropagation();
    }

    if (action === "nav") {
      const route = target.getAttribute("data-route");
      mobileMenuOpen = false;
      mobileDropdownOpen = "";
      navigate(route, { pkg: state.pkgFilter });
    } else if (action === "toggle-sider") {
      desktopSiderCollapsed = !desktopSiderCollapsed;
      renderAll();
    } else if (action === "toggle-desktop-drawer") {
      desktopDrawerOpen = !desktopDrawerOpen;
      renderAll();
    } else if (action === "dismiss-desktop-banner") {
      desktopBannerDismissed = true;
      renderBannerAndHeader();
      renderBackdrop();
    } else if (action === "set-desktop-drawer-tab") {
      desktopDrawerTab = target.getAttribute("data-tab") || "overview";
      renderRightInspector();
      const bodyScroll = document.querySelector("#right-inspector .ant-drawer-body");
      if (bodyScroll) bodyScroll.scrollTop = 0;
    } else if (action === "set-table-density") {
      tableDensity = target.getAttribute("data-density") || "middle";
      renderMainWorkspace();
    } else if (action === "set-table-page") {
      const nextPg = parseInt(target.getAttribute("data-page") || "1", 10);
      if (!isNaN(nextPg) && nextPg >= 1) {
        tablePage = nextPg;
        renderMainWorkspace();
      }
    } else if (action === "toggle-dropdown") {
      const menu = target.getAttribute("data-menu") || "";
      mobileDropdownOpen = mobileDropdownOpen === menu ? "" : menu;
      renderBannerAndHeader();
    } else if (action === "close-dropdown") {
      mobileDropdownOpen = "";
      renderBannerAndHeader();
    } else if (action === "set-pkg") {
      state.pkgFilter = target.getAttribute("data-pkg") || "ALL";
      mobileDropdownOpen = "";
      tablePage = 1;
      navigate(currentRoute, { pkg: state.pkgFilter });
    } else if (action === "set-queue-filter") {
      queueStatusFilter = target.getAttribute("data-status") || "ALL";
      mobileDropdownOpen = "";
      tablePage = 1;
      renderAll();
    } else if (action === "set-list-sort") {
      listSortBy = target.getAttribute("data-sort") || "default";
      mobileDropdownOpen = "";
      tablePage = 1;
      renderAll();
    } else if (action === "set-role-direct") {
      state.simRole = target.getAttribute("data-role") === "manager" ? "manager" : "buyer";
      mobileDropdownOpen = "";
      toast(
        state.simRole === "manager"
          ? (state.lang === "en" ? "Switched to Sim Procurement Mgr (UI demo only)." : "已切换为模拟采购经理（纯演示，非真实权限）。")
          : (state.lang === "en" ? "Switched to Buyer (Missing approval perm)." : "已切换为采购专员（缺审批权限，触发门禁）。"),
        "info"
      );
      renderAll();
    } else if (action === "set-lang") {
      state.lang = target.getAttribute("data-lang") === "en" ? "en" : "zh";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "dismiss-banner") {
      mobileBannerDismissed = true;
      renderBannerAndHeader();
    } else if (action === "clear-search") {
      globalSearchQuery = "";
      tablePage = 1;
      renderMainWorkspace();
      const inp = document.getElementById("global-search-input");
      if (inp) inp.focus();
    } else if (action === "quick-toggle-role") {
      state.simRole = state.simRole === "manager" ? "buyer" : "manager";
      toast(
        state.simRole === "manager"
          ? (state.lang === "en" ? "Switched to Sim Procurement Mgr (UI demo only)." : "已切换为模拟采购经理（纯演示，非真实权限）。")
          : (state.lang === "en" ? "Switched to Buyer (Missing approval perm)." : "已切换为采购专员（缺审批权限，触发门禁）。"),
        "info"
      );
      renderAll();
    } else if (action === "set-sourcing-tab") {
      sourcingActiveTab = target.getAttribute("data-tab") || "url";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "toggle-quote-paste") {
      quotePasteOpen = !quotePasteOpen;
      renderMainWorkspace();
    } else if (action === "set-compare-mode") {
      compareViewMode = target.getAttribute("data-mode") || "matrix";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "set-inspector-tab") {
      inspectorMobileTab = target.getAttribute("data-tab") || "overview";
      renderRightInspector();
      const bodyScroll = document.querySelector("#right-inspector .inspector-body-scroll");
      if (bodyScroll) bodyScroll.scrollTop = 0;
    } else if (action === "confirm-modal-ok") {
      const fn = pendingConfirmAction;
      closeModal();
      if (typeof fn === "function") fn();
    } else if (action === "reset-demo") {
      openConfirmModal({
        title: state.lang === "en" ? "Restore Initial Dataset?" : "确认恢复初始实查数据？",
        message: state.lang === "en"
          ? "All in-memory edits, draft approvals, DNC toggles, and imported entries in this session will be discarded."
          : "当前会话中所有的内存修改、审批模拟、止联状态与新录入供应商将被清空并还原为 2026-12-24 初始 83 家实查数据。",
        confirmLabel: state.lang === "en" ? "Restore Now" : "确认恢复",
        danger: true,
        onConfirm: function () {
          const keepLang = state.lang;
          state = Data.createInitialState();
          state.lang = keepLang;
          globalSearchQuery = "";
          queueStatusFilter = "ALL";
          listSortBy = "default";
          tablePage = 1;
          mobileDropdownOpen = "";
          desktopDrawerOpen = false;
          sourcingCsvBuffer = state.sampleCsv;
          quotePasteBuffer = state.sampleQuoteText;
          rfqBuilderSpec = Engine.buildDefaultRfqSpec(state, "PKG-CAR");
          rfqBuilderOutputTab = "direct";
          rfqBuilderMobilePane = "form";
          rfqSyncPasteBuffer = "";
          mobileMenuOpen = false;
          toast(t("resetDone"), "success");
          renderAll();
        }
      });
    } else if (action === "copy-deeplink") {
      copyCurrentDeepLink();
    } else if (action === "toggle-mobile-menu") {
      mobileMenuOpen = !mobileMenuOpen;
      mobileInspectorOpen = false;
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "toggle-mobile-inspector") {
      mobileInspectorOpen = !mobileInspectorOpen;
      mobileMenuOpen = false;
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "close-drawers") {
      mobileMenuOpen = false;
      mobileInspectorOpen = false;
      desktopDrawerOpen = false;
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "set-stage-filter") {
      state.stageFilter = target.getAttribute("data-stage") || "ALL";
      mobileDropdownOpen = "";
      tablePage = 1;
      renderAll();
    } else if (action === "inspect-record") {
      e.stopPropagation();
      const recId = target.getAttribute("data-record");
      const reqTab = target.getAttribute("data-tab");
      if (recId) {
        state.selectedRecordId = recId;
        mobileDropdownOpen = "";
        if (isMobileViewport()) {
          if (reqTab) inspectorMobileTab = reqTab;
          else if (!mobileInspectorOpen) inspectorMobileTab = "overview";
          mobileInspectorOpen = true;
        } else {
          if (reqTab) desktopDrawerTab = reqTab;
          else if (!desktopDrawerOpen) desktopDrawerTab = "overview";
          desktopDrawerOpen = true;
        }
        renderAll();
        const bodyScroll = document.querySelector("#right-inspector .inspector-body-scroll, #right-inspector .ant-drawer-body");
        if (bodyScroll) bodyScroll.scrollTop = 0;
      }
    } else if (action === "open-queue-record") {
      const recId = target.getAttribute("data-record");
      const strat = target.getAttribute("data-strategy");
      if (recId) state.selectedRecordId = recId;
      if (strat) state.selectedDraftStrategy = strat;
      if (isMobileViewport()) {
        inspectorMobileTab = "draft";
        mobileInspectorOpen = true;
      } else {
        desktopDrawerTab = "draft";
        desktopDrawerOpen = true;
      }
      navigate("queue", { pkg: state.pkgFilter, record: recId, strategy: state.selectedDraftStrategy });
    } else if (action === "draft-gap") {
      const recId = target.getAttribute("data-record");
      state.selectedRecordId = recId;
      state.selectedDraftStrategy = "complete_info";
      if (isMobileViewport()) {
        inspectorMobileTab = "draft";
        mobileInspectorOpen = true;
      } else {
        desktopDrawerTab = "draft";
        desktopDrawerOpen = true;
      }
      navigate("queue", { pkg: state.pkgFilter, record: recId, strategy: "complete_info" });
    } else if (action === "set-delivery") {
      const recId = target.getAttribute("data-record");
      const del = target.getAttribute("data-delivery");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        rec.deliveryStatus = del;
        if (del === "bounced") rec.replyType = "bounce";
        Engine.addAuditLog(
          state, "delivery", "info",
          "更新送达状态：" + rec.companyName.zh + " → " + del,
          "Delivery updated: " + rec.companyName.en + " → " + del
        );
        toast((state.lang === "en" ? "Delivery status updated: " : "送达状态已更新：") + del, "success");
        renderAll();
      }
    } else if (action === "advance-stage") {
      const recId = target.getAttribute("data-record");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        const idx = Engine.STAGE_ORDER.indexOf(rec.stage);
        if (idx >= 0 && idx < 7) {
          rec.stage = Engine.STAGE_ORDER[idx + 1];
          if (rec.stage === "S1") rec.entityVerified = true;
          if (rec.stage === "S2" && rec.deliveryStatus === "not_sent") rec.deliveryStatus = "unknown";
          if (rec.stage === "S3" && rec.replyType === "none") rec.replyType = "substantive";
          Engine.addAuditLog(
            state, "stage", "info",
            "阶段推进：" + rec.companyName.zh + " → " + rec.stage,
            "Stage advanced: " + rec.companyName.en + " → " + rec.stage
          );
          renderAll();
        }
      }
    } else if (action === "fill-sample-csv") {
      sourcingCsvBuffer = state.sampleCsv;
      renderAll();
    } else if (action === "run-csv-import") {
      const inputEl = document.getElementById("csv-import-input");
      sourcingCsvBuffer = inputEl ? inputEl.value : sourcingCsvBuffer;
      const rows = Engine.parseCsvText(sourcingCsvBuffer);
      const rep = Engine.importSourcingRows(state, rows);
      toast(
        (state.lang === "en"
          ? "Dedup done: +" + rep.added.length + " added, " + rep.blockedSamePkg.length + " blocked, " + rep.crossPackageAllowed.length + " cross-pkg."
          : "去重导入完成：新增 " + rep.added.length + "，同包拦截 " + rep.blockedSamePkg.length + "，跨包共存 " + rep.crossPackageAllowed.length),
        "success"
      );
      renderAll();
    } else if (action === "set-strategy") {
      state.selectedDraftStrategy = target.getAttribute("data-strategy") || "first_invite";
      renderRightInspector();
    } else if (action === "inject-forbidden") {
      const draftId = target.getAttribute("data-draft");
      const drf = state.drafts.find(function (d) { return d.id === draftId; });
      if (drf) {
        const lang = state.lang === "en" ? "en" : "zh";
        const phrase = lang === "en"
          ? "\n[TEST] We can offer a guaranteed award and committed volume."
          : "\n[测试注入] 我方可以保证中标并承诺订单量。";
        Engine.updateDraftBody(state, draftId, drf.body[lang] + phrase);
        toast(state.lang === "en" ? "Forbidden commitment phrase injected — guardrail active." : "已注入禁承诺敏感词，护栏已触发拦截。", "warn");
        renderAll();
      }
    } else if (action === "clean-forbidden") {
      const draftId = target.getAttribute("data-draft");
      const drf = state.drafts.find(function (d) { return d.id === draftId; });
      if (drf) {
        const lang = state.lang === "en" ? "en" : "zh";
        const cleaned = drf.body[lang]
          .replace(/\n?\[测试注入\].*$/gm, "")
          .replace(/\n?\[TEST\].*$/gm, "")
          .replace(/保证中标|承诺授标|确保下单|承诺订单量|锁定最终价格|一定采购/g, "")
          .replace(/guaranteed\s+award|promise\s+(?:the\s+)?contract|committed\s+volume|binding\s+order|final\s+price\s+locked/gi, "");
        Engine.updateDraftBody(state, draftId, cleaned.trim());
        renderAll();
      }
    } else if (action === "approve-draft") {
      const draftId = target.getAttribute("data-draft");
      const res = Engine.approveDraft(state, draftId, isMobileViewport());
      if (res.ok) {
        toast(state.lang === "en" ? "Simulated approval succeeded (bound to current RFQ rev)." : "模拟审批通过（已绑定当前受控 RFQ 版本）。", "success");
      } else {
        toast(state.lang === "en" ? "Approval blocked by compliance gate." : "审批已被合规门禁拦截。", "danger");
      }
      renderAll();
    } else if (action === "log-external-send") {
      const draftId = target.getAttribute("data-draft");
      const res = Engine.logExternalSend(state, draftId, "unknown");
      if (res.ok) {
        toast(
          state.lang === "en"
            ? "External send logged (S2). Set to Delivery Unknown until receipt confirmed."
            : "已登记外部发送（S2），默认归入“送达未知独列”待 D+2 核实。",
          "success"
        );
        renderAll();
      }
    } else if (action === "copy-draft-text") {
      const draftId = target.getAttribute("data-draft");
      const drf = state.drafts.find(function (d) { return d.id === draftId; });
      if (drf) {
        const text = bi(drf.subject) + "\n\n" + bi(drf.body);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            toast(state.lang === "en" ? "Simulated draft copied (no email sent)." : "模拟草稿已复制（不会真实外发）。", "success");
          });
        } else {
          toast(state.lang === "en" ? "Draft ready to copy." : "模拟草稿文本已就绪。", "info");
        }
      }
    } else if (action === "jump-kb") {
      const evId = target.getAttribute("data-ev");
      mobileInspectorOpen = false;
      desktopDrawerOpen = false;
      navigate("kb", { pkg: "ALL", q: evId });
    } else if (action === "bump-rfq") {
      const pkgId = target.getAttribute("data-pkg");
      const pkg = Engine.getPackage(state, pkgId);
      if (pkg) {
        openConfirmModal({
          title: state.lang === "en" ? "Publish New RFQ Revision?" : "确认发布新版 RFQ 并触发改版失效？",
          message: state.lang === "en"
            ? "Publishing next revision for " + pkg.name.en + " (" + pkg.currentVersion + ") will invalidate all approved drafts in this package and mark existing quotes as version-lagged."
            : "升版【" + pkg.name.zh + "（当前 " + pkg.currentVersion + "）】将立即作废本包所有已审批草稿，并将现有报价标为旧版滞后。",
          confirmLabel: state.lang === "en" ? "Publish Revision" : "确认升版",
          danger: true,
          onConfirm: function () {
            const res = Engine.publishRfqRevision(state, pkgId);
            if (res) {
              toast(
                state.lang === "en"
                  ? res.pkg.name.en + " revised to " + res.newVersion + ": " + res.invalidatedCount + " approved draft(s) invalidated, " + res.laggedQuotes + " quote(s) lagged."
                  : res.pkg.name.zh + " 已升版至 " + res.newVersion + "：" + res.invalidatedCount + " 份已审批草稿自动失效，" + res.laggedQuotes + " 份报价标为旧版滞后！",
                "warn"
              );
              renderAll();
            }
          }
        });
      }
    } else if (action === "set-inbox-filter") {
      inboxFilterType = target.getAttribute("data-type") || "ALL";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "inbox-classify") {
      const msgId = target.getAttribute("data-msg");
      const tp = target.getAttribute("data-type");
      const msg = state.inbox.find(function (m) { return m.id === msgId; });
      if (msg) {
        msg.type = tp;
        msg.read = true;
        const rec = Engine.getRecord(state, msg.recordId);
        if (rec) {
          rec.replyType = tp;
          if (tp === "substantive") {
            rec.deliveryStatus = "confirmed";
            if (Engine.STAGE_ORDER.indexOf(rec.stage) < 3) rec.stage = "S3";
          }
        }
        toast(state.lang === "en" ? "Message classified & intersection rate recalculated." : "消息已分类，确认送达交集回复率已实时重算。", "success");
        renderAll();
      }
    } else if (action === "inbox-dnc") {
      const msgId = target.getAttribute("data-msg");
      const msg = state.inbox.find(function (m) { return m.id === msgId; });
      if (msg) {
        const rec = Engine.getRecord(state, msg.recordId);
        const name = rec ? bi(rec.companyName) : msg.recordId;
        openConfirmModal({
          title: state.lang === "en" ? "Set Supplier to Do-Not-Contact?" : "确认将该供应商设为止联（DNC）？",
          message: state.lang === "en"
            ? "Marking " + name + " as DNC will lock all outreach drafts and automatically cancel pending follow-up reminders."
            : "将【" + name + "】设为止联后，系统将锁定其所有拟稿发送权限并自动取消关联跟进提醒。",
          confirmLabel: state.lang === "en" ? "Set DNC" : "确认止联",
          danger: true,
          onConfirm: function () {
            msg.read = true;
            Engine.setDncStatus(state, msg.recordId, true, "收件箱依据供应商回复登记止联（DNC）");
            toast(state.lang === "en" ? "Supplier marked DNC; reminders cancelled." : "已标记止联（DNC），关联跟进提醒已自动取消。", "warn");
            renderAll();
          }
        });
      }
    } else if (action === "fill-sample-quote") {
      quotePasteBuffer = state.sampleQuoteText;
      renderMainWorkspace();
    } else if (action === "run-quote-extract") {
      const area = document.getElementById("quote-paste-input");
      quotePasteBuffer = area ? area.value : quotePasteBuffer;
      const q = Engine.extractQuoteFromText(state, quotePasteBuffer, state.pkgFilter === "ALL" ? "PKG-VIS" : state.pkgFilter, state.selectedRecordId);
      quotePasteOpen = false;
      toast(
        state.lang === "en"
          ? "Extracted " + q.id + " (" + I18N.fmtSgd(q.sgdAmount) + ", " + q.missingItems.length + " gap(s))."
          : "本地规则抽取完成：" + q.id + "（" + I18N.fmtSgd(q.sgdAmount) + "，识别缺项 " + q.missingItems.length + " 项）。",
        "success"
      );
      renderAll();
    } else if (action === "resolve-gap") {
      const qId = target.getAttribute("data-quote");
      const gId = target.getAttribute("data-gap");
      const quote = state.quotes.find(function (q) { return q.id === qId; });
      if (quote) {
        const gap = quote.missingItems.find(function (m) { return m.id === gId; });
        if (gap) gap.resolved = true;
        const remain = quote.missingItems.filter(function (m) { return !m.resolved; }).length;
        const rec = Engine.getRecord(state, quote.recordId);
        const pkg = Engine.getPackage(state, quote.pkgId);
        if (remain === 0 && rec && pkg && quote.rfqVersion === pkg.currentVersion && quote.quoteType === "formal") {
          rec.stage = "S7";
        }
        renderAll();
      }
    } else if (action === "done-reminder") {
      const remId = target.getAttribute("data-rem");
      const rem = state.reminders.find(function (r) { return r.id === remId; });
      if (rem) {
        rem.status = "done";
        toast(state.lang === "en" ? "Follow-up reminder completed." : "跟进提醒已标记完成。", "success");
        renderAll();
      }
    } else if (action === "toggle-dnc") {
      const recId = target.getAttribute("data-record");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        const nextDnc = !rec.dnc;
        const name = bi(rec.companyName);
        openConfirmModal({
          title: nextDnc
            ? (state.lang === "en" ? "Set Supplier to Do-Not-Contact?" : "确认将该供应商设为止联（DNC）？")
            : (state.lang === "en" ? "Lift Do-Not-Contact Status?" : "确认解除止联（DNC）状态？"),
          message: nextDnc
            ? (state.lang === "en"
                ? "Marking " + name + " as DNC will lock draft approvals/sends and cancel all pending follow-up reminders."
                : "将【" + name + "】设为止联后，系统将禁止拟稿发送并自动取消全部待办跟进提醒。")
            : (state.lang === "en"
                ? "Lifting DNC for " + name + " will re-enable outreach drafting in this session."
                : "解除【" + name + "】的止联标记后，将在本会话中重新开放联系草稿功能。"),
          confirmLabel: nextDnc
            ? (state.lang === "en" ? "Set DNC" : "确认止联")
            : (state.lang === "en" ? "Lift DNC" : "确认解除"),
          danger: nextDnc,
          onConfirm: function () {
            Engine.setDncStatus(state, recId, nextDnc);
            toast(nextDnc ? (state.lang === "en" ? "DNC set." : "已设为止联（DNC）。") : (state.lang === "en" ? "DNC lifted (demo)." : "已解除止联（演示）。"), "warn");
            renderAll();
          }
        });
      }
    } else if (action === "toggle-recommend") {
      const qId = target.getAttribute("data-quote");
      const quote = state.quotes.find(function (q) { return q.id === qId; });
      if (quote) {
        if (quote.recommended) {
          quote.recommended = false;
          renderAll();
        } else {
          const ev = Engine.evaluateComparisonRow(state, quote);
          const gate = Engine.evaluateApprovalGate(state, ev.record, isMobileViewport());
          if (!ev.canRecommend || !gate.allowed) {
            toast(state.lang === "en" ? "Blocked by MUST or approval gate." : "被 MUST 或审批门禁拦截，禁止推荐。", "danger");
            return;
          }
          quote.recommended = true;
          Engine.addAuditLog(
            state, "recommend", "info",
            "标记推荐候选（演示）：" + quote.id + "（" + I18N.fmtSgd(quote.sgdAmount) + "）",
            "Marked Recommended (Demo): " + quote.id + " (" + I18N.fmtSgd(quote.sgdAmount) + ")"
          );
          toast(state.lang === "en" ? "Marked as recommended candidate (Demo)." : "已标记为推荐候选（演示）。", "success");
          renderAll();
        }
      }
    } else if (action === "open-add-kb") {
      openAddKbModal();
    } else if (action === "close-modal") {
      closeModal();
    } else if (action === "rfq-open-builder-for-pkg") {
      const pkgId = target.getAttribute("data-pkg") || "PKG-CAR";
      rfqBuilderSpec = Engine.buildDefaultRfqSpec(state, pkgId);
      rfqBuilderMobilePane = "form";
      navigate("rfq-builder", {});
    } else if (action === "rfq-load-preset-direct") {
      const pkgId = target.getAttribute("data-pkg") || "CUSTOM";
      rfqBuilderSpec = Engine.buildDefaultRfqSpec(state, pkgId);
      mobileDropdownOpen = "";
      toast(state.lang === "en" ? "Loaded template: " + pkgId : "已载入采购包模板：" + pkgId, "info");
      renderAll();
    } else if (action === "rfq-set-output-tab") {
      rfqBuilderOutputTab = target.getAttribute("data-tab") || "direct";
      renderMainWorkspace();
    } else if (action === "rfq-set-mobile-pane") {
      rfqBuilderMobilePane = target.getAttribute("data-pane") === "output" ? "output" : "form";
      mobileDropdownOpen = "";
      renderAll();
      scrollPageToTop();
    } else if (action === "rfq-copy-direct") {
      const md = Engine.generateDirectRfqMarkdown(state, rfqBuilderSpec);
      copyTextToClipboard(
        md,
        state.lang === "en" ? "Direct standard RFQ Markdown copied!" : "标准 RFQ Markdown 已复制到剪贴板！"
      );
    } else if (action === "rfq-copy-prompt") {
      const prompt = Engine.generateChatGptPrompt(state, rfqBuilderSpec);
      copyTextToClipboard(
        prompt,
        state.lang === "en" ? "Structured ChatGPT Prompt copied! Paste directly into ChatGPT." : "规范 ChatGPT Prompt 已复制，可直接粘贴给 ChatGPT 生成精修版！"
      );
    } else if (action === "rfq-copy-keywords") {
      const tp = Engine.generateTargetingPlan(state, rfqBuilderSpec);
      const kwText = "ZH:\n" + tp.keywordsZh.join("\n") + "\n\nEN:\n" + tp.keywordsEn.join("\n");
      copyTextToClipboard(
        kwText,
        state.lang === "en" ? "Bilingual search queries copied!" : "双语精准寻源检索词已复制！"
      );
    } else if (action === "rfq-copy-email") {
      const tp = Engine.generateTargetingPlan(state, rfqBuilderSpec);
      copyTextToClipboard(
        tp.emailHook,
        state.lang === "en" ? "High-response email script copied!" : "高回复率首触邮件脚本已复制！"
      );
    } else if (action === "rfq-copy-wechat") {
      const tp = Engine.generateTargetingPlan(state, rfqBuilderSpec);
      copyTextToClipboard(
        tp.wechatHook,
        state.lang === "en" ? "WeChat / WhatsApp short message copied!" : "微信 / WhatsApp 3 行短消息已复制！"
      );
    } else if (action === "rfq-download-md") {
      const md = Engine.generateDirectRfqMarkdown(state, rfqBuilderSpec);
      const safeCode = (rfqBuilderSpec.pkgId || "CUSTOM").replace(/[^A-Za-z0-9_-]/g, "");
      const fname = "RFQ_" + safeCode + "_" + (state.demoToday || "2026-12-25") + ".md";
      downloadMarkdownFile(fname, md);
      toast(state.lang === "en" ? "Downloaded " + fname : "已下载标准询价单：" + fname, "success");
    } else if (action === "rfq-fill-sync-from-direct") {
      rfqSyncPasteBuffer = Engine.generateDirectRfqMarkdown(state, rfqBuilderSpec);
      renderMainWorkspace();
      toast(state.lang === "en" ? "Loaded Direct RFQ into sync buffer." : "已将当前直出 RFQ 填入回填同步框。", "info");
    } else if (action === "rfq-clear-sync") {
      rfqSyncPasteBuffer = "";
      renderMainWorkspace();
    } else if (action === "rfq-sync-workbench") {
      const mode = target.getAttribute("data-mode") || "new_pkg";
      const docText = (rfqSyncPasteBuffer || "").trim() || Engine.generateDirectRfqMarkdown(state, rfqBuilderSpec);
      const hits = Engine.checkForbiddenCommitments(docText);
      if (hits.length > 0) {
        toast(
          state.lang === "en"
            ? "Blocked: remove prohibited phrases (" + hits.join(", ") + ") before syncing."
            : "同步拦截：请先移除禁承诺违规词（" + hits.join("、") + "）。",
          "danger"
        );
        return;
      }
      const isRevise = mode === "revise_pkg" && rfqBuilderSpec.pkgId && rfqBuilderSpec.pkgId !== "CUSTOM";
      const targetPkg = isRevise ? Engine.getPackage(state, rfqBuilderSpec.pkgId) : null;
      openConfirmModal({
        title: isRevise
          ? (state.lang === "en" ? "Sync & Revise Package " + targetPkg.id + "?" : "确认同步并升版采购包 " + targetPkg.id + "？")
          : (state.lang === "en" ? "Create New Controlled RFQ Package?" : "确认在工作台创建新采购包？"),
        message: isRevise
          ? (state.lang === "en"
              ? "This will write the RFQ & MUST criteria into " + targetPkg.id + ", bump its revision from " + targetPkg.currentVersion + ", and auto-invalidate previously approved drafts in this package."
              : "将把当前 RFQ 正文与 MUST 门槛写入【" + targetPkg.name.zh + "】并从 " + targetPkg.currentVersion + " 升版，同时自动作废该包旧版已审批草稿。")
          : (state.lang === "en"
              ? "This will create a new in-memory RFQ package (PKG-NEW) with Rev.1 and your MUST gate criteria in #/rfq."
              : "将在「RFQ 活动与改版」中新增一个独立的内存受控采购包（Rev.1），包含当前预算、截止日期、MUST 门槛与完整 RFQ 正文。"),
        confirmLabel: isRevise
          ? (state.lang === "en" ? "Sync & Revise" : "确认同步升版")
          : (state.lang === "en" ? "Create Package" : "确认创建采购包"),
        danger: isRevise,
        onConfirm: function () {
          const res = Engine.syncRfqToWorkbench(state, rfqBuilderSpec, docText, isRevise ? "revise_pkg" : "new_pkg");
          if (res && res.ok) {
            rfqBuilderSpec.pkgId = res.pkg.id;
            state.pkgFilter = "ALL";
            toast(
              res.mode === "new_pkg"
                ? (state.lang === "en"
                    ? "Created " + res.pkg.id + " (Rev.1) in Controlled RFQ Workbench!"
                    : "已创建新受控采购包 " + res.pkg.id + "（Rev.1）并跳转查看！")
                : (state.lang === "en"
                    ? "Synced " + res.pkg.id + " → " + res.newVersion + " (" + res.invalidatedCount + " draft(s) invalidated)."
                    : "已同步并升版 " + res.pkg.id + " → " + res.newVersion + "（自动失效旧草稿 " + res.invalidatedCount + " 份）。"),
              "success"
            );
            navigate("rfq", { pkg: "ALL" });
          }
        }
      });
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target.matches('[data-action="set-role"]')) {
      state.simRole = e.target.value === "manager" ? "manager" : "buyer";
      toast(
        state.simRole === "manager"
          ? (state.lang === "en" ? "Switched to Sim Procurement Mgr (UI demo only)." : "已切换为模拟采购经理（纯演示，非真实权限）。")
          : (state.lang === "en" ? "Switched to Buyer (Missing approval perm)." : "已切换为采购专员（缺审批权限，触发门禁）。"),
        "info"
      );
      renderAll();
    } else if (e.target.matches('[data-action="set-stage-filter-select"]')) {
      state.stageFilter = e.target.value || "ALL";
      tablePage = 1;
      renderAll();
    } else if (e.target.matches('[data-action="set-queue-filter-select"]')) {
      queueStatusFilter = e.target.value || "ALL";
      tablePage = 1;
      renderAll();
    } else if (e.target.matches('[data-action="set-list-sort-select"]')) {
      listSortBy = e.target.value || "default";
      tablePage = 1;
      renderMainWorkspace();
    } else if (e.target.matches('[data-action="set-table-pagesize"]')) {
      const sz = parseInt(e.target.value || "20", 10);
      tablePageSize = isNaN(sz) ? 20 : sz;
      tablePage = 1;
      renderMainWorkspace();
    } else if (e.target.matches('[data-action="rfq-load-preset"]')) {
      const pkgId = e.target.value || "CUSTOM";
      rfqBuilderSpec = Engine.buildDefaultRfqSpec(state, pkgId);
      toast(state.lang === "en" ? "Loaded preset: " + pkgId : "已载入采购包模板：" + pkgId, "info");
      renderAll();
    } else if (e.target.matches('[data-action="rfq-toggle-must"]')) {
      const mustId = e.target.getAttribute("data-must-id");
      const list = (rfqBuilderSpec.mustPresets || []).slice();
      const idx = list.indexOf(mustId);
      if (e.target.checked && idx < 0) list.push(mustId);
      else if (!e.target.checked && idx >= 0) list.splice(idx, 1);
      rfqBuilderSpec.mustPresets = list;
      const lbl = e.target.closest(".rfq-must-option");
      if (lbl) lbl.classList.toggle("checked", e.target.checked);
      refreshRfqBuilderLiveRegions();
    } else if (e.target.matches("[data-rfq-field]")) {
      const field = e.target.getAttribute("data-rfq-field");
      if (e.target.type === "checkbox") {
        rfqBuilderSpec[field] = e.target.checked;
        const pill = e.target.closest(".rfq-checkbox-pill");
        if (pill) pill.classList.toggle("checked", e.target.checked);
      } else {
        rfqBuilderSpec[field] = e.target.value;
      }
      refreshRfqBuilderLiveRegions();
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "global-search-input") {
      globalSearchQuery = e.target.value;
      tablePage = 1;
      const start = e.target.selectionStart;
      const end = e.target.selectionEnd;
      renderMainWorkspace();
      const nextSearch = document.getElementById("global-search-input");
      if (nextSearch) {
        nextSearch.focus();
        try { nextSearch.setSelectionRange(start, end); } catch (err) {}
      }
    } else if (e.target.id === "inspector-draft-body") {
      const draftId = e.target.getAttribute("data-draft");
      Engine.updateDraftBody(state, draftId, e.target.value);
      // 仅更新检视器内状态而不丢失焦点，若需要立即显示失效/禁承诺则重绘并恢复光标位置
      const pos = e.target.selectionStart;
      renderRightInspector();
      const nextArea = document.getElementById("inspector-draft-body");
      if (nextArea) {
        nextArea.focus();
        try { nextArea.setSelectionRange(pos, pos); } catch (err) {}
      }
    } else if (e.target.id === "kb-search-input") {
      state.kbQuery = e.target.value;
      const pos = e.target.selectionStart;
      renderMainWorkspace();
      const nextInp = document.getElementById("kb-search-input");
      if (nextInp) {
        nextInp.focus();
        try { nextInp.setSelectionRange(pos, pos); } catch (err) {}
      }
    } else if (e.target.id === "csv-import-input") {
      sourcingCsvBuffer = e.target.value;
    } else if (e.target.id === "quote-paste-input") {
      quotePasteBuffer = e.target.value;
    } else if (e.target.id === "rfq-sync-paste") {
      rfqSyncPasteBuffer = e.target.value;
      const guardEl = document.getElementById("rfq-sync-guardrail");
      if (guardEl) guardEl.innerHTML = renderRfqSyncGuardrailInner();
    } else if (e.target.matches("[data-rfq-field]") && e.target.type !== "checkbox") {
      const field = e.target.getAttribute("data-rfq-field");
      rfqBuilderSpec[field] = e.target.value;
      refreshRfqBuilderLiveRegions();
    }
  });

  document.addEventListener("submit", function (e) {
    if (e.target.id === "url-sourcing-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const rep = Engine.importSourcingRows(state, [{
        pkgId: fd.get("pkgId"),
        companyZh: fd.get("companyZh"),
        companyEn: fd.get("companyEn"),
        sourceUrl: fd.get("sourceUrl"),
        contactName: fd.get("contactName"),
        contactEmail: fd.get("contactEmail"),
        region: fd.get("region"),
        experimentArm: fd.get("experimentArm")
      }]);
      if (rep.added.length > 0) {
        toast(state.lang === "en" ? "Added to S0 Candidates." : "已通过复合去重并加入 S0 候选池。", "success");
        e.target.reset();
      } else if (rep.blockedSamePkg.length > 0) {
        toast(state.lang === "en" ? "Blocked: duplicate Package × Company." : "去重拦截：同采购包已存在该企业！", "danger");
      } else {
        toast(state.lang === "en" ? "Validation failed: check http/https URL." : "校验失败：请检查采购包与合法 http/https 网址格式。", "warn");
      }
      renderAll();
    } else if (e.target.id === "add-kb-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const id = "EV-" + String(state.kbItems.length + 1).padStart(2, "0");
      state.kbItems.unshift({
        id: id,
        pkgId: fd.get("pkgId"),
        category: { zh: fd.get("cat"), en: fd.get("cat") },
        title: { zh: fd.get("title"), en: fd.get("title") },
        summary: { zh: fd.get("summary"), en: fd.get("summary") },
        updatedAt: state.demoToday
      });
      closeModal();
      toast((state.lang === "en" ? "Added in-memory evidence: " : "已新增内存演示证据：") + id, "success");
      renderAll();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      const modalRoot = document.getElementById("modal-root");
      if (modalRoot && !modalRoot.classList.contains("hidden")) {
        closeModal();
      } else if (mobileDropdownOpen) {
        mobileDropdownOpen = "";
        renderBannerAndHeader();
      } else if (mobileMenuOpen || mobileInspectorOpen || desktopDrawerOpen) {
        mobileMenuOpen = false;
        mobileInspectorOpen = false;
        desktopDrawerOpen = false;
        renderAll();
      }
    }
  });

  // 监听 Hash 变更与视口尺寸切换（实时响应 PC AntD ProLayout <-> 手机 Vant 模式）
  window.addEventListener("hashchange", applyHashAndRender);
  let resizeTimer = null;
  let lastMobileState = isMobileViewport();
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      const nowMobile = isMobileViewport();
      if (nowMobile !== lastMobileState) {
        lastMobileState = nowMobile;
        mobileMenuOpen = false;
        mobileInspectorOpen = false;
        desktopDrawerOpen = false;
        mobileDropdownOpen = "";
        renderAll();
      }
    }, 150);
  });

  // 启动初始化
  if (!window.location.hash) {
    navigate(isMobileViewport() ? "todo" : "funnel", {});
  } else {
    applyHashAndRender();
  }
})(window);

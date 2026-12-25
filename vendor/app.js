/* ==========================================================================
   采购工作台 v3 — 精简 4 页日常干活版（PC Ant Design v5 / 手机 Vant）
   4 核心页面：供应商 | 今日跟进 | RFQ 生成 | 报价对比
   localStorage 自动持久化 · CSV/JSON 导入导出 · 可编辑档案与跟进流水
   ========================================================================== */
(function (global) {
  "use strict";

  const I18N = global.VendorI18N;
  const Engine = global.VendorEngine;

  const ICONS = {
    vendors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    followups: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 16l2 2 4-4"/></svg>',
    rfq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/><path d="M19 3l.7 1.8L21.5 5.5l-1.8.7L19 8l-.7-1.8-1.8-.7 1.8-.7L19 3z"/></svg>',
    quotes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
    collapseLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="15 9 12 12 15 15"/></svg>',
    collapseRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/><polyline points="13 9 16 12 13 15"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
  };

  const VALID_ROUTES = ["vendors", "followups", "rfq", "quotes"];
  const LEGACY_ROUTE_MAP = {
    funnel: "vendors",
    queue: "vendors",
    sourcing: "vendors",
    inbox: "vendors",
    kb: "vendors",
    analytics: "vendors",
    todo: "followups",
    calendar: "followups",
    "rfq-builder": "rfq",
    compare: "quotes"
  };

  // 从 localStorage 加载持久化状态（首次自动载入 83 家实查数据）
  let state = Engine.loadPersistedState();
  let currentRoute = "vendors";
  let statusFilter = "ALL"; // "ALL" | "new" | "sent" | "chatting" | "quoted" | "closed"
  let vendorSortBy = "default"; // "default" | "score_desc" | "updated_desc" | "price_asc"
  let quoteSortBy = "price_asc"; // "price_asc" | "lead_asc" | "rec_first"
  let quoteMobileView = "matrix"; // "matrix" | "cards"
  let searchQuery = "";
  let tablePage = 1;
  let tablePageSize = 20;

  let desktopSiderCollapsed = false;
  let drawerOpen = false;
  let drawerTab = "profile"; // "profile" | "message"
  let messageTemplateKey = "first_invite"; // "first_invite" | "wechat_3line" | "chase_quote" | "clarify"
  let customMsgCache = {}; // recordId:tplKey -> { subject, body }

  let mobileDropdownOpen = ""; // "" | "pkg" | "filter" | "sort" | "rfq_preset"
  let dataMenuOpen = false;
  let pendingConfirmAction = null;

  let rfqSpec = Engine.buildDefaultRfqSpec(state, state.packages[1] ? state.packages[1].id : (state.packages[0] ? state.packages[0].id : "CUSTOM"));
  let rfqOutputTab = "direct"; // "direct" | "targeting" | "prompt" | "sync"
  let rfqMobilePane = "form"; // "form" | "output"
  let rfqSyncBuffer = "";

  function isMobile() {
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

  function isEn() {
    return state.lang === "en";
  }

  function toast(msg, kind) {
    const root = document.getElementById("toast-root");
    if (!root) return;
    const el = document.createElement("div");
    el.className = "toast " + (kind || "info");
    el.textContent = msg;
    root.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  function copyText(text, successMsg) {
    const fallback = function () {
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
        toast(successMsg || (isEn() ? "Copied!" : "已复制！"), "success");
      } catch (e) {
        toast(isEn() ? "Please copy manually." : "请手动全选复制。", "info");
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast(successMsg || (isEn() ? "Copied!" : "已复制！"), "success");
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function scrollTopNow() {
    try { window.scrollTo({ top: 0, left: 0, behavior: "instant" }); } catch (e) { window.scrollTo(0, 0); }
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
    return 50;
  }

  /* ---------------------- Hash 路由 ---------------------- */
  function parseHash() {
    const raw = (window.location.hash || "").replace(/^#/, "");
    if (!raw || raw === "/") return { route: "vendors", params: {} };
    const parts = raw.split("?");
    let route = parts[0].replace(/^\/+/, "").toLowerCase();
    if (LEGACY_ROUTE_MAP[route]) route = LEGACY_ROUTE_MAP[route];
    if (VALID_ROUTES.indexOf(route) < 0) route = "vendors";
    const params = {};
    if (parts[1]) {
      parts[1].split("&").forEach(function (pair) {
        const kv = pair.split("=");
        if (kv[0]) params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || "");
      });
    }
    return { route: route, params: params };
  }

  function navigate(route, params) {
    const r = VALID_ROUTES.indexOf(route) >= 0 ? route : "vendors";
    const p = params || {};
    const q = [];
    const pkgVal = p.pkg !== undefined ? p.pkg : (state.pkgFilter !== "ALL" ? state.pkgFilter : "");
    if (pkgVal && pkgVal !== "ALL") q.push("pkg=" + encodeURIComponent(pkgVal));
    if (p.record) q.push("record=" + encodeURIComponent(p.record));
    const hash = "#/" + r + (q.length ? "?" + q.join("&") : "");
    if (window.location.hash !== hash) {
      window.location.hash = hash;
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
      if (parsed.params.pkg === "ALL" || Engine.getPackage(state, parsed.params.pkg)) {
        state.pkgFilter = parsed.params.pkg;
      }
    }
    if (parsed.params.record && Engine.getRecord(state, parsed.params.record)) {
      state.selectedRecordId = parsed.params.record;
      drawerOpen = true;
    }
    mobileDropdownOpen = "";
    dataMenuOpen = false;
    if (currentRoute !== prevRoute || state.pkgFilter !== prevPkg) {
      tablePage = 1;
      scrollTopNow();
    }
    renderAll();
  }

  /* ---------------------- 公共徽章与辅助渲染 ---------------------- */
  function statusInfo(st) {
    return t("statuses." + st) || t("statuses.new");
  }

  function statusBadge(st) {
    const info = statusInfo(st);
    return '<span class="badge ' + info.cls + '">' + esc(info.label) + "</span>";
  }

  function pkgBadge(pkgId) {
    const p = Engine.getPackage(state, pkgId);
    if (!p) return "";
    return '<span class="badge badge-neutral">' + esc(bi(p.name)) + "</span>";
  }

  function matchesSearch(rec) {
    const q = (searchQuery || "").trim().toLowerCase();
    if (!q) return true;
    const fuText = (rec.followUps || []).map(function (f) { return f.text; }).join(" ");
    const hay = [
      rec.id, rec.companyName.zh, rec.companyName.en,
      rec.contactName.zh, rec.phone, rec.wechat, rec.contactEmail,
      rec.region.zh, rec.scope, rec.sourceUrl, rec.notes && rec.notes.zh, fuText
    ].filter(Boolean).join(" ").toLowerCase();
    return hay.indexOf(q) >= 0;
  }

  function renderDesktopPackageTabs() {
    const counts = {};
    state.records.forEach(function (r) { counts[r.pkgId] = (counts[r.pkgId] || 0) + 1; });
    const tabs = [{ id: "ALL", label: t("allPackages"), count: state.records.length }].concat(
      state.packages.map(function (p) {
        return { id: p.id, label: bi(p.name), count: counts[p.id] || 0 };
      })
    );
    return (
      '<div class="ant-page-tabs" role="tablist">' +
      tabs.map(function (tb) {
        const active = state.pkgFilter === tb.id;
        return (
          '<button type="button" class="ant-page-tab ' + (active ? "active" : "") + '" role="tab" aria-selected="' + (active ? "true" : "false") + '" data-action="set-pkg" data-pkg="' + tb.id + '">' +
          '<span>' + esc(tb.label) + '</span><span class="ant-tab-count">' + tb.count + "</span></button>"
        );
      }).join("") +
      '<button type="button" class="ant-page-tab-add" data-action="open-pkg-modal">+ ' + esc(isEn() ? "New Package" : "新建采购包") + "</button>" +
      "</div>"
    );
  }

  /* ---------------------- 顶栏 & Vant 移动端下拉条 ---------------------- */
  function renderMobileDropdownBar() {
    const counts = {};
    state.records.forEach(function (r) { counts[r.pkgId] = (counts[r.pkgId] || 0) + 1; });
    const curPkg = state.pkgFilter === "ALL" ? null : Engine.getPackage(state, state.pkgFilter);
    const pkgLabel = curPkg ? bi(curPkg.name) : ((isEn() ? "All (" : "全部包 (") + state.records.length + ")");

    const items = [];
    if (currentRoute === "rfq") {
      const presetPkg = rfqSpec.pkgId !== "CUSTOM" ? Engine.getPackage(state, rfqSpec.pkgId) : null;
      items.push({
        key: "rfq_preset",
        label: presetPkg ? ((isEn() ? "Pkg: " : "采购包: ") + bi(presetPkg.name)) : (isEn() ? "Custom RFQ" : "新建空白 RFQ"),
        active: rfqSpec.pkgId !== "CUSTOM"
      });
      items.push({
        key: "filter",
        label: rfqMobilePane === "form" ? (isEn() ? "1. Input" : "模式: 填需求") : (isEn() ? "2. Outputs" : "模式: 看结果"),
        active: rfqMobilePane === "output"
      });
    } else {
      items.push({ key: "pkg", label: pkgLabel, active: state.pkgFilter !== "ALL" });
      if (currentRoute === "vendors") {
        const stLbl = statusFilter === "ALL" ? (isEn() ? "All Status" : "全部状态") : statusInfo(statusFilter).label;
        items.push({ key: "filter", label: stLbl, active: statusFilter !== "ALL" });
        const sortLbls = {
          default: isEn() ? "Default" : "默认排序",
          score_desc: isEn() ? "Top Score" : "评分高→低",
          updated_desc: isEn() ? "Recent" : "最近更新",
          price_asc: isEn() ? "Lowest Price" : "报价低→高"
        };
        items.push({ key: "sort", label: sortLbls[vendorSortBy] || sortLbls.default, active: vendorSortBy !== "default" });
      } else if (currentRoute === "quotes") {
        items.push({
          key: "filter",
          label: quoteMobileView === "matrix" ? (isEn() ? "Matrix" : "横向对比") : (isEn() ? "Cards" : "卡片视图"),
          active: false
        });
      }
    }

    let panelHtml = "";
    if (mobileDropdownOpen) {
      let opts = [];
      if (mobileDropdownOpen === "pkg") {
        opts.push({ action: "set-pkg", attr: 'data-pkg="ALL"', label: t("allPackages") + " (" + state.records.length + ")", selected: state.pkgFilter === "ALL" });
        state.packages.forEach(function (p) {
          opts.push({ action: "set-pkg", attr: 'data-pkg="' + p.id + '"', label: bi(p.name) + " (" + (counts[p.id] || 0) + ")", selected: state.pkgFilter === p.id });
        });
        opts.push({ action: "open-pkg-modal", attr: "", label: "+ " + (isEn() ? "Create New Package" : "新建采购包"), selected: false });
      } else if (mobileDropdownOpen === "rfq_preset") {
        state.packages.forEach(function (p) {
          opts.push({ action: "rfq-select-pkg", attr: 'data-pkg="' + p.id + '"', label: p.id + " · " + bi(p.name), selected: rfqSpec.pkgId === p.id });
        });
        opts.push({ action: "rfq-select-pkg", attr: 'data-pkg="CUSTOM"', label: isEn() ? "Custom Blank RFQ" : "自定义空白新建", selected: rfqSpec.pkgId === "CUSTOM" });
      } else if (mobileDropdownOpen === "filter") {
        if (currentRoute === "vendors") {
          opts.push({ action: "set-status-filter", attr: 'data-status="ALL"', label: isEn() ? "All Status" : "全部状态", selected: statusFilter === "ALL" });
          Engine.STATUS_ORDER.forEach(function (st) {
            opts.push({ action: "set-status-filter", attr: 'data-status="' + st + '"', label: statusInfo(st).label, selected: statusFilter === st });
          });
        } else if (currentRoute === "rfq") {
          opts = [
            { action: "rfq-set-mobile-pane", attr: 'data-pane="form"', label: isEn() ? "1. Fill Requirements" : "1. 填需求", selected: rfqMobilePane === "form" },
            { action: "rfq-set-mobile-pane", attr: 'data-pane="output"', label: isEn() ? "2. View Outputs (4)" : "2. 看结果 (4项)", selected: rfqMobilePane === "output" }
          ];
        } else if (currentRoute === "quotes") {
          opts = [
            { action: "set-quote-mobile-view", attr: 'data-view="matrix"', label: isEn() ? "Side-by-Side Matrix" : "横向对比矩阵", selected: quoteMobileView === "matrix" },
            { action: "set-quote-mobile-view", attr: 'data-view="cards"', label: isEn() ? "Card List" : "卡片视图", selected: quoteMobileView === "cards" }
          ];
        }
      } else if (mobileDropdownOpen === "sort") {
        opts = [
          { action: "set-vendor-sort", attr: 'data-sort="default"', label: isEn() ? "Default Order" : "默认顺序", selected: vendorSortBy === "default" },
          { action: "set-vendor-sort", attr: 'data-sort="score_desc"', label: isEn() ? "Highest Score" : "评分高→低", selected: vendorSortBy === "score_desc" },
          { action: "set-vendor-sort", attr: 'data-sort="updated_desc"', label: isEn() ? "Recently Updated" : "最近更新", selected: vendorSortBy === "updated_desc" },
          { action: "set-vendor-sort", attr: 'data-sort="price_asc"', label: isEn() ? "Lowest Quote First" : "报价低→高", selected: vendorSortBy === "price_asc" }
        ];
      }

      panelHtml =
        '<div class="van-dropdown-backdrop" data-action="close-dropdown"></div>' +
        '<div class="van-dropdown-panel" role="menu">' +
        opts.map(function (o) {
          return (
            '<button type="button" class="van-dropdown-option ' + (o.selected ? "selected" : "") + '" data-action="' + o.action + '" ' + o.attr + ">" +
            '<span>' + esc(o.label) + "</span>" +
            (o.selected ? '<span class="van-check-icon">' + ICONS.check + "</span>" : "") +
            "</button>"
          );
        }).join("") +
        "</div>";
    }

    return (
      '<div class="van-dropdown-wrap">' +
      '<div class="van-dropdown-bar">' +
      items.map(function (it) {
        const open = mobileDropdownOpen === it.key;
        return (
          '<button type="button" class="van-dropdown-trigger ' + (open ? "open" : "") + (it.active ? " filtered" : "") + '" data-action="toggle-dropdown" data-menu="' + it.key + '">' +
          '<span class="van-dropdown-label">' + esc(it.label) + "</span>" +
          '<span class="van-dropdown-caret">' + ICONS.chevron + "</span></button>"
        );
      }).join("") +
      "</div>" + panelHtml + "</div>"
    );
  }

  function renderHeader() {
    const header = document.getElementById("app-header");
    const titles = {
      vendors: t("navVendors"),
      followups: t("navFollowups"),
      rfq: t("navRfq"),
      quotes: t("navQuotes")
    };

    const langHtml =
      '<div class="lang-toggle" role="group">' +
      '<button type="button" class="' + (!isEn() ? "active" : "") + '" data-action="set-lang" data-lang="zh">' + (isMobile() ? "中" : "中文") + "</button>" +
      '<button type="button" class="' + (isEn() ? "active" : "") + '" data-action="set-lang" data-lang="en">EN</button>' +
      "</div>";

    if (isMobile()) {
      header.innerHTML =
        '<div class="header-top-row van-nav-bar">' +
        '<div class="header-brand">' +
        '<div class="brand-mark">VW</div>' +
        '<div class="brand-title">' + esc(titles[currentRoute] || t("appTitle")) + "</div>" +
        "</div>" +
        '<div class="header-quick-actions">' +
        langHtml +
        '<button type="button" class="btn btn-sm van-nav-detail-btn" data-action="open-data-modal">' + esc(isEn() ? "Data" : "备份") + "</button>" +
        "</div></div>" +
        renderMobileDropdownBar();
      return;
    }

    const dataDropdownHtml = dataMenuOpen
      ? '<div class="ant-data-menu" role="menu">' +
        '<button type="button" class="ant-data-menu-item" data-action="export-vendors-csv">' + esc(t("exportVendorsCsv")) + "</button>" +
        '<button type="button" class="ant-data-menu-item" data-action="export-json-backup">' + esc(t("exportJsonBackup")) + "</button>" +
        '<button type="button" class="ant-data-menu-item" data-action="trigger-json-import">' + esc(t("importJsonBackup")) + "</button>" +
        '<div class="ant-data-menu-sep"></div>' +
        '<button type="button" class="ant-data-menu-item danger" data-action="reset-initial-data">' + esc(t("resetInitialData")) + "</button>" +
        "</div>"
      : "";

    header.innerHTML =
      '<div class="ant-header-left">' +
      '<button type="button" class="ant-icon-btn" data-action="toggle-sider" aria-label="Toggle Menu">' +
      (desktopSiderCollapsed ? ICONS.collapseRight : ICONS.collapseLeft) +
      "</button>" +
      '<div class="header-brand">' +
      '<div class="brand-mark">VW</div>' +
      '<div class="brand-title">' + esc(t("appTitle")) + "</div>" +
      "</div>" +
      '<nav class="ant-breadcrumb"><span class="ant-breadcrumb-sep">/</span><span class="ant-breadcrumb-current">' + esc(titles[currentRoute]) + "</span></nav>" +
      "</div>" +
      '<div class="header-controls">' +
      '<span class="v3-saved-pill" title="localStorage">✓ ' + esc(t("savedLocally")) + "</span>" +
      langHtml +
      '<div class="ant-data-menu-wrap">' +
      '<button type="button" class="btn btn-sm" data-action="toggle-data-menu">' + ICONS.database + "<span>" + esc(t("dataMenu")) + "</span></button>" +
      dataDropdownHtml +
      "</div></div>";
  }

  function renderSidebar() {
    const sidebar = document.getElementById("left-sidebar");
    sidebar.className = "left-sidebar" + (!isMobile() && desktopSiderCollapsed ? " collapsed" : "");
    if (isMobile()) {
      sidebar.innerHTML = "";
      return;
    }

    const fu = Engine.buildFollowUpGroups(state, state.pkgFilter);
    const filteredRecs = Engine.getFilteredRecords(state, state.pkgFilter);
    const filteredQuotes = Engine.getFilteredQuotes(state, state.pkgFilter);

    const items = [
      { route: "vendors", icon: ICONS.vendors, label: t("navVendors"), badge: filteredRecs.length, badgeCls: "" },
      { route: "followups", icon: ICONS.followups, label: t("navFollowups"), badge: fu.urgentCount || "", badgeCls: fu.urgentCount ? "danger" : "" },
      { route: "rfq", icon: ICONS.rfq, label: t("navRfq"), badge: state.packages.length, badgeCls: "" },
      { route: "quotes", icon: ICONS.quotes, label: t("navQuotes"), badge: filteredQuotes.length || "", badgeCls: "" }
    ];

    const counts = Engine.computeStatusCounts(filteredRecs);
    sidebar.innerHTML =
      '<div class="ant-nav-group"><ul class="nav-list">' +
      items.map(function (it) {
        return (
          '<li><button type="button" class="nav-item ' + (currentRoute === it.route ? "active" : "") + '" data-action="nav" data-route="' + it.route + '" title="' + esc(it.label) + '">' +
          '<span class="nav-item-main">' + it.icon + '<span class="nav-item-label">' + esc(it.label) + "</span></span>" +
          (it.badge !== "" ? '<span class="nav-badge ' + it.badgeCls + '">' + esc(it.badge) + "</span>" : "") +
          "</button></li>"
        );
      }).join("") +
      "</ul></div>" +
      '<div class="sidebar-card">' +
      '<div class="sidebar-card-title"><span>' + esc(isEn() ? "Progress" : "当前进度") + '</span><span class="badge badge-success">local</span></div>' +
      '<div class="sidebar-stat-row"><span>' + esc(isEn() ? "Total Vendors" : "供应商总数") + "</span><strong>" + counts.ALL + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(isEn() ? "Active / Sent" : "已发/沟通中") + "</span><strong>" + (counts.sent + counts.chatting) + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(isEn() ? "Quoted" : "已报价") + '</span><strong class="text-success">' + counts.quoted + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(isEn() ? "Due Follow-ups" : "待跟进") + '</span><strong class="' + (fu.urgentCount ? "text-danger" : "") + '">' + fu.urgentCount + "</strong></div>" +
      "</div>" +
      '<button type="button" class="ant-sider-collapse-footer" data-action="toggle-sider">' +
      (desktopSiderCollapsed ? ICONS.collapseRight : ICONS.collapseLeft) +
      '<span class="nav-item-label">' + esc(isEn() ? "Collapse" : "收起侧栏") + "</span></button>";
  }

  function renderMobileBottomNav() {
    const nav = document.getElementById("mobile-bottom-nav");
    const fu = Engine.buildFollowUpGroups(state, state.pkgFilter);
    const tabs = [
      { route: "vendors", icon: ICONS.vendors, label: isEn() ? "Vendors" : "供应商", dot: 0 },
      { route: "followups", icon: ICONS.followups, label: isEn() ? "Follow-up" : "跟进", dot: fu.urgentCount },
      { route: "rfq", icon: ICONS.rfq, label: "RFQ", dot: 0 },
      { route: "quotes", icon: ICONS.quotes, label: isEn() ? "Quotes" : "比价", dot: 0 }
    ];
    nav.innerHTML = tabs.map(function (tb) {
      return (
        '<button type="button" class="mobile-nav-btn ' + (currentRoute === tb.route ? "active" : "") + '" data-action="nav" data-route="' + tb.route + '">' +
        tb.icon +
        "<span>" + esc(tb.label) + "</span>" +
        (tb.dot > 0 ? '<span class="mobile-nav-dot">' + tb.dot + "</span>" : "") +
        "</button>"
      );
    }).join("");
  }

  function renderPkgTechSpecCard(pkg) {
    if (!pkg) return "";
    const specs = bi(pkg.techSpecs);
    const plan = bi(pkg.solutionPlan);
    if (!specs && !plan) return "";
    const copyFull =
      "【" + bi(pkg.fullName || pkg.name) + "】\n" +
      (specs ? ((isEn() ? "[Key Technical Parameters]\n" : "【主要技术参数】\n") + specs + "\n\n") : "") +
      (plan ? ((isEn() ? "[Solution & Scope Split]\n" : "【方案与合作分工说明】\n") + plan) : "");
    return (
      '<details class="card mobile-optional-fields mb-12">' +
      '<summary class="mobile-optional-summary">' +
      '<span>📋 ' + esc(bi(pkg.name) + (isEn() ? " · Key Technical Parameters & Solution Plan (Confidentiality Scrubbed)" : " · 主要技术参数与方案说明（已隐藏终端客户名）")) + "</span>" +
      "</summary>" +
      '<div class="mt-10">' +
      '<div class="text-xs text-secondary mb-8">' + esc(bi(pkg.fullName)) + "</div>" +
      (specs
        ? '<div class="mb-8"><div class="fw-700 text-xs mb-4">' + esc(isEn() ? "Key Technical Parameters" : "主要技术参数") + "</div>" +
          '<pre class="rfq-script-pre" style="white-space:pre-wrap;margin:0">' + esc(specs) + "</pre></div>"
        : "") +
      (plan
        ? '<div class="mb-8"><div class="fw-700 text-xs mb-4">' + esc(isEn() ? "Solution & Division of Work" : "方案与合作分工说明") + "</div>" +
          '<pre class="rfq-script-pre" style="white-space:pre-wrap;margin:0">' + esc(plan) + "</pre></div>"
        : "") +
      '<div class="flex-row mt-8">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="copy-text" data-copy="' + esc(copyFull.trim()) + '">' + esc(isEn() ? "Copy Specs & Plan" : "一键复制参数与方案") + "</button>" +
      '<button type="button" class="btn btn-sm" data-action="open-pkg-modal" data-pkg="' + esc(pkg.id) + '">' + esc(isEn() ? "Edit Specs / Plan" : "编辑参数与方案") + "</button>" +
      "</div></div></details>"
    );
  }

  /* ---------------------- 页面 ①：供应商总表 (#/vendors) ---------------------- */
  function renderVendorsView() {
    const mobile = isMobile();
    const curPkg = state.pkgFilter !== "ALL" ? Engine.getPackage(state, state.pkgFilter) : null;
    const pkgSpecHtml = renderPkgTechSpecCard(curPkg);
    const pkgRecs = Engine.getFilteredRecords(state, state.pkgFilter);
    const counts = Engine.computeStatusCounts(pkgRecs);

    let list = pkgRecs.filter(function (r) {
      return (statusFilter === "ALL" || r.status === statusFilter) && matchesSearch(r);
    });

    if (vendorSortBy === "score_desc") {
      list = list.slice().sort(function (a, b) { return scoreRankValue(b.score) - scoreRankValue(a.score); });
    } else if (vendorSortBy === "updated_desc") {
      list = list.slice().sort(function (a, b) { return String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")); });
    } else if (vendorSortBy === "price_asc") {
      list = list.slice().sort(function (a, b) {
        const qa = Engine.getBestQuoteForRecord(state, a.id);
        const qb = Engine.getBestQuoteForRecord(state, b.id);
        return (qa ? qa.sgdAmount : 9e12) - (qb ? qb.sgdAmount : 9e12);
      });
    }

    // 顶部 1 行极简 5 状态进度统计条（点数字即筛选）
    const statusStripHtml =
      '<div class="v3-status-strip" role="tablist">' +
      [{ key: "ALL", label: isEn() ? "All" : "全部", count: counts.ALL }].concat(
        Engine.STATUS_ORDER.map(function (st) {
          return { key: st, label: statusInfo(st).label, count: counts[st] };
        })
      ).map(function (st) {
        const active = statusFilter === st.key;
        return (
          '<button type="button" class="v3-status-pill ' + st.key + (active ? " active" : "") + '" data-action="set-status-filter" data-status="' + st.key + '">' +
          '<span class="v3-status-name">' + esc(st.label) + "</span>" +
          '<strong class="v3-status-num">' + st.count + "</strong>" +
          "</button>"
        );
      }).join("") +
      "</div>";

    const searchHtml =
      '<div class="v3-vendor-toolbar">' +
      '<div class="search-input-shell">' +
      '<span class="search-icon">' + ICONS.search + "</span>" +
      '<input id="vendor-search-input" class="search-input" type="search" value="' + esc(searchQuery) + '" placeholder="' + esc(isEn() ? "Search company, contact, phone, WeChat, notes..." : "搜公司名、联系人、电话、微信、跟进备注…") + '" autocomplete="off" />' +
      (searchQuery ? '<button type="button" class="search-clear-btn" data-action="clear-search">✕</button>' : "") +
      "</div>" +
      (!mobile
        ? '<select class="ant-mini-select" data-action="set-vendor-sort-select">' +
          '<option value="default" ' + (vendorSortBy === "default" ? "selected" : "") + ">" + esc(isEn() ? "Sort: Default" : "排序：默认") + "</option>" +
          '<option value="score_desc" ' + (vendorSortBy === "score_desc" ? "selected" : "") + ">" + esc(isEn() ? "Sort: Score" : "排序：评分高→低") + "</option>" +
          '<option value="updated_desc" ' + (vendorSortBy === "updated_desc" ? "selected" : "") + ">" + esc(isEn() ? "Sort: Recently Updated" : "排序：最近更新") + "</option>" +
          '<option value="price_asc" ' + (vendorSortBy === "price_asc" ? "selected" : "") + ">" + esc(isEn() ? "Sort: Lowest Quote" : "排序：报价低→高") + "</option>" +
          "</select>"
        : "") +
      '<div class="v3-toolbar-btns">' +
      '<button type="button" class="btn btn-sm" data-action="open-csv-modal">' + esc(isEn() ? "Import / Export" : "导入/导出 CSV") + "</button>" +
      '<button type="button" class="btn btn-sm btn-primary" data-action="open-add-vendor">+ ' + esc(isEn() ? "Add Vendor" : "新增供应商") + "</button>" +
      "</div></div>";

    function contactChipsHtml(r) {
      const chips = [];
      if (r.wechat) {
        chips.push('<button type="button" class="v3-copy-chip wechat" data-action="copy-text" data-copy="' + esc(r.wechat) + '" data-label="微信">' + esc((isEn() ? "WC: " : "微信 ") + r.wechat) + "</button>");
      }
      if (r.phone) {
        chips.push('<button type="button" class="v3-copy-chip" data-action="copy-text" data-copy="' + esc(r.phone) + '" data-label="电话">' + esc(r.phone) + "</button>");
      }
      if (r.contactEmail) {
        chips.push('<button type="button" class="v3-copy-chip" data-action="copy-text" data-copy="' + esc(r.contactEmail) + '" data-label="邮箱">' + esc(r.contactEmail) + "</button>");
      }
      return chips.length ? '<div class="v3-chip-row">' + chips.join("") + "</div>" : '<span class="text-xs text-muted">—</span>';
    }

    function latestNoteText(r) {
      if (r.followUps && r.followUps[0] && r.followUps[0].text) return r.followUps[0].text;
      return (r.notes && (isEn() ? r.notes.en : r.notes.zh)) || "";
    }

    if (mobile) {
      return (
        statusStripHtml +
        pkgSpecHtml +
        searchHtml +
        (list.length === 0
          ? '<div class="card text-muted text-sm">' + esc(isEn() ? "No matching vendors." : "未找到匹配的供应商。") + "</div>"
          : '<div class="mobile-record-list">' +
            list.map(function (r) {
              const bestQ = Engine.getBestQuoteForRecord(state, r.id);
              const note = latestNoteText(r);
              return (
                '<div class="mobile-record-card" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' +
                '<div class="compact-card-head">' +
                '<div class="fw-700 compact-card-title">' + esc(bi(r.companyName)) + "</div>" +
                '<div class="compact-head-pills">' +
                (r.score !== "" && r.score !== undefined ? '<span class="badge badge-success">' + esc(r.score) + "</span>" : "") +
                statusBadge(r.status) +
                "</div></div>" +
                '<div class="compact-inline-meta">' +
                pkgBadge(r.pkgId) +
                (bestQ ? '<span class="badge badge-accent">' + esc(I18N.fmtSgd(bestQ.sgdAmount)) + "</span>" : "") +
                (r.nextFollowUpDate ? '<span class="badge badge-warning">⏰ ' + esc(r.nextFollowUpDate) + "</span>" : "") +
                (r.crossPackage ? '<span class="badge badge-neutral">' + esc(isEn() ? "Cross-Pkg" : "跨包") + "</span>" : "") +
                "</div>" +
                (bi(r.contactName) ? '<div class="text-xs text-secondary mt-6">' + esc(bi(r.contactName)) + (bi(r.region) ? (" · " + esc(bi(r.region))) : "") + "</div>" : "") +
                '<div class="mt-6">' + contactChipsHtml(r) + "</div>" +
                (note ? '<div class="v3-note-clamp mt-6">' + esc(note) + "</div>" : "") +
                '<div class="card-action-row">' +
                '<button type="button" class="btn btn-sm" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' + esc(isEn() ? "Edit / Log" : "档案 / 记跟进") + "</button>" +
                '<button type="button" class="btn btn-sm btn-primary" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="message">' + esc(isEn() ? "Message" : "一键发消息") + "</button>" +
                "</div></div>"
              );
            }).join("") +
            "</div>")
      );
    }

    // PC AntD Table + Pagination
    const total = list.length;
    const totalPages = tablePageSize > 0 ? Math.max(1, Math.ceil(total / tablePageSize)) : 1;
    tablePage = Math.min(Math.max(1, tablePage), totalPages);
    const startIdx = tablePageSize > 0 ? (tablePage - 1) * tablePageSize : 0;
    const pageItems = tablePageSize > 0 ? list.slice(startIdx, startIdx + tablePageSize) : list;

    const pageBtns = [];
    for (let i = 1; i <= totalPages; i++) {
      pageBtns.push('<button type="button" class="ant-page-btn ' + (i === tablePage ? "active" : "") + '" data-action="set-page" data-page="' + i + '">' + i + "</button>");
    }

    return (
      statusStripHtml +
      pkgSpecHtml +
      '<div class="card">' +
      searchHtml +
      '<div class="table-wrap"><table class="data-table"><thead><tr>' +
      '<th style="min-width:210px">' + esc(isEn() ? "Vendor" : "供应商") + "</th>" +
      '<th style="width:132px">' + esc(isEn() ? "Status" : "状态") + "</th>" +
      '<th style="min-width:210px">' + esc(isEn() ? "Contact (Click to Copy)" : "联系人与一键复制") + "</th>" +
      '<th style="min-width:220px">' + esc(isEn() ? "Latest Follow-up" : "最新跟进 / 下次提醒") + "</th>" +
      '<th class="cell-num" style="width:110px">' + esc(isEn() ? "Best Quote" : "最低报价") + "</th>" +
      '<th style="width:136px">' + esc(isEn() ? "Actions" : "操作") + "</th>" +
      "</tr></thead><tbody>" +
      (pageItems.length === 0
        ? '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:32px">' + esc(isEn() ? "No matching vendors." : "未找到匹配的供应商。") + "</td></tr>"
        : pageItems.map(function (r) {
            const bestQ = Engine.getBestQuoteForRecord(state, r.id);
            const note = latestNoteText(r);
            const selected = drawerOpen && state.selectedRecordId === r.id;
            return (
              '<tr class="clickable ' + (selected ? "selected" : "") + '" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' +
              '<td><div class="fw-700">' + esc(bi(r.companyName)) + "</div>" +
              '<div class="flex-row mt-6">' + pkgBadge(r.pkgId) +
              (r.score !== "" && r.score !== undefined ? '<span class="badge badge-success">' + esc(r.score) + "</span>" : "") +
              (r.crossPackage ? '<span class="badge badge-accent">' + esc(isEn() ? "Cross-Pkg" : "跨包") + "</span>" : "") +
              (bi(r.region) && bi(r.region) !== "—" ? '<span class="text-xs text-muted">' + esc(bi(r.region)) + "</span>" : "") +
              "</div></td>" +
              '<td><select class="v3-inline-status ' + r.status + '" data-action="inline-status" data-record="' + r.id + '">' +
              Engine.STATUS_ORDER.map(function (st) {
                return '<option value="' + st + '" ' + (r.status === st ? "selected" : "") + ">" + esc(statusInfo(st).label) + "</option>";
              }).join("") +
              "</select></td>" +
              '<td>' +
              (bi(r.contactName) ? '<div class="text-sm fw-700" style="margin-bottom:4px">' + esc(bi(r.contactName)) + "</div>" : "") +
              contactChipsHtml(r) +
              "</td>" +
              '<td>' +
              (r.nextFollowUpDate ? '<div style="margin-bottom:4px"><span class="badge badge-warning">⏰ ' + esc(r.nextFollowUpDate) + "</span></div>" : "") +
              '<div class="v3-note-clamp">' + esc(note || "—") + "</div>" +
              "</td>" +
              '<td class="cell-num">' + (bestQ ? '<strong style="color:var(--accent)">' + esc(I18N.fmtSgd(bestQ.sgdAmount)) + "</strong>" : '<span class="text-muted">—</span>') + "</td>" +
              '<td><div class="ant-link-actions">' +
              '<button type="button" class="ant-link-btn" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' + esc(isEn() ? "Log" : "详情/跟进") + "</button>" +
              '<span class="ant-link-sep"></span>' +
              '<button type="button" class="ant-link-btn primary" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="message">' + esc(isEn() ? "Msg" : "发消息") + "</button>" +
              "</div></td></tr>"
            );
          }).join("")) +
      "</tbody></table></div>" +
      '<div class="ant-pagination-bar">' +
      '<span class="ant-pagination-total">' + esc(isEn() ? ("Total " + total + " vendors") : ("共 " + total + " 家供应商")) + "</span>" +
      '<div class="ant-pagination-controls">' +
      (totalPages > 1 ? pageBtns.join("") : "") +
      '<select class="ant-page-size-select" data-action="set-pagesize">' +
      '<option value="20" ' + (tablePageSize === 20 ? "selected" : "") + ">" + esc(isEn() ? "20 / page" : "20 条/页") + "</option>" +
      '<option value="50" ' + (tablePageSize === 50 ? "selected" : "") + ">" + esc(isEn() ? "50 / page" : "50 条/页") + "</option>" +
      '<option value="0" ' + (tablePageSize === 0 ? "selected" : "") + ">" + esc(isEn() ? "All" : "全部") + "</option>" +
      "</select></div></div></div>"
    );
  }

  /* ---------------------- 页面 ②：今日跟进 (#/followups) ---------------------- */
  function renderFollowUpsView() {
    const groups = Engine.buildFollowUpGroups(state, state.pkgFilter);

    function renderGroup(title, badgeCls, list, defaultOpen) {
      return (
        '<details class="card v3-fu-group" ' + (defaultOpen ? "open" : "") + ">" +
        '<summary class="v3-fu-summary">' +
        '<span class="fw-700">' + esc(title) + "</span>" +
        '<span class="badge ' + badgeCls + '">' + list.length + "</span>" +
        "</summary>" +
        (list.length === 0
          ? '<div class="text-xs text-muted mt-10">' + esc(isEn() ? "Nothing here." : "暂无待处理项。") + "</div>"
          : '<div class="v3-fu-list mt-10">' +
            list.map(function (it) {
              const r = it.record;
              const rel = it.diffDays < 0
                ? (isEn() ? Math.abs(it.diffDays) + "d overdue" : "已逾期 " + Math.abs(it.diffDays) + " 天")
                : (it.diffDays === 0 ? (isEn() ? "Due Today" : "今天到期") : (isEn() ? "In " + it.diffDays + "d" : it.diffDays + " 天后"));
              return (
                '<div class="v3-fu-card ' + (it.diffDays < 0 ? "overdue" : (it.diffDays === 0 ? "today" : "")) + '">' +
                '<div class="compact-card-head">' +
                '<div>' +
                '<button type="button" class="v3-fu-vendor-link" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' + esc(bi(r.companyName)) + "</button>" +
                '<div class="compact-inline-meta">' +
                pkgBadge(r.pkgId) + statusBadge(r.status) +
                '<span class="badge ' + (it.diffDays < 0 ? "badge-danger" : (it.diffDays === 0 ? "badge-warning" : "badge-accent")) + '">' + esc(r.nextFollowUpDate + " · " + rel) + "</span>" +
                "</div></div></div>" +
                '<div class="text-sm text-secondary mt-6">' + esc(r.nextFollowUpNote || (isEn() ? "Follow up on RFQ / quote status" : "跟进报价与技术反馈进度")) + "</div>" +
                '<div class="card-action-row">' +
                '<button type="button" class="btn btn-sm btn-primary" data-action="open-complete-fu-modal" data-record="' + r.id + '">' + esc(isEn() ? "Done + Log" : "完成并记一句") + "</button>" +
                '<button type="button" class="btn btn-sm" data-action="snooze-fu" data-record="' + r.id + '" data-days="2">' + esc(isEn() ? "+2 Days" : "顺延 2 天") + "</button>" +
                '<button type="button" class="btn btn-sm" data-action="copy-chase-msg" data-record="' + r.id + '">' + esc(isEn() ? "Copy Chase" : "复制催报") + "</button>" +
                '<button type="button" class="btn btn-sm btn-danger-outline" data-action="mark-closed-dnc" data-record="' + r.id + '">' + esc(isEn() ? "Close / DNC" : "不再联系") + "</button>" +
                "</div></div>"
              );
            }).join("") +
            "</div>") +
        "</details>"
      );
    }

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("navFollowups")) + "</h1>" +
      '<p class="view-desc">' + esc(isEn() ? "Only actionable reminders you scheduled — clean, focused, zero demo clutter." : "只展示需要你跟进的供应商提醒，告别刷屏。") + "</p></div>" +
      '<div class="view-actions">' +
      '<button type="button" class="btn btn-sm btn-primary" data-action="open-add-reminder-modal">+ ' + esc(isEn() ? "Add Reminder" : "新增跟进提醒") + "</button>" +
      "</div></div>" +
      renderGroup(isEn() ? "Overdue" : "已逾期", "badge-danger", groups.overdue, true) +
      renderGroup(isEn() ? "Due Today (" + groups.today + ")" : "今日到期（" + groups.today + "）", "badge-warning", groups.dueToday, true) +
      renderGroup(isEn() ? "Next 7 Days" : "未来 7 天", "badge-accent", groups.upcoming7, true) +
      (groups.later.length ? renderGroup(isEn() ? "Later (>7 days)" : "7 天以后", "badge-neutral", groups.later, false) : "")
    );
  }

  /* ---------------------- 页面 ③：RFQ 生成与采购包 (#/rfq) ---------------------- */
  function renderRfqScoreBarInner(scoreInfo) {
    const scoreCls = scoreInfo.level === "success" ? "badge-success" : (scoreInfo.level === "warning" ? "badge-warning" : "badge-danger");
    const guardHtml = scoreInfo.forbiddenHits.length > 0
      ? '<span class="badge badge-danger">⛔ ' + esc((isEn() ? "Forbidden: " : "含禁承诺词：") + scoreInfo.forbiddenHits.join(", ")) + "</span>"
      : '<span class="badge badge-success">✓ ' + esc(isEn() ? "Clean Terms" : "合规无禁承诺词") + "</span>";
    return (
      '<span class="rfq-score-pill badge ' + scoreCls + '">' + esc((isEn() ? "Readiness: " : "回复率完整度：") + scoreInfo.score + "/100") + "</span>" +
      guardHtml +
      '<span class="badge badge-neutral">' + esc("MUST: " + scoreInfo.mustCount) + "</span>"
    );
  }

  function renderRfqOutputInner(scoreInfo) {
    const directMd = Engine.generateDirectRfqMarkdown(state, rfqSpec);
    const targeting = Engine.generateTargetingPlan(state, rfqSpec);
    const gptPrompt = Engine.generateChatGptPrompt(state, rfqSpec);

    if (rfqOutputTab === "direct") {
      return (
        '<div class="rfq-pane-toolbar">' +
        '<span class="badge badge-accent">' + esc(rfqSpec.outputLang === "zh" ? "中文" : (rfqSpec.outputLang === "en" ? "English" : "中英双语")) + "</span>" +
        '<div class="flex-row">' +
        '<button type="button" class="btn btn-sm btn-primary" data-action="rfq-copy-direct">' + esc(isEn() ? "Copy RFQ" : "复制标准 RFQ") + "</button>" +
        '<button type="button" class="btn btn-sm" data-action="rfq-download-md">' + esc(isEn() ? "Download .md" : "下载 .md") + "</button>" +
        "</div></div>" +
        '<textarea id="rfq-direct-output" class="textarea rfq-code-output" readonly>' + esc(directMd) + "</textarea>"
      );
    }

    if (rfqOutputTab === "targeting") {
      return (
        '<div class="rfq-targeting-stack">' +
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8"><span class="fw-700 text-sm">' + esc(isEn() ? "Precision Search Queries" : "双语精准寻源检索词") + "</span>" +
        '<button type="button" class="btn btn-xs" data-action="rfq-copy-keywords">' + esc(isEn() ? "Copy Queries" : "复制检索词") + "</button></div>" +
        '<div class="rfq-kw-chips">' +
        targeting.keywordsZh.map(function (k) { return '<span class="rfq-kw-chip">' + esc(k) + "</span>"; }).join("") +
        targeting.keywordsEn.map(function (k) { return '<span class="rfq-kw-chip en">' + esc(k) + "</span>"; }).join("") +
        "</div></div>" +
        '<div class="rfq-subcard">' +
        '<div class="fw-700 text-sm mb-8">' + esc(isEn() ? "High-Response First-Touch Scripts" : "高回复率首触话术（复制即发）") + "</div>" +
        '<div class="rfq-script-grid">' +
        '<div class="rfq-script-box"><div class="flex-between mb-8"><span class="badge badge-accent">Email</span><button type="button" class="btn btn-xs" data-action="rfq-copy-email">' + esc(t("copy")) + "</button></div>" +
        '<pre class="rfq-script-pre">' + esc(targeting.emailHook) + "</pre></div>" +
        '<div class="rfq-script-box"><div class="flex-between mb-8"><span class="badge badge-success">WeChat / WA</span><button type="button" class="btn btn-xs" data-action="rfq-copy-wechat">' + esc(t("copy")) + "</button></div>" +
        '<pre class="rfq-script-pre">' + esc(targeting.wechatHook) + "</pre></div></div></div>" +
        '<div class="rfq-subcard">' +
        '<div class="flex-between mb-8"><span class="fw-700 text-sm">' + esc(isEn() ? ("Matched Vendors in Your Database (" + state.records.length + ")") : ("库内 " + state.records.length + " 家实时匹配候选（自动剔除止联）")) + '</span><span class="badge badge-success">' + targeting.matchedVendors.length + "</span></div>" +
        (targeting.matchedVendors.length === 0
          ? '<div class="text-xs text-muted">' + esc(isEn() ? "No strong matches yet." : "暂无高分匹配企业，请用上方检索词寻源后在「供应商」页新增。") + "</div>"
          : '<div class="rfq-match-list">' +
            targeting.matchedVendors.map(function (m) {
              const r = m.record;
              return (
                '<div class="rfq-match-item">' +
                '<div class="rfq-match-main"><div class="flex-row"><span class="fw-700 text-sm">' + esc(bi(r.companyName)) + "</span>" +
                pkgBadge(r.pkgId) + '<span class="badge badge-success">' + esc((isEn() ? "Match " : "匹配 ") + m.matchScore) + "</span></div>" +
                '<div class="text-xs text-secondary mt-6">' + esc(m.reasons.join(" · ")) + "</div></div>" +
                '<div class="rfq-match-actions">' +
                '<button type="button" class="btn btn-xs" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="profile">' + esc(isEn() ? "Profile" : "档案") + "</button>" +
                '<button type="button" class="btn btn-xs btn-primary" data-action="open-vendor-drawer" data-record="' + r.id + '" data-tab="message">' + esc(isEn() ? "Message" : "发消息") + "</button>" +
                "</div></div>"
              );
            }).join("") + "</div>") +
        "</div></div>"
      );
    }

    if (rfqOutputTab === "prompt") {
      return (
        '<div class="rfq-pane-toolbar">' +
        '<span class="text-xs text-muted">' + esc(isEn() ? "Paste into ChatGPT for a 5-section polished RFQ & outreach pack." : "一键复制粘贴给 ChatGPT，获取 5 段标准精修 RFQ 与寻源话术。") + "</span>" +
        '<button type="button" class="btn btn-sm btn-primary" data-action="rfq-copy-prompt">' + esc(isEn() ? "Copy ChatGPT Prompt" : "一键复制给 ChatGPT") + "</button>" +
        "</div>" +
        '<textarea id="rfq-prompt-output" class="textarea rfq-code-output" readonly>' + esc(gptPrompt) + "</textarea>"
      );
    }

    // Tab 4: 保存回采购包
    const targetPkg = rfqSpec.pkgId !== "CUSTOM" ? Engine.getPackage(state, rfqSpec.pkgId) : null;
    const pasteHits = rfqSyncBuffer.trim() ? Engine.checkForbiddenCommitments(rfqSyncBuffer) : [];
    return (
      '<div class="rfq-pane-toolbar">' +
      '<span class="fw-700 text-sm">' + esc(isEn() ? "Save Refined RFQ to Package (Auto-Persisted)" : "粘贴 ChatGPT 精修版（或直出 RFQ）并保存") + "</span>" +
      '<div class="flex-row">' +
      '<button type="button" class="btn btn-xs" data-action="rfq-fill-sync">' + esc(isEn() ? "Fill Direct RFQ" : "填入当前直出 RFQ") + "</button>" +
      '<button type="button" class="btn btn-xs" data-action="rfq-clear-sync">' + esc(isEn() ? "Clear" : "清空") + "</button>" +
      "</div></div>" +
      '<textarea id="rfq-sync-paste" class="textarea rfq-code-output" placeholder="' + esc(isEn() ? "Paste refined RFQ here..." : "粘贴 ChatGPT 精修后的 RFQ 正文，或点击上方「填入当前直出 RFQ」...") + '">' + esc(rfqSyncBuffer) + "</textarea>" +
      '<div id="rfq-sync-footer">' +
      (pasteHits.length ? '<div class="callout callout-danger compact-callout mt-10"><strong>⛔</strong><div>' + esc((isEn() ? "Forbidden phrases: " : "检出禁承诺词：") + pasteHits.join("、")) + "</div></div>" : "") +
      '<div class="flex-row mt-10">' +
      (targetPkg ? '<button type="button" class="btn btn-primary" data-action="rfq-save-pkg" data-mode="update_pkg">' + esc(isEn() ? "Save to " + targetPkg.id : "保存到 " + bi(targetPkg.name)) + "</button>" : "") +
      '<button type="button" class="btn btn-success" data-action="rfq-save-pkg" data-mode="new_pkg">' + esc(isEn() ? "Save as New Package" : "存为新采购包") + "</button>" +
      "</div></div>"
    );
  }

  function refreshRfqLive() {
    if (currentRoute !== "rfq") return;
    const scoreInfo = Engine.scoreRfqSpec(rfqSpec);
    const bar = document.getElementById("rfq-score-bar");
    if (bar) bar.innerHTML = renderRfqScoreBarInner(scoreInfo);
    const out = document.getElementById("rfq-output-pane-inner");
    if (out && rfqOutputTab !== "sync") out.innerHTML = renderRfqOutputInner(scoreInfo);
  }

  function renderRfqView() {
    const mobile = isMobile();
    const scoreInfo = Engine.scoreRfqSpec(rfqSpec);
    const curPkg = rfqSpec.pkgId !== "CUSTOM" ? Engine.getPackage(state, rfqSpec.pkgId) : null;

    // 顶部精简采购包卡片条
    const pkgBarHtml =
      '<div class="card v3-pkg-summary-bar">' +
      '<div class="flex-between">' +
      '<div class="flex-row">' +
      '<select class="ant-mini-select rfq-preset-select" data-action="rfq-select-pkg-select">' +
      state.packages.map(function (p) {
        return '<option value="' + p.id + '" ' + (rfqSpec.pkgId === p.id ? "selected" : "") + ">" + esc(p.id + " · " + bi(p.name) + " (" + p.currentVersion + ")") + "</option>";
      }).join("") +
      '<option value="CUSTOM" ' + (rfqSpec.pkgId === "CUSTOM" ? "selected" : "") + ">" + esc(isEn() ? "CUSTOM · New Blank RFQ" : "自定义 · 临时新建 RFQ") + "</option>" +
      "</select>" +
      (curPkg
        ? '<span class="text-xs text-secondary">' + esc((isEn() ? "Budget: " : "预算 ") + I18N.fmtSgd(curPkg.budgetSgd) + " · " + (isEn() ? "Due " : "截止 ") + curPkg.deadline) + "</span>"
        : "") +
      "</div>" +
      '<div class="flex-row">' +
      (curPkg ? '<button type="button" class="btn btn-xs" data-action="open-pkg-modal" data-pkg="' + curPkg.id + '">' + esc(isEn() ? "Edit Package" : "编辑采购包") + "</button>" : "") +
      '<button type="button" class="btn btn-xs" data-action="open-pkg-modal">+ ' + esc(isEn() ? "New Package" : "新建采购包") + "</button>" +
      (curPkg && curPkg.latestRfqDocument ? '<button type="button" class="btn btn-xs btn-primary" data-action="view-saved-rfq" data-pkg="' + curPkg.id + '">' + esc(isEn() ? "Saved RFQ" : "查看已存 RFQ") + "</button>" : "") +
      "</div></div></div>" +
      renderPkgTechSpecCard(curPkg);

    // 默认只露 4 个核心必填项，高级项全部折叠
    const formPaneHtml =
      '<div class="rfq-form-col"><div class="card">' +
      '<div class="flex-between mb-12">' +
      '<h2 class="card-title">' + esc(isEn() ? "4 Core Inputs (30s RFQ)" : "4 项核心输入（30 秒出稿）") + "</h2>" +
      '<div class="rfq-score-bar" id="rfq-score-bar">' + renderRfqScoreBarInner(scoreInfo) + "</div>" +
      "</div>" +
      '<div class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "1. What are you buying?" : "1. 买什么（采购标的名称）") + '</label><input class="input" data-rfq-field="titleZh" value="' + esc(rfqSpec.titleZh) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "2. Quantity" : "2. 数量 / 规模") + '</label><input class="input" data-rfq-field="quantity" value="' + esc(rfqSpec.quantity) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Target Lead Time (wks)" : "期望交期（周）") + '</label><input class="input" type="number" min="1" max="52" data-rfq-field="leadTimeWeeks" value="' + esc(rfqSpec.leadTimeWeeks) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "3. Core Specs & Acceptance Criteria" : "3. 核心技术规格与验收要求") + '</label><textarea class="textarea rfq-spec-textarea" data-rfq-field="scopeSpecs">' + esc(rfqSpec.scopeSpecs) + "</textarea></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "4. Delivery Location" : "4. 交付地点") + '</label><input class="input" data-rfq-field="deliveryLocation" value="' + esc(rfqSpec.deliveryLocation) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Incoterms" : "贸易条款") + '</label><select class="select" data-rfq-field="incoterms">' +
      ["DDP Singapore", "CIF Singapore", "FOB Shenzhen", "EXW Factory"].map(function (inc) {
        return '<option value="' + inc + '" ' + (rfqSpec.incoterms === inc ? "selected" : "") + ">" + inc + "</option>";
      }).join("") +
      "</select></div>" +
      "</div>" +
      // 高级项默认折叠
      '<details class="mobile-optional-fields mt-10">' +
      '<summary class="mobile-optional-summary">' + esc(isEn() ? "+ Advanced (EN Title, Budget, Payment, Language & MUST Gates)" : "+ 展开高级项（英文名 / 预算付款 / 输出语言 / MUST 门槛）") + "</summary>" +
      '<div class="form-grid mt-10">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "English Title" : "英文名称") + '</label><input class="input" data-rfq-field="titleEn" value="' + esc(rfqSpec.titleEn) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Currency" : "报价币种") + '</label><select class="select" data-rfq-field="currency">' +
      ["SGD", "USD", "EUR", "CNY"].map(function (c) { return '<option value="' + c + '" ' + (rfqSpec.currency === c ? "selected" : "") + ">" + c + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Reference Budget" : "参考预算") + '</label><input class="input" type="number" data-rfq-field="budgetAmount" value="' + esc(rfqSpec.budgetAmount) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Deadline" : "截止日期") + '</label><input class="input" type="date" data-rfq-field="deadline" value="' + esc(rfqSpec.deadline) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Output Language" : "输出语言") + '</label><select class="select" data-rfq-field="outputLang">' +
      '<option value="bilingual" ' + (rfqSpec.outputLang === "bilingual" ? "selected" : "") + ">" + esc(isEn() ? "Bilingual" : "中英双语") + "</option>" +
      '<option value="zh" ' + (rfqSpec.outputLang === "zh" ? "selected" : "") + ">" + esc(isEn() ? "Chinese" : "中文") + "</option>" +
      '<option value="en" ' + (rfqSpec.outputLang === "en" ? "selected" : "") + ">" + esc(isEn() ? "English" : "English") + "</option>" +
      "</select></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Payment Terms" : "付款条件") + '</label><input class="input" data-rfq-field="paymentTerms" value="' + esc(rfqSpec.paymentTerms) + '" /></div>' +
      '<div class="form-field full"><label class="rfq-checkbox-pill ' + (rfqSpec.responseBoost3Min ? "checked" : "") + '">' +
      '<input type="checkbox" data-rfq-field="responseBoost3Min" ' + (rfqSpec.responseBoost3Min ? "checked" : "") + " />" +
      '<span><strong>' + esc(isEn() ? "Include 3-Minute Quick First-Reply Checklist" : "嵌入「3 分钟快速首回清单」（提升回复率）") + "</strong></span></label></div>" +
      '<div class="form-field full"><label class="form-label">MUST ' + esc(isEn() ? "Gate Presets" : "硬性门槛") + '</label><div class="rfq-must-grid">' +
      Engine.RFQ_MUST_PRESETS.map(function (m) {
        const checked = (rfqSpec.mustPresets || []).indexOf(m.id) >= 0;
        return '<label class="rfq-must-option ' + (checked ? "checked" : "") + '"><input type="checkbox" data-action="rfq-toggle-must" data-must-id="' + m.id + '" ' + (checked ? "checked" : "") + ' /><span>' + esc(isEn() ? m.en : m.zh) + "</span></label>";
      }).join("") +
      "</div></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Custom MUST (1 per line)" : "补充自定义 MUST（每行一条）") + '</label><textarea class="textarea rfq-small-textarea" data-rfq-field="customMustText">' + esc(rfqSpec.customMustText) + "</textarea></div>" +
      "</div></details></div></div>";

    const tabs = [
      { key: "direct", label: isEn() ? "Direct RFQ" : "直出标准 RFQ" },
      { key: "targeting", label: isEn() ? "Targeting & Match" : "精准投放 & 匹配" },
      { key: "prompt", label: isEn() ? "ChatGPT Prompt" : "ChatGPT Prompt" },
      { key: "sync", label: isEn() ? "Save to Package" : "保存回采购包" }
    ];

    const outputPaneHtml =
      '<div class="rfq-output-col"><div class="card rfq-output-sticky">' +
      '<div class="rfq-output-tabs" role="tablist">' +
      tabs.map(function (tb) {
        const active = rfqOutputTab === tb.key;
        return '<button type="button" class="rfq-output-tab ' + (active ? "active" : "") + '" data-action="rfq-set-output-tab" data-tab="' + tb.key + '">' + esc(tb.label) + "</button>";
      }).join("") +
      '</div><div id="rfq-output-pane-inner">' + renderRfqOutputInner(scoreInfo) + "</div></div></div>";

    const mobileBar = mobile
      ? '<div class="rfq-mobile-action-bar">' +
        '<button type="button" class="btn btn-sm rfq-mobile-sec-btn" data-action="rfq-copy-prompt">' + esc(isEn() ? "Copy GPT Prompt" : "复制 GPT Prompt") + "</button>" +
        (rfqMobilePane === "form"
          ? '<button type="button" class="btn btn-sm btn-primary rfq-mobile-pri-btn" data-action="rfq-set-mobile-pane" data-pane="output">' + esc(isEn() ? "View Outputs" : "查看生成结果") + "</button>"
          : '<button type="button" class="btn btn-sm btn-primary rfq-mobile-pri-btn" data-action="rfq-copy-direct">' + esc(isEn() ? "Copy Direct RFQ" : "复制直出 RFQ") + "</button>") +
        "</div>"
      : "";

    return (
      '<div class="rfq-builder-wrap">' +
      pkgBarHtml +
      (mobile
        ? '<div class="seg-tabs mb-12">' +
          '<button type="button" class="seg-tab ' + (rfqMobilePane === "form" ? "active" : "") + '" data-action="rfq-set-mobile-pane" data-pane="form">' + esc(isEn() ? "1. Fill Input" : "1. 填需求") + "</button>" +
          '<button type="button" class="seg-tab ' + (rfqMobilePane === "output" ? "active" : "") + '" data-action="rfq-set-mobile-pane" data-pane="output">' + esc(isEn() ? "2. Outputs (4)" : "2. 看结果 (4项)") + "</button>" +
          "</div>" + (rfqMobilePane === "form" ? formPaneHtml : outputPaneHtml)
        : '<div class="rfq-builder-grid">' + formPaneHtml + outputPaneHtml + "</div>") +
      mobileBar + "</div>"
    );
  }

  /* ---------------------- 页面 ④：报价与比价表 (#/quotes) ---------------------- */
  function renderQuotesView() {
    const mobile = isMobile();
    let quotes = Engine.getFilteredQuotes(state, state.pkgFilter).slice();

    if (quoteSortBy === "lead_asc") {
      quotes.sort(function (a, b) { return (a.leadTimeWeeks || 99) - (b.leadTimeWeeks || 99); });
    } else if (quoteSortBy === "rec_first") {
      quotes.sort(function (a, b) {
        if (Boolean(b.recommended) !== Boolean(a.recommended)) return b.recommended ? 1 : -1;
        return (a.sgdAmount || 0) - (b.sgdAmount || 0);
      });
    } else {
      quotes.sort(function (a, b) { return (a.sgdAmount || 0) - (b.sgdAmount || 0); });
    }

    // 找出当前每个采购包的最低价
    const lowestByPkg = {};
    quotes.forEach(function (q) {
      if (q.sgdAmount > 0 && (lowestByPkg[q.pkgId] === undefined || q.sgdAmount < lowestByPkg[q.pkgId])) {
        lowestByPkg[q.pkgId] = q.sgdAmount;
      }
    });

    function mustTagsHtml(q) {
      const pkg = Engine.getPackage(state, q.pkgId);
      if (!pkg || !pkg.mustCriteria || !pkg.mustCriteria.length) return '<span class="text-xs text-muted">—</span>';
      return pkg.mustCriteria.map(function (m) {
        const st = (q.mustResults && q.mustResults[m.id]) || "pending";
        const cls = st === "pass" ? "badge-success" : (st === "fail" ? "badge-danger" : "badge-warning");
        const sym = st === "pass" ? "✓" : (st === "fail" ? "✕" : "?");
        return '<span class="badge ' + cls + '" title="' + esc(bi(m.label)) + '">' + sym + " " + esc(m.id) + "</span>";
      }).join(" ");
    }

    const headerHtml =
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("navQuotes")) + "</h1>" +
      '<p class="view-desc">' + esc("1 USD = " + state.fxToSgd.USD + " SGD · 1 EUR = " + state.fxToSgd.EUR + " SGD · 1 CNY = " + state.fxToSgd.CNY + " SGD") + "</p></div>" +
      '<div class="view-actions">' +
      '<button type="button" class="btn btn-sm" data-action="open-fx-modal">' + esc(isEn() ? "FX Rates" : "汇率") + "</button>" +
      '<button type="button" class="btn btn-sm" data-action="copy-quotes-md">' + esc(isEn() ? "Copy MD" : "复制比价表") + "</button>" +
      '<button type="button" class="btn btn-sm" data-action="export-quotes-csv">' + esc(isEn() ? "CSV" : "导出 CSV") + "</button>" +
      '<button type="button" class="btn btn-sm btn-primary" data-action="open-quote-modal">+ ' + esc(isEn() ? "Add Quote" : "录入报价") + "</button>" +
      "</div></div>" +
      '<div class="filter-group mb-12">' +
      [
        { key: "price_asc", lbl: isEn() ? "Lowest Price" : "SGD 价格低→高" },
        { key: "lead_asc", lbl: isEn() ? "Fastest Lead" : "交期短→长" },
        { key: "rec_first", lbl: isEn() ? "Shortlisted First" : "候选首选优先" }
      ].map(function (s) {
        return '<button type="button" class="pill-btn ' + (quoteSortBy === s.key ? "active" : "") + '" data-action="set-quote-sort" data-sort="' + s.key + '">' + esc(s.lbl) + "</button>";
      }).join("") +
      "</div>";

    if (quotes.length === 0) {
      return headerHtml + '<div class="card text-muted text-sm">' + esc(isEn() ? "No quotes yet. Click '+ Add Quote' to enter one." : "当前采购包暂无报价，点击右上角「+ 录入报价」即可开始比价。") + "</div>";
    }

    if (mobile && quoteMobileView === "matrix") {
      return (
        headerHtml +
        '<div class="matrix-hint">' + esc(isEn() ? "← Swipe to compare " + quotes.length + " quotes →" : "← 左右滑动横向对比 " + quotes.length + " 家报价 →") + "</div>" +
        '<div class="mobile-matrix-wrap"><table class="mobile-compare-matrix"><thead><tr>' +
        '<th class="matrix-sticky-col">' + esc(isEn() ? "Metric" : "对比项") + "</th>" +
        quotes.map(function (q) {
          const rec = Engine.getRecord(state, q.recordId);
          return '<th class="matrix-vendor-col"><div class="matrix-vendor-name">' + esc(rec ? bi(rec.companyName) : q.recordId) + '</div><div class="mt-6">' + pkgBadge(q.pkgId) + "</div></th>";
        }).join("") +
        "</tr></thead><tbody>" +
        '<tr><th class="matrix-sticky-col">' + esc(isEn() ? "SGD Total" : "SGD 总价") + "</th>" +
        quotes.map(function (q) {
          const isLow = q.sgdAmount === lowestByPkg[q.pkgId];
          return '<td class="matrix-vendor-col"><div class="fw-700" style="font-size:14px">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</div>" +
            '<div class="text-xs text-muted">' + esc(q.currency + " " + Number(q.originalAmount).toLocaleString()) + "</div>" +
            (isLow ? '<span class="badge badge-success mt-6">' + esc(isEn() ? "Lowest" : "最低价") + "</span>" : "") + "</td>";
        }).join("") + "</tr>" +
        '<tr><th class="matrix-sticky-col">' + esc(isEn() ? "Terms" : "交期/条款") + "</th>" +
        quotes.map(function (q) {
          return '<td class="matrix-vendor-col"><div class="fw-700">' + esc(q.leadTimeWeeks + (isEn() ? " wks" : " 周")) + '</div><div class="text-xs text-secondary">' + esc(q.incoterms || "-") + "</div></td>";
        }).join("") + "</tr>" +
        '<tr><th class="matrix-sticky-col">MUST</th>' +
        quotes.map(function (q) { return '<td class="matrix-vendor-col"><div class="matrix-must-stack">' + mustTagsHtml(q) + "</div></td>"; }).join("") + "</tr>" +
        '<tr><th class="matrix-sticky-col">' + esc(isEn() ? "Notes" : "备注") + "</th>" +
        quotes.map(function (q) { return '<td class="matrix-vendor-col"><div class="text-xs text-secondary">' + esc(q.noteText || "—") + "</div></td>"; }).join("") + "</tr>" +
        '<tr><th class="matrix-sticky-col">' + esc(isEn() ? "Action" : "操作") + "</th>" +
        quotes.map(function (q) {
          return '<td class="matrix-vendor-col">' +
            '<button type="button" class="btn btn-sm mobile-btn-full ' + (q.recommended ? "btn-success" : "btn-primary") + '" data-action="toggle-shortlist" data-quote="' + q.id + '">' + esc(q.recommended ? (isEn() ? "★ Shortlisted" : "★ 已选首选") : (isEn() ? "☆ Shortlist" : "设为首选")) + "</button>" +
            '<button type="button" class="btn btn-sm mobile-btn-full mt-6" data-action="open-quote-modal" data-quote="' + q.id + '">' + esc(t("edit")) + "</button>" +
            "</td>";
        }).join("") + "</tr></tbody></table></div>"
      );
    }

    if (mobile) {
      return (
        headerHtml +
        '<div class="mobile-record-list">' +
        quotes.map(function (q) {
          const rec = Engine.getRecord(state, q.recordId);
          const isLow = q.sgdAmount === lowestByPkg[q.pkgId];
          return (
            '<div class="mobile-compare-card">' +
            '<div class="compact-card-head">' +
            '<div class="fw-700 compact-card-title">' + esc(rec ? bi(rec.companyName) : q.recordId) + "</div>" +
            '<strong style="color:var(--accent)">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</strong>" +
            "</div>" +
            '<div class="compact-inline-meta">' +
            pkgBadge(q.pkgId) +
            (isLow ? '<span class="badge badge-success">' + esc(isEn() ? "Lowest" : "最低价") + "</span>" : "") +
            '<span class="badge ' + (q.quoteType === "formal" ? "badge-accent" : "badge-warning") + '">' + esc(q.quoteType === "formal" ? (isEn() ? "Formal" : "正式") : (isEn() ? "Budgetary" : "估算")) + "</span>" +
            '<span class="text-xs text-muted">' + esc(q.leadTimeWeeks + (isEn() ? "w · " : "周 · ") + (q.incoterms || "")) + "</span>" +
            "</div>" +
            '<div class="compact-inline-meta">' + mustTagsHtml(q) + "</div>" +
            (q.noteText ? '<div class="compact-card-sub">' + esc(q.noteText) + "</div>" : "") +
            '<div class="card-action-row">' +
            '<button type="button" class="btn btn-sm ' + (q.recommended ? "btn-success" : "btn-primary") + '" data-action="toggle-shortlist" data-quote="' + q.id + '">' + esc(q.recommended ? (isEn() ? "★ Shortlisted" : "★ 候选首选") : (isEn() ? "☆ Shortlist" : "设为首选")) + "</button>" +
            '<button type="button" class="btn btn-sm" data-action="open-quote-modal" data-quote="' + q.id + '">' + esc(t("edit")) + "</button>" +
            '<button type="button" class="btn btn-sm btn-danger-outline" data-action="delete-quote" data-quote="' + q.id + '">' + esc(t("delete")) + "</button>" +
            "</div></div>"
          );
        }).join("") + "</div>"
      );
    }

    // PC 比价表
    return (
      headerHtml +
      '<div class="card"><div class="table-wrap"><table class="data-table"><thead><tr>' +
      "<th>" + esc(isEn() ? "Vendor" : "供应商") + "</th>" +
      '<th class="cell-num">' + esc(isEn() ? "SGD Total" : "SGD 折算总价") + "</th>" +
      "<th>" + esc(isEn() ? "Terms & Lead" : "交期 / 贸易条款 / 付款") + "</th>" +
      "<th>MUST</th>" +
      "<th>" + esc(isEn() ? "Pros / Cons / Notes" : "优缺点与备注") + "</th>" +
      '<th style="width:180px">' + esc(isEn() ? "Decision" : "选择与操作") + "</th>" +
      "</tr></thead><tbody>" +
      quotes.map(function (q) {
        const rec = Engine.getRecord(state, q.recordId);
        const pkg = Engine.getPackage(state, q.pkgId);
        const isLow = q.sgdAmount === lowestByPkg[q.pkgId];
        const deltaPct = pkg && pkg.budgetSgd > 0 ? ((q.sgdAmount - pkg.budgetSgd) / pkg.budgetSgd * 100) : null;
        return (
          '<tr class="' + (q.recommended ? "selected" : "") + '">' +
          '<td><div class="fw-700">' + esc(rec ? bi(rec.companyName) : q.recordId) + "</div>" +
          '<div class="flex-row mt-6">' + pkgBadge(q.pkgId) +
          '<span class="badge ' + (q.quoteType === "formal" ? "badge-accent" : "badge-warning") + '">' + esc(q.quoteType === "formal" ? (isEn() ? "Formal" : "正式报价") : (isEn() ? "Budgetary" : "估算报价")) + "</span>" +
          "</div></td>" +
          '<td class="cell-num"><div class="fw-700" style="font-size:14px">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</div>" +
          '<div class="text-xs text-muted">' + esc(q.currency + " " + Number(q.originalAmount).toLocaleString()) + "</div>" +
          '<div class="flex-row" style="justify-content:flex-end;margin-top:4px">' +
          (isLow ? '<span class="badge badge-success">' + esc(isEn() ? "Lowest" : "最低价") + "</span>" : "") +
          (deltaPct !== null ? '<span class="text-xs fw-700 ' + (deltaPct > 0 ? "text-danger" : "text-success") + '">' + (deltaPct > 0 ? "+" : "") + deltaPct.toFixed(1) + "%</span>" : "") +
          "</div></td>" +
          '<td><div class="fw-700">' + esc(q.leadTimeWeeks + (isEn() ? " wks" : " 周")) + " · " + esc(q.incoterms || "-") + "</div>" +
          '<div class="text-xs text-secondary mt-6">' + esc((q.paymentTermsStr || "—") + " · " + (isEn() ? "Warranty " : "质保 ") + (q.warrantyMonths || 12) + (isEn() ? "m" : "月")) + "</div></td>" +
          '<td><div class="flex-row">' + mustTagsHtml(q) + "</div></td>" +
          '<td><div class="text-sm text-secondary">' + esc(q.noteText || "—") + "</div></td>" +
          '<td><div class="flex-row">' +
          '<button type="button" class="btn btn-xs ' + (q.recommended ? "btn-success" : "btn-primary") + '" data-action="toggle-shortlist" data-quote="' + q.id + '">' + esc(q.recommended ? (isEn() ? "★ Shortlisted" : "★ 候选首选") : (isEn() ? "☆ Shortlist" : "设为首选")) + "</button>" +
          '<button type="button" class="btn btn-xs" data-action="open-quote-modal" data-quote="' + q.id + '">' + esc(t("edit")) + "</button>" +
          '<button type="button" class="btn btn-xs btn-danger-outline" data-action="delete-quote" data-quote="' + q.id + '">' + esc(t("delete")) + "</button>" +
          "</div></td></tr>"
        );
      }).join("") +
      "</tbody></table></div></div>"
    );
  }

  /* ---------------------- 右侧抽屉 / 手机底部弹窗：可编辑档案 + 跟进流水 + 干净发消息 ---------------------- */
  function getActiveMessageDraft(rec) {
    const cacheKey = rec.id + ":" + messageTemplateKey + ":" + state.lang;
    if (!customMsgCache[cacheKey]) {
      customMsgCache[cacheKey] = Engine.buildOutreachMessage(state, rec.id, messageTemplateKey);
    }
    return customMsgCache[cacheKey];
  }

  function renderDrawer() {
    const panel = document.getElementById("right-inspector");
    panel.className = "right-inspector" + (drawerOpen ? " open" : "");
    if (!drawerOpen) {
      panel.innerHTML = "";
      return;
    }

    const rec = Engine.getRecord(state, state.selectedRecordId) || state.records[0];
    if (!rec) {
      panel.innerHTML = '<div style="padding:20px" class="text-muted">—</div>';
      return;
    }

    const mobile = isMobile();
    const msgDraft = getActiveMessageDraft(rec);

    const profileTabHtml =
      // 1. 顶部快速记跟进
      '<div class="v3-drawer-card">' +
      '<div class="fw-700 text-sm mb-8">' + esc(isEn() ? "Quick Follow-up Log" : "快速记一条跟进记录") + "</div>" +
      '<form id="quick-followup-form">' +
      '<textarea id="fu-log-input" class="textarea v3-fu-textarea" name="text" placeholder="' + esc(isEn() ? "e.g., Sent drawings via WeChat, factory will quote Friday..." : "例如：12/25 微信已发去字图，对方说明天报 DDP 新加坡价...") + '"></textarea>' +
      '<div class="v3-fu-date-row mt-6">' +
      '<label class="text-xs text-secondary">' + esc(isEn() ? "Next Follow-up:" : "下次跟进：") + "</label>" +
      '<input id="fu-next-date" class="input v3-date-sm" type="date" name="nextDate" value="' + esc(rec.nextFollowUpDate || "") + '" />' +
      '<button type="button" class="btn btn-xs" data-action="quick-fu-date" data-days="2">+2' + esc(isEn() ? "d" : "天") + "</button>" +
      '<button type="button" class="btn btn-xs" data-action="quick-fu-date" data-days="5">+5' + esc(isEn() ? "d" : "天") + "</button>" +
      "</div>" +
      '<div class="flex-between mt-10">' +
      '<span class="text-xs text-muted">' + esc(isEn() ? "Auto-saved to browser" : "保存后自动同步至「今日跟进」") + "</span>" +
      '<button type="submit" class="btn btn-sm btn-primary">' + esc(isEn() ? "Save Log" : "保存跟进") + "</button>" +
      "</div></form>" +
      // 时间线历史
      ((rec.followUps && rec.followUps.length)
        ? '<div class="v3-fu-timeline mt-10">' +
          rec.followUps.map(function (f) {
            return (
              '<div class="v3-fu-log-item">' +
              '<div class="flex-between"><span class="text-xs fw-700" style="color:var(--accent)">' + esc(f.date) + "</span>" +
              '<button type="button" class="v3-tiny-del" data-action="delete-fu-log" data-record="' + rec.id + '" data-log="' + f.id + '" title="' + esc(t("delete")) + '">✕</button></div>' +
              '<div class="text-sm mt-6">' + esc(f.text) + "</div></div>"
            );
          }).join("") + "</div>"
        : "") +
      "</div>" +
      // 2. 可编辑供应商档案
      '<div class="v3-drawer-card mt-12">' +
      '<div class="fw-700 text-sm mb-8">' + esc(isEn() ? "Vendor Profile (Editable)" : "供应商档案（直接编辑并保存）") + "</div>" +
      '<form id="vendor-edit-form" data-record="' + rec.id + '" class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Company Name (ZH)" : "公司名称") + '</label><input class="input" name="companyZh" value="' + esc(rec.companyName.zh) + '" required /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Status" : "当前状态") + '</label><select class="select" name="status">' +
      Engine.STATUS_ORDER.map(function (st) {
        return '<option value="' + st + '" ' + (rec.status === st ? "selected" : "") + ">" + esc(statusInfo(st).label) + "</option>";
      }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Score" : "综合评分") + '</label><input class="input" name="score" value="' + esc(rec.score) + '" placeholder="如 85 或 A" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Contact Person" : "联系人") + '</label><input class="input" name="contactName" value="' + esc(rec.contactName.zh) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Region" : "地区/城市") + '</label><input class="input" name="region" value="' + esc(rec.region.zh) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Phone" : "电话") + (rec.phone ? ' <button type="button" class="v3-inline-copy" data-action="copy-text" data-copy="' + esc(rec.phone) + '">复制</button>' : "") + '</label><input class="input" name="phone" value="' + esc(rec.phone || "") + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "WeChat / WhatsApp" : "微信 / WhatsApp") + (rec.wechat ? ' <button type="button" class="v3-inline-copy" data-action="copy-text" data-copy="' + esc(rec.wechat) + '">复制</button>' : "") + '</label><input class="input" name="wechat" value="' + esc(rec.wechat || "") + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Email" : "联系邮箱") + (rec.contactEmail ? ' <button type="button" class="v3-inline-copy" data-action="copy-text" data-copy="' + esc(rec.contactEmail) + '">复制</button>' : "") + '</label><input class="input" name="contactEmail" value="' + esc(rec.contactEmail || "") + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Website (Optional)" : "官网网址（选填）") + '</label><input class="input" name="sourceUrl" value="' + esc(rec.sourceUrl || "") + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Capability / Scope" : "主营范围 / 标签") + '</label><input class="input" name="scope" value="' + esc(rec.scope || "") + '" /></div>' +
      '<div class="form-field full flex-between mt-6">' +
      '<button type="submit" class="btn btn-sm btn-primary">' + esc(isEn() ? "Save Profile" : "保存档案修改") + "</button>" +
      '<button type="button" class="btn btn-sm btn-danger-outline" data-action="delete-vendor" data-record="' + rec.id + '">' + esc(isEn() ? "Delete Vendor" : "删除此供应商") + "</button>" +
      "</div></form></div>";

    const messageTabHtml =
      '<div class="v3-drawer-card">' +
      '<div class="fw-700 text-sm mb-8">' + esc(isEn() ? "Choose Clean Outreach Template" : "选择常用话术（无演示水印，复制即发）") + "</div>" +
      '<div class="v3-tpl-grid">' +
      ["first_invite", "wechat_3line", "chase_quote", "clarify"].map(function (k) {
        return '<button type="button" class="strategy-btn ' + (messageTemplateKey === k ? "active" : "") + '" data-action="set-msg-template" data-tpl="' + k + '">' + esc(t("templates." + k)) + "</button>";
      }).join("") +
      "</div>" +
      '<div class="form-field mt-10"><label class="form-label">' + esc(isEn() ? "Subject" : "邮件主题") + '</label><input id="outreach-subject" class="input" value="' + esc(msgDraft.subject) + '" /></div>' +
      '<div class="form-field mt-10"><label class="form-label">' + esc(isEn() ? "Message Body (Editable)" : "消息正文（可直接改字）") + '</label><textarea id="outreach-body" class="textarea v3-msg-textarea">' + esc(msgDraft.body) + "</textarea></div>" +
      '<div class="v3-msg-actions mt-10">' +
      '<button type="button" class="btn btn-primary" data-action="copy-outreach-body">' + esc(isEn() ? "Copy Message" : "一键复制正文") + "</button>" +
      '<button type="button" class="btn" data-action="open-mailto" data-record="' + rec.id + '">' + esc(isEn() ? "Open Email Client" : "打开本地邮箱发信") + "</button>" +
      '<button type="button" class="btn btn-success" data-action="mark-sent-plus-2d" data-record="' + rec.id + '">' + esc(isEn() ? "Mark Sent + Remind in 2d" : "标记已发并设 2 天后跟进") + "</button>" +
      "</div></div>";

    panel.innerHTML =
      (mobile ? '<div class="sheet-handle-bar"><span class="sheet-handle"></span></div>' : "") +
      '<div class="ant-drawer-header">' +
      '<div class="ant-drawer-title-wrap">' +
      '<div class="ant-drawer-title">' + esc(bi(rec.companyName)) + "</div>" +
      '<div class="flex-row mt-6">' + pkgBadge(rec.pkgId) + statusBadge(rec.status) + "</div>" +
      "</div>" +
      '<button type="button" class="ant-icon-btn" data-action="close-drawer" aria-label="' + esc(t("close")) + '">✕</button>' +
      "</div>" +
      '<div class="ant-drawer-tabs" role="tablist">' +
      '<button type="button" class="ant-drawer-tab ' + (drawerTab === "profile" ? "active" : "") + '" data-action="set-drawer-tab" data-tab="profile">' + esc(isEn() ? "Profile & Follow-ups" : "档案与跟进记录") + "</button>" +
      '<button type="button" class="ant-drawer-tab ' + (drawerTab === "message" ? "active" : "") + '" data-action="set-drawer-tab" data-tab="message">' + esc(isEn() ? "Send Message" : "一键发消息") + "</button>" +
      "</div>" +
      '<div class="ant-drawer-body">' + (drawerTab === "profile" ? profileTabHtml : messageTabHtml) + "</div>";
  }

  /* ---------------------- 主工作区路由渲染 ---------------------- */
  function renderMain() {
    const main = document.getElementById("main-workspace");
    let html = "";
    if (currentRoute === "followups") html = renderFollowUpsView();
    else if (currentRoute === "rfq") html = renderRfqView();
    else if (currentRoute === "quotes") html = renderQuotesView();
    else html = renderVendorsView();

    const prefix = (!isMobile() && currentRoute !== "rfq") ? renderDesktopPackageTabs() : "";
    main.innerHTML = prefix + html;
  }

  function renderBackdrop() {
    const bd = document.getElementById("drawer-backdrop");
    const modalRoot = document.getElementById("modal-root");
    const hasModal = modalRoot && !modalRoot.classList.contains("hidden");
    bd.classList.toggle("hidden", !drawerOpen);
    document.body.classList.toggle("drawer-open", drawerOpen || hasModal);
    document.body.classList.toggle("sider-collapsed", !isMobile() && desktopSiderCollapsed);
  }

  function renderAll() {
    document.documentElement.lang = isEn() ? "en" : "zh-CN";
    renderHeader();
    renderSidebar();
    renderMain();
    renderDrawer();
    renderMobileBottomNav();
    renderBackdrop();
  }

  /* ---------------------- 模态框集合 ---------------------- */
  function openModal(html, isConfirm) {
    const root = document.getElementById("modal-root");
    root.classList.remove("hidden");
    root.classList.toggle("is-confirm", Boolean(isConfirm));
    root.innerHTML = html;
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

  function openConfirm(opts) {
    pendingConfirmAction = opts.onConfirm || null;
    if (isMobile()) {
      openModal(
        '<div class="modal-panel confirm-modal-panel van-dialog" role="alertdialog">' +
        '<div class="van-dialog-header">' + esc(opts.title) + "</div>" +
        '<div class="van-dialog-message">' + esc(opts.message) + "</div>" +
        '<div class="van-dialog-footer">' +
        '<button type="button" class="van-dialog-btn van-dialog-cancel" data-action="close-modal">' + esc(t("cancel")) + "</button>" +
        '<button type="button" class="van-dialog-btn van-dialog-confirm ' + (opts.danger ? "danger" : "") + '" data-action="confirm-ok">' + esc(opts.confirmLabel || t("confirm")) + "</button>" +
        "</div></div>",
        true
      );
    } else {
      openModal(
        '<div class="modal-panel ant-confirm-modal" role="alertdialog">' +
        '<div class="ant-confirm-body"><span class="ant-confirm-icon ' + (opts.danger ? "danger" : "warn") + '">!</span>' +
        '<div class="ant-confirm-content"><div class="ant-confirm-title">' + esc(opts.title) + '</div><div class="ant-confirm-desc">' + esc(opts.message) + "</div></div></div>" +
        '<div class="ant-confirm-btns">' +
        '<button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button>" +
        '<button type="button" class="btn ' + (opts.danger ? "btn-danger" : "btn-primary") + '" data-action="confirm-ok">' + esc(opts.confirmLabel || t("confirm")) + "</button>" +
        "</div></div>",
        true
      );
    }
  }

  function openAddVendorModal() {
    const defPkg = state.pkgFilter !== "ALL" ? state.pkgFilter : (state.packages[0] ? state.packages[0].id : "");
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(isEn() ? "Add New Vendor" : "新增供应商（仅名称与采购包必填）") + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<form id="add-vendor-form" class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Company Name *" : "公司名称 *") + '</label><input class="input" name="companyZh" required placeholder="例如：深圳某某自动化设备有限公司" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Package *" : "所属采购包 *") + '</label><select class="select" name="pkgId">' +
      state.packages.map(function (p) { return '<option value="' + p.id + '" ' + (p.id === defPkg ? "selected" : "") + ">" + esc(p.id + " · " + bi(p.name)) + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Initial Status" : "初始状态") + '</label><select class="select" name="status">' +
      Engine.STATUS_ORDER.map(function (st) { return '<option value="' + st + '">' + esc(statusInfo(st).label) + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Contact Person" : "联系人（选填）") + '</label><input class="input" name="contactName" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "WeChat / WhatsApp" : "微信 / WhatsApp（选填）") + '</label><input class="input" name="wechat" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Phone" : "电话（选填）") + '</label><input class="input" name="phone" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Email" : "邮箱（选填）") + '</label><input class="input" name="contactEmail" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Region" : "城市/地区（选填）") + '</label><input class="input" name="region" placeholder="深圳 / 苏州 / 新加坡" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Website (Optional)" : "官网网址（选填）") + '</label><input class="input" name="sourceUrl" placeholder="可不填" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Initial Note" : "备注 / 首条跟进（选填）") + '</label><input class="input" name="note" placeholder="如：1688找到的原厂，主做立式装盒机" /></div>' +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(isEn() ? "Add & Save" : "保存新增") + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openCsvModal() {
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(isEn() ? "Import / Export Vendors CSV" : "供应商批量导入 / 导出 CSV") + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<div class="flex-between mb-12" style="padding:10px;background:var(--bg-subtle);border-radius:8px">' +
      '<span class="text-sm">' + esc(isEn() ? "Export current filtered vendors to Excel-compatible UTF-8 CSV" : "将当前筛选的供应商列表一键导出为 Excel 可直接打开的 CSV") + "</span>" +
      '<button type="button" class="btn btn-sm btn-primary" data-action="export-vendors-csv">' + esc(t("exportVendorsCsv")) + "</button>" +
      "</div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Paste CSV rows (Company, Contact, Phone, WeChat, Email, Region)" : "粘贴 CSV 批量导入（格式：公司名,联系人,电话,微信,邮箱,地区；网址非必填）") + "</label>" +
      '<textarea id="v3-csv-paste" class="textarea" style="min-height:140px" placeholder="深圳某某智能设备,张经理,13800001111,wx_zhang,sales@example.com,深圳"></textarea></div>' +
      '<div class="flex-row mt-10"><button type="button" class="btn btn-primary" data-action="run-v3-csv-import">' + esc(isEn() ? "Import Rows" : "执行导入并去重") + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("close")) + "</button></div>" +
      "</div>"
    );
  }

  function openDataModal() {
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(t("dataMenu")) + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<p class="text-xs text-secondary mb-12">' + esc(isEn() ? "All changes auto-save in your browser (localStorage). Use JSON backup to move data between phone and PC." : "所有修改已自动保存在当前浏览器中（刷新不丢）。手机和电脑之间同步数据可通过 JSON 备份导入导出。") + "</p>" +
      '<div class="v3-data-modal-btns">' +
      '<button type="button" class="btn mobile-btn-full" data-action="export-vendors-csv">' + esc(t("exportVendorsCsv")) + "</button>" +
      '<button type="button" class="btn btn-primary mobile-btn-full" data-action="export-json-backup">' + esc(t("exportJsonBackup")) + "</button>" +
      '<button type="button" class="btn mobile-btn-full" data-action="trigger-json-import">' + esc(t("importJsonBackup")) + "</button>" +
      '<button type="button" class="btn btn-danger-outline mobile-btn-full" data-action="reset-initial-data">' + esc(t("resetInitialData")) + "</button>" +
      "</div></div>"
    );
  }

  function openPkgModal(pkgId) {
    const pkg = pkgId ? Engine.getPackage(state, pkgId) : null;
    const mustLines = pkg ? (pkg.mustCriteria || []).map(function (m) { return bi(m.label); }).join("\n") : "";
    const techSpecsZh = pkg && pkg.techSpecs ? (pkg.techSpecs.zh || "") : "";
    const solutionPlanZh = pkg && pkg.solutionPlan ? (pkg.solutionPlan.zh || "") : "";
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(pkg ? (isEn() ? "Edit Package " + pkg.id : "编辑采购包 " + pkg.id) : (isEn() ? "Create New Package" : "新建采购包")) + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<form id="pkg-edit-form" class="form-grid">' +
      '<input type="hidden" name="pkgId" value="' + esc(pkg ? pkg.id : "") + '" />' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Package Name * (No End-Client Name)" : "采购包简称 *（请勿填写保密终端客户名）") + '</label><input class="input" name="nameZh" required value="' + esc(pkg ? pkg.name.zh : "") + '" placeholder="如：笔电外观检测 / DeepFamily 数字化" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Full Description" : "完整项目名称") + '</label><input class="input" name="fullNameZh" value="' + esc(pkg ? pkg.fullName.zh : "") + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Budget (SGD)" : "参考预算 (SGD)") + '</label><input class="input" type="number" name="budgetSgd" value="' + esc(pkg ? pkg.budgetSgd : 30000) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Deadline" : "截止日期") + '</label><input class="input" type="date" name="deadline" value="' + esc(pkg ? pkg.deadline : Engine.addDaysIso(Engine.todayIso(), 21)) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Key Technical Parameters (Auto-embedded in Outreach & RFQ)" : "主要技术参数（自动带入外联消息与 RFQ）") + '</label><textarea class="textarea" name="techSpecsZh" style="min-height:96px" placeholder="填写关键尺寸、节拍、工位指标、采集分辨率等...">' + esc(techSpecsZh) + "</textarea></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Solution & Scope Split (Auto-embedded in Outreach & RFQ)" : "方案与合作分工说明（自动带入外联消息与 RFQ）") + '</label><textarea class="textarea" name="solutionPlanZh" style="min-height:84px" placeholder="填写甲乙方供货边界、拆项报价规则、交付方式等...">' + esc(solutionPlanZh) + "</textarea></div>" +
      '<div class="form-field full"><label class="form-label">MUST ' + esc(isEn() ? "Criteria (1 per line)" : "硬性条款（每行一条）") + '</label><textarea class="textarea" name="mustText">' + esc(mustLines) + "</textarea></div>" +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(t("save")) + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openAddReminderModal() {
    const recs = Engine.getFilteredRecords(state, state.pkgFilter).filter(function (r) { return r.status !== "closed"; });
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(isEn() ? "Schedule Follow-up Reminder" : "新增跟进提醒") + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<form id="add-reminder-form" class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Vendor *" : "选择供应商 *") + '</label><select class="select" name="recordId" required>' +
      recs.map(function (r) { return '<option value="' + r.id + '">' + esc(bi(r.companyName) + " (" + r.pkgId + ")") + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Follow-up Date *" : "提醒日期 *") + '</label><input class="input" type="date" name="date" required value="' + esc(Engine.addDaysIso(Engine.todayIso(), 2)) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "What to follow up" : "跟进事项") + '</label><input class="input" name="note" required placeholder="例如：确认 DDP 新加坡正式报价与交期" /></div>' +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(t("save")) + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openCompleteFuModal(recordId) {
    const rec = Engine.getRecord(state, recordId);
    if (!rec) return;
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc((isEn() ? "Complete Follow-up: " : "完成跟进：") + bi(rec.companyName)) + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<form id="complete-fu-form" data-record="' + rec.id + '" class="form-grid">' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Outcome Note *" : "记一句沟通结果 *") + '</label><textarea class="textarea" name="text" required placeholder="例如：对方已回微信，周四发正式 PDF 报价单"></textarea></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Update Status" : "更新状态") + '</label><select class="select" name="status">' +
      Engine.STATUS_ORDER.map(function (st) { return '<option value="' + st + '" ' + (rec.status === st ? "selected" : "") + ">" + esc(statusInfo(st).label) + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Next Reminder (Optional)" : "下次提醒（留空即清除）") + '</label><input class="input" type="date" name="nextDate" value="" /></div>' +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(t("save")) + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openQuoteModal(quoteId) {
    const q = quoteId ? state.quotes.find(function (x) { return x.id === quoteId; }) : null;
    const recs = Engine.getFilteredRecords(state, state.pkgFilter);
    const chosenRecId = q ? q.recordId : (recs[0] ? recs[0].id : (state.records[0] ? state.records[0].id : ""));
    const chosenRec = Engine.getRecord(state, chosenRecId);
    const pkg = chosenRec ? Engine.getPackage(state, chosenRec.pkgId) : null;

    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(q ? (isEn() ? "Edit Quote" : "编辑报价") : (isEn() ? "Add Quote" : "录入供应商报价")) + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<details class="mobile-optional-fields mb-12">' +
      '<summary class="mobile-optional-summary">' + esc(isEn() ? "+ Auto-fill from pasted quote text (optional)" : "+ 从邮件/微信报价文本粘贴自动识别填入（选填辅助）") + "</summary>" +
      '<textarea id="quote-helper-paste" class="textarea mt-10" style="min-height:80px" placeholder="粘贴如：USD 28,500 DDP Singapore, 8 weeks lead time, 12 months warranty"></textarea>' +
      '<button type="button" class="btn btn-xs btn-primary mt-6" data-action="parse-quote-helper">' + esc(isEn() ? "Parse & Fill Fields" : "识别并填入下方表单") + "</button>" +
      "</details>" +
      '<form id="quote-edit-form" class="form-grid">' +
      '<input type="hidden" name="quoteId" value="' + esc(q ? q.id : "") + '" />' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Vendor *" : "供应商 *") + '</label><select class="select" name="recordId" ' + (q ? "disabled" : "") + ">" +
      (q ? [chosenRec] : recs).filter(Boolean).map(function (r) {
        return '<option value="' + r.id + '" ' + (r.id === chosenRecId ? "selected" : "") + ">" + esc(bi(r.companyName) + " (" + r.pkgId + ")") + "</option>";
      }).join("") +
      "</select>" + (q ? '<input type="hidden" name="recordId" value="' + esc(q.recordId) + '" />' : "") + "</div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Currency" : "原币种") + '</label><select id="qf-currency" class="select" name="currency">' +
      ["SGD", "USD", "EUR", "CNY"].map(function (c) { return '<option value="' + c + '" ' + ((q ? q.currency : "USD") === c ? "selected" : "") + ">" + c + "</option>"; }).join("") +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Amount *" : "报价金额 *") + '</label><input id="qf-amount" class="input" type="number" step="0.01" required name="originalAmount" value="' + esc(q ? q.originalAmount : "") + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Lead Time (wks)" : "交期（周）") + '</label><input id="qf-lead" class="input" type="number" name="leadTimeWeeks" value="' + esc(q ? q.leadTimeWeeks : 6) + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Incoterms" : "贸易条款") + '</label><input id="qf-incoterms" class="input" name="incoterms" value="' + esc(q ? (q.incoterms || "DDP Singapore") : "DDP Singapore") + '" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Quote Type" : "报价类型") + '</label><select id="qf-type" class="select" name="quoteType">' +
      '<option value="formal" ' + (!q || q.quoteType === "formal" ? "selected" : "") + ">" + esc(isEn() ? "Formal Quote" : "正式报价") + "</option>" +
      '<option value="budgetary" ' + (q && q.quoteType === "budgetary" ? "selected" : "") + ">" + esc(isEn() ? "Budgetary Estimate" : "估算/口头报价") + "</option>" +
      "</select></div>" +
      '<div class="form-field"><label class="form-label">' + esc(isEn() ? "Warranty (mo)" : "质保（月）") + '</label><input id="qf-warranty" class="input" type="number" name="warrantyMonths" value="' + esc(q ? (q.warrantyMonths || 12) : 12) + '" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Payment Terms" : "付款方式") + '</label><input class="input" name="paymentTermsStr" value="' + esc(q ? (q.paymentTermsStr || "30/60/10") : "30/60/10") + '" /></div>' +
      (pkg && pkg.mustCriteria && pkg.mustCriteria.length
        ? '<div class="form-field full"><label class="form-label">MUST ' + esc(isEn() ? "Check (Informational)" : "关键达标核对") + '</label><div class="rfq-must-grid">' +
          pkg.mustCriteria.map(function (m) {
            const val = (q && q.mustResults && q.mustResults[m.id]) || "pass";
            return (
              '<div class="v3-must-select-row"><span class="text-xs">' + esc(m.id + ": " + bi(m.label)) + "</span>" +
              '<select class="select" name="must_' + esc(m.id) + '">' +
              '<option value="pass" ' + (val === "pass" ? "selected" : "") + ">✓ " + esc(isEn() ? "Pass" : "满足") + "</option>" +
              '<option value="pending" ' + (val === "pending" ? "selected" : "") + ">? " + esc(isEn() ? "TBD" : "待核实") + "</option>" +
              '<option value="fail" ' + (val === "fail" ? "selected" : "") + ">✕ " + esc(isEn() ? "Fail" : "不满足") + "</option>" +
              "</select></div>"
            );
          }).join("") + "</div></div>"
        : "") +
      '<div class="form-field full"><label class="form-label">' + esc(isEn() ? "Pros / Cons / Notes" : "优缺点与备注") + '</label><textarea class="textarea" name="noteText" style="min-height:70px">' + esc(q ? (q.noteText || "") : "") + "</textarea></div>" +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(t("save")) + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openFxModal() {
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(isEn() ? "Edit FX Rates to SGD" : "设置折算 SGD 参考汇率") + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<form id="fx-edit-form" class="form-grid">' +
      '<div class="form-field"><label class="form-label">1 USD → SGD</label><input class="input" type="number" step="0.001" name="USD" value="' + esc(state.fxToSgd.USD) + '" required /></div>' +
      '<div class="form-field"><label class="form-label">1 EUR → SGD</label><input class="input" type="number" step="0.001" name="EUR" value="' + esc(state.fxToSgd.EUR) + '" required /></div>' +
      '<div class="form-field"><label class="form-label">1 CNY → SGD</label><input class="input" type="number" step="0.001" name="CNY" value="' + esc(state.fxToSgd.CNY) + '" required /></div>' +
      '<div class="form-field full flex-row mt-6"><button type="submit" class="btn btn-primary">' + esc(isEn() ? "Save & Recalculate" : "保存并重算所有报价") + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("cancel")) + "</button></div>" +
      "</form></div>"
    );
  }

  function openSavedRfqModal(pkgId) {
    const pkg = Engine.getPackage(state, pkgId);
    if (!pkg || !pkg.latestRfqDocument) return;
    openModal(
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(bi(pkg.name) + " · " + pkg.currentVersion) + '</h3><button type="button" class="btn btn-sm" data-action="close-modal">✕</button></div>' +
      '<pre class="rfq-doc-preview" style="max-height:55vh">' + esc(pkg.latestRfqDocument) + "</pre>" +
      '<div class="flex-row mt-10"><button type="button" class="btn btn-primary" data-action="copy-text" data-copy="' + esc(pkg.latestRfqDocument) + '">' + esc(isEn() ? "Copy RFQ" : "一键复制正文") + '</button><button type="button" class="btn" data-action="close-modal">' + esc(t("close")) + "</button></div>" +
      "</div>"
    );
  }

  /* ---------------------- 全局事件监听 ---------------------- */
  document.addEventListener("click", function (e) {
    const target = e.target.closest("[data-action]");
    if (!target) {
      if (dataMenuOpen && !e.target.closest(".ant-data-menu-wrap")) {
        dataMenuOpen = false;
        renderHeader();
      }
      if (e.target.id === "drawer-backdrop") {
        drawerOpen = false;
        mobileDropdownOpen = "";
        renderAll();
      } else if (e.target.id === "modal-root") {
        closeModal();
      }
      return;
    }

    const action = target.getAttribute("data-action");
    if ((target.tagName === "BUTTON" || target.tagName === "SELECT") && action !== "open-vendor-drawer") {
      e.stopPropagation();
    }

    if (action === "nav") {
      navigate(target.getAttribute("data-route"), { pkg: state.pkgFilter });
    } else if (action === "toggle-sider") {
      desktopSiderCollapsed = !desktopSiderCollapsed;
      renderAll();
    } else if (action === "toggle-data-menu") {
      dataMenuOpen = !dataMenuOpen;
      renderHeader();
    } else if (action === "open-data-modal") {
      openDataModal();
    } else if (action === "set-lang") {
      state.lang = target.getAttribute("data-lang") === "en" ? "en" : "zh";
      Engine.saveState(state);
      renderAll();
    } else if (action === "toggle-dropdown") {
      const m = target.getAttribute("data-menu") || "";
      mobileDropdownOpen = mobileDropdownOpen === m ? "" : m;
      renderHeader();
    } else if (action === "close-dropdown") {
      mobileDropdownOpen = "";
      renderHeader();
    } else if (action === "set-pkg") {
      state.pkgFilter = target.getAttribute("data-pkg") || "ALL";
      Engine.saveState(state);
      mobileDropdownOpen = "";
      tablePage = 1;
      navigate(currentRoute, { pkg: state.pkgFilter });
    } else if (action === "set-status-filter") {
      statusFilter = target.getAttribute("data-status") || "ALL";
      mobileDropdownOpen = "";
      tablePage = 1;
      renderAll();
    } else if (action === "set-vendor-sort") {
      vendorSortBy = target.getAttribute("data-sort") || "default";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "clear-search") {
      searchQuery = "";
      tablePage = 1;
      renderMain();
      const inp = document.getElementById("vendor-search-input");
      if (inp) inp.focus();
    } else if (action === "set-page") {
      tablePage = parseInt(target.getAttribute("data-page") || "1", 10) || 1;
      renderMain();
    } else if (action === "copy-text") {
      const val = target.getAttribute("data-copy") || "";
      const lbl = target.getAttribute("data-label") || "";
      copyText(val, lbl ? (isEn() ? "Copied " + lbl : "已复制" + lbl + "：" + val) : (isEn() ? "Copied!" : "已复制到剪贴板！"));
    } else if (action === "open-vendor-drawer") {
      if (e.target.closest("select") || e.target.closest(".v3-copy-chip")) return;
      const recId = target.getAttribute("data-record");
      const tab = target.getAttribute("data-tab") || "profile";
      if (recId) {
        state.selectedRecordId = recId;
        drawerTab = tab;
        drawerOpen = true;
        renderAll();
      }
    } else if (action === "close-drawer") {
      drawerOpen = false;
      renderAll();
    } else if (action === "set-drawer-tab") {
      drawerTab = target.getAttribute("data-tab") || "profile";
      renderDrawer();
    } else if (action === "quick-fu-date") {
      const days = parseInt(target.getAttribute("data-days") || "2", 10);
      const inp = document.getElementById("fu-next-date");
      if (inp) inp.value = Engine.addDaysIso(Engine.todayIso(), days);
    } else if (action === "delete-fu-log") {
      const recId = target.getAttribute("data-record");
      const logId = target.getAttribute("data-log");
      Engine.deleteFollowUpLog(state, recId, logId);
      renderDrawer();
      renderMain();
    } else if (action === "delete-vendor") {
      const recId = target.getAttribute("data-record");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        openConfirm({
          title: isEn() ? "Delete Vendor?" : "确认删除该供应商？",
          message: isEn() ? "Delete " + bi(rec.companyName) + " and its linked quotes?" : "删除【" + bi(rec.companyName) + "】及其关联报价？此操作不可撤销。",
          confirmLabel: t("delete"),
          danger: true,
          onConfirm: function () {
            Engine.deleteVendor(state, recId);
            drawerOpen = false;
            toast(isEn() ? "Vendor deleted." : "已删除供应商。", "warn");
            renderAll();
          }
        });
      }
    } else if (action === "set-msg-template") {
      messageTemplateKey = target.getAttribute("data-tpl") || "first_invite";
      renderDrawer();
    } else if (action === "copy-outreach-body") {
      const bodyEl = document.getElementById("outreach-body");
      copyText(bodyEl ? bodyEl.value : "", isEn() ? "Message copied!" : "消息正文已复制，可直接发微信/邮件！");
    } else if (action === "open-mailto") {
      const rec = Engine.getRecord(state, target.getAttribute("data-record"));
      if (!rec || !rec.contactEmail) {
        toast(isEn() ? "No email saved for this vendor yet. Add one in Profile tab." : "该供应商暂未填邮箱，请先在「档案与跟进」中补充邮箱。", "warn");
        return;
      }
      const subj = (document.getElementById("outreach-subject") || {}).value || "";
      const body = (document.getElementById("outreach-body") || {}).value || "";
      window.location.href = "mailto:" + encodeURIComponent(rec.contactEmail) + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
    } else if (action === "mark-sent-plus-2d") {
      const recId = target.getAttribute("data-record");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        if (rec.status === "new") Engine.updateVendor(state, recId, { status: "sent" });
        const nextD = Engine.addDaysIso(Engine.todayIso(), 2);
        Engine.addFollowUpLog(state, recId, isEn() ? ("Sent " + t("templates." + messageTemplateKey)) : ("已发出「" + t("templates." + messageTemplateKey) + "」"), nextD, isEn() ? "Check reply & quote status" : "核实是否收到并跟进报价");
        toast(isEn() ? "Marked Sent & reminder set for " + nextD : "已标记发送，并设 " + nextD + " 跟进提醒！", "success");
        renderAll();
      }
    } else if (action === "open-add-vendor") {
      openAddVendorModal();
    } else if (action === "open-csv-modal") {
      openCsvModal();
    } else if (action === "run-v3-csv-import") {
      const ta = document.getElementById("v3-csv-paste");
      const res = Engine.importVendorsFromCsv(state, ta ? ta.value : "", state.pkgFilter);
      closeModal();
      toast(isEn() ? ("Imported +" + res.added.length + " (" + res.skippedDup.length + " duplicates skipped)") : ("导入完成：新增 " + res.added.length + " 家，跳过同包重名 " + res.skippedDup.length + " 家"), "success");
      renderAll();
    } else if (action === "open-pkg-modal") {
      mobileDropdownOpen = "";
      openPkgModal(target.getAttribute("data-pkg") || "");
    } else if (action === "view-saved-rfq") {
      openSavedRfqModal(target.getAttribute("data-pkg"));
    } else if (action === "open-add-reminder-modal") {
      openAddReminderModal();
    } else if (action === "open-complete-fu-modal") {
      openCompleteFuModal(target.getAttribute("data-record"));
    } else if (action === "snooze-fu") {
      const recId = target.getAttribute("data-record");
      const days = parseInt(target.getAttribute("data-days") || "2", 10);
      const nextD = Engine.addDaysIso(Engine.todayIso(), days);
      Engine.updateVendor(state, recId, { nextFollowUpDate: nextD });
      toast(isEn() ? "Snoozed to " + nextD : "已顺延至 " + nextD, "info");
      renderAll();
    } else if (action === "copy-chase-msg") {
      const recId = target.getAttribute("data-record");
      const msg = Engine.buildOutreachMessage(state, recId, "chase_quote");
      copyText(msg.body, isEn() ? "Chase-quote message copied!" : "催报消息已复制！");
    } else if (action === "mark-closed-dnc") {
      const recId = target.getAttribute("data-record");
      const rec = Engine.getRecord(state, recId);
      if (rec) {
        openConfirm({
          title: isEn() ? "Mark Closed / Do Not Contact?" : "确认设为「不再联系」？",
          message: isEn() ? "Move " + bi(rec.companyName) + " to Closed/DNC and clear pending reminders?" : "将【" + bi(rec.companyName) + "】移入已淘汰/止联，并清除后续提醒？",
          confirmLabel: isEn() ? "Mark Closed" : "确认不再联系",
          danger: true,
          onConfirm: function () {
            Engine.updateVendor(state, recId, { status: "closed", dnc: true });
            toast(isEn() ? "Marked Closed / DNC." : "已设为不再联系。", "warn");
            renderAll();
          }
        });
      }
    } else if (action === "rfq-select-pkg") {
      rfqSpec = Engine.buildDefaultRfqSpec(state, target.getAttribute("data-pkg") || "CUSTOM");
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "rfq-set-output-tab") {
      rfqOutputTab = target.getAttribute("data-tab") || "direct";
      renderMain();
    } else if (action === "rfq-set-mobile-pane") {
      rfqMobilePane = target.getAttribute("data-pane") === "output" ? "output" : "form";
      mobileDropdownOpen = "";
      renderAll();
      scrollTopNow();
    } else if (action === "rfq-copy-direct") {
      copyText(Engine.generateDirectRfqMarkdown(state, rfqSpec), isEn() ? "Standard RFQ copied!" : "标准 RFQ 已复制！");
    } else if (action === "rfq-copy-prompt") {
      copyText(Engine.generateChatGptPrompt(state, rfqSpec), isEn() ? "ChatGPT Prompt copied!" : "ChatGPT 规范 Prompt 已复制！");
    } else if (action === "rfq-copy-keywords") {
      const tp = Engine.generateTargetingPlan(state, rfqSpec);
      copyText("ZH:\n" + tp.keywordsZh.join("\n") + "\n\nEN:\n" + tp.keywordsEn.join("\n"), isEn() ? "Search queries copied!" : "双语检索词已复制！");
    } else if (action === "rfq-copy-email") {
      copyText(Engine.generateTargetingPlan(state, rfqSpec).emailHook, isEn() ? "Email script copied!" : "邮件首触话术已复制！");
    } else if (action === "rfq-copy-wechat") {
      copyText(Engine.generateTargetingPlan(state, rfqSpec).wechatHook, isEn() ? "WeChat script copied!" : "微信 3 行短消息已复制！");
    } else if (action === "rfq-download-md") {
      const md = Engine.generateDirectRfqMarkdown(state, rfqSpec);
      downloadFile("RFQ_" + (rfqSpec.pkgId || "CUSTOM") + "_" + Engine.todayIso() + ".md", md, "text/markdown;charset=utf-8");
      toast(isEn() ? "Downloaded .md file." : "已下载标准 RFQ (.md) 文件！", "success");
    } else if (action === "rfq-fill-sync") {
      rfqSyncBuffer = Engine.generateDirectRfqMarkdown(state, rfqSpec);
      renderMain();
    } else if (action === "rfq-clear-sync") {
      rfqSyncBuffer = "";
      renderMain();
    } else if (action === "rfq-save-pkg") {
      const mode = target.getAttribute("data-mode") || "new_pkg";
      const doc = (rfqSyncBuffer || "").trim() || Engine.generateDirectRfqMarkdown(state, rfqSpec);
      const res = Engine.saveRfqToPackage(state, rfqSpec, doc, mode);
      if (res && res.ok) {
        rfqSpec.pkgId = res.pkg.id;
        toast(res.mode === "new_pkg" ? (isEn() ? "Created package " + res.pkg.id : "已存为新采购包：" + res.pkg.id) : (isEn() ? "Saved to " + res.pkg.id + " (" + res.pkg.currentVersion + ")" : "已保存至 " + bi(res.pkg.name) + "（" + res.pkg.currentVersion + "）"), "success");
        renderAll();
      }
    } else if (action === "set-quote-sort") {
      quoteSortBy = target.getAttribute("data-sort") || "price_asc";
      renderMain();
    } else if (action === "set-quote-mobile-view") {
      quoteMobileView = target.getAttribute("data-view") === "cards" ? "cards" : "matrix";
      mobileDropdownOpen = "";
      renderAll();
    } else if (action === "open-quote-modal") {
      openQuoteModal(target.getAttribute("data-quote") || "");
    } else if (action === "parse-quote-helper") {
      const raw = (document.getElementById("quote-helper-paste") || {}).value || "";
      const parsed = Engine.parseQuoteTextHelper(raw);
      const setVal = function (id, v) { const el = document.getElementById(id); if (el && v !== "" && v !== undefined) el.value = v; };
      setVal("qf-currency", parsed.currency);
      setVal("qf-amount", parsed.originalAmount);
      setVal("qf-lead", parsed.leadTimeWeeks);
      setVal("qf-incoterms", parsed.incoterms);
      setVal("qf-type", parsed.quoteType);
      setVal("qf-warranty", parsed.warrantyMonths);
      toast(isEn() ? "Parsed into fields — please review before saving." : "已识别填入下方表单，请核对后保存。", "info");
    } else if (action === "toggle-shortlist") {
      const q = state.quotes.find(function (x) { return x.id === target.getAttribute("data-quote"); });
      if (q) {
        q.recommended = !q.recommended;
        Engine.saveState(state);
        renderAll();
      }
    } else if (action === "delete-quote") {
      const qId = target.getAttribute("data-quote");
      openConfirm({
        title: isEn() ? "Delete Quote?" : "确认删除这条报价？",
        message: isEn() ? "This quote will be removed from comparison." : "删除后将从比价表中移除。",
        confirmLabel: t("delete"),
        danger: true,
        onConfirm: function () {
          Engine.deleteQuote(state, qId);
          toast(isEn() ? "Quote deleted." : "已删除报价。", "warn");
          renderAll();
        }
      });
    } else if (action === "open-fx-modal") {
      openFxModal();
    } else if (action === "copy-quotes-md") {
      copyText(Engine.exportQuotesMarkdown(state, state.pkgFilter), isEn() ? "Comparison Markdown copied!" : "比价 Markdown 表格已复制，可直接贴进微信或文档！");
    } else if (action === "export-quotes-csv") {
      downloadFile("quotes_" + Engine.todayIso() + ".csv", Engine.exportQuotesCsv(state, state.pkgFilter), "text/csv;charset=utf-8");
      toast(isEn() ? "Exported quotes CSV." : "已导出比价 CSV！", "success");
    } else if (action === "export-vendors-csv") {
      dataMenuOpen = false;
      closeModal();
      downloadFile("vendors_" + Engine.todayIso() + ".csv", Engine.exportVendorsCsv(state, state.pkgFilter), "text/csv;charset=utf-8");
      toast(isEn() ? "Exported vendors CSV." : "已导出供应商 CSV！", "success");
      renderHeader();
    } else if (action === "export-json-backup") {
      dataMenuOpen = false;
      closeModal();
      downloadFile("vendor_workbench_backup_" + Engine.todayIso() + ".json", JSON.stringify(state, null, 2), "application/json;charset=utf-8");
      toast(isEn() ? "Downloaded full JSON backup." : "已导出完整 JSON 备份！", "success");
      renderHeader();
    } else if (action === "trigger-json-import") {
      dataMenuOpen = false;
      closeModal();
      const fileInp = document.getElementById("json-import-file");
      if (fileInp) { fileInp.value = ""; fileInp.click(); }
      renderHeader();
    } else if (action === "reset-initial-data") {
      dataMenuOpen = false;
      openConfirm({
        title: isEn() ? "Restore Initial 141 Vendors?" : "确认恢复为初始 141 家实查数据（含 DeepFamily）？",
        message: isEn() ? "This overwrites local edits in this browser and restores all 141 verified vendors (4 packages including DeepFamily). Export a JSON backup first if needed." : "将清空当前浏览器的本地修改，恢复全部 141 家实查供应商数据（含 DeepFamily 数字化 58 家及最新脱敏技术参数）。如需保留修改，请先导出 JSON 备份。",
        confirmLabel: isEn() ? "Restore" : "确认恢复",
        danger: true,
        onConfirm: function () {
          state = Engine.resetToInitialState(state.lang);
          customMsgCache = {};
          rfqSpec = Engine.buildDefaultRfqSpec(state, state.packages[2] ? state.packages[2].id : "CUSTOM");
          drawerOpen = false;
          statusFilter = "ALL";
          searchQuery = "";
          toast(isEn() ? "Initial 141-vendor dataset restored." : "已恢复初始 141 家实查数据（含 DeepFamily 58 家）。", "success");
          renderAll();
        }
      });
    } else if (action === "confirm-ok") {
      const fn = pendingConfirmAction;
      closeModal();
      if (typeof fn === "function") fn();
    } else if (action === "close-modal") {
      closeModal();
    }
  });

  document.addEventListener("change", function (e) {
    if (e.target.id === "json-import-file") {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const parsed = JSON.parse(String(reader.result || ""));
          if (!parsed || !Array.isArray(parsed.records) || !Array.isArray(parsed.packages)) {
            throw new Error("Invalid backup");
          }
          state = Engine.normalizeState(parsed);
          customMsgCache = {};
          Engine.saveState(state);
          toast(isEn() ? ("Restored " + state.records.length + " vendors from backup!") : ("已从备份恢复 " + state.records.length + " 家供应商数据！"), "success");
          renderAll();
        } catch (err) {
          toast(isEn() ? "Invalid JSON backup file." : "无效的 JSON 备份文件。", "danger");
        }
      };
      reader.readAsText(file);
    } else if (e.target.matches('[data-action="inline-status"]')) {
      const recId = e.target.getAttribute("data-record");
      Engine.updateVendor(state, recId, { status: e.target.value });
      toast(isEn() ? "Status updated & saved." : "状态已更新并自动保存。", "success");
      renderAll();
    } else if (e.target.matches('[data-action="set-vendor-sort-select"]')) {
      vendorSortBy = e.target.value || "default";
      renderMain();
    } else if (e.target.matches('[data-action="set-pagesize"]')) {
      const sz = parseInt(e.target.value || "20", 10);
      tablePageSize = isNaN(sz) ? 20 : sz;
      tablePage = 1;
      renderMain();
    } else if (e.target.matches('[data-action="rfq-select-pkg-select"]')) {
      rfqSpec = Engine.buildDefaultRfqSpec(state, e.target.value || "CUSTOM");
      renderAll();
    } else if (e.target.matches('[data-action="rfq-toggle-must"]')) {
      const mId = e.target.getAttribute("data-must-id");
      const arr = (rfqSpec.mustPresets || []).slice();
      const idx = arr.indexOf(mId);
      if (e.target.checked && idx < 0) arr.push(mId);
      else if (!e.target.checked && idx >= 0) arr.splice(idx, 1);
      rfqSpec.mustPresets = arr;
      const lbl = e.target.closest(".rfq-must-option");
      if (lbl) lbl.classList.toggle("checked", e.target.checked);
      refreshRfqLive();
    } else if (e.target.matches("[data-rfq-field]")) {
      const f = e.target.getAttribute("data-rfq-field");
      if (e.target.type === "checkbox") {
        rfqSpec[f] = e.target.checked;
        const pill = e.target.closest(".rfq-checkbox-pill");
        if (pill) pill.classList.toggle("checked", e.target.checked);
      } else {
        rfqSpec[f] = e.target.value;
      }
      refreshRfqLive();
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "vendor-search-input") {
      searchQuery = e.target.value;
      tablePage = 1;
      const s = e.target.selectionStart;
      const en = e.target.selectionEnd;
      renderMain();
      const next = document.getElementById("vendor-search-input");
      if (next) { next.focus(); try { next.setSelectionRange(s, en); } catch (err) {} }
    } else if (e.target.id === "rfq-sync-paste") {
      rfqSyncBuffer = e.target.value;
    } else if (e.target.matches("[data-rfq-field]") && e.target.type !== "checkbox") {
      rfqSpec[e.target.getAttribute("data-rfq-field")] = e.target.value;
      refreshRfqLive();
    } else if (e.target.id === "outreach-subject" || e.target.id === "outreach-body") {
      const rec = Engine.getRecord(state, state.selectedRecordId);
      if (rec) {
        const key = rec.id + ":" + messageTemplateKey + ":" + state.lang;
        const cur = getActiveMessageDraft(rec);
        if (e.target.id === "outreach-subject") cur.subject = e.target.value;
        else cur.body = e.target.value;
        customMsgCache[key] = cur;
      }
    }
  });

  document.addEventListener("submit", function (e) {
    const formId = e.target && e.target.getAttribute ? e.target.getAttribute("id") : "";
    if (formId === "quick-followup-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const text = String(fd.get("text") || "").trim();
      const nextDate = String(fd.get("nextDate") || "").trim();
      if (!text && !nextDate) return;
      Engine.addFollowUpLog(state, state.selectedRecordId, text, nextDate, text || undefined);
      toast(isEn() ? "Follow-up saved!" : "跟进记录已自动保存！", "success");
      renderAll();
    } else if (formId === "vendor-edit-form") {
      e.preventDefault();
      const recId = e.target.getAttribute("data-record");
      const fd = new FormData(e.target);
      Engine.updateVendor(state, recId, {
        companyZh: fd.get("companyZh"),
        status: fd.get("status"),
        score: fd.get("score"),
        contactName: fd.get("contactName"),
        region: fd.get("region"),
        phone: fd.get("phone"),
        wechat: fd.get("wechat"),
        contactEmail: fd.get("contactEmail"),
        sourceUrl: fd.get("sourceUrl"),
        scope: fd.get("scope")
      });
      toast(isEn() ? "Vendor profile saved!" : "供应商档案已保存！", "success");
      renderAll();
    } else if (formId === "add-vendor-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const res = Engine.addVendor(state, {
        pkgId: fd.get("pkgId"),
        companyZh: fd.get("companyZh"),
        status: fd.get("status"),
        contactName: fd.get("contactName"),
        wechat: fd.get("wechat"),
        phone: fd.get("phone"),
        contactEmail: fd.get("contactEmail"),
        region: fd.get("region"),
        sourceUrl: fd.get("sourceUrl"),
        note: fd.get("note")
      });
      if (res.ok) {
        closeModal();
        toast(isEn() ? "Vendor added & saved!" : "已新增供应商并自动保存！", "success");
        renderAll();
      } else if (res.reason === "duplicate_same_pkg") {
        toast(isEn() ? "This vendor already exists in the selected package." : "该采购包中已存在同名供应商，请直接搜索编辑。", "warn");
      }
    } else if (formId === "pkg-edit-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const pkg = Engine.createOrUpdatePackage(state, {
        id: fd.get("pkgId") || "",
        nameZh: fd.get("nameZh"),
        fullNameZh: fd.get("fullNameZh"),
        budgetSgd: fd.get("budgetSgd"),
        deadline: fd.get("deadline"),
        techSpecsZh: fd.get("techSpecsZh"),
        solutionPlanZh: fd.get("solutionPlanZh"),
        mustText: fd.get("mustText")
      });
      customMsgCache = {};
      rfqSpec = Engine.buildDefaultRfqSpec(state, pkg.id);
      closeModal();
      toast(isEn() ? "Package & specs saved!" : "采购包与技术参数已保存！", "success");
      renderAll();
    } else if (formId === "add-reminder-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      Engine.updateVendor(state, fd.get("recordId"), {
        nextFollowUpDate: fd.get("date"),
        nextFollowUpNote: fd.get("note")
      });
      closeModal();
      toast(isEn() ? "Reminder added!" : "已添加跟进提醒！", "success");
      renderAll();
    } else if (formId === "complete-fu-form") {
      e.preventDefault();
      const recId = e.target.getAttribute("data-record");
      const fd = new FormData(e.target);
      Engine.updateVendor(state, recId, { status: fd.get("status") });
      Engine.addFollowUpLog(state, recId, fd.get("text"), fd.get("nextDate") || "", fd.get("nextDate") ? fd.get("text") : "");
      closeModal();
      toast(isEn() ? "Follow-up completed & logged!" : "已完成跟进并记入时间线！", "success");
      renderAll();
    } else if (formId === "quote-edit-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      const mustResults = {};
      fd.forEach(function (v, k) {
        if (k.indexOf("must_") === 0) mustResults[k.slice(5)] = v;
      });
      Engine.saveQuote(state, {
        id: fd.get("quoteId") || "",
        recordId: fd.get("recordId"),
        currency: fd.get("currency"),
        originalAmount: fd.get("originalAmount"),
        leadTimeWeeks: fd.get("leadTimeWeeks"),
        incoterms: fd.get("incoterms"),
        quoteType: fd.get("quoteType"),
        warrantyMonths: fd.get("warrantyMonths"),
        paymentTermsStr: fd.get("paymentTermsStr"),
        noteText: fd.get("noteText"),
        mustResults: mustResults
      });
      closeModal();
      toast(isEn() ? "Quote saved!" : "报价已保存并更新比价表！", "success");
      renderAll();
    } else if (formId === "fx-edit-form") {
      e.preventDefault();
      const fd = new FormData(e.target);
      state.fxToSgd.USD = parseFloat(fd.get("USD")) || 1.34;
      state.fxToSgd.EUR = parseFloat(fd.get("EUR")) || 1.46;
      state.fxToSgd.CNY = parseFloat(fd.get("CNY")) || 0.186;
      Engine.recalculateAllQuoteSgd(state);
      closeModal();
      toast(isEn() ? "FX rates updated & SGD recalculated!" : "汇率已更新，所有 SGD 报价已重算！", "success");
      renderAll();
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      const modalRoot = document.getElementById("modal-root");
      if (modalRoot && !modalRoot.classList.contains("hidden")) closeModal();
      else if (dataMenuOpen) { dataMenuOpen = false; renderHeader(); }
      else if (mobileDropdownOpen) { mobileDropdownOpen = ""; renderHeader(); }
      else if (drawerOpen) { drawerOpen = false; renderAll(); }
    }
  });

  window.addEventListener("hashchange", applyHashAndRender);
  let resizeTimer = null;
  let prevMobile = isMobile();
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      const nowMobile = isMobile();
      if (nowMobile !== prevMobile) {
        prevMobile = nowMobile;
        mobileDropdownOpen = "";
        dataMenuOpen = false;
        renderAll();
      }
    }, 150);
  });

  if (!window.location.hash) {
    navigate("vendors", {});
  } else {
    applyHashAndRender();
  }
})(window);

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
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>'
  };

  const VALID_ROUTES = [
    "todo", "funnel", "sourcing", "queue", "rfq",
    "inbox", "quotes", "calendar", "compare", "kb", "analytics"
  ];

  // 纯内存状态（不写入浏览器持久化存储，防止意外留存真实业务资料）
  let state = Data.createInitialState();
  let currentRoute = "funnel";
  let mobileMenuOpen = false;
  let mobileInspectorOpen = false;
  let sourcingCsvBuffer = state.sampleCsv;
  let quotePasteBuffer = state.sampleQuoteText;
  let quoteFilterPkg = "ALL";
  let inboxFilterType = "ALL";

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
    renderAll();
  }

  function copyCurrentDeepLink() {
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        toast(t("deepLinkCopied"), "success");
      }).catch(function () {
        toast(url, "info");
      });
    } else {
      toast(url, "info");
    }
  }

  /* ---------------------- 辅助徽章渲染 ---------------------- */
  function deliveryBadge(status) {
    if (status === "confirmed") return '<span class="badge badge-success">' + esc(t("deliveryConfirmed")) + "</span>";
    if (status === "unknown") return '<span class="badge badge-unknown">' + esc(t("deliveryUnknown")) + "</span>";
    if (status === "bounced") return '<span class="badge badge-danger">' + esc(t("deliveryBounced")) + "</span>";
    return '<span class="badge badge-neutral">' + esc(t("deliveryNotSent")) + "</span>";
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

  function renderMobileUtilityBar() {
    if (!isMobileViewport()) return "";
    return (
      '<div class="mobile-utility-bar" aria-label="' + esc(state.lang === "en" ? "Demo Controls" : "演示控制条") + '">' +
      '<div class="mobile-utility-role">' + renderRoleSelectHtml() + "</div>" +
      '<div class="mobile-utility-actions">' +
      '<button class="btn btn-sm" data-action="copy-deeplink">' + esc(t("copyDeepLink")) + "</button>" +
      '<button class="btn btn-sm btn-warning" data-action="reset-demo">' + esc(t("resetBtn")) + "</button>" +
      "</div></div>"
    );
  }

  /* ---------------------- 顶部演示条 & Header & 导航 ---------------------- */
  function renderBannerAndHeader() {
    const mobile = isMobileViewport();
    const banner = document.getElementById("demo-banner");
    banner.innerHTML =
      '<div class="demo-banner-left">' +
      '<span class="demo-pill">' + esc(t("demoBadge")) + "</span>" +
      "<span>" + esc(t("demoBannerText")) + "</span>" +
      "</div>" +
      '<div class="demo-banner-right">' +
      '<span>' + esc(mobile ? t("mobileModeBadge") : t("desktopModeBadge")) + "</span>" +
      "<span>·</span>" +
      "<span>" + esc(t("demoBannerRight")) + "</span>" +
      "</div>";

    const header = document.getElementById("app-header");
    const pkgTabs = [{ id: "ALL", label: t("allPackages") }].concat(
      state.packages.map(function (p) {
        return { id: p.id, label: bi(p.name) };
      })
    );

    const pkgSwitcherHtml =
      '<div class="pkg-switcher" role="tablist" aria-label="' + esc(state.lang === "en" ? "Package Filter" : "采购包切换") + '">' +
      pkgTabs.map(function (tab) {
        return (
          '<button class="pkg-tab ' + (state.pkgFilter === tab.id ? "active" : "") + '" role="tab" aria-selected="' + (state.pkgFilter === tab.id ? "true" : "false") + '" data-action="set-pkg" data-pkg="' + tab.id + '">' +
          esc(tab.label) +
          "</button>"
        );
      }).join("") +
      "</div>";

    const langToggleHtml =
      '<div class="lang-toggle" role="group" aria-label="' + esc(state.lang === "en" ? "Language" : "语言切换") + '">' +
      '<button class="' + (state.lang === "zh" ? "active" : "") + '" data-action="set-lang" data-lang="zh">中文</button>' +
      '<button class="' + (state.lang === "en" ? "active" : "") + '" data-action="set-lang" data-lang="en">EN</button>' +
      "</div>";

    if (mobile) {
      header.innerHTML =
        '<div class="header-top-row">' +
        '<div class="header-brand">' +
        '<button class="btn btn-sm mobile-menu-trigger" data-action="toggle-mobile-menu" aria-label="' + esc(t("openMenu")) + '">' + ICONS.menu + '<span>' + esc(t("openMenu")) + "</span></button>" +
        '<div class="brand-mark">VW</div>' +
        '<div style="min-width:0;flex:1">' +
        '<div class="brand-title">' + esc(t("appTitle")) + "</div>" +
        "</div>" +
        "</div>" +
        '<div class="header-quick-actions">' +
        langToggleHtml +
        '<button class="btn btn-sm btn-primary" data-action="toggle-mobile-inspector">' + esc(t("openDetail")) + "</button>" +
        "</div>" +
        "</div>" +
        '<div class="header-pkg-row">' + pkgSwitcherHtml + "</div>";
      return;
    }

    header.innerHTML =
      '<div class="header-brand">' +
      '<div class="brand-mark">VW</div>' +
      '<div style="min-width:0">' +
      '<div class="brand-title">' + esc(t("appTitle")) + "</div>" +
      '<div class="brand-subtitle">' + esc(t("appSubtitle")) + "</div>" +
      "</div>" +
      "</div>" +
      '<div class="header-controls">' +
      pkgSwitcherHtml +
      renderRoleSelectHtml() +
      langToggleHtml +
      '<button class="btn btn-sm" data-action="copy-deeplink">' + esc(t("copyDeepLink")) + "</button>" +
      '<button class="btn btn-sm btn-warning" data-action="reset-demo">' + esc(t("resetBtn")) + "</button>" +
      "</div>";
  }

  function renderLeftSidebar() {
    const mobile = isMobileViewport();
    const sidebar = document.getElementById("left-sidebar");
    sidebar.className = "left-sidebar" + (mobileMenuOpen ? " open" : "");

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
          { route: "analytics", icon: ICONS.analytics, label: t("navAnalytics"), badge: "A/B/C", badgeCls: "" }
        ]
      }
    ];

    const drawerHeaderHtml = mobile
      ? '<div class="drawer-header">' +
        '<div class="header-brand"><div class="brand-mark">VW</div><div class="brand-title">' + esc(t("appTitle")) + "</div></div>" +
        '<button class="btn btn-sm drawer-close-btn" data-action="close-drawers" aria-label="' + esc(t("close")) + '">✕</button>' +
        "</div>"
      : "";

    sidebar.innerHTML =
      drawerHeaderHtml +
      groups.map(function (g) {
        return (
          '<div><div class="nav-group-label">' + esc(g.label) + '</div><ul class="nav-list">' +
          g.items.map(function (item) {
            return (
              '<li><button class="nav-item ' + (currentRoute === item.route ? "active" : "") + '" data-action="nav" data-route="' + item.route + '">' +
              '<span class="nav-item-main">' + item.icon + "<span>" + esc(item.label) + "</span></span>" +
              (item.badge !== "" ? '<span class="nav-badge ' + item.badgeCls + '">' + esc(item.badge) + "</span>" : "") +
              "</button></li>"
            );
          }).join("") +
          "</ul></div>"
        );
      }).join("") +
      '<div class="sidebar-card">' +
      '<div class="sidebar-card-title"><span>' + esc(state.lang === "en" ? "Live Intersection KPI" : "实时交集口径") + "</span>" +
      '<span class="badge badge-sim">DEMO</span></div>' +
      '<div class="sidebar-stat-row"><span>' + esc(t("kpiConfirmedDelivered")) + "</span><strong>" + metrics.confirmedDelivered.length + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(t("kpiUnknownDelivered")) + '</span><strong style="color:var(--unknown)">' + metrics.unknownDelivered.length + "</strong></div>" +
      '<div class="sidebar-stat-row"><span>' + esc(state.lang === "en" ? "Confirmed ∩ Reply" : "确认送达∩实质回复") + "</span><strong>" + metrics.confirmedAndSubstantive.length + " (" + I18N.fmtPct(metrics.substantiveRate) + ")</strong></div>" +
      "</div>";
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
    const todos = Engine.buildMobileTodos(state, mobile);

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("todoTitle")) + '</h1><p class="view-desc">' + esc(t("todoDesc")) + "</p></div>" +
      '<div class="view-actions">' +
      '<span class="badge ' + (mobile ? "badge-danger" : "badge-accent") + '">' + esc(mobile ? t("mobileModeBadge") : t("desktopModeBadge")) + "</span>" +
      '<button class="btn btn-sm" data-action="nav" data-route="funnel">' + esc(t("navFunnel")) + "</button>" +
      "</div></div>" +
      (mobile
        ? '<div class="callout callout-warning"><strong>⚠</strong><div>' + esc(t("mobileBlockBanner")) + "</div></div>"
        : '<div class="callout callout-info"><strong>ℹ</strong><div>' +
          esc(state.lang === "en"
            ? "Resize viewport ≤960px to test strict mobile approval lock for missing permissions or complex deviations."
            : "将浏览器窗口缩窄至 ≤960px 手机视口，即可实时触发“缺权限及复杂偏离移动端禁批”强制门禁。") +
          "</div></div>") +
      (todos.length === 0
        ? '<div class="card text-muted">' + esc(t("todoEmpty")) + "</div>"
        : '<div class="todo-list">' +
          todos.map(function (item) {
            let actionHtml = "";
            if (item.kind === "draft_approval") {
              const gate = item.gate;
              actionHtml =
                '<div class="flex-row mt-6">' +
                '<button class="btn btn-sm btn-success" ' + (!gate.allowed ? "disabled" : "") + ' data-action="approve-draft" data-draft="' + item.draftId + '">' +
                esc(t("approveDraftBtn")) +
                "</button>" +
                '<button class="btn btn-sm" data-action="inspect-record" data-record="' + item.recordId + '">' + esc(t("openDetail")) + "</button>" +
                "</div>" +
                (!gate.allowed
                  ? '<div class="callout callout-danger mt-6" style="margin-bottom:0"><strong>⛔</strong><div>' +
                    gate.reasons.map(function (r) { return esc(bi(r)); }).join("<br/>") +
                    "</div></div>"
                  : "");
            } else if (item.kind === "unknown_delivery") {
              actionHtml =
                '<div class="flex-row mt-6">' +
                '<button class="btn btn-sm btn-primary" data-action="set-delivery" data-record="' + item.recordId + '" data-delivery="confirmed">' + esc(t("markConfirmed")) + "</button>" +
                '<button class="btn btn-sm btn-danger-outline" data-action="set-delivery" data-record="' + item.recordId + '" data-delivery="bounced">' + esc(t("markBounced")) + "</button>" +
                '<button class="btn btn-sm" data-action="inspect-record" data-record="' + item.recordId + '">' + esc(t("openDetail")) + "</button>" +
                "</div>";
            } else if (item.kind === "reminder") {
              actionHtml =
                '<div class="flex-row mt-6">' +
                '<button class="btn btn-sm btn-primary" data-action="done-reminder" data-rem="' + item.reminderId + '">' + esc(t("markDone")) + "</button>" +
                '<button class="btn btn-sm" data-action="inspect-record" data-record="' + item.recordId + '">' + esc(t("openDetail")) + "</button>" +
                "</div>";
            } else if (item.kind === "quote_gap") {
              actionHtml =
                '<div class="flex-row mt-6">' +
                '<button class="btn btn-sm btn-primary" data-action="draft-gap" data-record="' + item.recordId + '">' + esc(t("generateCompleteDraft")) + "</button>" +
                '<button class="btn btn-sm" data-action="nav" data-route="quotes">' + esc(t("navQuotes")) + "</button>" +
                "</div>";
            }

            return (
              '<div class="todo-card ' + item.priority + '">' +
              '<div class="flex-between">' +
              '<div class="fw-700">' + esc(bi(item.title)) + "</div>" +
              pkgShortBadge(item.pkgId) +
              "</div>" +
              '<div class="text-sm text-secondary">' + esc(bi(item.detail)) + "</div>" +
              actionHtml +
              "</div>"
            );
          }).join("") +
          "</div>")
    );
  }

  /* ---------------------- 视图 1：漏斗与送达未知独列 (#/funnel) ---------------------- */
  function renderFunnelView() {
    const metrics = Engine.computeFunnelMetrics(state, state.pkgFilter);
    const recs = Engine.getFilteredRecords(state, state.pkgFilter).filter(function (r) {
      return state.stageFilter === "ALL" || r.stage === state.stageFilter;
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("funnelTitle")) + '</h1><p class="view-desc">' + esc(t("funnelDesc")) + "</p></div>" +
      '<div class="view-actions">' +
      '<button class="btn btn-sm btn-primary" data-action="nav" data-route="sourcing">+ ' + esc(t("navSourcing")) + "</button>" +
      "</div></div>" +
      '<div class="kpi-grid">' +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiTotalRecords")) + '</div><div class="kpi-value">' + metrics.total + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Unique Package × Company" : "按采购包×企业复合去重") + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiConfirmedDelivered")) + '</div><div class="kpi-value">' + metrics.confirmedDelivered.length + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Denominator for reply rate" : "实质回复率有效分母") + "</div></div>" +
      '<div class="kpi-card highlight-unknown"><div class="kpi-label" style="color:var(--unknown)">' + esc(t("kpiUnknownDelivered")) + '</div><div class="kpi-value" style="color:var(--unknown)">' + metrics.unknownDelivered.length + '</div><div class="kpi-meta">' + esc(state.lang === "en" ? "Isolated column, excluded" : "独立成列，不混入确认送达") + "</div></div>" +
      '<div class="kpi-card"><div class="kpi-label">' + esc(t("kpiSubstantiveRate")) + '</div><div class="kpi-value" style="color:var(--accent)">' + esc(I18N.fmtPct(metrics.substantiveRate)) + '</div><div class="kpi-meta">' + esc(metrics.confirmedAndSubstantive.length + " ÷ " + metrics.confirmedDelivered.length + " · " + t("kpiFormulaTip")) + "</div></div>" +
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
      '<div class="toolbar">' +
      '<div class="card-title">' + esc(state.lang === "en" ? "Package × Company Records" : "采购包 × 企业明细") + " (" + recs.length + ")</div>" +
      '<div class="filter-group">' +
      '<button class="pill-btn ' + (state.stageFilter === "ALL" ? "active" : "") + '" data-action="set-stage-filter" data-stage="ALL">' + esc(t("stageFilterAll")) + "</button>" +
      "</div></div>" +
      (isMobileViewport()
        ? '<div class="mobile-record-list">' +
          recs.map(function (r) {
            const selected = state.selectedRecordId === r.id;
            const stInfo = I18N.t(state, "stages." + r.stage);
            const canAdvance = Engine.STAGE_ORDER.indexOf(r.stage) < 7 && !r.dnc;
            return (
              '<div class="mobile-record-card ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
              '<div class="flex-between">' +
              '<div class="fw-700 mobile-card-title">' + esc(bi(r.companyName)) + "</div>" +
              '<span class="badge badge-accent">' + r.stage + " · " + esc(stInfo.name) + "</span>" +
              "</div>" +
              '<div class="flex-row mt-6">' + pkgShortBadge(r.pkgId) +
              (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? " pts" : "分") : "")) + "</span>" : "") +
              (r.rawStatus ? '<span class="badge badge-neutral">' + esc(r.rawStatus) + "</span>" : "") +
              (r.crossPackage ? '<span class="badge badge-accent">' + esc(state.lang === "en" ? "Cross-Pkg" : "跨包复用") + "</span>" : "") +
              (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
              (Engine.hasComplexDeviation(state, r) ? '<span class="badge badge-warning">' + esc(t("complexDeviationTag")) + "</span>" : "") +
              "</div>" +
              '<div class="mobile-meta-grid mt-10">' +
              '<div><span class="mobile-meta-label">' + esc(t("deliveryCol")) + "</span><div>" + deliveryBadge(r.deliveryStatus) + "</div></div>" +
              '<div><span class="mobile-meta-label">' + esc(t("replyCol")) + "</span><div>" + replyBadge(r.replyType) + "</div></div>" +
              '<div><span class="mobile-meta-label">' + esc(t("experimentCol")) + '</span><div class="cell-mono fw-700">' + esc(r.experimentArm) + "</div></div>" +
              "</div>" +
              '<div class="mobile-card-actions mt-10">' +
              (canAdvance ? '<button class="btn btn-sm" data-action="advance-stage" data-record="' + r.id + '">' + esc(t("advanceStage")) + "</button>" : "") +
              '<button class="btn btn-sm btn-primary" data-action="open-queue-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Draft" : "拟稿") + "</button>" +
              "</div></div>"
            );
          }).join("") +
          "</div>"
        : '<div class="table-wrap"><table class="data-table"><thead><tr>' +
          "<th>" + esc(t("vendorCol")) + "</th>" +
          "<th>" + esc(t("stageCol")) + "</th>" +
          "<th>" + esc(t("deliveryCol")) + "</th>" +
          "<th>" + esc(t("replyCol")) + "</th>" +
          "<th>" + esc(t("experimentCol")) + "</th>" +
          "<th>" + esc(t("actionCol")) + "</th>" +
          "</tr></thead><tbody>" +
          recs.map(function (r) {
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
              "<td>" + deliveryBadge(r.deliveryStatus) + "</td>" +
              "<td>" + replyBadge(r.replyType) + "</td>" +
              '<td><span class="cell-mono">' + esc(r.experimentArm) + "</span></td>" +
              '<td><div class="flex-row">' +
              (canAdvance ? '<button class="btn btn-xs" data-action="advance-stage" data-record="' + r.id + '">' + esc(t("advanceStage")) + "</button>" : "") +
              '<button class="btn btn-xs btn-primary" data-action="open-queue-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Draft" : "拟稿") + "</button>" +
              "</div></td></tr>"
            );
          }).join("") +
          "</tbody></table></div>") +
      "</div>"
    );
  }

  /* ---------------------- 视图 2：合法寻源 URL / CSV 手工导入去重 (#/sourcing) ---------------------- */
  function renderSourcingView() {
    const rep = state.lastDedupReport;
    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("sourcingTitle")) + '</h1><p class="view-desc">' + esc(t("sourcingDesc")) + "</p></div>" +
      "</div>" +
      '<div class="callout callout-info"><strong>🔒</strong><div>' + esc(t("dedupRuleBanner")) + "</div></div>" +
      '<div class="form-grid">' +
      // 左侧：合法公开 URL 手工登记表单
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
      '<div class="form-field"><label class="form-label">' + esc(t("fieldCompanyZh")) + '</label><input class="input" name="companyZh" required placeholder="如：星云机电集成（演示）" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldCompanyEn")) + '</label><input class="input" name="companyEn" placeholder="e.g., Nebula Mechatronics (Demo)" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(t("fieldSourceUrl")) + '</label><input class="input" name="sourceUrl" required placeholder="https://example-vendor.example.invalid/catalog" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldContactName")) + '</label><input class="input" name="contactName" placeholder="张三（虚构）" /></div>' +
      '<div class="form-field"><label class="form-label">' + esc(t("fieldContactEmail")) + '</label><input class="input" name="contactEmail" placeholder="demo@vendor.example.invalid" /></div>' +
      '<div class="form-field full"><label class="form-label">' + esc(t("fieldRegion")) + '</label><input class="input" name="region" value="新加坡 / Singapore" /></div>' +
      '<div class="form-field full"><button type="submit" class="btn btn-primary">' + esc(t("submitUrlEntry")) + "</button></div>" +
      "</form></div>" +
      // 右侧：CSV 手工粘贴与去重演练
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("csvFormTitle")) + '</h2>' +
      '<button class="btn btn-xs" data-action="fill-sample-csv">' + esc(t("loadSampleCsv")) + "</button></div>" +
      '<textarea id="csv-import-input" class="textarea" style="min-height:190px">' + esc(sourcingCsvBuffer) + "</textarea>" +
      '<div class="flex-between mt-10">' +
      '<span class="text-xs text-muted csv-cols-hint">Cols: package_id,company_zh,company_en,source_url,contact_name,contact_email,region,experiment_arm</span>' +
      '<button class="btn btn-primary" data-action="run-csv-import">' + esc(t("runCsvImport")) + "</button>" +
      "</div></div></div>" +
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
    const recs = Engine.getFilteredRecords(state, state.pkgFilter);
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
      '<div><h1 class="view-title">' + esc(t("queueTitle")) + '</h1><p class="view-desc">' + esc(t("queueDesc")) + "</p></div>" +
      "</div>" +
      (mobile
        ? '<div class="mobile-record-list">' +
          recs.map(function (r) {
            const selected = state.selectedRecordId === r.id;
            return (
              '<div class="mobile-record-card ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
              '<div class="flex-between">' +
              '<div class="fw-700 mobile-card-title">' + esc(bi(r.companyName)) + "</div>" +
              '<span class="badge badge-accent">' + esc(r.stage) + "</span>" +
              "</div>" +
              '<div class="text-xs text-muted mt-6">' + esc(formatContactLine(r)) + "</div>" +
              '<div class="flex-row mt-6">' + pkgShortBadge(r.pkgId) +
              (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? " pts" : "分") : "")) + "</span>" : "") +
              (r.rawStatus ? '<span class="badge badge-neutral">' + esc(r.rawStatus) + "</span>" : "") +
              (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
              (Engine.hasComplexDeviation(state, r) ? '<span class="badge badge-warning">' + esc(t("complexDeviationTag")) + "</span>" : "") +
              "</div>" +
              '<div class="mobile-meta-grid cols-2 mt-10">' +
              '<div><span class="mobile-meta-label">' + esc(t("deliveryCol")) + "</span><div>" + deliveryBadge(r.deliveryStatus) + "</div></div>" +
              '<div><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Latest Sim Draft" : "最新模拟草稿状态") + "</span><div>" + getDraftBadge(r) + "</div></div>" +
              "</div>" +
              '<div class="mobile-card-actions mt-10">' +
              '<button class="btn btn-sm btn-primary" data-action="inspect-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Open 6-Strategy" : "打开六策略草稿") + "</button>" +
              "</div></div>"
            );
          }).join("") +
          "</div>"
        : '<div class="card"><div class="table-wrap"><table class="data-table"><thead><tr>' +
          "<th>" + esc(t("vendorCol")) + "</th>" +
          "<th>" + esc(t("stageCol")) + "</th>" +
          "<th>" + esc(t("deliveryCol")) + "</th>" +
          "<th>" + esc(state.lang === "en" ? "Latest Sim Draft" : "最新模拟草稿状态") + "</th>" +
          "<th>" + esc(t("actionCol")) + "</th>" +
          "</tr></thead><tbody>" +
          recs.map(function (r) {
            const selected = state.selectedRecordId === r.id;
            return (
              '<tr class="clickable ' + (selected ? "selected" : "") + '" data-action="inspect-record" data-record="' + r.id + '">' +
              '<td><div class="fw-700">' + esc(bi(r.companyName)) + "</div>" +
              '<div class="text-xs text-muted">' + esc(formatContactLine(r)) + "</div>" +
              '<div class="flex-row mt-6">' + pkgShortBadge(r.pkgId) +
              (r.score !== undefined && r.score !== "" ? '<span class="badge badge-success">' + esc(r.score + (typeof r.score === "number" ? (state.lang === "en" ? " pts" : "分") : "")) + "</span>" : "") +
              (r.rawStatus ? '<span class="badge badge-neutral">' + esc(r.rawStatus) + "</span>" : "") +
              (r.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
              (Engine.hasComplexDeviation(state, r) ? '<span class="badge badge-warning">' + esc(t("complexDeviationTag")) + "</span>" : "") +
              "</div></td>" +
              '<td><span class="badge badge-accent">' + r.stage + "</span></td>" +
              "<td>" + deliveryBadge(r.deliveryStatus) + "</td>" +
              "<td>" + getDraftBadge(r) + "</td>" +
              '<td><button class="btn btn-xs btn-primary" data-action="inspect-record" data-record="' + r.id + '">' + esc(state.lang === "en" ? "Open 6-Strategy" : "打开六策略草稿") + "</button></td>" +
              "</tr>"
            );
          }).join("") +
          "</tbody></table></div></div>")
    );
  }

  /* ---------------------- 视图 4：RFQ 活动与改版失效 (#/rfq) ---------------------- */
  function renderRfqView() {
    const pkgs = state.packages.filter(function (p) {
      return state.pkgFilter === "ALL" || p.id === state.pkgFilter;
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("rfqTitle")) + '</h1><p class="view-desc">' + esc(t("rfqDesc")) + "</p></div>" +
      "</div>" +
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
          esc(state.lang === "en" ? "Deadline: " : "截止：") + esc(p.deadline) + " · " + esc(bi(p.owner)) + "</div></div>" +
          '<div class="flex-row">' +
          '<span class="badge badge-neutral">' + esc(state.lang === "en" ? "Approved Drafts: " : "有效已审草稿：") + approvedDrafts.length + "</span>" +
          '<span class="badge badge-success">' + esc(state.lang === "en" ? "Same-Rev Quotes: " : "同版报价：") + alignedQuotes + "/" + pkgQuotes.length + "</span>" +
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
          '<div class="callout callout-warning mt-10" style="margin-bottom:0;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
          '<div><strong>⚡ ' + esc(t("revisionImpactNote")) + "</strong><div class='text-xs'>" +
          esc(state.lang === "en"
            ? "Publishing next revision will invalidate " + approvedDrafts.length + " approved draft(s) and mark " + pkgRecs.length + " suppliers for S5 re-alignment."
            : "点击升版将立即使本包 " + approvedDrafts.length + " 份已审批草稿自动失效，并将旧版报价标为版本滞后。") +
          "</div></div>" +
          '<button class="btn btn-danger" data-action="bump-rfq" data-pkg="' + p.id + '">' + esc(t("bumpVersionBtn")) + "</button>" +
          "</div></div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 5：模拟收件箱 (#/inbox) ---------------------- */
  function renderInboxView() {
    const items = state.inbox.filter(function (m) {
      const okPkg = state.pkgFilter === "ALL" || m.pkgId === state.pkgFilter;
      const okType = inboxFilterType === "ALL" || m.type === inboxFilterType;
      return okPkg && okType;
    });

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("inboxTitle")) + '</h1><p class="view-desc">' + esc(t("inboxDesc")) + "</p></div>" +
      '<div class="filter-group">' +
      ["ALL", "substantive", "auto_reply"].map(function (tp) {
        const lbl = tp === "ALL" ? (state.lang === "en" ? "All" : "全部") : (tp === "substantive" ? t("substantiveBadge") : t("autoReplyBadge"));
        return '<button class="pill-btn ' + (inboxFilterType === tp ? "active" : "") + '" data-action="set-inbox-filter" data-type="' + tp + '">' + esc(lbl) + "</button>";
      }).join("") +
      "</div></div>" +
      items.map(function (m) {
        const rec = Engine.getRecord(state, m.recordId);
        return (
          '<div class="card">' +
          '<div class="flex-between">' +
          '<div><span class="fw-700">' + esc(bi(m.subject)) + "</span> " +
          (!m.read ? '<span class="badge badge-accent">' + esc(state.lang === "en" ? "Unread" : "未读") + "</span>" : "") + "</div>" +
          '<div class="flex-row">' + replyBadge(m.type) + pkgShortBadge(m.pkgId) + '<span class="text-xs text-muted">' + esc(m.date) + "</span></div>" +
          "</div>" +
          '<div class="text-xs text-muted mt-6">' + esc(rec ? (bi(rec.companyName) + " · " + rec.contactEmail) : m.recordId) + "</div>" +
          '<p class="text-sm mt-6" style="margin-bottom:10px">' + esc(bi(m.snippet)) + "</p>" +
          '<div class="flex-row">' +
          '<button class="btn btn-xs btn-success" data-action="inbox-classify" data-msg="' + m.id + '" data-type="substantive">' + esc(t("markSubstantiveBtn")) + "</button>" +
          '<button class="btn btn-xs" data-action="inbox-classify" data-msg="' + m.id + '" data-type="auto_reply">' + esc(t("markAutoReplyBtn")) + "</button>" +
          '<button class="btn btn-xs btn-danger-outline" data-action="inbox-dnc" data-msg="' + m.id + '">' + esc(t("triggerDncFromInbox")) + "</button>" +
          '<button class="btn btn-xs btn-primary" data-action="open-queue-record" data-record="' + m.recordId + '" data-strategy="clarify">' + esc(t("jumpToDraft")) + "</button>" +
          "</div></div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 6：报价导入抽取与缺项 (#/quotes) ---------------------- */
  function renderQuotesView() {
    const quotes = Engine.getFilteredQuotes(state, state.pkgFilter);
    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("quotesTitle")) + '</h1><p class="view-desc">' + esc(t("quotesDesc")) + "</p></div>" +
      "</div>" +
      '<div class="callout callout-info"><strong>💱</strong><div>' + esc(t("fxNote")) + "</div></div>" +
      '<div class="card">' +
      '<div class="card-header"><h2 class="card-title">' + esc(t("quotePasteTitle")) + '</h2>' +
      '<button class="btn btn-xs" data-action="fill-sample-quote">' + esc(t("loadSampleQuote")) + "</button></div>" +
      '<textarea id="quote-paste-input" class="textarea" style="min-height:130px">' + esc(quotePasteBuffer) + "</textarea>" +
      '<div class="flex-between mt-10">' +
      '<span class="text-xs text-muted">' + esc(state.lang === "en" ? "Pure local regex/rule parser; supports SGD/USD/EUR/CNY & auto gap detection." : "纯本地规则抽取，支持 SGD/USD/EUR/CNY 自动折算与缺项识别。") + "</span>" +
      '<button class="btn btn-primary" data-action="run-quote-extract">' + esc(t("runQuoteExtract")) + "</button>" +
      "</div></div>" +
      quotes.map(function (q) {
        const rec = Engine.getRecord(state, q.recordId);
        const pkg = Engine.getPackage(state, q.pkgId);
        const isSameVer = pkg && q.rfqVersion === pkg.currentVersion;
        const openGaps = q.missingItems.filter(function (m) { return !m.resolved; });

        return (
          '<div class="card">' +
          '<div class="flex-between">' +
          '<div><span class="fw-700">' + esc(rec ? bi(rec.companyName) : q.recordId) + '</span> <span class="cell-mono text-muted">(' + esc(q.id) + ")</span></div>" +
          '<div class="flex-row">' +
          pkgShortBadge(q.pkgId) +
          '<span class="badge ' + (q.quoteType === "formal" ? "badge-success" : "badge-warning") + '">' + esc(q.quoteType === "formal" ? t("quoteFormal") : t("quoteBudgetary")) + "</span>" +
          '<span class="badge ' + (isSameVer ? "badge-accent" : "badge-danger") + '">' + esc(q.rfqVersion) + (isSameVer ? "" : " ⚠") + "</span>" +
          "</div></div>" +
          '<div class="flex-row mt-10 text-sm">' +
          '<span><strong>' + esc(q.currency + " " + q.originalAmount.toLocaleString()) + "</strong> → <strong style='color:var(--accent)'>" + esc(I18N.fmtSgd(q.sgdAmount)) + "</strong></span>" +
          "<span>·</span>" +
          '<span>' + esc((state.lang === "en" ? "Lead: " : "交期：") + q.leadTimeWeeks + (state.lang === "en" ? " wks" : " 周")) + "</span>" +
          "<span>·</span>" +
          '<span>' + esc((state.lang === "en" ? "Warranty: " : "质保：") + q.warrantyMonths + (state.lang === "en" ? " mos" : " 个月")) + "</span>" +
          "<span>·</span>" +
          '<span>' + esc(bi(q.paymentTerms)) + "</span>" +
          "</div>" +
          '<div class="mt-10">' +
          '<div class="fw-700 text-xs text-muted mb-8">' + esc(t("missingItemsTitle")) + " (" + openGaps.length + ")</div>" +
          (q.missingItems.length === 0
            ? '<span class="badge badge-success">✓ ' + esc(t("noMissingItems")) + "</span>"
            : q.missingItems.map(function (gap) {
                return (
                  '<div class="flex-between mb-8" style="background:var(--bg-subtle);padding:6px 10px;border-radius:6px">' +
                  '<span class="text-sm" style="' + (gap.resolved ? "text-decoration:line-through;color:var(--text-muted)" : "") + '">' + esc(bi(gap.text)) + "</span>" +
                  (!gap.resolved
                    ? '<button class="btn btn-xs" data-action="resolve-gap" data-quote="' + q.id + '" data-gap="' + gap.id + '">' + esc(t("markMissingResolved")) + "</button>"
                    : '<span class="badge badge-success">✓</span>') +
                  "</div>"
                );
              }).join("")) +
          "</div>" +
          '<div class="flex-row mt-10">' +
          '<button class="btn btn-xs btn-primary" data-action="draft-gap" data-record="' + q.recordId + '">' + esc(t("generateCompleteDraft")) + "</button>" +
          '<button class="btn btn-xs" data-action="nav" data-route="compare">' + esc(t("navCompare")) + "</button>" +
          "</div></div>"
        );
      }).join("")
    );
  }

  /* ---------------------- 视图 7：跟进日历 D+2/5/8-10 与止联 (#/calendar) ---------------------- */
  function renderCalendarView() {
    const rems = state.reminders.filter(function (r) {
      return state.pkgFilter === "ALL" || r.pkgId === state.pkgFilter;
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
      '<div><h1 class="view-title">' + esc(t("calendarTitle")) + '</h1><p class="view-desc">' + esc(t("calendarDesc")) + "</p></div>" +
      '<div class="badge badge-neutral">' + esc((state.lang === "en" ? "Demo Today: " : "演示基准日：") + state.demoToday) + "</div>" +
      "</div>" +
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
                  '<div class="reminder-item ' + cls + '">' +
                  '<div class="flex-between"><span class="fw-700 text-sm">' + esc(rec ? bi(rec.companyName) : rem.recordId) + "</span>" + statusBadge(rem.status) + "</div>" +
                  '<div class="text-xs text-muted">' + esc(rem.pkgId + " · " + rem.dueDate) + "</div>" +
                  '<div class="text-xs">' + esc(bi(rem.note)) + "</div>" +
                  '<div class="flex-row mt-6">' +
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
    const quotes = Engine.getFilteredQuotes(state, state.pkgFilter);
    const mobile = isMobileViewport();

    return (
      '<div class="view-header">' +
      '<div><h1 class="view-title">' + esc(t("compareTitle")) + '</h1><p class="view-desc">' + esc(t("compareDesc")) + "</p></div>" +
      "</div>" +
      '<div class="callout callout-danger"><strong>🛡</strong><div>' +
      esc(state.lang === "en"
        ? "Hard Gate: Any failed or pending MUST clause strictly disables Recommendation. Mobile approval is also locked for missing permissions or complex deviations."
        : "硬性门禁：凡 MUST 必达条款未过或待核实、或非同版正式报价，系统强制禁用推荐按钮；移动端遇到缺权限或复杂偏离同步禁批。") +
      "</div></div>" +
      (mobile
        ? '<div class="mobile-record-list">' +
          quotes.map(function (q) {
            const ev = Engine.evaluateComparisonRow(state, q);
            const gate = Engine.evaluateApprovalGate(state, ev.record, mobile);
            const deltaPct = (ev.comparable.budgetDeltaRatio * 100).toFixed(1) + "%";
            const deltaCls = ev.comparable.budgetDeltaRatio > 0 ? "text-danger" : "text-success";
            const canClickRec = ev.canRecommend && gate.allowed;
            return (
              '<div class="mobile-compare-card ' + (state.selectedRecordId === q.recordId ? "selected" : "") + '" data-action="inspect-record" data-record="' + q.recordId + '">' +
              '<div class="mobile-compare-head">' +
              '<div style="min-width:0;flex:1">' +
              '<div class="fw-700 mobile-card-title">' + esc(ev.record ? bi(ev.record.companyName) : q.recordId) + "</div>" +
              '<div class="flex-row mt-6">' + pkgShortBadge(q.pkgId) +
              '<span class="badge ' + (ev.comparable.isSameVersion ? "badge-success" : "badge-danger") + '">' + esc(q.rfqVersion + " · " + (ev.comparable.isSameVersion ? t("sameVersionTag") : t("versionLagTag"))) + "</span>" +
              '<span class="badge ' + (ev.comparable.isFormal ? "badge-accent" : "badge-warning") + '">' + esc(ev.comparable.isFormal ? t("quoteFormal") : t("quoteBudgetary")) + "</span>" +
              "</div></div>" +
              '<div class="mobile-compare-price">' +
              '<div class="fw-700">' + esc(I18N.fmtSgd(q.sgdAmount)) + "</div>" +
              '<div class="text-xs text-muted">' + esc(q.currency + " " + q.originalAmount.toLocaleString()) + "</div>" +
              '<div class="text-xs fw-700 ' + deltaCls + '">' + esc((ev.comparable.budgetDeltaRatio > 0 ? "+" : "") + deltaPct + " " + t("budgetDelta")) + "</div>" +
              "</div></div>" +
              '<div class="mobile-compare-section comparable">' +
              '<div class="mobile-section-tag comparable">' + esc(t("colGroupComparable")) + "</div>" +
              '<div class="mobile-meta-grid cols-2 mt-6">' +
              '<div><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Lead / Gaps" : "交期 / 缺项") + '</span><div class="text-sm fw-700">' + esc(q.leadTimeWeeks + (state.lang === "en" ? " wks" : " 周")) + ' · <span class="' + (ev.comparable.unresolvedGaps ? "text-warning" : "text-success") + '">' + esc(ev.comparable.unresolvedGaps ? (ev.comparable.unresolvedGaps + (state.lang === "en" ? " gap(s)" : " 缺项")) : (state.lang === "en" ? "0 gaps" : "无缺项")) + "</span></div></div>" +
              '<div><span class="mobile-meta-label">' + esc(state.lang === "en" ? "Deviations" : "商务/技术偏离") + '</span><div><span class="badge ' + (ev.comparable.complexDev ? "badge-warning" : "badge-success") + '">' + esc(ev.comparable.complexDev ? t("complexDeviationTag") : t("cleanDeviationTag")) + "</span></div></div>" +
              "</div>" +
              '<div class="text-xs text-secondary mt-6">' + esc(bi(q.deviations)) + "</div>" +
              "</div>" +
              '<div class="mobile-compare-section qualification">' +
              '<div class="mobile-section-tag qualification">' + esc(t("colGroupQualification")) + "</div>" +
              '<div class="flex-between mt-6">' +
              '<span class="mobile-meta-label">' + esc(state.lang === "en" ? "Entity Qual" : "主体核验") + "</span>" +
              '<span class="badge ' + (ev.qualification.entityVerified ? "badge-success" : "badge-warning") + '">' + esc(ev.qualification.entityVerified ? (state.lang === "en" ? "Verified" : "已核验") : (state.lang === "en" ? "Pending" : "待核验")) + "</span>" +
              "</div>" +
              '<div class="flex-row mt-6">' +
              ev.qualification.mustStatuses.map(function (m) {
                const cls = m.status === "pass" ? "badge-success" : (m.status === "fail" ? "badge-danger" : "badge-warning");
                const sym = m.status === "pass" ? "✓" : (m.status === "fail" ? "✕" : "?");
                return '<span class="badge ' + cls + '">' + sym + " " + esc(m.id) + "</span>";
              }).join("") +
              "</div></div>" +
              '<div class="mobile-compare-foot mt-10">' +
              (q.recommended
                ? '<div class="flex-between"><span class="badge badge-success">★ ' + esc(t("recommendedTag")) + "</span>" +
                  '<button class="btn btn-sm" data-action="toggle-recommend" data-quote="' + q.id + '">' + esc(t("cancelRecommendBtn")) + "</button></div>"
                : (ev.qualification.failedMusts.length > 0
                    ? '<div class="mb-8"><span class="badge badge-danger">⛔ ' + esc(t("mustGateBlocked")) + "</span></div>"
                    : "") +
                  '<button class="btn btn-sm btn-primary mobile-btn-full" ' + (!canClickRec ? "disabled" : "") + ' data-action="toggle-recommend" data-quote="' + q.id + '">' +
                  esc(t("recommendBtn")) + "</button>" +
                  (!canClickRec
                    ? '<div class="text-xs text-danger mt-6">' +
                      (ev.blockReasons.length ? esc(bi(ev.blockReasons[0])) : esc(bi(gate.reasons[0]))) + "</div>"
                    : "")) +
              "</div></div>"
            );
          }).join("") +
          "</div>"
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

  /* ---------------------- 右栏：上下文检视器与六策略模拟草稿 ---------------------- */
  function renderRightInspector() {
    const panel = document.getElementById("right-inspector");
    panel.className = "right-inspector" + (mobileInspectorOpen ? " open" : "");

    const rec = Engine.getRecord(state, state.selectedRecordId) || state.records[0];
    if (!rec) {
      panel.innerHTML = '<div class="text-muted">' + esc(t("inspectorEmpty")) + "</div>";
      return;
    }

    const pkg = Engine.getPackage(state, rec.pkgId);
    const draft = Engine.getOrCreateDraft(state, rec.id, state.selectedDraftStrategy);
    const lang = state.lang === "en" ? "en" : "zh";
    const draftText = draft.body[lang];
    const forbiddenHits = Engine.checkForbiddenCommitments(draftText + " " + draft.subject[lang]);
    const mobile = isMobileViewport();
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

    panel.innerHTML =
      '<div class="inspector-header-bar flex-between mb-12">' +
      '<div class="fw-700">' + esc(t("inspectorTitle")) + "</div>" +
      (mobile ? '<button class="btn btn-sm drawer-close-btn" data-action="close-drawers" aria-label="' + esc(t("close")) + '">✕ ' + esc(t("close")) + "</button>" : "") +
      "</div>" +
      // 基础档案区
      '<div class="inspector-section">' +
      '<div class="fw-700" style="font-size:15px">' + esc(bi(rec.companyName)) + "</div>" +
      '<div class="flex-row mt-6">' +
      pkgShortBadge(rec.pkgId) +
      '<span class="badge badge-accent">' + esc(rec.stage) + "</span>" +
      deliveryBadge(rec.deliveryStatus) +
      (rec.dnc ? '<span class="badge badge-danger">' + esc(t("dncBadge")) + "</span>" : "") +
      "</div>" +
      '<div class="kv-list mt-10">' +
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
      '<div class="text-xs text-secondary mt-6">' + esc(bi(rec.notes)) + "</div>" +
      '<div class="flex-row mt-10">' +
      '<button class="btn btn-xs ' + (rec.dnc ? "btn-warning" : "btn-danger-outline") + '" data-action="toggle-dnc" data-record="' + rec.id + '">' +
      esc(rec.dnc ? t("resumeDnc") : t("toggleDnc")) + "</button>" +
      '<button class="btn btn-xs" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="confirmed">' + esc(t("markConfirmed")) + "</button>" +
      '<button class="btn btn-xs" data-action="set-delivery" data-record="' + rec.id + '" data-delivery="unknown">' + esc(t("markUnknown")) + "</button>" +
      "</div></div>" +
      // 六策略规则草稿引擎区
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
          '<textarea id="inspector-draft-body" class="textarea" data-draft="' + draft.id + '" style="min-height:135px">' + esc(draftText) + "</textarea>" +
          // 禁承诺实时护栏结果
          (forbiddenHits.length > 0
            ? '<div class="callout callout-danger mt-6" style="margin-bottom:6px"><strong>⛔</strong><div>' + esc(t("guardrailFail")) + " <strong>" + esc(forbiddenHits.join(" / ")) + "</strong></div></div>"
            : '<div class="callout callout-success mt-6" style="margin-bottom:6px"><strong>✓</strong><div>' + esc(t("guardrailPass")) + "</div></div>") +
          // 权限与移动端复杂偏离门禁反馈
          (!gate.allowed
            ? '<div class="callout callout-warning mt-6" style="margin-bottom:6px"><strong>🔒</strong><div>' +
              gate.reasons.map(function (r) { return esc(bi(r)); }).join("<br/>") + "</div></div>"
            : "") +
          // 证据引用列表
          '<div class="mt-6"><div class="text-xs text-muted mb-8">' + esc(t("evidenceCitations")) + '</div><div class="flex-row">' +
          draft.evidenceIds.map(function (evId) {
            return '<button class="evidence-chip" data-action="jump-kb" data-ev="' + evId + '">📎 ' + esc(evId) + "</button>";
          }).join("") +
          "</div></div>" +
          // 快捷测试与动作按钮
          '<div class="flex-row mt-10">' +
          '<button class="btn btn-xs btn-success" ' + (!canApprove ? "disabled" : "") + ' data-action="approve-draft" data-draft="' + draft.id + '">' + esc(t("approveDraftBtn")) + "</button>" +
          '<button class="btn btn-xs btn-primary" ' + (draft.status !== "approved" ? "disabled" : "") + ' data-action="log-external-send" data-draft="' + draft.id + '">' + esc(t("logExternalSendBtn")) + "</button>" +
          '<button class="btn btn-xs" data-action="copy-draft-text" data-draft="' + draft.id + '">' + esc(t("copySimTextBtn")) + "</button>" +
          "</div>" +
          '<div class="flex-row mt-6">' +
          '<button class="btn btn-xs btn-danger-outline" data-action="inject-forbidden" data-draft="' + draft.id + '">' + esc(t("injectForbiddenBtn")) + "</button>" +
          (forbiddenHits.length > 0
            ? '<button class="btn btn-xs" data-action="clean-forbidden" data-draft="' + draft.id + '">' + esc(t("cleanForbiddenBtn")) + "</button>"
            : "") +
          "</div></div>") +
      "</div>" +
      // 模拟审计轨迹区
      '<div class="inspector-section">' +
      '<div class="inspector-heading"><span>' + esc(t("auditLogTitle")) + "</span><span>" + state.auditLogs.length + "</span></div>" +
      '<div class="timeline">' +
      state.auditLogs.slice(0, 6).map(function (a) {
        return '<div class="timeline-item ' + esc(a.level) + '"><div class="text-xs text-muted">' + esc(a.time) + "</div><div>" + esc(bi(a.text)) + "</div></div>";
      }).join("") +
      "</div></div>";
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
      case "inbox": html = renderInboxView(); break;
      case "quotes": html = renderQuotesView(); break;
      case "calendar": html = renderCalendarView(); break;
      case "compare": html = renderCompareView(); break;
      case "kb": html = renderKbView(); break;
      case "analytics": html = renderAnalyticsView(); break;
      default: html = renderFunnelView(); break;
    }
    main.innerHTML = renderMobileUtilityBar() + html;
  }

  function renderBackdrop() {
    const bd = document.getElementById("drawer-backdrop");
    const modalRoot = document.getElementById("modal-root");
    const hasDrawer = mobileMenuOpen || mobileInspectorOpen;
    const hasModal = modalRoot && !modalRoot.classList.contains("hidden");
    if (hasDrawer) {
      bd.classList.remove("hidden");
    } else {
      bd.classList.add("hidden");
    }
    document.body.classList.toggle("drawer-open", hasDrawer || hasModal);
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

  /* ---------------------- 模态框（新增知识库演示条目） ---------------------- */
  function openAddKbModal() {
    const root = document.getElementById("modal-root");
    root.classList.remove("hidden");
    root.innerHTML =
      '<div class="modal-panel">' +
      '<div class="flex-between mb-12"><h3 class="card-title">' + esc(t("kbAddBtn")) + '</h3>' +
      '<button class="btn btn-sm drawer-close-btn" data-action="close-modal" aria-label="' + esc(t("close")) + '">✕ ' + esc(t("close")) + "</button></div>" +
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
    root.classList.add("hidden");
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
        renderAll();
      } else if (e.target.id === "modal-root") {
        closeModal();
      }
      return;
    }

    const action = target.getAttribute("data-action");
    // 防止表格行内按钮冒泡触发整行点击
    if (target.tagName === "BUTTON" && action !== "inspect-record") {
      e.stopPropagation();
    }

    if (action === "nav") {
      const route = target.getAttribute("data-route");
      mobileMenuOpen = false;
      navigate(route, { pkg: state.pkgFilter });
    } else if (action === "set-pkg") {
      state.pkgFilter = target.getAttribute("data-pkg") || "ALL";
      navigate(currentRoute, { pkg: state.pkgFilter });
    } else if (action === "set-lang") {
      state.lang = target.getAttribute("data-lang") === "en" ? "en" : "zh";
      renderAll();
    } else if (action === "reset-demo") {
      const keepLang = state.lang;
      state = Data.createInitialState();
      state.lang = keepLang;
      sourcingCsvBuffer = state.sampleCsv;
      quotePasteBuffer = state.sampleQuoteText;
      toast(t("resetDone"), "success");
      renderAll();
    } else if (action === "copy-deeplink") {
      copyCurrentDeepLink();
    } else if (action === "toggle-mobile-menu") {
      mobileMenuOpen = !mobileMenuOpen;
      mobileInspectorOpen = false;
      renderAll();
    } else if (action === "toggle-mobile-inspector") {
      mobileInspectorOpen = !mobileInspectorOpen;
      mobileMenuOpen = false;
      renderAll();
    } else if (action === "close-drawers") {
      mobileMenuOpen = false;
      mobileInspectorOpen = false;
      renderAll();
    } else if (action === "set-stage-filter") {
      state.stageFilter = target.getAttribute("data-stage") || "ALL";
      renderAll();
    } else if (action === "inspect-record") {
      const recId = target.getAttribute("data-record");
      if (recId) {
        state.selectedRecordId = recId;
        if (isMobileViewport()) mobileInspectorOpen = true;
        renderAll();
      }
    } else if (action === "open-queue-record") {
      const recId = target.getAttribute("data-record");
      const strat = target.getAttribute("data-strategy");
      if (recId) state.selectedRecordId = recId;
      if (strat) state.selectedDraftStrategy = strat;
      if (isMobileViewport()) mobileInspectorOpen = true;
      navigate("queue", { pkg: state.pkgFilter, record: recId, strategy: state.selectedDraftStrategy });
    } else if (action === "draft-gap") {
      const recId = target.getAttribute("data-record");
      state.selectedRecordId = recId;
      state.selectedDraftStrategy = "complete_info";
      if (isMobileViewport()) mobileInspectorOpen = true;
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
      navigate("kb", { pkg: "ALL", q: evId });
    } else if (action === "bump-rfq") {
      const pkgId = target.getAttribute("data-pkg");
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
    } else if (action === "set-inbox-filter") {
      inboxFilterType = target.getAttribute("data-type") || "ALL";
      renderMainWorkspace();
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
        msg.read = true;
        Engine.setDncStatus(state, msg.recordId, true, "收件箱依据供应商回复登记止联（DNC）");
        toast(state.lang === "en" ? "Supplier marked DNC; reminders cancelled." : "已标记止联（DNC），关联跟进提醒已自动取消。", "warn");
        renderAll();
      }
    } else if (action === "fill-sample-quote") {
      quotePasteBuffer = state.sampleQuoteText;
      renderMainWorkspace();
    } else if (action === "run-quote-extract") {
      const area = document.getElementById("quote-paste-input");
      quotePasteBuffer = area ? area.value : quotePasteBuffer;
      const q = Engine.extractQuoteFromText(state, quotePasteBuffer, state.pkgFilter === "ALL" ? "PKG-VIS" : state.pkgFilter, state.selectedRecordId);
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
        Engine.setDncStatus(state, recId, !rec.dnc);
        toast(rec.dnc ? (state.lang === "en" ? "DNC set." : "已设为止联（DNC）。") : (state.lang === "en" ? "DNC lifted (demo)." : "已解除止联（演示）。"), "warn");
        renderAll();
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
    }
  });

  document.addEventListener("input", function (e) {
    if (e.target.id === "inspector-draft-body") {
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
      } else if (mobileMenuOpen || mobileInspectorOpen) {
        mobileMenuOpen = false;
        mobileInspectorOpen = false;
        renderAll();
      }
    }
  });

  // 监听 Hash 变更与视口尺寸切换（实时响应桌面三栏 <-> 手机待办及移动端禁批）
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

/* ==========================================================================
   纯原生 SVG 图表渲染器（零外部依赖、零外部请求，双语自适应）
   ========================================================================== */
(function (global) {
  "use strict";

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ---------------------- 1. S0–S7 漏斗与送达未知独列 SVG ---------------------- */
  function renderFunnelSvg(state, metrics) {
    const I18N = global.VendorI18N;
    const stages = global.VendorEngine.STAGE_ORDER;
    const width = 680;
    const height = 240;
    const leftPad = 148;
    const rightColX = 505;
    const barMaxW = 315;
    const maxVal = Math.max(
      1,
      metrics.unknownDelivered.length,
      Math.max.apply(null, stages.map(function (s) { return metrics.stageCounts[s] || 0; }))
    );

    const colors = [
      "#94a3b8", "#64748b", "#3b82f6", "#2563eb",
      "#0284c7", "#0d9488", "#16a34a", "#15803d"
    ];

    let rowsSvg = "";
    stages.forEach(function (code, idx) {
      const y = 20 + idx * 26;
      const cnt = metrics.stageCounts[code] || 0;
      const w = Math.max(cnt > 0 ? 12 : 2, Math.round((cnt / maxVal) * barMaxW));
      const label = code + " " + I18N.t(state, "stages." + code + ".name");
      rowsSvg +=
        '<text x="10" y="' + (y + 13) + '" font-size="11.5" fill="#334155" font-weight="600">' + esc(label) + "</text>" +
        '<rect x="' + leftPad + '" y="' + y + '" width="' + barMaxW + '" height="17" rx="4" fill="#f1f5f9" />' +
        '<rect x="' + leftPad + '" y="' + y + '" width="' + w + '" height="17" rx="4" fill="' + colors[idx] + '" />' +
        '<text x="' + (leftPad + w + 7) + '" y="' + (y + 13) + '" font-size="11.5" fill="#0f172a" font-weight="700">' + cnt + "</text>";
    });

    // 右侧独立区块：送达未知独列 + 交集实质回复率
    const unkCnt = metrics.unknownDelivered.length;
    const confCnt = metrics.confirmedDelivered.length;
    const interCnt = metrics.confirmedAndSubstantive.length;
    const unkTitle = state.lang === "en" ? "Delivery Unknown" : "送达未知（独列）";
    const rateTitle = state.lang === "en" ? "Confirmed ∩ Substantive" : "确认送达∩实质回复";

    const sideSvg =
      '<rect x="' + rightColX + '" y="16" width="165" height="206" rx="10" fill="#faf5ff" stroke="#ddd6fe" stroke-dasharray="5 3" stroke-width="1.5" />' +
      '<text x="' + (rightColX + 12) + '" y="38" font-size="12" fill="#6d28d9" font-weight="800">' + esc(unkTitle) + "</text>" +
      '<text x="' + (rightColX + 12) + '" y="76" font-size="30" fill="#6d28d9" font-weight="800">' + unkCnt + "</text>" +
      '<text x="' + (rightColX + 12) + '" y="96" font-size="10.5" fill="#64748b">' +
      esc(state.lang === "en" ? "Excluded from confirmed base" : "不计入确认送达分母") + "</text>" +
      '<line x1="' + (rightColX + 12) + '" y1="114" x2="' + (rightColX + 153) + '" y2="114" stroke="#ddd6fe" />' +
      '<text x="' + (rightColX + 12) + '" y="136" font-size="11.5" fill="#1e3a8a" font-weight="700">' + esc(rateTitle) + "</text>" +
      '<text x="' + (rightColX + 12) + '" y="170" font-size="26" fill="#1d4ed8" font-weight="800">' + esc(I18N.fmtPct(metrics.substantiveRate)) + "</text>" +
      '<text x="' + (rightColX + 12) + '" y="192" font-size="11" fill="#475569">' +
      esc(interCnt + " / " + confCnt + (state.lang === "en" ? " confirmed" : " 确认送达")) + "</text>";

    return (
      '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Funnel chart">' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="8" fill="#ffffff" />' +
      rowsSvg +
      sideSvg +
      "</svg>"
    );
  }

  /* ---------------------- 2. 三组对照实验柱状图 SVG ---------------------- */
  function renderExperimentChartSvg(state, arms) {
    const I18N = global.VendorI18N;
    const width = 540;
    const height = 240;
    const baseY = 188;
    const chartH = 135;

    let gridSvg = "";
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      const y = baseY - Math.round(v * chartH);
      gridSvg +=
        '<line x1="46" y1="' + y + '" x2="520" y2="' + y + '" stroke="#e2e8f0" stroke-dasharray="' + (v === 0 ? "" : "3 3") + '" />' +
        '<text x="40" y="' + (y + 4) + '" font-size="10.5" fill="#64748b" text-anchor="end">' + Math.round(v * 100) + "%</text>";
    });

    let barsSvg = "";
    const slotW = 152;
    arms.forEach(function (arm, idx) {
      const cx = 122 + idx * slotW;
      const h1 = Math.max(3, Math.round(arm.substantiveRate * chartH));
      const h2 = Math.max(3, Math.round(arm.quoteRate * chartH));

      barsSvg +=
        // 确认送达交集实质回复率
        '<rect x="' + (cx - 38) + '" y="' + (baseY - h1) + '" width="32" height="' + h1 + '" rx="4" fill="#1d4ed8" />' +
        '<text x="' + (cx - 22) + '" y="' + (baseY - h1 - 5) + '" font-size="10.5" font-weight="700" fill="#1d4ed8" text-anchor="middle">' + esc(I18N.fmtPct(arm.substantiveRate)) + "</text>" +
        // 报价转化率
        '<rect x="' + (cx + 4) + '" y="' + (baseY - h2) + '" width="32" height="' + h2 + '" rx="4" fill="#0f766e" />' +
        '<text x="' + (cx + 20) + '" y="' + (baseY - h2 - 5) + '" font-size="10.5" font-weight="700" fill="#0f766e" text-anchor="middle">' + esc(I18N.fmtPct(arm.quoteRate)) + "</text>" +
        // 标签与样本交集分子分母
        '<text x="' + cx + '" y="' + (baseY + 18) + '" font-size="11.5" font-weight="700" fill="#0f172a" text-anchor="middle">' + esc(I18N.bi(state, arm.name)) + "</text>" +
        '<text x="' + cx + '" y="' + (baseY + 34) + '" font-size="10" fill="#64748b" text-anchor="middle">' +
        esc("n=" + arm.sampleCount + " · ∩=" + arm.intersectionSubstantive + "/" + arm.confirmedCount) + "</text>";
    });

    const leg1 = state.lang === "en" ? "Substantive Reply (Confirmed ∩)" : "实质回复率（确认送达交集）";
    const leg2 = state.lang === "en" ? "Quote Conversion / Confirmed" : "报价率（按确认送达）";

    return (
      '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="Experiment arms comparison">' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="8" fill="#ffffff" />' +
      '<rect x="48" y="12" width="11" height="11" rx="2" fill="#1d4ed8" />' +
      '<text x="64" y="21" font-size="11" fill="#334155" font-weight="600">' + esc(leg1) + "</text>" +
      '<rect x="270" y="12" width="11" height="11" rx="2" fill="#0f766e" />' +
      '<text x="286" y="21" font-size="11" fill="#334155" font-weight="600">' + esc(leg2) + "</text>" +
      gridSvg +
      barsSvg +
      "</svg>"
    );
  }

  /* ---------------------- 3. 三采购包 SGD 预算与报价区间图 SVG ---------------------- */
  function renderSgdCostChartSvg(state, sgdPackages) {
    const I18N = global.VendorI18N;
    const width = 540;
    const height = 240;
    const leftX = 112;
    const plotW = 390;

    let maxSgd = 500000;
    sgdPackages.forEach(function (p) {
      if (p.budgetSgd > maxSgd) maxSgd = p.budgetSgd;
      if (p.maxAll && p.maxAll > maxSgd) maxSgd = p.maxAll;
    });
    maxSgd = Math.ceil(maxSgd / 50000) * 50000;

    function scaleX(val) {
      return leftX + Math.round((val / maxSgd) * plotW);
    }

    let axisSvg = "";
    [0, 0.25, 0.5, 0.75, 1].forEach(function (f) {
      const val = Math.round(maxSgd * f);
      const x = scaleX(val);
      axisSvg +=
        '<line x1="' + x + '" y1="44" x2="' + x + '" y2="200" stroke="#e2e8f0" stroke-dasharray="3 3" />' +
        '<text x="' + x + '" y="218" font-size="10" fill="#64748b" text-anchor="middle">' + Math.round(val / 1000) + "k</text>";
    });

    let rowsSvg = "";
    sgdPackages.forEach(function (p, idx) {
      const y = 72 + idx * 50;
      const bx = scaleX(p.budgetSgd);

      rowsSvg +=
        '<text x="10" y="' + (y + 4) + '" font-size="11.5" font-weight="700" fill="#0f172a">' + esc(I18N.bi(state, p.name)) + "</text>" +
        '<text x="10" y="' + (y + 18) + '" font-size="10" fill="#64748b">' + esc(p.version + " · " + Math.round(p.budgetSgd / 1000) + "k") + "</text>";

      // 报价区间条（最低到最高）
      if (p.minAll != null && p.maxAll != null) {
        const x1 = scaleX(p.minAll);
        const x2 = Math.max(x1 + 8, scaleX(p.maxAll));
        rowsSvg +=
          '<rect x="' + x1 + '" y="' + (y - 7) + '" width="' + (x2 - x1) + '" height="14" rx="7" fill="#bfdbfe" stroke="#60a5fa" />';
      }

      // 预算基准竖标
      rowsSvg +=
        '<line x1="' + bx + '" y1="' + (y - 16) + '" x2="' + bx + '" y2="' + (y + 16) + '" stroke="#b45309" stroke-width="2.5" />';

      // 同版合格最低价菱形
      if (p.minQual != null) {
        const qx = scaleX(p.minQual);
        rowsSvg +=
          '<polygon points="' + qx + "," + (y - 9) + " " + (qx + 8) + "," + y + " " + qx + "," + (y + 9) + " " + (qx - 8) + "," + y + '" fill="#15803d" stroke="#ffffff" stroke-width="1.5" />' +
          '<text x="' + (qx + 12) + '" y="' + (y - 10) + '" font-size="10" font-weight="700" fill="#15803d">' + Math.round(p.minQual / 1000) + "k</text>";
      }
    });

    const legBudget = state.lang === "en" ? "Budget Baseline" : "演示预算线";
    const legRange = state.lang === "en" ? "Quote Range (All)" : "全部报价区间";
    const legQual = state.lang === "en" ? "Min Same-Rev MUST-Pass" : "同版MUST过最低价";

    return (
      '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="SGD cost envelope">' +
      '<rect x="0" y="0" width="' + width + '" height="' + height + '" rx="8" fill="#ffffff" />' +
      '<line x1="20" y1="18" x2="32" y2="18" stroke="#b45309" stroke-width="3" />' +
      '<text x="38" y="22" font-size="10.5" fill="#334155">' + esc(legBudget) + "</text>" +
      '<rect x="148" y="13" width="16" height="10" rx="5" fill="#bfdbfe" stroke="#60a5fa" />' +
      '<text x="170" y="22" font-size="10.5" fill="#334155">' + esc(legRange) + "</text>" +
      '<polygon points="295,12 301,18 295,24 289,18" fill="#15803d" />' +
      '<text x="308" y="22" font-size="10.5" fill="#334155">' + esc(legQual) + "</text>" +
      axisSvg +
      rowsSvg +
      "</svg>"
    );
  }

  global.VendorCharts = {
    renderFunnelSvg: renderFunnelSvg,
    renderExperimentChartSvg: renderExperimentChartSvg,
    renderSgdCostChartSvg: renderSgdCostChartSvg
  };
})(window);

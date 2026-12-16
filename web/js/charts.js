/**
 * 零外部依赖高清交互式 SVG 复利双曲线图
 * 对比：三层复投雪球总资产 vs 纯放余额宝躺平基准
 */

function formatCurrency(num) {
  return "¥" + Math.round(num).toLocaleString("zh-CN");
}

export function renderSnowballChart(svgEl, tooltipEl, points) {
  if (!svgEl || !points || points.length < 2) return;

  const width = 680;
  const height = 255;
  const pad = { top: 20, right: 22, bottom: 32, left: 62 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxVal = Math.max(...points.map((p) => p.snowballTotal), 1000);
  const minVal = Math.min(...points.map((p) => p.baselineTotal)) * 0.94;
  const span = Math.max(maxVal - minVal, 1000);

  const xOf = (idx) => pad.left + (idx / (points.length - 1)) * plotW;
  const yOf = (val) => pad.top + plotH - ((val - minVal) / span) * plotH;

  // 生成平滑路径（Catmull-Rom 转三次贝塞尔）
  const buildPath = (coords) => {
    if (coords.length < 2) return "";
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[Math.max(i - 1, 0)];
      const p1 = coords[i];
      const p2 = coords[i + 1];
      const p3 = coords[Math.min(i + 2, coords.length - 1)];
      const cp1x = p1.x + (p2.x - p0.x) / 6;
      const cp1y = p1.y + (p2.y - p0.y) / 6;
      const cp2x = p2.x - (p3.x - p1.x) / 6;
      const cp2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  };

  const snowCoords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.snowballTotal) }));
  const baseCoords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.baselineTotal) }));

  const snowLine = buildPath(snowCoords);
  const baseLine = buildPath(baseCoords);
  const snowArea = `${snowLine} L ${snowCoords[snowCoords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${snowCoords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`;

  // 水平网格线（4档）
  let gridHtml = "";
  const gridSteps = 4;
  for (let i = 0; i <= gridSteps; i++) {
    const ratio = i / gridSteps;
    const y = pad.top + plotH * (1 - ratio);
    const val = minVal + span * ratio;
    const label = val >= 10000 ? `${(val / 10000).toFixed(1)}万` : `${Math.round(val)}`;
    gridHtml += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}"
            stroke="var(--chart-grid)" stroke-width="1" stroke-dasharray="${i === 0 ? "" : "3 4"}" />
      <text x="${pad.left - 10}" y="${(y + 4).toFixed(1)}" text-anchor="end"
            fill="var(--chart-axis)" font-size="11" font-family="var(--font-num)">${label}</text>
    `;
  }

  // X轴年份标签
  let xLabelsHtml = "";
  const stepSkip = points.length > 10 ? 2 : 1;
  points.forEach((p, idx) => {
    if (idx === 0 || idx === points.length - 1 || idx % stepSkip === 0) {
      xLabelsHtml += `
        <text x="${xOf(idx).toFixed(1)}" y="${height - 8}" text-anchor="middle"
              fill="var(--chart-axis)" font-size="11" font-family="var(--font-num)">${p.year === 0 ? "起点" : `第${p.year}年`}</text>
      `;
    }
  });

  // 交互热区
  const colW = plotW / Math.max(points.length - 1, 1);
  let hitAreasHtml = "";
  points.forEach((p, idx) => {
    const cx = xOf(idx);
    hitAreasHtml += `
      <rect class="chart-hit" data-idx="${idx}" x="${Math.max(pad.left, cx - colW / 2).toFixed(1)}"
            y="${pad.top}" width="${colW.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:crosshair" />
    `;
  });

  const lastSnow = snowCoords[snowCoords.length - 1];
  const lastBase = baseCoords[baseCoords.length - 1];

  svgEl.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svgEl.innerHTML = `
    <defs>
      <linearGradient id="snowGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--chart-snowball)" stop-opacity="0.22"></stop>
        <stop offset="100%" stop-color="var(--chart-snowball)" stop-opacity="0.01"></stop>
      </linearGradient>
    </defs>
    ${gridHtml}
    ${xLabelsHtml}
    <path d="${snowArea}" fill="url(#snowGrad)" />
    <path d="${baseLine}" fill="none" stroke="var(--chart-baseline)" stroke-width="2" stroke-dasharray="5 4" />
    <path d="${snowLine}" fill="none" stroke="var(--chart-snowball)" stroke-width="2.8" stroke-linecap="round" />
    <line id="chartHoverGuide" x1="-10" y1="${pad.top}" x2="-10" y2="${pad.top + plotH}"
          stroke="var(--border-strong)" stroke-width="1" stroke-dasharray="3 3" opacity="0" />
    <circle id="chartDotSnow" cx="${lastSnow.x.toFixed(1)}" cy="${lastSnow.y.toFixed(1)}" r="4.5"
            fill="var(--chart-point-bg)" stroke="var(--chart-snowball)" stroke-width="2.5" />
    <circle id="chartDotBase" cx="${lastBase.x.toFixed(1)}" cy="${lastBase.y.toFixed(1)}" r="4"
            fill="var(--chart-point-bg)" stroke="var(--chart-baseline)" stroke-width="2" />
    ${hitAreasHtml}
  `;

  const guide = svgEl.querySelector("#chartHoverGuide");
  const dotSnow = svgEl.querySelector("#chartDotSnow");
  const dotBase = svgEl.querySelector("#chartDotBase");

  const showPoint = (idx) => {
    const p = points[idx];
    const sc = snowCoords[idx];
    const bc = baseCoords[idx];
    if (!p || !sc || !bc) return;

    guide.setAttribute("x1", sc.x.toFixed(1));
    guide.setAttribute("x2", sc.x.toFixed(1));
    guide.setAttribute("opacity", "1");
    dotSnow.setAttribute("cx", sc.x.toFixed(1));
    dotSnow.setAttribute("cy", sc.y.toFixed(1));
    dotBase.setAttribute("cx", bc.x.toFixed(1));
    dotBase.setAttribute("cy", bc.y.toFixed(1));

    const extra = p.snowballTotal - p.baselineTotal;
    tooltipEl.innerHTML = `
      <div style="font-weight:700;margin-bottom:6px;">${p.year === 0 ? "起步时刻" : `坚持复投第 ${p.year} 年末`}</div>
      <div style="display:flex;justify-content:space-between;gap:12px;">
        <span>雪球总资产</span><strong class="num" style="color:var(--accent-jade);">${formatCurrency(p.snowballTotal)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
        <span>其中利润复投池</span><strong class="num">${formatCurrency(p.profitPool)}</strong>
      </div>
      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:3px;">
        <span>余额宝躺平基准</span><span class="num">${formatCurrency(p.baselineTotal)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;gap:12px;margin-top:5px;padding-top:5px;border-top:1px solid var(--border-hairline);">
        <span>复投多赚</span><strong class="num" style="color:var(--accent-gold);">+${formatCurrency(extra)}</strong>
      </div>
    `;
    tooltipEl.classList.add("is-visible");
  };

  svgEl.querySelectorAll(".chart-hit").forEach((rect) => {
    rect.addEventListener("mouseenter", () => showPoint(Number(rect.dataset.idx)));
    rect.addEventListener("click", () => showPoint(Number(rect.dataset.idx)));
  });

  svgEl.addEventListener("mouseleave", () => {
    guide.setAttribute("opacity", "0");
    dotSnow.setAttribute("cx", lastSnow.x.toFixed(1));
    dotSnow.setAttribute("cy", lastSnow.y.toFixed(1));
    dotBase.setAttribute("cx", lastBase.x.toFixed(1));
    dotBase.setAttribute("cy", lastBase.y.toFixed(1));
    tooltipEl.classList.remove("is-visible");
  });
}

import { initSnowballSimulator, initPromoWorthinessCalculator } from "./calculator.js";
import { initLedger, loadBankStatuses, saveBankStatus, resetBankStatuses } from "./ledger.js";

let appData = null;
let currentCategory = "全部";
let currentBaseCapital = 10000;
let heroBaseCapital = 10000;

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("is-visible");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.remove("is-visible"), 2400);
}

/* ==================== 主题切换（亮色私人晨报 / 暗夜黑金） ==================== */
function initTheme() {
  const saved = localStorage.getItem("wealth_radar_theme");
  const apply = (theme) => {
    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "dark");
      document.getElementById("iconSun")?.setAttribute("hidden", "");
      document.getElementById("iconMoon")?.removeAttribute("hidden");
    } else {
      document.documentElement.removeAttribute("data-theme");
      document.getElementById("iconMoon")?.setAttribute("hidden", "");
      document.getElementById("iconSun")?.removeAttribute("hidden");
    }
  };
  apply(saved || "light");

  document.getElementById("btnToggleTheme")?.addEventListener("click", () => {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const next = isDark ? "light" : "dark";
    localStorage.setItem("wealth_radar_theme", next);
    apply(next);
    showToast(next === "dark" ? "已切换至暗夜私人银行黑金模式" : "已切换至温润私人晨报亮色模式");
  });
}

/* ==================== 弹窗通用管理 ==================== */
function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("is-open");
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("is-open");
}

function initModals() {
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll(".modal-backdrop").forEach((bg) => {
    bg.addEventListener("click", (e) => {
      if (e.target === bg) bg.classList.remove("is-open");
    });
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      document.querySelectorAll(".modal-backdrop.is-open").forEach((m) => m.classList.remove("is-open"));
    }
  });
  document.getElementById("btnPreviewEmail")?.addEventListener("click", () => openModal("emailModal"));
}

/* ==================== Hero 与实时收益对比标尺 ==================== */
function renderHero(data) {
  const meta = data.meta || {};
  const funds = data.funds || [];
  const repos = data.reverse_repos || {};

  document.getElementById("metaDate").textContent = `${meta.updated_date || ""} ${meta.weekday_cn || ""}`.trim();
  document.getElementById("metaUpdated").textContent = `更新于 ${(meta.updated_at || "").slice(11, 16) || "08:00"}`;
  document.getElementById("metaAiMode").textContent =
    meta.ai_mode === "live_gemini" ? "Gemini AI 每日联网提炼已开启" : "实时行情已联网 · 可配 Gemini Key 升级 AI 巡检";

  document.getElementById("heroHeadline").textContent = meta.morning_headline || "";
  document.getElementById("heroSummary").textContent = meta.morning_summary || "";

  const jdy = funds.find((f) => f.code === "003711");
  const r001 = (repos.items || []).find((x) => x.code === "131810");

  if (jdy && jdy.seven_day_rate != null) {
    document.getElementById("kpiJdFund").textContent = `${jdy.seven_day_rate.toFixed(2)}%`;
    document.getElementById("kpiJdFundSub").textContent = `万份收益 ¥${(jdy.wanfen_profit || 0).toFixed(4)} (${jdy.nav_date || "最新"})`;
  }
  if (r001) {
    document.getElementById("kpiRepo").textContent = `${r001.rate.toFixed(2)}%`;
    document.getElementById("kpiRepoSub").textContent = `1000元起 今日 ${r001.occupy_days} 天计息`;
  }

  renderHeroComparator();
}

function renderHeroComparator() {
  if (!appData) return;
  const funds = appData.funds || [];
  const yeb = funds.find((f) => f.code === "000198");
  const jdy = funds.find((f) => f.code === "003711");
  const yebRate = yeb?.seven_day_rate || 0.74;
  const jdyRate = jdy?.seven_day_rate || 1.31;
  const bankMonthlyPer10k = 28.0; // R1/R2 现金管理利息 + 立减金折算
  const brokerRate = 6.8;

  const base = heroBaseCapital;
  const rows = [
    {
      name: "支付宝余额宝",
      note: `实时 ${yebRate.toFixed(2)}%`,
      earn: base * (yebRate / 100) * (30 / 365),
      cls: "yield-bar-fill-muted",
    },
    {
      name: "宏利京元宝A",
      note: `你持仓 ${jdyRate.toFixed(2)}%`,
      earn: base * (jdyRate / 100) * (30 / 365),
      cls: "yield-bar-fill-muted",
    },
    {
      name: "8行月度资产提升",
      note: "理财利息 + 立减金",
      earn: (base / 10000) * bankMonthlyPer10k,
      cls: "yield-bar-fill-gold",
    },
    {
      name: "国内券商新客理财",
      note: `参考 ${brokerRate.toFixed(1)}% (你3户全空)`,
      earn: base * (brokerRate / 100) * (30 / 365),
      cls: "",
    },
  ];

  const maxEarn = Math.max(...rows.map((r) => r.earn), 1);
  const barsEl = document.getElementById("heroYieldBars");
  barsEl.innerHTML = rows
    .map((r) => {
      const ratio = Math.max(0.06, Math.min(1, r.earn / maxEarn));
      return `
        <div class="yield-row">
          <div class="yield-row-top">
            <span class="yield-row-name">${esc(r.name)}<span class="yield-row-note">${esc(r.note)}</span></span>
            <span class="yield-row-amt">¥${r.earn.toFixed(2)} / 30天</span>
          </div>
          <div class="yield-bar-track">
            <div class="yield-bar-fill ${r.cls}" style="transform:scaleX(${ratio.toFixed(3)})"></div>
          </div>
        </div>
      `;
    })
    .join("");

  const diff = rows[3].earn - rows[0].earn;
  document.getElementById("heroDiffVal").textContent = `+¥${diff.toFixed(2)}`;
}

/* ==================== 今日优先提醒 ==================== */
function renderTodayActions(actions) {
  const el = document.getElementById("todayActionsGrid");
  if (!el) return;
  el.innerHTML = (actions || [])
    .map((a) => {
      const cls = a.priority === "urgent" ? "is-urgent" : a.priority === "high" ? "is-high" : "";
      const tagCls = a.priority === "urgent" ? "tag-alert" : a.priority === "high" ? "tag-gold" : "";
      return `
        <article class="action-item ${cls}">
          <span class="tag ${tagCls}">${esc(a.badge)}</span>
          <h3 class="action-title">${esc(a.title)}</h3>
          <p class="action-detail">${esc(a.detail)}</p>
        </article>
      `;
    })
    .join("");
}

/* ==================== 今日机会雷达（联动 10,000 基数滑块） ==================== */
function calcScaledProfit(opp, capital) {
  const maxCap = Number(opp.max_amount) || 50000;
  const effectiveCap = Math.min(capital, maxCap);
  const baseProfit10k = Number(opp.profit_per_10k) || 0;
  // 若有京东这类 2000 元封顶实测红包，特殊提示封顶额度
  if (opp.id === "jd-xjk-01") {
    return { amount: 20.13, cappedNote: "该档活动限额 2,000 元封顶" };
  }
  const scaled = (effectiveCap / 10000) * baseProfit10k;
  const cappedNote = capital > maxCap ? `该活动单人上限 ¥${maxCap.toLocaleString("zh-CN")}` : "";
  return { amount: scaled, cappedNote };
}

function renderOpportunities() {
  if (!appData) return;
  const grid = document.getElementById("opportunitiesGrid");
  const all = appData.opportunities || [];
  const filtered = currentCategory === "全部" ? all : all.filter((o) => o.category === currentCategory);

  if (!filtered.length) {
    grid.innerHTML = `<p class="action-detail">当前分类暂无机会，可切换「全部机会」查看。</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((o) => {
      const { amount, cappedNote } = calcScaledProfit(o, currentBaseCapital);
      const stepsHtml = (o.steps || []).map((s) => `<li><span>${esc(s)}</span></li>`).join("");
      const needReg = o.need_register ? "需先报名或开户" : "直接下单即可";
      return `
        <article class="opp-card">
          <div class="opp-top">
            <div style="min-width:0;">
              <div class="opp-tags">
                <span class="tag">${esc(o.category)}</span>
                <span class="tag tag-gold">${esc(o.risk_level)}</span>
                ${o.urgency ? `<span class="tag tag-neutral">${esc(o.urgency)}</span>` : ""}
              </div>
              <div class="opp-inst">${esc(o.institution)}</div>
              <h3 class="opp-title">${esc(o.title)}</h3>
            </div>
            <div class="opp-payout">
              <div class="opp-payout-label">按 ¥${currentBaseCapital.toLocaleString("zh-CN")} 预计赚</div>
              <div class="opp-payout-val">¥${amount.toFixed(2)}</div>
              <div class="opp-payout-rate">折合年化 ${Number(o.annual_rate_pct || 0).toFixed(1)}%</div>
              ${cappedNote ? `<div class="sub-caption" style="margin-top:2px;">${esc(cappedNote)}</div>` : ""}
            </div>
          </div>

          <p class="opp-summary">${esc(o.summary)}</p>

          <div class="opp-facts">
            <div>
              <div class="fact-label">锁定周期</div>
              <div class="fact-val num">${esc(o.lock_days)} 天</div>
            </div>
            <div>
              <div class="fact-label">奖励形式</div>
              <div class="fact-val">${esc(o.reward_type)}</div>
            </div>
            <div>
              <div class="fact-label">参与门槛</div>
              <div class="fact-val">${esc(needReg)}</div>
            </div>
          </div>

          <div class="opp-steps-wrap">
            <div class="input-label">三步照做指引</div>
            <ol class="opp-steps-list">${stepsHtml}</ol>
          </div>

          <div class="opp-pitfall">
            <strong>核心避坑：</strong>${esc(o.pitfall)}
          </div>

          <div class="opp-footer">
            <span>来源：${esc(o.source_label)}</span>
            <button type="button" class="btn btn-ghost btn-sm" data-quick-calc="${esc(o.id)}">带入秒算器</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-quick-calc]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = all.find((x) => x.id === btn.dataset.quickCalc);
      if (!target) return;
      const amt = target.id === "jd-xjk-01" ? 2000 : Math.min(currentBaseCapital, target.max_amount || 30000);
      const { amount } = calcScaledProfit(target, amt);
      document.getElementById("calcAmount").value = amt;
      document.getElementById("calcDays").value = target.lock_days || 30;
      document.getElementById("calcReward").value = amount.toFixed(2);
      document.getElementById("calcBaseYield").value = target.category === "券商新客" ? 0 : 1.2;
      document.getElementById("calcAmount").dispatchEvent(new Event("input"));
      document.getElementById("compounding").scrollIntoView({ behavior: "smooth" });
      showToast(`已将「${target.institution}」带入秒算器`);
    });
  });
}

/* ==================== 8 家银行月度轮动打卡板 ==================== */
function renderBanks() {
  if (!appData) return;
  const grid = document.getElementById("banksGrid");
  const banks = appData.user_banks || [];
  const statuses = loadBankStatuses();

  const checkedCount = banks.filter((b) => statuses[b.id] && statuses[b.id] !== "todo").length;
  document.getElementById("banksProgressTag").textContent = `本月已巡检 ${checkedCount} / ${banks.length} 家`;

  grid.innerHTML = banks
    .map((b) => {
      const st = statuses[b.id] || "todo";
      const cardCls = st === "done" ? "status-done" : st === "enrolled" ? "status-enrolled" : "";
      const kwHtml = (b.search_keywords || [])
        .map(
          (kw) =>
            `<button type="button" class="copy-chip" data-copy-kw="${esc(kw)}" title="点击复制去手机银行搜索">${esc(kw)}</button>`
        )
        .join("");

      return `
        <article class="bank-card ${cardCls}">
          <div class="bank-top">
            <div>
              <h3 class="bank-name">${esc(b.name)}</h3>
              <span class="sub-caption">${esc(b.tag)}</span>
            </div>
            <div style="text-align:right;">
              <div class="bank-est">¥${b.est_per_10k_min}–${b.est_per_10k_max}</div>
              <span class="sub-caption">每1万月参考</span>
            </div>
          </div>

          <div class="bank-meta">${esc(b.cycle_hint)}</div>

          <div>
            <div class="sub-caption" style="margin-bottom:5px;">点击复制 App 搜索词：</div>
            <div class="keyword-row">${kwHtml}</div>
          </div>

          <div class="bank-actions">
            <select class="status-select" data-bank-status="${esc(b.id)}" aria-label="${esc(b.name)}本月打卡状态">
              <option value="todo" ${st === "todo" ? "selected" : ""}>未巡检</option>
              <option value="enrolled" ${st === "enrolled" ? "selected" : ""}>已报名待达标</option>
              <option value="done" ${st === "done" ? "selected" : ""}>本月已领奖</option>
            </select>
            <button type="button" class="btn btn-ghost btn-sm" data-bank-detail="${esc(b.id)}">步骤</button>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-copy-kw]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const kw = btn.dataset.copyKw;
      try {
        await navigator.clipboard.writeText(kw);
        showToast(`已复制「${kw}」，直接打开手机银行顶部搜索`);
      } catch {
        showToast(`搜索关键词：${kw}`);
      }
    });
  });

  grid.querySelectorAll("[data-bank-status]").forEach((sel) => {
    sel.addEventListener("change", () => {
      saveBankStatus(sel.dataset.bankStatus, sel.value);
      renderBanks();
      showToast("已更新本月银行打卡状态");
    });
  });

  grid.querySelectorAll("[data-bank-detail]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bank = banks.find((x) => x.id === btn.dataset.bankDetail);
      if (!bank) return;
      document.getElementById("bankModalTitle").textContent = `${bank.name} · 资产提升实操卡`;
      document.getElementById("bankModalBody").innerHTML = `
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <span class="tag">${esc(bank.app_name)}</span>
            <span class="tag tag-gold">常见门槛 ¥${Number(bank.min_threshold).toLocaleString("zh-CN")} 起</span>
            <span class="tag tag-neutral">每1万月参考 ¥${bank.est_per_10k_min}–${bank.est_per_10k_max}</span>
          </div>
          <div>
            <div class="input-label">奖励形式</div>
            <p class="opp-summary" style="margin-top:4px;">${esc(bank.reward_form)}</p>
          </div>
          <div>
            <div class="input-label">哪些低风险资产计入达标？</div>
            <p class="opp-summary" style="margin-top:4px;">${esc(bank.asset_scope)}</p>
          </div>
          <div>
            <div class="input-label">三步照做流程</div>
            <ol class="opp-steps-list" style="margin-top:8px;">
              ${(bank.steps || []).map((s) => `<li><span>${esc(s)}</span></li>`).join("")}
            </ol>
          </div>
          <div class="opp-pitfall">
            <strong>避坑提醒：</strong>${esc(bank.pitfall)}
          </div>
        </div>
      `;
      openModal("bankDetailModal");
    });
  });
}

/* ==================== 三层复投指南 ==================== */
function renderCompounding(comp) {
  if (!comp) return;
  document.getElementById("compoundingCoreAnswer").textContent = comp.core_answer || "";
  const grid = document.getElementById("tiersGrid");
  grid.innerHTML = (comp.tiers || [])
    .map((t, idx) => {
      const badgeCls = idx === 0 ? "tag-gold" : idx === 1 ? "" : "tag-neutral";
      const allocLabel = t.allocation_30k > 0 ? `3万建议配 ¥${t.allocation_30k.toLocaleString("zh-CN")}` : "仅投入纯利润";
      return `
        <article class="tier-col">
          <div class="tier-head">
            <h3 class="tier-title">${esc(t.tier)}</h3>
            <span class="tag ${badgeCls}">${esc(allocLabel)}</span>
          </div>
          <p class="tier-role">${esc(t.role)}</p>
          <div class="tier-rate">${esc(t.target_annual_hint)}</div>
          <ul class="tier-list">
            ${(t.what_to_reinvest || []).map((item) => `<li>${esc(item)}</li>`).join("")}
          </ul>
          <div class="tier-rule"><strong>执行铁律：</strong>${esc(t.rule)}</div>
        </article>
      `;
    })
    .join("");
}

/* ==================== 实时底仓行情 ==================== */
function renderMarket(data) {
  const repos = data.reverse_repos || {};
  const funds = data.funds || [];
  const cbonds = data.convertible_bonds || [];

  document.getElementById("marketSourceTag").textContent = `数据源：${repos.source || "公开行情"}`;

  const banner = document.getElementById("repoSignalBanner");
  banner.className = `signal-banner ${repos.signal_level === "high" ? "is-high" : ""}`;
  banner.innerHTML = `<strong>${esc(repos.signal_title)}</strong><div style="margin-top:4px;">${esc(repos.signal_desc)}</div>`;

  document.getElementById("repoTableBody").innerHTML = (repos.items || [])
    .map(
      (r) => `
      <tr>
        <td>
          <strong>${esc(r.name)}</strong>
          <span class="sub-caption">${esc(r.code)} ${esc(r.market)}</span>
        </td>
        <td class="rate-emph">${r.rate > 0 ? r.rate.toFixed(3) + "%" : "-"}</td>
        <td class="num">${r.occupy_days} 天</td>
        <td class="align-right num"><strong>¥${Number(r.net_per_10k || 0).toFixed(2)}</strong></td>
      </tr>
    `
    )
    .join("");

  document.getElementById("fundsTableBody").innerHTML = funds
    .map((f) => {
      const rateText =
        f.kind === "money" && f.seven_day_rate != null
          ? `${f.seven_day_rate.toFixed(2)}%`
          : f.return_1y != null
          ? `${f.return_1y.toFixed(2)}%`
          : "-";
      const rateNote = f.kind === "money" ? "7日年化" : "近1年真实";
      return `
        <tr>
          <td>
            <strong>${esc(f.name)}</strong>
            <span class="sub-caption">${esc(f.code)} ${esc(f.channel)}</span>
          </td>
          <td><span class="tag tag-neutral">${esc(f.risk)}</span></td>
          <td>
            <span class="rate-emph">${rateText}</span>
            <span class="sub-caption">${rateNote}</span>
          </td>
          <td class="align-right num"><strong>¥${Number(f.est_year_per_10k || 0).toFixed(1)}</strong></td>
        </tr>
      `;
    })
    .join("");

  document.getElementById("cbondTableBody").innerHTML = cbonds.length
    ? cbonds
        .map(
          (c) => `
        <tr>
          <td class="num">${esc(c.code)}</td>
          <td><strong>${esc(c.name)}</strong></td>
          <td class="num">${esc(c.subscribe_date)}</td>
          <td class="num">${esc(c.listing_date)}</td>
          <td><span class="tag tag-neutral">${esc(c.rating)}</span></td>
          <td class="align-right num">${c.scale_yi != null ? c.scale_yi.toFixed(2) : "-"}</td>
        </tr>
      `
        )
        .join("")
    : `<tr><td colspan="6" class="action-detail">暂无最新可转债发行数据</td></tr>`;
}

/* ==================== 跨平台精选与 B站实操视频 ==================== */
function renderDigestAndVideos(data) {
  const digestEl = document.getElementById("digestGrid");
  digestEl.innerHTML = (data.cross_platform_digest || [])
    .map(
      (d) => `
      <article class="digest-card">
        <span class="tag tag-gold">${esc(d.platform)}</span>
        <h3 class="digest-title">${esc(d.title)}</h3>
        <p class="digest-body">${esc(d.takeaway)}</p>
        <div class="digest-action">${esc(d.action_hint)}</div>
      </article>
    `
    )
    .join("");

  const vidEl = document.getElementById("tutorialsGrid");
  const tutorials = data.bilibili_tutorials || [];
  vidEl.innerHTML = tutorials
    .map(
      (v) => `
      <article class="video-card">
        <div class="video-head">
          <div style="min-width:0;">
            <span class="tag">${esc(v.duration)}</span>
            <h3 class="video-title" style="margin-top:8px;">${esc(v.title)}</h3>
            <span class="sub-caption" style="margin-top:4px;">${esc(v.creator_hint)}</span>
          </div>
          <div class="video-play-badge" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z"></path>
            </svg>
          </div>
        </div>
        <ul class="video-points">
          ${(v.key_points || []).map((pt) => `<li>${esc(pt)}</li>`).join("")}
        </ul>
        <div class="video-footer">
          <span class="sub-caption">国内 B站直连，无需翻墙</span>
          <div style="display:flex;gap:8px;">
            ${
              v.bvid
                ? `<button type="button" class="btn btn-primary btn-sm" data-play-bvid="${esc(v.bvid)}" data-play-title="${esc(v.title)}">页内播放</button>`
                : ""
            }
            <a class="btn btn-secondary btn-sm" href="${esc(v.search_url)}" target="_blank" rel="noopener noreferrer">打开 B站看实操视频</a>
          </div>
        </div>
      </article>
    `
    )
    .join("");

  vidEl.querySelectorAll("[data-play-bvid]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const bvid = btn.dataset.playBvid;
      document.getElementById("videoModalTitle").textContent = btn.dataset.playTitle || "B站实操教程";
      document.getElementById("videoModalBody").innerHTML = `
        <iframe
          src="https://player.bilibili.com/player.html?bvid=${encodeURIComponent(bvid)}&high_quality=1&autoplay=0"
          style="width:100%;height:420px;border:0;border-radius:8px;"
          allowfullscreen="true"
          title="B站视频播放器"
        ></iframe>
      `;
      openModal("videoModal");
    });
  });
}

/* ==================== 根据个人台账联动 Hero 解冻倒计时 ==================== */
function updateHeroUnlockKpi(ledgerItems) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const locked = (ledgerItems || [])
    .filter((x) => x.status === "locked" && x.unlock_date)
    .map((x) => {
      const [y, m, d] = x.unlock_date.split("-").map(Number);
      const diff = Math.round((new Date(y, m - 1, d) - today) / 86400000);
      return { ...x, diff };
    })
    .sort((a, b) => a.diff - b.diff);

  const valEl = document.getElementById("kpiUnlock");
  const subEl = document.getElementById("kpiUnlockSub");
  if (!locked.length) {
    valEl.textContent = "无锁定";
    subEl.textContent = "资金均可随时调配";
    return;
  }
  const nearest = locked[0];
  valEl.textContent = nearest.diff <= 0 ? "今日解冻" : `${nearest.diff} 天`;
  subEl.textContent = `${nearest.platform.slice(0, 10)} ¥${Number(nearest.amount).toLocaleString("zh-CN")}`;
}

/* ==================== 全局事件绑定与数据加载 ==================== */
function initControls() {
  // Hero 1万/3万切换
  document.querySelectorAll("[data-hero-base]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-hero-base]").forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      heroBaseCapital = Number(btn.dataset.heroBase) || 10000;
      renderHeroComparator();
    });
  });

  // 机会雷达分类筛选
  document.querySelectorAll("#oppFilterGroup .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll("#oppFilterGroup .filter-pill").forEach((p) => p.classList.remove("is-active"));
      pill.classList.add("is-active");
      currentCategory = pill.dataset.cat;
      renderOpportunities();
    });
  });

  // 全局测算本金滑块（默认 10,000）
  const slider = document.getElementById("globalCapitalSlider");
  const readout = document.getElementById("globalCapitalReadout");
  const updateBase = (val) => {
    currentBaseCapital = Number(val) || 10000;
    slider.value = currentBaseCapital;
    readout.textContent = "¥" + currentBaseCapital.toLocaleString("zh-CN");
    renderOpportunities();
  };
  slider?.addEventListener("input", () => updateBase(slider.value));
  document.querySelectorAll("[data-quick-base]").forEach((btn) => {
    btn.addEventListener("click", () => updateBase(btn.dataset.quickBase));
  });

  // 重置本月银行打卡
  document.getElementById("btnResetBanks")?.addEventListener("click", () => {
    resetBankStatuses();
    renderBanks();
    showToast("已重置本月 8 家银行打卡状态");
  });
}

async function boot() {
  initTheme();
  initModals();
  initControls();
  initSnowballSimulator();
  initPromoWorthinessCalculator();

  try {
    const resp = await fetch("./data/daily.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    appData = await resp.json();

    renderHero(appData);
    renderTodayActions(appData.today_actions);
    renderOpportunities();
    renderBanks();
    renderCompounding(appData.compounding);
    renderMarket(appData);
    renderDigestAndVideos(appData);
    initLedger(appData.default_ledger_seed, updateHeroUnlockKpi, showToast);
  } catch (err) {
    console.error("Failed to load daily.json:", err);
    document.getElementById("heroSummary").textContent =
      "提示：请通过「启动本地预览.bat」或线上网址打开，不要直接双击 HTML 文件（浏览器会拦截本地 JSON 读取）。";
  }
}

boot();

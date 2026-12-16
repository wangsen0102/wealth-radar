/**
 * 个人 30,000 元在途资金台账 & 8 家银行月度打卡（纯本地 localStorage，隐私绝不上传公网）
 */

const LEDGER_KEY = "wealth_radar_ledger_v1";

function getBankMonthKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  return `wealth_radar_banks_${y}_${m}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const target = new Date(parts[0], parts[1] - 1, parts[2]);
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function loadBankStatuses() {
  try {
    return JSON.parse(localStorage.getItem(getBankMonthKey()) || "{}");
  } catch {
    return {};
  }
}

export function saveBankStatus(bankId, status) {
  const map = loadBankStatuses();
  map[bankId] = status;
  localStorage.setItem(getBankMonthKey(), JSON.stringify(map));
  return map;
}

export function resetBankStatuses() {
  localStorage.removeItem(getBankMonthKey());
}

export function initLedger(seedItems, onUpdate, showToast) {
  const listEl = document.getElementById("ledgerList");
  const formEl = document.getElementById("ledgerForm");
  if (!listEl || !formEl) return;

  const loadItems = () => {
    try {
      const raw = localStorage.getItem(LEDGER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    const initial = Array.isArray(seedItems) ? seedItems : [];
    localStorage.setItem(LEDGER_KEY, JSON.stringify(initial));
    return initial;
  };

  let items = loadItems();

  const persist = () => {
    localStorage.setItem(LEDGER_KEY, JSON.stringify(items));
    render();
    if (typeof onUpdate === "function") onUpdate(items);
  };

  const render = () => {
    const totalCap = items
      .filter((x) => x.status !== "done")
      .reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
    const lockedCap = items
      .filter((x) => x.status === "locked")
      .reduce((acc, x) => acc + (Number(x.amount) || 0), 0);
    const totalReward = items.reduce((acc, x) => acc + (Number(x.expected_reward) || 0), 0);

    document.getElementById("ledgerTotalCap").textContent = "¥" + Math.round(totalCap).toLocaleString("zh-CN");
    document.getElementById("ledgerLockedCap").textContent = "¥" + Math.round(lockedCap).toLocaleString("zh-CN");
    document.getElementById("ledgerTotalReward").textContent = "¥" + totalReward.toFixed(2);

    if (items.length === 0) {
      listEl.innerHTML = `<p class="action-detail">目前台账为空，可在右侧添加你的资金转入记录。</p>`;
      return;
    }

    listEl.innerHTML = items
      .map((item) => {
        const dLeft = daysUntil(item.unlock_date);
        let statusBadge = `<span class="tag tag-neutral">待配置</span>`;
        if (item.status === "done") {
          statusBadge = `<span class="tag">已到期完成</span>`;
        } else if (item.status === "locked") {
          if (dLeft !== null && dLeft <= 0) {
            statusBadge = `<span class="tag tag-alert">今日可解冻提现</span>`;
          } else if (dLeft !== null) {
            statusBadge = `<span class="tag tag-gold">锁定期 · 剩 ${dLeft} 天</span>`;
          } else {
            statusBadge = `<span class="tag tag-gold">锁定中</span>`;
          }
        }

        const unlockInfo = item.unlock_date ? `<span>解冻日：${escapeHtml(item.unlock_date)}</span>` : "";
        const rewardInfo =
          Number(item.expected_reward) > 0
            ? `<span style="color:var(--accent-jade);font-weight:600;">预计收益 ¥${Number(item.expected_reward).toFixed(2)}</span>`
            : "";

        return `
          <div class="ledger-item">
            <div style="min-width:0;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                ${statusBadge}
                <span class="tag tag-neutral">${escapeHtml(item.category || "资金")}</span>
              </div>
              <div class="ledger-item-title" style="margin-top:6px;">${escapeHtml(item.platform)}</div>
              <div class="ledger-item-meta">
                ${unlockInfo}
                ${rewardInfo}
              </div>
              ${item.note ? `<div class="ledger-item-note">${escapeHtml(item.note)}</div>` : ""}
            </div>
            <div class="ledger-item-right">
              <div class="ledger-amount">¥${Number(item.amount || 0).toLocaleString("zh-CN")}</div>
              <div style="display:flex;gap:6px;">
                ${
                  item.status !== "done"
                    ? `<button type="button" class="btn btn-secondary btn-sm" data-ledger-done="${escapeHtml(item.id)}">标记已解冻</button>`
                    : ""
                }
                <button type="button" class="btn btn-ghost btn-sm" data-ledger-del="${escapeHtml(item.id)}">删除</button>
              </div>
            </div>
          </div>
        `;
      })
      .join("");

    listEl.querySelectorAll("[data-ledger-done]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.ledgerDone;
        items = items.map((x) => (x.id === id ? { ...x, status: "done" } : x));
        persist();
        showToast("已标记为到期完成，记得把赚到的利润转入复投池");
      });
    });

    listEl.querySelectorAll("[data-ledger-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.ledgerDel;
        items = items.filter((x) => x.id !== id);
        persist();
        showToast("已从本地台账移除");
      });
    });
  };

  formEl.addEventListener("submit", (e) => {
    e.preventDefault();
    const platform = document.getElementById("lfPlatform").value.trim();
    const category = document.getElementById("lfCategory").value;
    const amount = Number(document.getElementById("lfAmount").value);
    const unlockDate = document.getElementById("lfUnlockDate").value;
    const reward = Number(document.getElementById("lfReward").value) || 0;
    const note = document.getElementById("lfNote").value.trim();

    if (!platform || !amount) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    items.unshift({
      id: "u-" + Date.now(),
      platform,
      category,
      amount,
      start_date: todayStr,
      unlock_date: unlockDate,
      expected_reward: reward,
      status: unlockDate ? "locked" : "idle",
      note,
    });
    formEl.reset();
    persist();
    showToast("已记录到本地资金台账");
  });

  // 导出 JSON 备份
  document.getElementById("btnExportLedger")?.addEventListener("click", () => {
    const payload = {
      exported_at: new Date().toISOString(),
      ledger: items,
      bank_statuses: loadBankStatuses(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `拾金晨报_个人台账备份_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("已导出本地备份文件");
  });

  // 导入 JSON 备份
  document.getElementById("inputImportLedger")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (Array.isArray(parsed.ledger)) {
          items = parsed.ledger;
          if (parsed.bank_statuses && typeof parsed.bank_statuses === "object") {
            localStorage.setItem(getBankMonthKey(), JSON.stringify(parsed.bank_statuses));
          }
          persist();
          showToast("备份已成功恢复");
        } else {
          showToast("备份文件格式不正确");
        }
      } catch {
        showToast("无法读取该 JSON 文件");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });

  // 恢复默认示例
  document.getElementById("btnResetLedger")?.addEventListener("click", () => {
    items = Array.isArray(seedItems) ? [...seedItems] : [];
    persist();
    showToast("已恢复初始台账示例");
  });

  render();
  if (typeof onUpdate === "function") onUpdate(items);
}

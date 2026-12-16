import { renderSnowballChart } from "./charts.js";

function fmtYuan(n, digits = 0) {
  return "¥" + Number(n).toLocaleString("zh-CN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * 1. 初始化三层复投雪球沙盘
 * 逻辑：
 * - 安全本金池（初始本金 + 每月额外工资定存）只赚稳健底仓利息（R1/R2）
 * - 每月产生的底仓利息 + 每月薅羊毛与立减金补贴，全部自动划入「利润复投池」
 * - 利润复投池以长期复投参考年化按月复利滚动（本金一分不进高波动区）
 * - 基准对照线：同等本金 + 额外定存纯放余额宝（参考 0.8% 年化）
 */
export function initSnowballSimulator() {
  const elPrincipal = document.getElementById("simPrincipal");
  const elWool = document.getElementById("simMonthlyWool");
  const elBaseRate = document.getElementById("simBaseRate");
  const elProfitRate = document.getElementById("simProfitRate");
  const elMonthlySave = document.getElementById("simMonthlySave");
  const elYears = document.getElementById("simYears");

  if (!elPrincipal) return;

  const svgEl = document.getElementById("snowballSvg");
  const tooltipEl = document.getElementById("snowballTooltip");

  const recalculate = () => {
    const principal0 = Number(elPrincipal.value);
    const monthlyWool = Number(elWool.value);
    const baseRate = Number(elBaseRate.value) / 100;
    const profitRate = Number(elProfitRate.value) / 100;
    const monthlySave = Number(elMonthlySave.value);
    const years = Number(elYears.value);
    const yebRate = 0.008; // 当前余额宝基准 0.8%

    document.getElementById("simPrincipalVal").textContent = fmtYuan(principal0);
    document.getElementById("simMonthlyWoolVal").textContent = `${fmtYuan(monthlyWool)} / 月`;
    document.getElementById("simBaseRateVal").textContent = `${(baseRate * 100).toFixed(1)}%`;
    document.getElementById("simProfitRateVal").textContent = `${(profitRate * 100).toFixed(1)}%`;
    document.getElementById("simMonthlySaveVal").textContent = `${fmtYuan(monthlySave)} / 月`;
    document.getElementById("simYearsVal").textContent = `${years} 年`;

    let safePrincipal = principal0;
    let profitPool = 0;
    let baselineTotal = principal0;

    const points = [
      {
        year: 0,
        safePrincipal,
        profitPool: 0,
        snowballTotal: principal0,
        baselineTotal: principal0,
      },
    ];

    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        // 本金底仓产生月息，连同当月羊毛补贴全部送入利润复投池
        const baseMonthlyInterest = safePrincipal * (baseRate / 12);
        profitPool = profitPool * (1 + profitRate / 12) + baseMonthlyInterest + monthlyWool;
        safePrincipal += monthlySave;

        // 余额宝基准
        baselineTotal = baselineTotal * (1 + yebRate / 12) + monthlySave;
      }
      points.push({
        year: y,
        safePrincipal,
        profitPool,
        snowballTotal: safePrincipal + profitPool,
        baselineTotal,
      });
    }

    const last = points[points.length - 1];
    const extra = Math.max(0, last.snowballTotal - last.baselineTotal);

    document.getElementById("simEndTotal").textContent = fmtYuan(last.snowballTotal);
    document.getElementById("simExtraGain").textContent = `+${fmtYuan(extra)}`;
    document.getElementById("simProfitPool").textContent = fmtYuan(last.profitPool);

    renderSnowballChart(svgEl, tooltipEl, points);
  };

  [elPrincipal, elWool, elBaseRate, elProfitRate, elMonthlySave, elYears].forEach((input) => {
    input.addEventListener("input", recalculate);
  });

  recalculate();
}

/**
 * 2. 任意活动「值不值」秒算器
 */
export function initPromoWorthinessCalculator() {
  const elAmount = document.getElementById("calcAmount");
  const elDays = document.getElementById("calcDays");
  const elReward = document.getElementById("calcReward");
  const elBase = document.getElementById("calcBaseYield");

  if (!elAmount) return;

  const presets = {
    jd: { amount: 2000, days: 3, reward: 20.13, base: 1.31 },
    bank: { amount: 30000, days: 30, reward: 60, base: 1.5 },
    broker: { amount: 30000, days: 28, reward: 156.49, base: 0 },
  };

  const compute = () => {
    const amount = Math.max(1, Number(elAmount.value) || 0);
    const days = Math.max(1, Number(elDays.value) || 1);
    const reward = Math.max(0, Number(elReward.value) || 0);
    const baseRate = Math.max(0, Number(elBase.value) || 0) / 100;

    const baseInterest = amount * baseRate * (days / 365);
    const totalEarn = reward + baseInterest;
    const annualPct = (totalEarn / amount) * (365 / days) * 100;
    const per10k = (totalEarn / amount) * 10000;
    const yebInterest = amount * 0.008 * (days / 365);
    const vsYeb = totalEarn - yebInterest;

    const verdictBox = document.getElementById("calcVerdictBox");
    const badge = document.getElementById("calcBadgeOut");
    const advice = document.getElementById("calcAdviceOut");

    document.getElementById("calcAnnualOut").textContent = `${annualPct.toFixed(2)}%`;
    document.getElementById("calcTotalEarnOut").textContent = fmtYuan(totalEarn, 2);
    document.getElementById("calcPer10kOut").textContent = fmtYuan(per10k, 2);
    document.getElementById("calcVsYebOut").textContent = `${vsYeb >= 0 ? "+" : ""}${fmtYuan(vsYeb, 2)}`;

    verdictBox.classList.remove("is-weak");
    if (annualPct >= 8) {
      badge.textContent = "极高性价比";
      badge.className = "tag";
      advice.textContent = "折合年化远超常规理财！只要确认在官方 App 操作、底层为 R1/R2 且无隐藏长期锁定，果断上车。";
    } else if (annualPct >= 3) {
      badge.textContent = "值得参与";
      badge.className = "tag tag-gold";
      advice.textContent = "明显跑赢余额宝与普通定存，适合作为 3 万元资金的月度主力任务或跨月轮动站点。";
    } else if (annualPct >= 1.5) {
      badge.textContent = "中规中矩";
      badge.className = "tag tag-neutral";
      advice.textContent = "略高于货基，如果恰好有闲钱顺手做一下可以，不必专门从高息活动里拆钱来凑。";
    } else {
      verdictBox.classList.add("is-weak");
      badge.textContent = "性价比偏低";
      badge.className = "tag tag-alert";
      advice.textContent = "算上锁定期并不比货基划算，甚至可能耽误你去薅其他高息银行/券商活动，建议跳过。";
    }
  };

  [elAmount, elDays, elReward, elBase].forEach((el) => el.addEventListener("input", compute));

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = presets[btn.dataset.preset];
      if (!p) return;
      elAmount.value = p.amount;
      elDays.value = p.days;
      elReward.value = p.reward;
      elBase.value = p.base;
      compute();
    });
  });

  compute();
}

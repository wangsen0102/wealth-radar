import type { DailyData, UserLocalState } from '@/types/radar'

export interface RationalActionStep {
  badge: string
  title: string
  detail: string
  tone: 'run' | 'ride' | 'hike'
}

export interface PersonalizedAdvice {
  headline: string
  lockedPrincipal: number
  idleCash: number
  harvestedYuan: number
  pureProfitTrialCap: number
  rationalSteps: RationalActionStep[]
  avoidList: string[]
  pureProfitRule: string
}

/**
 * 本地零成本个性化理性投顾引擎：
 * 直接读取用户本机金库真实持仓 + 实时市场行情，生成每日理性配置方案与风险劝退边界。
 */
export function buildPersonalizedAdvice(
  data: DailyData,
  userState: UserLocalState
): PersonalizedAdvice {
  const lockedPrincipal = userState.ledger
    .filter((x) => x.status === 'locked')
    .reduce((sum, x) => sum + (Number(x.amount) || 0), 0)

  const explicitIdle = userState.ledger
    .filter((x) => x.status === 'idle')
    .reduce((sum, x) => sum + (Number(x.amount) || 0), 0)

  const totalCap = Math.max(data.meta?.user_total_capital || 30000, lockedPrincipal + explicitIdle)
  const idleCash = explicitIdle > 0 ? explicitIdle : Math.max(0, totalCap - lockedPrincipal)

  const harvestedYuan = userState.ledger.reduce(
    (sum, x) => sum + (Number(x.expected_reward) || 0),
    0
  )

  // 纯利润试错红线：严格限制为累计收益/羊毛的 50%，永远不碰本金
  const pureProfitTrialCap = Math.floor(harvestedYuan * 0.5)

  const now = new Date()
  const hour = now.getHours()
  const dayOfWeek = now.getDay() // 0=Sun, 5=Fri, 6=Sat
  const isMarketClosed = dayOfWeek === 0 || dayOfWeek === 6 || (dayOfWeek === 5 && hour >= 15) || hour < 9

  const r001 = (data.reverse_repos?.items || []).find((x) => x.code === '131810')
  const r001Rate = Number(r001?.rate || 0)

  const openHighLofs = (data.lof_arbitrage || []).filter(
    (l) => l.premium_pct >= 3.5 && !String(l.sgzt || '').includes('暂停')
  )

  const goodCbonds = (data.convertible_bonds || []).filter((c) =>
    String(c.rating || '').startsWith('AA')
  )

  const untestedDigital = (data.digital_platforms || []).find(
    (p) => (userState.platformStatuses?.[p.id] || 'todo') === 'todo'
  )

  const hasCiccLocked = userState.ledger.some(
    (x) => x.status === 'locked' && (x.platform.includes('132023360') || x.platform.includes('中金'))
  )

  const rationalSteps: RationalActionStep[] = []

  // Step 1: 空闲主力资金最优部署
  if (idleCash >= 10000) {
    if (hasCiccLocked) {
      rationalSteps.push({
        badge: isMarketClosed ? '下交易日优先' : '主力2万优先',
        title: `剩余 ¥${idleCash.toLocaleString()} 先吃中金10天6.45%，到期接力华泰63天5.68%`,
        detail:
          '先和客户经理确认「关闭自动扫单」，剩余2万元做中金10天短期再赚¥35.34；第10天银证转出后立刻开华泰VIP，开户当日入金≥1.1万吃满63天5.68%(¥196.08)。',
        tone: 'run',
      })
    } else {
      rationalSteps.push({
        badge: '主力闲钱首站',
        title: `拿出 ¥${Math.min(idleCash, 20000).toLocaleString()} 启动头部券商新客（R1 收益凭证）`,
        detail:
          '开户前先致电官方热线确认「万0.5免5 + 逆回购1折 + 当期新客额度」，不要盲目点默认链接，以免浪费终身仅 3 个 A 股名额。',
        tone: 'run',
      })
    }
  } else {
    const hasCic30 = userState.ledger.some(
      (x) => x.status === 'locked' && (x.platform.includes('132023030') || Number(x.amount) === 20000)
    )
    rationalSteps.push({
      badge: '满仓守息中',
      title: `当前 ¥${lockedPrincipal.toLocaleString()} 已全部锁息（预计总收益 ¥${harvestedYuan.toFixed(2)}）`,
      detail: hasCic30
        ? '中金 1万 360天6.80%（2027-12-13到期 ¥666.96）+ 2万 30天6.45%（2027-01-21到期 ¥106.03）均已成交；请确认已关闭「自动扫单」，2027-01-21到期立刻提现2万接力华泰63天5.68%！'
        : '主力本金已锁定期间，不要频繁搬家；盯紧已买入产品的到期日与关闭自动续期开关即可。',
      tone: 'hike',
    })
  }

  // Step 2: 类京东数字银行 & 8大银行低门槛轮动
  if (untestedDigital) {
    rationalSteps.push({
      badge: '空窗/活钱增厚',
      title: `顺手巡检「${untestedDigital.name}」（搜索：${untestedDigital.search_keywords[0]}）`,
      detail: `${untestedDigital.cycle_hint}；预计每万元补贴 ¥${untestedDigital.est_per_10k_min}–${untestedDigital.est_per_10k_max}，务必先点击报名再转入。`,
      tone: 'ride',
    })
  }

  // Step 3: 0本金打新 / LOF实时门禁 / 逆回购窗口
  if (openHighLofs.length > 0) {
    const topLof = openHighLofs[0]
    rationalSteps.push({
      badge: 'LOF绿灯复活',
      title: `关注 ${topLof.name}(${topLof.code}) 开放申购，溢价 +${topLof.premium_pct}%`,
      detail: '目前处于开放/限购状态，可用一拖六按单户限额申购；注意 T+3 期间海外波动风险。',
      tone: 'run',
    })
  } else if (goodCbonds.length > 0) {
    const cb = goodCbonds[0]
    rationalSteps.push({
      badge: '0本金彩蛋',
      title: `${cb.subscribe_date} 记得在中金App顶格申购「${cb.name}」(${cb.rating})`,
      detail: '信用申购无需股票市值也不占用现金，中签后才需要准备 ¥1,000 缴款，是绝佳的纯利润补充源。',
      tone: 'hike',
    })
  } else if (r001Rate >= 2.2) {
    rationalSteps.push({
      badge: '高息窗口',
      title: `深市逆回购 131810 冲高至 ${r001Rate.toFixed(2)}%`,
      detail: '14:30 前在券商 App 点「卖出 131810」锁息，资金次日可用。',
      tone: 'ride',
    })
  }

  // 理性劝退清单
  const avoidList: string[] = []
  if (r001Rate > 0 && r001Rate < 1.8) {
    avoidList.push(
      `逆回购 131810 当前仅 ${r001Rate.toFixed(2)}%（1万元做1天赚不到5毛），别特意从高息银行/新客里挪大钱去做。`
    )
  }
  if (openHighLofs.length === 0 && (data.lof_arbitrage?.length || 0) > 0) {
    avoidList.push('高溢价 LOF 当前全线「暂停申购」，千万别在场内二级市场高溢价接盘！')
  }
  if (now.getMonth() === 11) {
    avoidList.push('12月银行个人养老金只薅 ¥10/¥100 最小立减金，绝不转入 1.2万主力（退休前取不出）。')
  }

  const headline =
    idleCash >= 10000
      ? `已锁 ¥${Math.round(lockedPrincipal).toLocaleString()} · 剩余 ¥${Math.round(idleCash).toLocaleString()} 保持短锁接力`
      : `¥${Math.round(lockedPrincipal).toLocaleString()} 满仓稳息中 · 预计总收益 ¥${harvestedYuan.toFixed(2)}`

  const pureProfitRule = `纯利润试错额度上限 ¥${pureProfitTrialCap.toLocaleString()}（仅限已赚收益的50%参与可转债/港股一手现金打新，¥${Math.round(totalCap).toLocaleString()} 本金绝对 0 风险暴露）`

  return {
    headline,
    lockedPrincipal,
    idleCash,
    harvestedYuan,
    pureProfitTrialCap,
    rationalSteps: rationalSteps.slice(0, 3),
    avoidList,
    pureProfitRule,
  }
}

// 拾金闯关 · 100% 本地隐私存储与每日自动本机备份引擎（绝不上传云端）
const STATE_KEY = 'shijin_wx_state_v1'
const BACKUPS_KEY = 'shijin_wx_daily_backups_v1'
const MAX_SNAPSHOTS = 14

function getTodayStr() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function getCurrentMonthStr() {
  return getTodayStr().slice(0, 7)
}

function getTimeStr() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function daysUntilDate(dateStr) {
  if (!dateStr) return null
  const parts = String(dateStr).split('-').map(Number)
  if (parts.length !== 3) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(parts[0], parts[1] - 1, parts[2])
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

function getNextRefreshInfo() {
  const now = new Date()
  const h = now.getHours()
  const target = new Date(now)
  let currentEdition = '晚报 20:00 班次'
  let nextSlotLabel = '08:00'

  if (h < 8) {
    currentEdition = '昨晚 20:00 班次'
    nextSlotLabel = '08:00'
    target.setHours(8, 0, 0, 0)
  } else if (h < 20) {
    currentEdition = '早报 08:00 班次'
    nextSlotLabel = '20:00'
    target.setHours(20, 0, 0, 0)
  } else {
    currentEdition = '晚报 20:00 班次'
    nextSlotLabel = '08:00'
    target.setDate(target.getDate() + 1)
    target.setHours(8, 0, 0, 0)
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime())
  const hrs = Math.floor(diffMs / 3600000)
  const mins = Math.floor((diffMs % 3600000) / 60000)
  return {
    currentEdition,
    nextSlotLabel,
    countdownText: `${hrs}小时${String(mins).padStart(2, '0')}分`,
  }
}

const WEALTH_QUESTS = [
  {
    id: 'q1-jd-xjk',
    order: 1,
    offsetRpx: 0,
    title: '首单开门红 京东小金库',
    subtitle: '2,000元锁3天已拿20.13元红包',
    rewardText: '+¥20.13 已入袋',
    estProfit10k: 100.65,
    estProfit30k: 20.13,
    xp: 120,
    lockLabel: '锁 3 天 (12.17 解冻)',
    riskLabel: 'R1 宏利京元宝A',
    steps: [
      '已在官方京东 App 转入 2,000 元买入宏利京元宝货币A (003711)',
      '保持锁定至 12 月 17 日，切勿中途手动提前退出（避免扣回 20.13 元红包）',
      '12 月 17 日自动解冻后，免费快赎回浦发卡，并把 20.13 元利润计入复投池',
    ],
    pitfall: '千万别在 12 月 17 日前手动强行退出攒钱计划，否则平台按规则收回红包。',
  },
  {
    id: 'q2-broker-1',
    order: 2,
    offsetRpx: -90,
    title: '核心主线 第 1 家券商新客',
    subtitle: '国内 3 户全空（富途不占额），吃 6.8% 高息',
    rewardText: '3万稳赚约 ¥156',
    estProfit10k: 52.16,
    estProfit30k: 156.49,
    xp: 300,
    lockLabel: '锁 28 天 自动回款',
    riskLabel: 'R1 本金保障型',
    steps: [
      '挑 1 家头部持牌券商（申万宏源 / 银河 / 国泰君安 / 华泰），在 App Store 下载官方 App',
      '准备身份证 + 浦发/工行/招行任一借记卡，5 分钟完成三方存管开户',
      '进 App「理财 → 新客专区」，认准 R1 本金保障型收益凭证，投入 2.5万至3万元，28 天到期免费提回银行卡',
    ],
    pitfall: '开户前先核实官方当期新客利率和募集期天数，绝不点陌生私发链接。',
    linkedLedger: {
      platform: '第 1 家持牌券商 新客收益凭证',
      category: '券商新客',
      amount: 28000,
      start_date: getTodayStr(),
      unlock_date: (() => {
        const d = new Date()
        d.setDate(d.getDate() + 28)
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      })(),
      expected_reward: 146.05,
      status: 'locked',
      note: '国内第 1 户新客 28 天 6.8% 高息，到期自动回款免费提现',
    },
  },
  {
    id: 'q3-bank-jan',
    order: 3,
    offsetRpx: -36,
    title: '元旦开门红 8 行选 1 报名',
    subtitle: '双卡隔月归零法则：1 月集中打满 1 家',
    rewardText: '利息+立减金约 ¥84',
    estProfit10k: 28.0,
    estProfit30k: 84.0,
    xp: 220,
    lockLabel: '1月1日至1月31日',
    riskLabel: 'R1至R2 银行现金理财',
    steps: [
      '从你已有的 8 张卡里挑 1 家上月余额接近 0 的银行（优先看工商 / 浦发 / 中国银行）',
      '1 月 1 日第一时间在手机银行搜「升金有礼 / 资产提升」并点击「立即报名」',
      '整笔转入 3 万元买该行 R1/R2 现金管理理财，月底达标领微信立减金/京东E卡，下月全额搬去第 2 家',
    ],
    pitfall: '必须先手动点报名！千万不要错存进「个人养老金账户」（那要锁到退休才能取）。',
  },
  {
    id: 'q4-repo-first',
    order: 4,
    offsetRpx: 90,
    title: '周四红利 深市国债逆回购',
    subtitle: '1000元起几乎零风险，周四 1 天赚 3 天息',
    rewardText: '逢高脉冲 3%至5%',
    estProfit10k: 2.2,
    estProfit30k: 6.6,
    xp: 180,
    lockLabel: '1 天占款 3 天计息',
    riskLabel: 'R1 国债质押',
    steps: [
      '每周四或元旦/春节前倒数第 2 个交易日，15:00 前打开券商 App',
      '在「国债逆回购」选中深市 131810 (R-001，1000元起)',
      '看准利率冲高点击「卖出」（不是买入），到期次日早盘本息自动回到账户',
    ],
    pitfall: '尾盘 14:45 后利率经常跳水，尽量上午或 14:30 前完成下单。',
  },
  {
    id: 'q5-broker-23',
    order: 5,
    offsetRpx: 40,
    title: '一人三户接力 吃满第 2 & 3 家券商',
    subtitle: '同一笔 3 万元无缝接力，再赚约 ¥310',
    rewardText: '两轮合计约 ¥312',
    estProfit10k: 104.3,
    estProfit30k: 312.9,
    xp: 350,
    lockLabel: '每家 28 天接力',
    riskLabel: 'R1 本金保障型',
    steps: [
      '等第 1 家券商新客到期把 3 万元免费提回银行卡',
      '按同样流程依次开立第 2 家、第 3 家不同头部券商，各吃一轮 5%至8% 新客理财',
      '3 轮全部跑完后，单靠无风险新客贴息 3 万元就能多攒出约 450至500 元启动利润',
    ],
    pitfall: 'A 股监管上限为每人 3 个沪深股东账户，挑利率最高、额度 >= 3 万的头部券商。',
  },
  {
    id: 'q6-compound-pool',
    order: 6,
    offsetRpx: -66,
    title: '终极通关 开启「纯利润」复投雪球',
    subtitle: '3 万本金不动，白赚的钱自动定投红利/宽基 ETF',
    rewardText: '长期复利引擎启动',
    estProfit10k: 650,
    estProfit30k: 1950,
    xp: 500,
    lockLabel: '长期滚动复投',
    riskLabel: '本金R1/R2 利润R3',
    steps: [
      '把 3 万元原始本金牢牢留在「银行R1/R2 + 同业存单 + 短债」稳健安全区',
      '把前面 5 关薅到的立减金省下的现金、京东红包、券商新客利息全部转入独立「利润池」',
      '每月固定 1 天把利润池自动定投高股息红利低波 ETF / 宽基 ETF / 黄金 ETF（设红利再投资）',
    ],
    pitfall: '守住铁律：绝不拿 3 万底仓本金去追高炒股，只用白赚利润吃长期复利，心态永远稳。',
  },
]

function createInitialState(seedLedger) {
  return {
    version: 1,
    streakDays: 1,
    lastCheckInDate: getTodayStr(),
    xp: 120,
    completedQuests: ['q1-jd-xjk'],
    completedQuestSteps: { 'q1-jd-xjk': [0, 1, 2] },
    bankStatuses: {},
    bankStatusMonth: getCurrentMonthStr(),
    ledger: Array.isArray(seedLedger) && seedLedger.length > 0 ? seedLedger : [],
    autoBackupEnabled: true,
    refreshAlertEnabled: true,
    darkMode: false,
  }
}

function loadLocalState(seedLedger) {
  try {
    const parsed = wx.getStorageSync(STATE_KEY)
    if (parsed && typeof parsed === 'object') {
      const base = createInitialState(seedLedger)
      const merged = Object.assign({}, base, parsed, {
        ledger: Array.isArray(parsed.ledger) && parsed.ledger.length > 0 ? parsed.ledger : base.ledger,
        completedQuests: Array.isArray(parsed.completedQuests) ? parsed.completedQuests : base.completedQuests,
        completedQuestSteps: parsed.completedQuestSteps || base.completedQuestSteps,
        bankStatuses: parsed.bankStatusMonth === getCurrentMonthStr() ? parsed.bankStatuses || {} : {},
        bankStatusMonth: getCurrentMonthStr(),
      })

      const today = getTodayStr()
      if (merged.lastCheckInDate && merged.lastCheckInDate !== today) {
        const diff = daysUntilDate(merged.lastCheckInDate)
        if (diff === -1) {
          merged.streakDays = (merged.streakDays || 1) + 1
        } else if (diff !== null && diff < -1) {
          merged.streakDays = 1
        }
        merged.lastCheckInDate = today
        wx.setStorageSync(STATE_KEY, merged)
      }
      return merged
    }
  } catch (e) {
    // ignore
  }
  const init = createInitialState(seedLedger)
  try {
    wx.setStorageSync(STATE_KEY, init)
  } catch (e) {
    // ignore
  }
  return init
}

function saveLocalState(state) {
  try {
    wx.setStorageSync(STATE_KEY, state)
  } catch (e) {
    // ignore
  }
}

function loadBackups() {
  try {
    const arr = wx.getStorageSync(BACKUPS_KEY)
    return Array.isArray(arr) ? arr : []
  } catch (e) {
    return []
  }
}

function ensureDailyAutoBackup(state, forceManual) {
  const today = getTodayStr()
  const existing = loadBackups()
  const hasTodayAuto = existing.some((b) => b.date === today)

  if (!forceManual && (!state.autoBackupEnabled || hasTodayAuto)) {
    return { snapshots: existing, createdNow: false }
  }

  const snap = {
    date: today,
    createdAt: `${today} ${getTimeStr()}`,
    reason: forceManual ? 'manual' : 'auto',
    payload: JSON.parse(JSON.stringify(state)),
  }

  const filtered = forceManual
    ? existing
    : existing.filter((b) => !(b.date === today && b.reason === 'auto'))
  const updated = [snap].concat(filtered).slice(0, MAX_SNAPSHOTS)

  try {
    wx.setStorageSync(BACKUPS_KEY, updated)
  } catch (e) {
    // ignore
  }
  return { snapshots: updated, createdNow: true }
}

module.exports = {
  WEALTH_QUESTS,
  getTodayStr,
  getCurrentMonthStr,
  daysUntilDate,
  getNextRefreshInfo,
  loadLocalState,
  saveLocalState,
  loadBackups,
  ensureDailyAutoBackup,
}

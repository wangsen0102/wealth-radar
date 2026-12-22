import type { DailyBackupSnapshot, LedgerEntry, Signal, UserLocalState } from '@/types/radar'

const STATE_KEY = 'shijin_mini_state_v3'
const LEGACY_V2_KEY = 'shijin_mini_state_v2'
const BACKUPS_KEY = 'shijin_mini_daily_backups_v2'
const MAX_SNAPSHOTS = 14

export interface TreeStage {
  minYuan: number
  name: string
  desc: string
  level: number
}

export const TREE_STAGES: TreeStage[] = [
  { minYuan: 0, name: '种子阶段', desc: '埋下第一笔稳健本金，等待补贴生根', level: 1 },
  { minYuan: 20, name: '嫩芽阶段', desc: '已收获第一笔无风险红包，复利小芽破土', level: 2 },
  { minYuan: 100, name: '小树阶段', desc: '券商新客与银行立减金接力，枝叶渐茂', level: 3 },
  { minYuan: 300, name: '挂果阶段', desc: '利润池独立结出复利金果，开始滚雪球', level: 4 },
  { minYuan: 800, name: '丰收阶段', desc: '三层漏斗稳定运转，补贴与股息双丰收', level: 5 },
  { minYuan: 2000, name: '森林阶段', desc: '利润池已成气候，长期复利自动生长', level: 6 },
]

export function getTreeStageInfo(harvestedYuan: number): {
  current: TreeStage
  next: TreeStage | null
  needToNext: number
  progressPct: number
} {
  let idx = 0
  for (let i = 0; i < TREE_STAGES.length; i++) {
    if (harvestedYuan >= TREE_STAGES[i].minYuan) idx = i
  }
  const current = TREE_STAGES[idx]
  const next = idx < TREE_STAGES.length - 1 ? TREE_STAGES[idx + 1] : null
  if (!next) {
    return { current, next: null, needToNext: 0, progressPct: 100 }
  }
  const span = next.minYuan - current.minYuan
  const progressPct = Math.min(100, Math.max(4, Math.round(((harvestedYuan - current.minYuan) / span) * 100)))
  return {
    current,
    next,
    needToNext: Math.max(0, Number((next.minYuan - harvestedYuan).toFixed(2))),
    progressPct,
  }
}

export interface AnalogyLesson {
  id: Signal['analogy_id']
  title: string
  metaphor: string
  points: string[]
  boundary: string
  xp: number
}

export const ANALOGY_LESSONS: AnalogyLesson[] = [
  {
    id: 'repo',
    title: '国债逆回购 131810',
    metaphor: '借钱给机构，对方拿国债当押金的线上当铺',
    points: [
      '借钱方把国债压给交易所当担保，到期自动连本带息还给你',
      '记住动作要点「卖出」融出资金，周四借 1 天赚周五六日 3 天息',
      '1,000 元起投，尽量在 14:30 前下单避开尾盘利率跳水',
    ],
    boundary: '比喻边界：实际并非个人找机构面谈，对手方全程由交易所担保清算。',
    xp: 40,
  },
  {
    id: 'lof',
    title: 'LOF 溢价套利',
    metaphor: '同一种货物在场外卖 1.13 元、场内卖 1.28 元的跨摊差价',
    points: [
      '场内溢价超过 3.5% 且开放申购时，场外按净值申购、T+2 到账后场内卖出',
      '1 折申购费约 0.12%，加免五卖出佣金后，安全垫建议留足 3.5% 以上',
      '遇「暂停申购」只能看不能做，千万不要去场内高价接盘',
    ],
    boundary: '比喻边界：跨市场需等待 2 至 3 个交易日，期间差价可能缩小甚至转亏。',
    xp: 50,
  },
  {
    id: 'six',
    title: '一拖六拖拉机',
    metaphor: '用一张本人身份证合法开设 6 个并排购票窗口',
    points: [
      '规则允许本人名下 3 个深市 A 股账户加 3 个深市基金账户共 6 户',
      '基金限购单户 100 元时，6 户分别下单合计就能申购 600 元',
      '必须输入单户限额并分户下单，且需券商支持一拖六加挂与免五',
    ],
    boundary: '比喻边界：严格仅限本人名下账户，借用亲友身份证操作属于违规。',
    xp: 50,
  },
  {
    id: 'fee',
    title: '低费率现金换仓',
    metaphor: '同样装满 1 万元水的水箱，一个每年漏 0.63%，一个只漏 0.20%',
    points: [
      '余额宝等老牌货基综合费率约 0.63%，每 1 万元一年被隐形扣约 63 元',
      '换成短融 ETF (511360，0.20%) 或降费后的银华日利 (511880)，省下一半以上磨损',
      '场内 ETF 务必先和券商确认「万 0.5 免 5」，否则最低 5 元佣金反亏',
    ],
    boundary: '比喻边界：费率更低只代表少扣管理费，不代表每天收益一定高于另一只。',
    xp: 40,
  },
  {
    id: 'avg',
    title: '银行日均与时点',
    metaphor: '「30 天每天点名拍照」对比「月底最后一天拍一张大合照」',
    points: [
      '月初 1 至 5 日适合参加「月日均增量」活动，先点击立即报名再集中放 1 家',
      '若规则写明仅看「月末某日余额」，资金只需跨过该日即可大幅提高年化',
      '手里 8 张卡轮流每月只集中打满 1 家，避免资金分散每家都达不到门槛',
    ],
    boundary: '比喻边界：统计口径每家银行每期都可能变动，出手前以活动规则原文为准。',
    xp: 40,
  },
  {
    id: 'newcomer',
    title: '券商新客三户接力',
    metaphor: '新店开业发「高息试吃券」，一个人最多领 3 家不同店的开业礼',
    points: [
      '富途属港美股券商，不占用境内 A 股每人最多 3 家券商的新客名额',
      '新客收益凭证常见年化 5% 至 8%（28 天左右），认准本金保障型 R1 级',
      '开户前先让客户经理书面确认免五、1 折与一拖六，不盲目点默认链接开户',
    ],
    boundary: '比喻边界：每家券商终身限 1 次新客额度，封闭期内资金不能提前取用。',
    xp: 40,
  },
]

export const CICC_CONFIRMED_ENTRY: LedgerEntry = {
  id: 'seed-cicc-132023360',
  platform: '中金财富 · 新客特享360天期 (132023360)',
  category: '券商新客',
  amount: 10000,
  start_date: '2026-12-18',
  unlock_date: '2027-12-13',
  expected_reward: 666.96,
  status: 'locked',
  note: '深交所质押式报价回购（6.80%到期年化，支持0.35%提前购回）；2026-12-18成交，预计总收益¥666.96',
}

export const CICC_30D_CONFIRMED_ENTRY: LedgerEntry = {
  id: 'seed-cicc-132023030',
  platform: '中金财富 · 企微新客专享30天期 (132023030)',
  category: '券商新客',
  amount: 20000,
  start_date: '2026-12-22',
  unlock_date: '2027-01-21',
  expected_reward: 106.03,
  status: 'locked',
  note: '深交所质押式报价回购（6.45%到期年化，支持0.35%提前购回）；2026-12-22成交，预计总收益¥106.03，到期接力华泰',
}

export function getTodayStr(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function getCurrentMonthStr(): string {
  return getTodayStr().slice(0, 7)
}

export function getTimeStr(): string {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function addDaysStr(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + Math.max(0, days))
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function daysUntilDate(dateStr?: string): number | null {
  if (!dateStr) return null
  const parts = dateStr.split('-').map(Number)
  if (parts.length !== 3) return null
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(parts[0], parts[1] - 1, parts[2])
  return Math.round((target.getTime() - today.getTime()) / 86400000)
}

export function createInitialState(seedLedger: LedgerEntry[]): UserLocalState {
  const mergedSeed = seedLedger.length > 0 ? [...seedLedger] : [CICC_CONFIRMED_ENTRY, CICC_30D_CONFIRMED_ENTRY]
  if (!mergedSeed.some((x) => x.id === CICC_30D_CONFIRMED_ENTRY.id || x.platform.includes('132023030'))) {
    mergedSeed.unshift(CICC_30D_CONFIRMED_ENTRY)
  }
  if (!mergedSeed.some((x) => x.id === CICC_CONFIRMED_ENTRY.id || x.platform.includes('132023360'))) {
    mergedSeed.unshift(CICC_CONFIRMED_ENTRY)
  }
  const deduped = mergedSeed.filter((x) => x.id !== 'seed-cash-20000')
  return {
    version: 4,
    streakDays: 1,
    lastCheckInDate: getTodayStr(),
    xp: 240,
    learnedLessons: [],
    doneSignals: [],
    dismissedWoolIds: [],
    bankStatuses: {},
    platformStatuses: {},
    bankStatusMonth: getCurrentMonthStr(),
    ledger: deduped,
    autoBackupEnabled: true,
    refreshAlertEnabled: true,
    darkMode: false,
  }
}

export function loadLocalState(seedLedger: LedgerEntry[]): UserLocalState {
  try {
    const rawV3 = localStorage.getItem(STATE_KEY)
    const rawLegacy = !rawV3 ? localStorage.getItem(LEGACY_V2_KEY) : null
    const raw = rawV3 || rawLegacy
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserLocalState>
      const base = createInitialState(seedLedger)
      let existingLedger =
        Array.isArray(parsed.ledger) && parsed.ledger.length > 0 ? [...parsed.ledger] : base.ledger

      const hasCic360 = existingLedger.some(
        (x) => x.id === CICC_CONFIRMED_ENTRY.id || x.platform.includes('132023360')
      )
      if (!hasCic360) {
        existingLedger.unshift(CICC_CONFIRMED_ENTRY)
      }

      // Deduplicate if user manually entered the 20k / 106.03 CICC 30d entry earlier
      const manual30dIdx = existingLedger.findIndex(
        (x) =>
          x.id !== CICC_30D_CONFIRMED_ENTRY.id &&
          !x.platform.includes('132023030') &&
          Number(x.amount) === 20000 &&
          Math.abs(Number(x.expected_reward) - 106.03) < 0.05
      )
      const hasCic30 = existingLedger.some(
        (x) => x.id === CICC_30D_CONFIRMED_ENTRY.id || x.platform.includes('132023030')
      )
      if (!hasCic30) {
        if (manual30dIdx >= 0) {
          existingLedger[manual30dIdx] = {
            ...existingLedger[manual30dIdx],
            ...CICC_30D_CONFIRMED_ENTRY,
            id: existingLedger[manual30dIdx].id,
          }
        } else {
          existingLedger.unshift(CICC_30D_CONFIRMED_ENTRY)
        }
      }

      // Drop the superseded idle ¥20,000 seed placeholder now that it is locked in 132023030
      existingLedger = existingLedger.filter((x) => x.id !== 'seed-cash-20000')

      const merged: UserLocalState = {
        ...base,
        ...parsed,
        version: 4,
        ledger: existingLedger,
        learnedLessons: Array.isArray(parsed.learnedLessons) ? parsed.learnedLessons : [],
        doneSignals: Array.isArray(parsed.doneSignals) ? parsed.doneSignals : [],
        dismissedWoolIds: Array.isArray(parsed.dismissedWoolIds) ? parsed.dismissedWoolIds : [],
        bankStatuses: parsed.bankStatusMonth === getCurrentMonthStr() ? parsed.bankStatuses || {} : {},
        platformStatuses:
          parsed.bankStatusMonth === getCurrentMonthStr() ? parsed.platformStatuses || {} : {},
        bankStatusMonth: getCurrentMonthStr(),
      }

      const today = getTodayStr()
      if (merged.lastCheckInDate && merged.lastCheckInDate !== today) {
        const diff = daysUntilDate(merged.lastCheckInDate)
        if (diff === -1) {
          merged.streakDays = (merged.streakDays || 1) + 1
        } else if (diff !== null && diff < -1) {
          merged.streakDays = 1
        }
        merged.lastCheckInDate = today
      }
      localStorage.setItem(STATE_KEY, JSON.stringify(merged))
      return merged
    }
  } catch {
    // ignore storage errors
  }
  const init = createInitialState(seedLedger)
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(init))
  } catch {
    // ignore
  }
  return init
}

export function saveLocalState(state: UserLocalState): void {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state))
  } catch {
    // ignore
  }
}

export function loadBackups(): DailyBackupSnapshot[] {
  try {
    const raw = localStorage.getItem(BACKUPS_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

export function ensureDailyAutoBackup(
  state: UserLocalState,
  forceManual = false
): { snapshots: DailyBackupSnapshot[]; createdNow: boolean } {
  const today = getTodayStr()
  const existing = loadBackups()
  const hasTodayAuto = existing.some((b) => b.date === today)

  if (!forceManual && (!state.autoBackupEnabled || hasTodayAuto)) {
    return { snapshots: existing, createdNow: false }
  }

  const snap: DailyBackupSnapshot = {
    date: today,
    createdAt: `${today} ${getTimeStr()}`,
    reason: forceManual ? 'manual' : 'auto',
    payload: JSON.parse(JSON.stringify(state)),
  }

  const filtered = forceManual
    ? existing
    : existing.filter((b) => !(b.date === today && b.reason === 'auto'))
  const updated = [snap, ...filtered].slice(0, MAX_SNAPSHOTS)

  try {
    localStorage.setItem(BACKUPS_KEY, JSON.stringify(updated))
  } catch {
    // ignore
  }
  return { snapshots: updated, createdNow: true }
}

export function getNextRefreshInfo(): {
  currentEdition: string
  nextSlotLabel: string
  countdownText: string
} {
  const now = new Date()
  const h = now.getHours()
  const target = new Date(now)

  let currentEdition = '晚报 20:00 班次'
  let nextSlotLabel = '明日 08:00'

  if (h < 8) {
    currentEdition = '昨晚 20:00 班次'
    nextSlotLabel = '今日 08:00'
    target.setHours(8, 0, 0, 0)
  } else if (h < 12) {
    currentEdition = '早报 08:00 班次'
    nextSlotLabel = '今日 12:00'
    target.setHours(12, 0, 0, 0)
  } else if (h < 16) {
    currentEdition = '午报 12:00 班次'
    nextSlotLabel = '今日 16:00'
    target.setHours(16, 0, 0, 0)
  } else if (h < 20) {
    currentEdition = '盘后 16:00 班次'
    nextSlotLabel = '今晚 20:00'
    target.setHours(20, 0, 0, 0)
  } else {
    currentEdition = '晚报 20:00 班次'
    nextSlotLabel = '明日 08:00'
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

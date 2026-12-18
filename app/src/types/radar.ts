export interface DailyMeta {
  app_name: string
  updated_at: string
  updated_date: string
  weekday_cn: string
  edition?: string
  schedule_note: string
  refresh_slots?: string[]
  next_refresh_at?: string
  ai_mode: 'live_gemini' | 'baseline_curated'
  base_calc_amount: number
  user_total_capital: number
  morning_headline: string
  morning_summary: string
  hero_verdict?: string
  grounding_sources?: Array<{ title: string; url: string }>
}

export interface SignalStep {
  screen: string
  rows: string[]
  tap: number
  caption: string
}

export interface SignalScript {
  label: string
  text: string
}

export interface Signal {
  id: string
  light: 'green' | 'yellow' | 'red'
  category: string
  title: string
  code: string
  venue: string
  amount_hint: string
  timing: string
  net_per_10k: number | null
  net_note: string
  plain_line: string
  analogy_id: 'repo' | 'lof' | 'six' | 'fee' | 'avg' | 'newcomer'
  lock_days: number
  max_amount?: number
  steps: SignalStep[]
  scripts: SignalScript[]
  risk_boundary: string
  source: string
}

export interface LofItem {
  code: string
  name: string
  market: string
  is_qdii: boolean
  market_price: number
  nav: number
  nav_date: string
  premium_pct: number
  sgzt: string
  turnover_wan: number
  net_per_1k: number
  light: 'green' | 'yellow' | 'red'
  reason: string
  limit_note?: string
  daily_limit_yuan?: number
}

export interface CashEtf {
  code: string
  name: string
  market_price: number | null
  latest_nav: number | null
  nav_date: string
  turnover_yi: number
  recent_annual_pct: number | null
  est_year_per_10k: number | null
  fee_rate: number
  fee_note: string
  is_long_bond: boolean
  role: string
}

export interface TodayAction {
  badge: string
  title: string
  detail: string
  priority: 'urgent' | 'high' | 'normal'
}

export interface Opportunity {
  id: string
  category: string
  institution: string
  title: string
  risk_level: string
  min_amount: number
  max_amount: number
  lock_days: number
  annual_rate_pct: number
  profit_per_10k: number
  profit_for_30k: number
  reward_type: string
  need_register: boolean
  urgency?: string
  summary: string
  steps: string[]
  pitfall: string
  source_label: string
}

export interface RepoItem {
  code: string
  name: string
  market: string
  term_days: number
  occupy_days: number
  min_amount: number
  rate: number
  prev_rate: number
  high: number
  low: number
  net_per_10k: number
  fee_per_10k: number
  suitable_for_30k: boolean
}

export interface ReverseRepos {
  source: string
  signal_level: string
  signal_title: string
  signal_desc: string
  is_thursday: boolean
  holiday_alert?: {
    title: string
    days_left: number
    target_date: string
    tip: string
  } | null
  items: RepoItem[]
}

export interface FundItem {
  code: string
  name: string
  channel: string
  kind: 'money' | 'bond'
  risk: string
  nav_date: string
  seven_day_rate: number | null
  wanfen_profit: number | null
  return_1y: number | null
  return_3m: number | null
  ref_annual: number
  est_year_per_10k: number
  est_month_per_10k: number
}

export interface CBondItem {
  code: string
  name: string
  subscribe_date: string
  listing_date: string
  rating: string
  scale_yi: number | null
}

export interface BrokerGuide {
  id: string
  name: string
  app_name: string
  hotline: string
  slot_order: number
  slot_badge: string
  typical_rate: string
  typical_term: string
  typical_quota: string
  why_for_you: string
  check_items: string[]
}

export interface BankItem {
  id: string
  name: string
  tag: string
  priority: string
  app_name: string
  search_keywords: string[]
  min_threshold: number
  typical_lock_days: number
  est_per_10k_min: number
  est_per_10k_max: number
  reward_form: string
  asset_scope: string
  steps: string[]
  pitfall: string
  cycle_hint: string
}

export interface CompoundingTier {
  tier: string
  role: string
  allocation_pct: number
  allocation_30k: number
  target_annual_hint: string
  risk: string
  what_to_reinvest: string[]
  rule: string
}

export interface DigestItem {
  platform: string
  title: string
  takeaway: string
  action_hint: string
  url?: string
}

export interface TutorialItem {
  id: string
  title: string
  duration: string
  creator_hint: string
  key_points: string[]
  bvid?: string
  search_url: string
}

export interface LedgerEntry {
  id: string
  platform: string
  category: string
  amount: number
  start_date: string
  unlock_date: string
  expected_reward: number
  status: 'locked' | 'idle' | 'done'
  note: string
}

export interface Crawl4AiIntel {
  enabled: boolean
  engine: string
  updated_at: string
  sources_checked: number
  treasury_notices: Array<{ title: string; date: string; url: string }>
  lof_notices: Array<{ code: string; name: string; notice: string; limit_yuan: number | null; url: string }>
}

export interface DiscoveryItem {
  id: string
  angle: string
  title: string
  risk_tag: string
  capital_fit: string
  benefit_hint: string
  action_summary: string
  how_to: string
  caution: string
  source_name: string
  source_url: string
}

export interface DiscoveryFeed {
  updated_at: string
  shift_label: string
  explored_angles: string[]
  items: DiscoveryItem[]
}

export type WoolGroup = 'fintech' | 'bank' | 'pay_wool' | 'profit_scout'

export interface HourlyWoolItem {
  id: string
  group: WoolGroup
  platform: string
  title: string
  risk_level: string
  capital_need: string
  est_reward: string
  action_summary: string
  how_to: string
  copy_keyword: string
  caution: string
  freshness: string
  source_name: string
  source_url: string
  crawled_at: string
}

export interface HourlyWoolPool {
  updated_at: string
  rotation_mode: string
  total_items: number
  groups: Array<{ id: 'all' | WoolGroup; label: string }>
  items: HourlyWoolItem[]
}

export interface AiAdvisorNote {
  headline: string
  actions: string[]
  avoid: string
  pure_profit_idea?: string
}

export interface CrawlAudit {
  crawled_at: string
  pool_total: number
  filtered_noise_count: number
  pages_sampled: Array<{ url: string; chars: number; title: string }>
}

export interface DailyData {
  meta: DailyMeta
  hero_verdict: string
  ai_advisor_note?: AiAdvisorNote | null
  crawl4ai_intel?: Crawl4AiIntel
  crawl_audit?: CrawlAudit
  hourly_wool_pool?: HourlyWoolPool
  discovery_feed?: DiscoveryFeed
  signals: Signal[]
  lof_arbitrage: LofItem[]
  cash_etfs: CashEtf[]
  today_actions: TodayAction[]
  opportunities: Opportunity[]
  reverse_repos: ReverseRepos
  funds: FundItem[]
  convertible_bonds: CBondItem[]
  user_banks: BankItem[]
  digital_platforms?: BankItem[]
  recommended_brokers?: BrokerGuide[]
  compounding: {
    core_answer: string
    tiers: CompoundingTier[]
  }
  cross_platform_digest: DigestItem[]
  bilibili_tutorials: TutorialItem[]
  default_ledger_seed: LedgerEntry[]
}

export interface DailyBackupSnapshot {
  date: string
  createdAt: string
  reason: 'auto' | 'manual'
  payload: UserLocalState
}

export interface UserLocalState {
  version: number
  streakDays: number
  lastCheckInDate: string
  xp: number
  learnedLessons: string[]
  doneSignals: string[]
  dismissedWoolIds: string[]
  bankStatuses: Record<string, 'todo' | 'enrolled' | 'done'>
  platformStatuses: Record<string, 'todo' | 'enrolled' | 'done'>
  bankStatusMonth: string
  ledger: LedgerEntry[]
  autoBackupEnabled: boolean
  refreshAlertEnabled: boolean
  darkMode: boolean
}

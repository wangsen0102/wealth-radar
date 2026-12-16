import { useMemo, useState } from 'react'
import { Building2, Check, Clock, Copy, HelpCircle, Landmark, RefreshCw, X } from 'lucide-react'
import { SignalCard } from '@/components/SignalCard'
import { SignalSheet } from '@/components/SignalSheet'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { WealthMascot } from '@/components/WealthMascot'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassCard } from '@/components/liquid-glass/glass-card'
import { GlassCounter } from '@/components/liquid-glass/glass-counter'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { toast } from '@/components/liquid-glass/glass-toast'
import { QUICK_BEGINNER_TERM_IDS, getTermById } from '@/lib/glossary'
import { getNextRefreshInfo, getTreeStageInfo } from '@/lib/storage'
import type { BankItem, BrokerGuide, DailyData, Signal, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  brokers: BrokerGuide[]
  userState: UserLocalState
  onConfirmSignal: (signal: Signal) => void
  onUpdateBankStatus: (bankId: string, status: 'todo' | 'enrolled' | 'done') => void
  onRefreshNow: () => Promise<void>
}

export function RadarTab({
  data,
  brokers,
  userState,
  onConfirmSignal,
  onUpdateBankStatus,
  onRefreshNow,
}: Props) {
  const { openTerm } = useGlossary()
  const [filterMode, setFilterMode] = useState<'all' | 'green'>('all')
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null)
  const [selectedBank, setSelectedBank] = useState<BankItem | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const refreshInfo = useMemo(() => getNextRefreshInfo(), [])
  const signals = data.signals || []

  const greenSignals = useMemo(
    () => signals.filter((s) => s.light === 'green'),
    [signals]
  )

  const greenNetSum = useMemo(() => {
    const sum = greenSignals.reduce(
      (acc, s) => acc + (typeof s.net_per_10k === 'number' ? s.net_per_10k : 0),
      0
    )
    return Math.round(sum)
  }, [greenSignals])

  const totalHarvested = useMemo(
    () =>
      userState.ledger.reduce(
        (acc, x) => acc + (Number(x.expected_reward) || 0),
        0
      ),
    [userState.ledger]
  )

  const treeStage = useMemo(() => getTreeStageInfo(totalHarvested), [totalHarvested])

  const shownSignals = useMemo(
    () => (filterMode === 'green' ? greenSignals : signals),
    [filterMode, greenSignals, signals]
  )

  const checkedBankCount = useMemo(
    () =>
      (data.user_banks || []).filter(
        (b) => userState.bankStatuses[b.id] && userState.bankStatuses[b.id] !== 'todo'
      ).length,
    [data.user_banks, userState.bankStatuses]
  )

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await onRefreshNow()
      toast.success('已同步最新早晚班次数据', {
        description: `更新于 ${data.meta.updated_at}`,
      })
    } finally {
      setRefreshing(false)
    }
  }

  const handleCopyKeyword = async (kw: string, appName: string) => {
    try {
      await navigator.clipboard.writeText(kw)
      toast.success(`已复制「${kw}」`, { description: `打开 ${appName} 顶部搜索即可` })
    } catch {
      toast.info(`搜索词：${kw}`, { description: appName })
    }
  }

  const verdict = data.hero_verdict || data.meta.morning_headline

  return (
    <div className="space-y-4 pb-4">
      {/* 1. 小金豆领航员一句话结论 + 双班次刷新状态 */}
      <div className="flex items-center gap-3 rounded-3xl border border-line bg-surface p-3.5 shadow-card">
        <WealthMascot mood={greenSignals.length > 0 ? 'proud' : 'alert'} size={52} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-ink">
              <Clock className="size-3.5" />
              <span className="tabular-nums">
                距{refreshInfo.nextSlotLabel}刷新 {refreshInfo.countdownText}
              </span>
            </span>
            <button
              type="button"
              disabled={refreshing}
              onClick={handleRefresh}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-emerald-tint px-2.5 text-xs font-bold text-emerald-ink"
            >
              <RefreshCw className={`size-3 ${refreshing ? 'animate-spin' : ''}`} />
              <span>{refreshing ? '同步中' : '刷新'}</span>
            </button>
          </div>
          <p className="mt-1 text-sm leading-snug font-bold text-ink">
            <TermText text={verdict} />
          </p>
          {data.crawl4ai_intel?.enabled && (
            <p className="mt-1 text-xs font-semibold text-ink-muted">
              双引擎抓取已核验 {data.crawl4ai_intel.sources_checked} 项官方公告（{data.crawl4ai_intel.engine}）
            </p>
          )}
        </div>
      </div>

      {/* 2. WebGL2 折射液态玻璃核心仪表盘（3个实时数字） */}
      <div className="relative overflow-hidden rounded-[28px] p-3">
        <div aria-hidden className="hero-refraction-stage pointer-events-none absolute inset-0 rounded-[28px]" />
        <div aria-hidden className="hero-orb-gold pointer-events-none absolute -top-8 -right-8 size-36 rounded-full blur-md" />
        <div aria-hidden className="hero-orb-sky pointer-events-none absolute -bottom-10 -left-6 size-40 rounded-full blur-md" />

        <GlassCard tint={0.82} blur={5} className="relative w-full rounded-[22px] p-4 text-ink">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex shrink-0 items-center rounded-full bg-jade-deep px-2.5 py-0.5 text-xs font-extrabold text-on-brand whitespace-nowrap">
                实战盘
              </span>
              <span className="text-xs font-bold text-ink-secondary">
                10,000 元标准作战单元
              </span>
            </div>
            <span className="text-xs font-bold text-ink-muted tabular-nums">
              连胜 {userState.streakDays} 天
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-3 gap-2 border-t border-line pt-3">
            <div>
              <span className="block text-xs text-ink-muted">今日绿灯</span>
              <div className="mt-0.5 text-2xl font-black text-emerald-ink tabular-nums">
                <GlassCounter value={greenSignals.length} locales="zh-CN" />
                <span className="ml-0.5 text-xs font-bold">个</span>
              </div>
            </div>
            <div>
              <span className="block text-xs text-ink-muted">绿灯每万净赚</span>
              <div className="mt-0.5 text-2xl font-black text-amber-ink tabular-nums">
                ¥<GlassCounter value={greenNetSum} locales="zh-CN" />
              </div>
            </div>
            <div>
              <span className="block text-xs text-ink-muted">复利树等级</span>
              <div className="mt-0.5 text-lg leading-tight font-black text-sky-ink">
                {treeStage.current.name.replace('阶段', '')}
              </div>
              <span className="text-xs font-bold text-ink-muted tabular-nums">
                已记 ¥{totalHarvested.toFixed(0)}
              </span>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* 2.5 不懂名词？点一下 10 秒看懂（零门槛交互工具条） */}
      <div className="rounded-3xl border border-line bg-surface px-3.5 py-3 shadow-card">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-black text-ink">
            <HelpCircle className="size-3.5 shrink-0 text-emerald-ink" aria-hidden />
            <span>不懂术语？点一下 10 秒看懂人话</span>
          </span>
          <span className="text-xs font-semibold text-ink-muted">带虚线词汇均可点</span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {QUICK_BEGINNER_TERM_IDS.map((termId) => {
            const entry = getTermById(termId)
            if (!entry) return null
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => openTerm(entry.id)}
                className="inline-flex min-h-[34px] items-center rounded-full border border-line-strong bg-surface-subtle px-2.5 text-xs font-extrabold text-emerald-ink transition-colors hover:bg-emerald-tint whitespace-nowrap"
              >
                {entry.term.split(' ')[0]}
              </button>
            )
          })}
        </div>
      </div>

      {/* 3. 红绿灯过滤切换 */}
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black text-ink">今日红绿灯作战卡</h2>
        <GlassTabs
          aria-label="信号灯筛选"
          size="sm"
          value={filterMode}
          onValueChange={(v) => setFilterMode(v as 'all' | 'green')}
          options={[
            { value: 'all', label: `全部 (${signals.length})` },
            { value: 'green', label: `只看绿灯 (${greenSignals.length})` },
          ]}
        />
      </div>

      {/* 4. 信号卡列表（按绿灯/黄灯/红灯清晰分层） */}
      {shownSignals.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-5 text-center">
          <p className="text-sm font-bold text-ink">当前暂无绿灯信号</p>
          <p className="mt-1 text-xs text-ink-muted">
            点击「全部」可查看黄灯现金停泊工具与红灯暂停申购提示。
          </p>
        </div>
      ) : filterMode === 'green' ? (
        <div className="space-y-3">
          {shownSignals.map((sig) => (
            <SignalCard
              key={sig.id}
              signal={sig}
              isDone={userState.doneSignals.includes(sig.id)}
              onSelect={setSelectedSignal}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {[
            { light: 'green' as const, label: '绿灯 · 今日可直接动手', cls: 'text-emerald-ink' },
            { light: 'yellow' as const, label: '黄灯 · 观察窗口与日常备用', cls: 'text-amber-ink' },
            { light: 'red' as const, label: '红灯 · 今日关闭千万别乱买', cls: 'text-rose-ink' },
          ].map((lane) => {
            const laneItems = shownSignals.filter((s) => s.light === lane.light)
            if (laneItems.length === 0) return null
            return (
              <div key={lane.light} className="space-y-2.5">
                <span className={`block px-1 text-xs font-black ${lane.cls}`}>{lane.label}</span>
                {laneItems.map((sig) => (
                  <SignalCard
                    key={sig.id}
                    signal={sig}
                    isDone={userState.doneSignals.includes(sig.id)}
                    onSelect={setSelectedSignal}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* 不知道去哪开户的直达按钮 */}
      {brokers.length > 0 && (
        <div
          onClick={() => {
            const newcomer = signals.find((s) => s.category === '券商新客')
            if (newcomer) setSelectedSignal(newcomer)
          }}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-emerald-ink/25 bg-emerald-tint px-3.5 py-2.5 text-left transition-transform active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Building2 className="size-4.5 shrink-0 text-emerald-ink" aria-hidden />
            <div className="min-w-0">
              <div className="text-xs font-black text-emerald-ink">
                不知道去哪家券商开户？查看 5 家实名推荐与官方热线
              </div>
              <div className="mt-0.5 truncate text-xs text-ink-secondary">
                华泰/银河/华宝/国金/招商 · 先核实当期真实活动再开，绝不浪费名额
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              const newcomer = signals.find((s) => s.category === '券商新客')
              if (newcomer) setSelectedSignal(newcomer)
            }}
            className="shrink-0 rounded-full bg-jade-deep px-2.5 py-1 text-xs font-extrabold text-on-brand whitespace-nowrap"
          >
            查看攻略
          </button>
        </div>
      )}

      {/* 5. 8 家银行卡紧凑网格（点开看详细步骤与一键复制关键词） */}
      <section className="pt-2">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-base font-black text-ink">
            <Landmark className="size-4 text-emerald-ink" />
            <span>你的 8 张银行卡月度巡检</span>
          </h2>
          <span className="rounded-full bg-amber-tint px-2.5 py-0.5 text-xs font-bold text-amber-ink tabular-nums">
            已检 {checkedBankCount} / {(data.user_banks || []).length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(data.user_banks || []).map((bank) => {
            const st = userState.bankStatuses[bank.id] || 'todo'
            return (
              <button
                key={bank.id}
                type="button"
                onClick={() => setSelectedBank(bank)}
                className={`flex min-h-[68px] items-center justify-between gap-2 rounded-2xl border bg-surface px-3 py-2.5 text-left transition-transform active:scale-[0.98] ${
                  st === 'done'
                    ? 'border-duo-green'
                    : st === 'enrolled'
                    ? 'border-duo-gold'
                    : 'border-line'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-ink">{bank.name}</div>
                  <div className="mt-0.5 text-xs font-semibold text-emerald-ink tabular-nums">
                    约 ¥{bank.est_per_10k_min}至{bank.est_per_10k_max}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-bold ${
                    st === 'done'
                      ? 'bg-emerald-tint text-emerald-ink'
                      : st === 'enrolled'
                      ? 'bg-amber-tint text-amber-ink'
                      : 'bg-surface-subtle text-ink-muted'
                  }`}
                >
                  {st === 'done' ? '已领' : st === 'enrolled' ? '已报' : '去查'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* 信号详情底部抽屉 */}
      <SignalSheet
        signal={selectedSignal}
        lofItems={data.lof_arbitrage || []}
        brokers={brokers}
        isDone={selectedSignal ? userState.doneSignals.includes(selectedSignal.id) : false}
        onClose={() => setSelectedSignal(null)}
        onConfirmOrder={onConfirmSignal}
      />

      {/* 银行详情底部抽屉 */}
      {selectedBank && (
        <div
          className="modal-scrim fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bank-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBank(null)
          }}
        >
          <div className="max-h-[85dvh] w-full max-w-[420px] space-y-3.5 overflow-y-auto rounded-[28px] bg-surface-solid p-5 shadow-modal">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-bold text-emerald-ink">
                  {selectedBank.app_name}
                </span>
                <h3 id="bank-sheet-title" className="mt-2 text-lg font-black text-ink">
                  {selectedBank.name}月度巡检
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBank(null)}
                aria-label="关闭银行弹窗"
                className="flex size-10 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary"
              >
                <X className="size-4.5" />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-bold text-ink-muted">点一下复制搜索词：</span>
              <div className="flex flex-wrap gap-2">
                {selectedBank.search_keywords.map((kw) => (
                  <GlassButton
                    key={kw}
                    size="sm"
                    material="tinted"
                    className="bg-jade-deep text-on-brand"
                    icon={<Copy />}
                    iconPosition="start"
                    onClick={() => handleCopyKeyword(kw, selectedBank.app_name)}
                  >
                    {kw}
                  </GlassButton>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-surface-subtle p-3 text-xs text-ink-secondary">
              <strong className="text-ink">计入资产范围：</strong>
              {selectedBank.asset_scope}
            </div>

            <ol className="space-y-2">
              {selectedBank.steps.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-duo-green text-xs font-black text-on-duo">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>

            <div className="rounded-2xl bg-amber-tint p-3 text-xs leading-relaxed text-amber-ink">
              <strong>防坑提醒：</strong>
              {selectedBank.pitfall}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {(
                [
                  { v: 'todo', label: '未巡检' },
                  { v: 'enrolled', label: '已报名' },
                  { v: 'done', label: '已领奖' },
                ] as const
              ).map((opt) => {
                const active = (userState.bankStatuses[selectedBank.id] || 'todo') === opt.v
                return (
                  <button
                    key={opt.v}
                    type="button"
                    onClick={() => {
                      onUpdateBankStatus(selectedBank.id, opt.v)
                      setSelectedBank(null)
                    }}
                    className={`flex min-h-[42px] items-center justify-center gap-1 rounded-xl text-xs font-extrabold ${
                      active
                        ? 'bg-duo-green text-on-duo'
                        : 'border border-line-strong bg-surface-subtle text-ink'
                    }`}
                  >
                    {active && <Check className="size-3.5 stroke-[3]" />}
                    <span>{opt.label}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

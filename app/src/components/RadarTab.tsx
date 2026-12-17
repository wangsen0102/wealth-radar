import { useMemo, useState } from 'react'
import { Building2, Check, ChevronDown, ChevronUp, Clock, Compass, Copy, ExternalLink, HelpCircle, Landmark, RefreshCw, RotateCcw, Shuffle, X } from 'lucide-react'
import { SignalCard } from '@/components/SignalCard'
import { SignalSheet } from '@/components/SignalSheet'
import { TacticalArcDial } from '@/components/TacticalArcDial'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { GlassButton } from '@/components/liquid-glass/glass-button'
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
  onUndoSignal: (signalId: string) => void
  onUpdateBankStatus: (bankId: string, status: 'todo' | 'enrolled' | 'done') => void
  onRefreshNow: () => Promise<void>
}

export function RadarTab({
  data,
  brokers,
  userState,
  onConfirmSignal,
  onUndoSignal,
  onUpdateBankStatus,
  onRefreshNow,
}: Props) {
  const { openTerm } = useGlossary()
  const [filterMode, setFilterMode] = useState<'all' | 'green'>('all')
  const [showDoneSignals, setShowDoneSignals] = useState(false)
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null)
  const [selectedBank, setSelectedBank] = useState<BankItem | null>(null)
  const [expandedDiscoveryId, setExpandedDiscoveryId] = useState<string | null>(null)
  const [discoverySeed, setDiscoverySeed] = useState(0)
  const [refreshing, setRefreshing] = useState(false)

  const refreshInfo = useMemo(() => getNextRefreshInfo(), [])
  const signals = data.signals || []

  const activeSignals = useMemo(
    () => signals.filter((s) => !userState.doneSignals.includes(s.id)),
    [signals, userState.doneSignals]
  )

  const doneSignalItems = useMemo(
    () => signals.filter((s) => userState.doneSignals.includes(s.id)),
    [signals, userState.doneSignals]
  )

  const greenSignals = useMemo(
    () => activeSignals.filter((s) => s.light === 'green'),
    [activeSignals]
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
    () => (filterMode === 'green' ? greenSignals : activeSignals),
    [filterMode, greenSignals, activeSignals]
  )

  const checkedBankCount = useMemo(
    () =>
      (data.user_banks || []).filter(
        (b) => userState.bankStatuses[b.id] && userState.bankStatuses[b.id] !== 'todo'
      ).length,
    [data.user_banks, userState.bankStatuses]
  )

  const discoveryItems = useMemo(() => {
    const raw = data.discovery_feed?.items || []
    if (raw.length <= 1 || discoverySeed === 0) return raw
    const offset = discoverySeed % raw.length
    return [...raw.slice(offset), ...raw.slice(0, offset)]
  }, [data.discovery_feed, discoverySeed])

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
      {/* 1. 顶尖设计榜风格：Obsidian 战术主卡 + Radial 硬件弧表 + Nano Banana 3D 罗盘主视觉 */}
      <section className="obsidian-bento-card relative overflow-hidden rounded-[28px] p-4">
        {/* 顶栏：双班次倒计时胶囊 + 同步按钮 */}
        <div className="flex items-center justify-between gap-2">
          <span className="obsidian-subtile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold text-obsidian-ink">
            <span className="size-2 rounded-full bg-accent-lime" aria-hidden />
            <Clock className="size-3.5 text-accent-lime" aria-hidden />
            <span className="tabular-nums">
              距{refreshInfo.nextSlotLabel}刷新 {refreshInfo.countdownText}
            </span>
          </span>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="obsidian-subtile inline-flex min-h-[30px] items-center gap-1.5 rounded-full px-3 text-xs font-extrabold text-obsidian-ink whitespace-nowrap active:scale-95"
          >
            <RefreshCw className={`size-3 text-accent-lime ${refreshing ? 'animate-spin' : ''}`} aria-hidden />
            <span>{refreshing ? '同步中' : '刷新'}</span>
          </button>
        </div>

        {/* 一句话今日作战指令 */}
        <p className="mt-3 text-sm leading-snug font-bold text-obsidian-ink">
          <TermText text={verdict} />
        </p>
        {data.crawl4ai_intel?.enabled && (
          <p className="mt-1 text-xs font-semibold text-obsidian-muted">
            双引擎抓取已核验 {data.crawl4ai_intel.sources_checked} 项官方公告（{data.crawl4ai_intel.engine}）
          </p>
        )}

        {/* 中央双栏视觉舞台：左精密弧表 + 右 Nano Banana 3D 翡翠鎏金罗盘 */}
        <div className="mt-3 grid grid-cols-2 items-center gap-2 py-1">
          <div className="flex justify-center">
            <TacticalArcDial value={greenNetSum} maxTarget={300} label="绿灯每万净赚" />
          </div>
          <div className="flex items-center justify-center">
            <img
              src="./art/hero-radar-3d.webp"
              alt="翡翠鎏金套利战术罗盘 3D 主视觉"
              width={128}
              height={128}
              className="art-3d-blend size-28 object-contain select-none sm:size-32"
            />
          </div>
        </div>

        {/* 底部 3 格毛玻璃子卡片 Bento 行 */}
        <div className="mt-2 grid grid-cols-3 gap-2">
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <span className="block text-xs text-obsidian-muted">今日绿灯</span>
            <div className="mt-0.5 text-lg font-black text-accent-lime tabular-nums">
              <GlassCounter value={greenSignals.length} locales="zh-CN" />
              <span className="ml-0.5 text-xs font-bold">个</span>
            </div>
          </div>
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <span className="block text-xs text-obsidian-muted">标准单元</span>
            <div className="mt-0.5 text-sm font-black text-obsidian-ink tabular-nums">
              ¥10,000
            </div>
            <span className="block text-xs font-semibold text-accent-tungsten tabular-nums">
              连胜 {userState.streakDays} 天
            </span>
          </div>
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <span className="block text-xs text-obsidian-muted">复利金树</span>
            <div className="mt-0.5 truncate text-sm font-black text-obsidian-ink">
              {treeStage.current.name.replace('阶段', '')}
            </div>
            <span className="block text-xs font-semibold text-accent-lime tabular-nums">
              已记 ¥{totalHarvested.toFixed(0)}
            </span>
          </div>
        </div>
      </section>

      {/* 2. 不懂名词？点一下 10 秒看懂（镜面毛玻璃速查胶囊条） */}
      <div className="frosted-specular-card rounded-[24px] border border-line px-3.5 py-3">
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
                className="inline-flex min-h-[34px] items-center rounded-full border border-line-strong bg-surface-solid px-2.5 text-xs font-extrabold text-emerald-ink transition-colors hover:bg-emerald-tint whitespace-nowrap"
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
          highlightClassName="bg-dock-active"
          options={[
            { value: 'all', label: `全部 (${activeSignals.length})` },
            { value: 'green', label: `只看绿灯 (${greenSignals.length})` },
          ]}
        />
      </div>

      {/* 4. 信号卡列表（混合色调 Bento 分层） */}
      {shownSignals.length === 0 ? (
        <div className="frosted-specular-card rounded-3xl border border-line p-5 text-center">
          <p className="text-sm font-bold text-ink">
            {filterMode === 'green'
              ? '当前绿灯机会已全部确认完毕'
              : '今日作战卡已全部确认并记入台账'}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            {doneSignalItems.length > 0
              ? '已完成卡片已自动隐藏，可在下方随时点开恢复显示。'
              : '点击「全部」可查看黄灯现金停泊工具与红灯暂停申购提示。'}
          </p>
        </div>
      ) : filterMode === 'green' ? (
        <div className="space-y-3">
          {shownSignals.map((sig) => (
            <SignalCard
              key={sig.id}
              signal={sig}
              isDone={false}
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
                    isDone={false}
                    onSelect={setSelectedSignal}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* 已确认并自动隐藏的作战卡（支持随时恢复显示） */}
      {doneSignalItems.length > 0 && (
        <div className="frosted-specular-card rounded-2xl border border-line px-3.5 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-extrabold text-ink-secondary">
              <Check className="size-3.5 shrink-0 text-emerald-ink" aria-hidden />
              <span>已完成并隐藏 {doneSignalItems.length} 项作战卡</span>
            </span>
            <button
              type="button"
              onClick={() => setShowDoneSignals((prev) => !prev)}
              className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-line-strong bg-surface-solid px-2.5 text-xs font-bold text-ink whitespace-nowrap"
            >
              <span>{showDoneSignals ? '收起' : '查看'}</span>
              {showDoneSignals ? (
                <ChevronUp className="size-3.5" aria-hidden />
              ) : (
                <ChevronDown className="size-3.5" aria-hidden />
              )}
            </button>
          </div>
          {showDoneSignals && (
            <div className="mt-2.5 space-y-2 border-t border-line pt-2.5">
              {doneSignalItems.map((sig) => (
                <div
                  key={sig.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-surface-subtle px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSignal(sig)}
                    className="min-w-0 truncate text-left text-xs font-bold text-ink hover:underline"
                  >
                    {sig.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUndoSignal(sig.id)}
                    className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full border border-line-strong bg-surface-solid px-2.5 text-xs font-bold text-emerald-ink whitespace-nowrap"
                  >
                    <RotateCcw className="size-3" aria-hidden />
                    <span>恢复显示</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 不知道去哪开户的直达按钮 */}
      {brokers.length > 0 && (
        <div
          onClick={() => {
            const newcomer = signals.find((s) => s.category === '券商新客') || signals[0]
            if (newcomer) setSelectedSignal(newcomer)
          }}
          className="frosted-specular-card flex min-h-[54px] w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-emerald-ink/25 px-3.5 py-2.5 text-left transition-transform active:scale-[0.99]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Building2 className="size-4.5 shrink-0 text-emerald-ink" aria-hidden />
            <div className="min-w-0">
              <div className="text-xs font-black text-emerald-ink">
                查看你的 3 户接力专属方案与官方热线
              </div>
              <div className="mt-0.5 truncate text-xs text-ink-secondary">
                中金财富/华泰/银河 · 已按你的3万元定制3户黄金接力路线
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              const newcomer = signals.find((s) => s.category === '券商新客') || signals[0]
              if (newcomer) setSelectedSignal(newcomer)
            }}
            className="bento-cta-go shrink-0 rounded-full px-3 py-1 text-xs font-extrabold whitespace-nowrap"
          >
            查看攻略
          </button>
        </div>
      )}

      {/* 4.5 每日全网随机奇遇 · 超出常规渠道的低风险新机会 */}
      {data.discovery_feed && discoveryItems.length > 0 && (
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-1.5 text-base font-black text-ink">
                <Compass className="size-4 text-emerald-ink" aria-hidden />
                <span>全网随机奇遇 · 新机会雷达</span>
              </h2>
              <p className="mt-0.5 text-xs text-ink-muted">
                {data.discovery_feed.shift_label}已随机巡检：{(data.discovery_feed.explored_angles || []).join(' · ')}
              </p>
            </div>
            {discoveryItems.length > 1 && (
              <button
                type="button"
                onClick={() => setDiscoverySeed((n) => n + 1)}
                className="inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full border border-line-strong bg-surface-solid px-2.5 text-xs font-extrabold text-ink whitespace-nowrap active:scale-95"
              >
                <Shuffle className="size-3 text-emerald-ink" aria-hidden />
                <span>换条看</span>
              </button>
            )}
          </div>

          <div className="space-y-2.5">
            {discoveryItems.map((item) => {
              const isExpanded = expandedDiscoveryId === item.id
              return (
                <article
                  key={item.id}
                  className="frosted-specular-card rounded-[22px] border border-line p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-extrabold text-emerald-ink whitespace-nowrap">
                        {item.angle}
                      </span>
                      <span className="rounded-full bg-amber-tint px-2 py-0.5 text-xs font-bold text-amber-ink whitespace-nowrap">
                        {item.risk_tag}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-ink-muted tabular-nums">
                      {item.capital_fit}
                    </span>
                  </div>

                  <h3 className="mt-2 text-sm font-black text-ink">{item.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                    <TermText text={item.action_summary} />
                  </p>

                  {isExpanded && (
                    <div className="mt-2.5 space-y-2 border-t border-line pt-2.5 text-xs">
                      <div className="rounded-xl bg-surface-subtle p-2.5 leading-relaxed text-ink">
                        <strong className="text-emerald-ink">怎么操作：</strong>
                        <TermText text={item.how_to} />
                      </div>
                      <div className="rounded-xl bg-amber-tint p-2.5 leading-relaxed text-amber-ink">
                        <strong>风控红线：</strong>
                        <span>{item.caution}</span>
                      </div>
                    </div>
                  )}

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-emerald-ink tabular-nums">
                      {item.benefit_hint}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.source_url && item.source_url.startsWith('http') && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[28px] items-center gap-1 rounded-full border border-line-strong bg-surface-solid px-2.5 text-xs font-bold text-ink-secondary whitespace-nowrap"
                        >
                          <ExternalLink className="size-3" aria-hidden />
                          <span>出处核实</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedDiscoveryId(isExpanded ? null : item.id)}
                        className="bento-cta-go inline-flex min-h-[28px] items-center rounded-full px-2.5 text-xs font-extrabold whitespace-nowrap"
                      >
                        {isExpanded ? '收起攻略' : '看操作'}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* 5. 8 家银行卡紧凑 Bento 网格 */}
      <section className="pt-2">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-base font-black text-ink">
            <Landmark className="size-4 text-emerald-ink" aria-hidden />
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
                className={`frosted-specular-card flex min-h-[68px] items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition-transform active:scale-[0.98] ${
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
          <div className="max-h-[85dvh] w-full max-w-[420px] space-y-3.5 overflow-y-auto rounded-[28px] border border-line-strong bg-surface-solid p-5 shadow-modal">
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
                <X className="size-4.5" aria-hidden />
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
                    icon={<Copy aria-hidden />}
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
                    {active && <Check className="size-3.5 stroke-[3]" aria-hidden />}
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

import { useMemo, useState } from 'react'
import {
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  ExternalLink,
  Flame,
  HelpCircle,
  Landmark,
  RotateCcw,
  Shuffle,
  Sun,
  Timer,
  X,
} from 'lucide-react'
import { SignalCard } from '@/components/SignalCard'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { RibbonSegmentedTabs, toast } from '@/components/ribbon/RibbonPrimitives'
import { RibbonPlinth3D } from '@/components/ribbon/RibbonPlinth3D'
import { resolveSignalRamp } from '@/components/ribbon/colorRamps'
import { QUICK_BEGINNER_TERM_IDS, getTermById } from '@/lib/glossary'
import { getNextRefreshInfo, getTreeStageInfo } from '@/lib/storage'
import type { BankItem, BrokerGuide, DailyData, Signal, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  brokers: BrokerGuide[]
  userState: UserLocalState
  dark?: boolean
  onSelectSignal: (signal: Signal) => void
  onUndoSignal: (signalId: string) => void
  onUpdateBankStatus: (bankId: string, status: 'todo' | 'enrolled' | 'done') => void
}

export function RadarTab({
  data,
  brokers,
  userState,
  dark = false,
  onSelectSignal,
  onUndoSignal,
  onUpdateBankStatus,
}: Props) {
  const { openTerm } = useGlossary()
  const [filterMode, setFilterMode] = useState<'all' | 'green'>('all')
  const [showDoneSignals, setShowDoneSignals] = useState(false)
  const [selectedBank, setSelectedBank] = useState<BankItem | null>(null)
  const [expandedDiscoveryId, setExpandedDiscoveryId] = useState<string | null>(null)
  const [discoverySeed, setDiscoverySeed] = useState(0)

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

  const topSignal = useMemo(() => {
    const pool = greenSignals.length > 0 ? greenSignals : activeSignals
    return [...pool].sort((a, b) => (b.net_per_10k || 0) - (a.net_per_10k || 0))[0] || null
  }, [greenSignals, activeSignals])

  const ribbonPoints = useMemo(() => {
    const source = activeSignals.length > 0 ? activeSignals : signals
    if (source.length === 0) return []
    const maxNet = Math.max(80, ...source.map((s) => Number(s.net_per_10k) || 25))
    return source.map((s) => ({
      height: Math.max(0.22, Math.min(1, (Number(s.net_per_10k) || 25) / maxNet)),
      label: s.title,
      ramp: resolveSignalRamp(s.category, s.light),
    }))
  }, [activeSignals, signals])

  const weekStrip = useMemo(() => {
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
    const today = new Date()
    const jsDay = today.getDay()
    const todayIdx = jsDay === 0 ? 6 : jsDay - 1
    return labels.map((lbl, idx) => {
      const dateObj = new Date(today)
      dateObj.setDate(today.getDate() - (todayIdx - idx))
      const dayNum = dateObj.getDate()
      const isToday = idx === todayIdx
      const isPast = idx < todayIdx
      const fillRatio = isToday
        ? Math.min(1, Math.max(0.35, (greenSignals.length + 1) / 5))
        : isPast
        ? [0.65, 0.42, 0.86, 0.3, 0.74, 0.55, 0.48][idx]
        : 0
      const rampCls =
        idx % 3 === 0 ? 'rr-ramp-run' : idx % 3 === 1 ? 'rr-ramp-hike' : 'rr-ramp-ride'
      return { lbl, dayNum, isToday, fillRatio, rampCls }
    })
  }, [greenSignals.length])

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
    <div className="space-y-4 pb-6">
      {/* 1. Today Header (Ribbon Relief Screen 1 rhythm) */}
      <section className="px-1">
        <span className="rr-legend block">
          {data.meta.updated_date} · {data.meta.weekday_cn} · 距{refreshInfo.nextSlotLabel}{' '}
          {refreshInfo.countdownText}
        </span>
        <h1 className="rr-screen-title mt-1 text-[34px]">今日拾金作战盘</h1>
      </section>

      {/* 2. Edge-to-edge 3D Survey Plinth & Relief Ribbon Hero */}
      <div className="-mx-[18px]">
        <RibbonPlinth3D
          points={ribbonPoints}
          ramp={topSignal ? resolveSignalRamp(topSignal.category, topSignal.light) : 'run'}
          dark={dark}
          variant="hero"
          flagTitle={topSignal ? topSignal.title : '今日作战'}
          flagSubtitle={
            topSignal?.net_per_10k
              ? `¥${topSignal.net_per_10k.toFixed(1)}/万 · ${topSignal.code}`
              : topSignal?.code || 'STANDARD ¥10,000'
          }
          trailheadCaption={`BASE UNIT · ¥${(data.meta.base_calc_amount || 10000).toLocaleString()}`}
        />
      </div>

      {/* 3. Hero Figure Block (104pt Condensed Pine Figure + Right Stacked Metrics) */}
      <section className="px-1 pt-1">
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="rr-ramp-run inline-block h-[4px] w-4 rounded-full" aria-hidden />
              <span className="rr-legend">绿灯每万合计 · 可立即执行</span>
            </div>
            <div className="mt-1 flex items-baseline">
              <span className="rr-hero-figure">¥{greenNetSum}</span>
              <span className="ml-1.5 text-sm font-bold text-ink-secondary">/万</span>
            </div>
          </div>

          <div className="shrink-0 space-y-2 pb-1 text-right">
            <div className="flex items-center justify-end gap-2">
              <span className="rr-metric-figure">{greenSignals.length} 项</span>
              <Flame className="size-3.5 text-poppy" aria-hidden />
            </div>
            <div className="flex items-center justify-end gap-2">
              <span className="rr-metric-figure">{userState.streakDays} 天</span>
              <Timer className="size-3.5 text-ink-secondary" aria-hidden />
            </div>
            <div className="flex items-center justify-end gap-2">
              <span className="rr-metric-figure">¥{totalHarvested.toFixed(0)}</span>
              <span className="rr-legend text-[9px]">{treeStage.current.name.replace('阶段', '')}</span>
            </div>
          </div>
        </div>

        {/* 4. Single Conditions Strip Card */}
        <div className="rr-card mt-3.5 flex items-start gap-3">
          <span className="rr-well flex size-9 shrink-0 items-center justify-center rounded-full text-poppy">
            <Sun className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] leading-snug font-semibold text-ink">
              <TermText text={verdict} />
            </p>
            {data.crawl4ai_intel?.enabled && (
              <p className="mt-1 text-[11.5px] text-ink-secondary">
                双引擎核验 {data.crawl4ai_intel.sources_checked} 项官方公告 · 每日 08:00 / 20:00 同步
              </p>
            )}
          </div>
        </div>
      </section>

      {/* 5. 7-Day Activity Strip (Logbook Screen 2 motif) */}
      <section className="rr-card flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="rr-card-figure text-[28px]">
            {userState.streakDays} <span className="text-xs font-semibold text-ink-secondary">天连胜</span>
          </div>
          <span className="rr-legend mt-1 block">WEEK STRIP · 每日签到</span>
        </div>

        <div className="flex items-end gap-2.5">
          {weekStrip.map((d, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <div className="rr-well relative h-[40px] w-[9px] overflow-hidden rounded-full">
                {d.fillRatio > 0 && (
                  <div
                    className={`absolute inset-x-0 bottom-0 rounded-full ${d.rampCls}`}
                    style={{ height: `${Math.round(d.fillRatio * 100)}%` }}
                  />
                )}
              </div>
              <span className="rr-font-mono text-[9px] font-semibold text-ink-muted">{d.lbl}</span>
              <span
                className={`rr-font-mono flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  d.isToday ? 'bg-pine text-ink-inverse' : 'text-ink-secondary'
                }`}
              >
                {d.dayNum}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Quick Glossary Strip */}
      <div className="rr-card space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-bold text-ink">
            <HelpCircle className="size-3.5 shrink-0 text-emerald-ink" aria-hidden />
            <span>不懂术语？点一下 10 秒看懂人话</span>
          </span>
          <span className="rr-legend text-[9px]">TAP TERMS</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {QUICK_BEGINNER_TERM_IDS.map((termId) => {
            const entry = getTermById(termId)
            if (!entry) return null
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => openTerm(entry.id)}
                className="rr-well inline-flex min-h-[32px] items-center rounded-full px-3 text-xs font-bold text-pine transition-colors hover:opacity-80 whitespace-nowrap"
              >
                {entry.term.split(' ')[0]}
              </button>
            )
          })}
        </div>
      </div>

      {/* 7. Signal Filter Header */}
      <div className="flex items-center justify-between gap-2 px-1 pt-1">
        <div>
          <span className="rr-legend block">LOGBOOK · SIGNALS</span>
          <h2 className="rr-outing-name text-[24px]">今日作战信号</h2>
        </div>
        <RibbonSegmentedTabs
          ariaLabel="信号灯筛选"
          value={filterMode}
          onValueChange={(v) => setFilterMode(v as 'all' | 'green')}
          options={[
            { value: 'all', label: `全部 (${activeSignals.length})` },
            { value: 'green', label: `绿灯 (${greenSignals.length})` },
          ]}
        />
      </div>

      {/* 8. Signal Cards List */}
      {shownSignals.length === 0 ? (
        <div className="rr-card py-7 text-center">
          <p className="rr-outing-name text-[20px]">
            {filterMode === 'green'
              ? '当前绿灯机会已全部确认完毕'
              : '今日作战卡已全部确认并记入台账'}
          </p>
          <p className="mt-1.5 text-xs text-ink-secondary">
            {doneSignalItems.length > 0
              ? '已完成卡片已自动隐藏，可在下方随时点开恢复显示。'
              : '点击「全部」可查看黄灯现金停泊工具与红灯暂停申购提示。'}
          </p>
        </div>
      ) : filterMode === 'green' ? (
        <div className="space-y-3">
          {shownSignals.map((sig, idx) => (
            <SignalCard
              key={sig.id}
              signal={sig}
              isDone={false}
              dark={dark}
              index={idx}
              onSelect={onSelectSignal}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {[
            { light: 'green' as const, label: 'RUN · 绿灯可执行机会', dot: 'rr-ramp-run' },
            { light: 'yellow' as const, label: 'RIDE · 黄灯现金停泊与备选', dot: 'rr-ramp-ride' },
            { light: 'red' as const, label: 'HOLD · 红灯关闭切勿盲买', dot: 'bg-ink-muted' },
          ].map((lane) => {
            const laneItems = shownSignals.filter((s) => s.light === lane.light)
            if (laneItems.length === 0) return null
            return (
              <div key={lane.light} className="space-y-3">
                <div className="flex items-center gap-2 px-1">
                  <span className={`size-2 rounded-full ${lane.dot}`} aria-hidden />
                  <span className="rr-legend">{lane.label}</span>
                </div>
                {laneItems.map((sig, idx) => (
                  <SignalCard
                    key={sig.id}
                    signal={sig}
                    isDone={false}
                    dark={dark}
                    index={idx}
                    onSelect={onSelectSignal}
                  />
                ))}
              </div>
            )
          })}
        </div>
      )}

      {/* Done & Auto-hidden Signals */}
      {doneSignalItems.length > 0 && (
        <div className="rr-card">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold text-ink-secondary">
              <Check className="size-3.5 shrink-0 text-emerald-ink" aria-hidden />
              <span>已完成并隐藏 {doneSignalItems.length} 项作战卡</span>
            </span>
            <button
              type="button"
              onClick={() => setShowDoneSignals((prev) => !prev)}
              className="rr-well inline-flex min-h-[28px] items-center gap-1 rounded-full px-3 text-xs font-bold text-ink whitespace-nowrap"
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
            <div className="mt-3 space-y-2 border-t border-hairline pt-3">
              {doneSignalItems.map((sig) => (
                <div
                  key={sig.id}
                  className="rr-well flex items-center justify-between gap-2 rounded-[14px] px-3 py-2"
                >
                  <button
                    type="button"
                    onClick={() => onSelectSignal(sig)}
                    className="min-w-0 truncate text-left text-xs font-bold text-ink hover:underline"
                  >
                    {sig.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUndoSignal(sig.id)}
                    className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 text-xs font-bold text-pine whitespace-nowrap"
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

      {/* 3-Broker Relay Guide Banner */}
      {brokers.length > 0 && (
        <div
          onClick={() => {
            const newcomer = signals.find((s) => s.category === '券商新客') || signals[0]
            if (newcomer) onSelectSignal(newcomer)
          }}
          className="rr-card rr-card-interactive flex cursor-pointer items-center justify-between gap-3"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span className="rr-well flex size-10 shrink-0 items-center justify-center rounded-full text-pine">
              <Building2 className="size-4.5" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-ink">查看你的 3 户接力专属方案与热线</div>
              <div className="mt-0.5 truncate text-[11.5px] text-ink-secondary">
                中金财富 / 华泰 / 银河 · 3 万元定制路线
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              const newcomer = signals.find((s) => s.category === '券商新客') || signals[0]
              if (newcomer) onSelectSignal(newcomer)
            }}
            className="shrink-0 rounded-full bg-pine px-3.5 py-1.5 text-xs font-bold text-ink-inverse whitespace-nowrap"
          >
            查看攻略
          </button>
        </div>
      )}

      {/* 9. Daily Cross-web Random Discovery Feed */}
      {data.discovery_feed && discoveryItems.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between gap-2 px-1">
            <div>
              <span className="rr-legend flex items-center gap-1.5">
                <Compass className="size-3 text-ink-secondary" aria-hidden />
                <span>DISCOVERY · {data.discovery_feed.shift_label}</span>
              </span>
              <h2 className="rr-outing-name mt-0.5 text-[22px]">全网随机奇遇</h2>
            </div>
            {discoveryItems.length > 1 && (
              <button
                type="button"
                onClick={() => setDiscoverySeed((n) => n + 1)}
                className="rr-well inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-ink whitespace-nowrap active:scale-95"
              >
                <Shuffle className="size-3 text-pine" aria-hidden />
                <span>换条看</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {discoveryItems.map((item) => {
              const isExpanded = expandedDiscoveryId === item.id
              return (
                <article key={item.id} className="rr-card space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-[11px] font-bold text-emerald-ink whitespace-nowrap">
                        {item.angle}
                      </span>
                      <span className="rounded-full bg-sky-tint px-2.5 py-0.5 text-[11px] font-bold text-sky-ink whitespace-nowrap">
                        {item.risk_tag}
                      </span>
                    </div>
                    <span className="rr-data-mono text-ink-muted">{item.capital_fit}</span>
                  </div>

                  <h3 className="rr-outing-name text-[19px]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-ink-secondary">
                    <TermText text={item.action_summary} />
                  </p>

                  {isExpanded && (
                    <div className="space-y-2 border-t border-hairline pt-2.5 text-xs">
                      <div className="rr-well rounded-[14px] p-3 leading-relaxed text-ink">
                        <strong className="text-pine">怎么操作：</strong>
                        <TermText text={item.how_to} />
                      </div>
                      <div className="rounded-[14px] bg-amber-tint p-3 leading-relaxed text-amber-ink">
                        <strong>风控红线：</strong>
                        <span>{item.caution}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="rr-data-mono truncate font-semibold text-emerald-ink">
                      {item.benefit_hint}
                    </span>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.source_url && item.source_url.startsWith('http') && (
                        <a
                          href={item.source_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rr-well inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-xs font-bold text-ink-secondary whitespace-nowrap"
                        >
                          <ExternalLink className="size-3" aria-hidden />
                          <span>核实</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedDiscoveryId(isExpanded ? null : item.id)}
                        className="inline-flex min-h-[30px] items-center rounded-full bg-pine px-3 text-xs font-bold text-ink-inverse whitespace-nowrap"
                      >
                        {isExpanded ? '收起' : '看操作'}
                      </button>
                    </div>
                  </div>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* 10. 8 Bank Cards Monthly Check */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <div>
            <span className="rr-legend flex items-center gap-1.5">
              <Landmark className="size-3 text-ink-secondary" aria-hidden />
              <span>BANK CHECK · 月度巡检</span>
            </span>
            <h2 className="rr-outing-name mt-0.5 text-[22px]">你的 8 张银行卡</h2>
          </div>
          <span className="rr-data-mono rounded-full bg-surface px-3 py-1 font-bold text-pine" style={{ boxShadow: 'var(--rr-shadow-card)' }}>
            已检 {checkedBankCount} / {(data.user_banks || []).length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {(data.user_banks || []).map((bank) => {
            const st = userState.bankStatuses[bank.id] || 'todo'
            return (
              <button
                key={bank.id}
                type="button"
                onClick={() => setSelectedBank(bank)}
                className="rr-tile rr-card-interactive flex min-h-[76px] items-center justify-between gap-2 p-3.5 text-left"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-ink">{bank.name}</div>
                  <div className="rr-data-mono mt-1 text-emerald-ink">
                    ¥{bank.est_per_10k_min}–{bank.est_per_10k_max}
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    st === 'done'
                      ? 'bg-emerald-tint text-emerald-ink'
                      : st === 'enrolled'
                      ? 'bg-sky-tint text-sky-ink'
                      : 'rr-well text-ink-muted'
                  }`}
                >
                  {st === 'done' ? '已领' : st === 'enrolled' ? '已报' : '去查'}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Bank Detail Modal */}
      {selectedBank && (
        <div
          className="rr-modal-scrim fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bank-sheet-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBank(null)
          }}
        >
          <div
            className="max-h-[85dvh] w-full max-w-[402px] space-y-3.5 overflow-y-auto rounded-[24px] bg-surface p-5"
            style={{ boxShadow: 'var(--rr-shadow-modal)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rr-legend">{selectedBank.app_name}</span>
                <h3 id="bank-sheet-title" className="rr-outing-name mt-0.5">
                  {selectedBank.name}月度巡检
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBank(null)}
                aria-label="关闭银行弹窗"
                className="rr-btn-circle"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="rr-legend block">点一下复制搜索词</span>
              <div className="flex flex-wrap gap-2">
                {selectedBank.search_keywords.map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    onClick={() => handleCopyKeyword(kw, selectedBank.app_name)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-pine px-3 text-xs font-bold text-ink-inverse"
                  >
                    <Copy className="size-3" aria-hidden />
                    <span>{kw}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="rr-well rounded-[16px] p-3 text-xs text-ink-secondary">
              <strong className="text-ink">计入资产范围：</strong>
              {selectedBank.asset_scope}
            </div>

            <ol className="space-y-2">
              {selectedBank.steps.map((s, i) => (
                <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                  <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-pine text-[11px] font-bold text-ink-inverse">
                    {i + 1}
                  </span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>

            <div className="rounded-[16px] bg-amber-tint p-3 text-xs leading-relaxed text-amber-ink">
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
                    className={`flex min-h-[42px] items-center justify-center gap-1 rounded-full text-xs font-bold ${
                      active ? 'bg-pine text-ink-inverse' : 'rr-well text-ink'
                    }`}
                  >
                    {active && <Check className="size-3.5 stroke-[2.6]" aria-hidden />}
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

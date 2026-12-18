import { useEffect, useMemo, useState } from 'react'
import {
  Clock,
  Compass,
  Copy,
  ExternalLink,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  Shuffle,
} from 'lucide-react'
import { TermText } from '@/components/TermDrawer'
import { RibbonSegmentedTabs, toast } from '@/components/ribbon/RibbonPrimitives'
import type { HourlyWoolItem, HourlyWoolPool, WoolGroup } from '@/types/radar'

interface Props {
  pool?: HourlyWoolPool
  dismissedIds: string[]
  onDismiss: (id: string) => void
  onRestoreAll: () => void
}

const DEFAULT_GROUPS: Array<{ id: 'all' | WoolGroup; label: string }> = [
  { id: 'all', label: '本小时轮动' },
  { id: 'fintech', label: '类京东大厂' },
  { id: 'bank', label: '银行立减' },
  { id: 'pay_wool', label: '支付线报' },
  { id: 'profit_scout', label: '纯利润试错' },
]

export function HourlyWoolCarousel({ pool, dismissedIds, onDismiss, onRestoreAll }: Props) {
  const [groupFilter, setGroupFilter] = useState<'all' | WoolGroup>('all')
  const [manualShift, setManualShift] = useState(0)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [clockTick, setClockTick] = useState(() => new Date())

  useEffect(() => {
    const id = window.setInterval(() => setClockTick(new Date()), 30000)
    return () => window.clearInterval(id)
  }, [])

  const currentHour = clockTick.getHours()
  const minsToNextHour = Math.max(1, 60 - clockTick.getMinutes())

  const allItems = pool?.items || []
  const activeItems = useMemo(
    () => allItems.filter((x) => !dismissedIds.includes(x.id)),
    [allItems, dismissedIds]
  )

  const dismissedCount = allItems.length - activeItems.length

  const visibleItems = useMemo(() => {
    if (activeItems.length === 0) return []
    if (groupFilter !== 'all') {
      const filtered = activeItems.filter((x) => x.group === groupFilter)
      if (filtered.length <= 4) return filtered
      const offset = (currentHour + manualShift) % filtered.length
      return [...filtered.slice(offset), ...filtered.slice(0, offset)].slice(0, 4)
    }

    // Hourly deterministic cross-track rotation: pick up to 3 balanced items per hour
    const byGroup: Record<WoolGroup, HourlyWoolItem[]> = {
      fintech: activeItems.filter((x) => x.group === 'fintech'),
      bank: activeItems.filter((x) => x.group === 'bank'),
      pay_wool: activeItems.filter((x) => x.group === 'pay_wool'),
      profit_scout: activeItems.filter((x) => x.group === 'profit_scout'),
    }

    const slot = currentHour + manualShift
    const picked: HourlyWoolItem[] = []
    const order: WoolGroup[] = ['fintech', 'pay_wool', 'profit_scout', 'bank']
    const rotatedOrder = [...order.slice(slot % order.length), ...order.slice(0, slot % order.length)]

    for (const grp of rotatedOrder) {
      const bucket = byGroup[grp]
      if (bucket.length === 0) continue
      const candidate = bucket[slot % bucket.length]
      if (!picked.some((p) => p.id === candidate.id)) {
        picked.push(candidate)
      }
      if (picked.length >= 3) break
    }

    // Fill up to 3 if any group was empty
    if (picked.length < 3) {
      const offset = (slot * 3) % activeItems.length
      const shifted = [...activeItems.slice(offset), ...activeItems.slice(0, offset)]
      for (const item of shifted) {
        if (!picked.some((p) => p.id === item.id)) {
          picked.push(item)
        }
        if (picked.length >= 3) break
      }
    }

    return picked
  }, [activeItems, groupFilter, currentHour, manualShift])

  if (!pool || allItems.length === 0) return null

  const groups = pool.groups?.length ? pool.groups : DEFAULT_GROUPS

  const handleCopyKeyword = async (kw: string, platform: string) => {
    try {
      await navigator.clipboard.writeText(kw)
      toast.success(`已复制「${kw}」`, { description: `去 ${platform} 顶部搜索框粘贴即可` })
    } catch {
      toast.info(`搜索词：${kw}`, { description: platform })
    }
  }

  return (
    <section className="space-y-3 pt-2" aria-label="每小时全网羊毛轮动台">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="min-w-0">
          <span className="rr-legend flex items-center gap-1.5">
            <Compass className="size-3 text-ink-secondary" aria-hidden />
            <span>HOURLY RADAR · 全网 {allItems.length} 条羊毛池</span>
          </span>
          <h2 className="rr-outing-name mt-0.5 text-[22px]">每小时全网羊毛轮动</h2>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px] font-semibold text-ink-secondary">
            <Clock className="size-3.5 text-sky-ink" aria-hidden />
            <span className="tabular-nums">
              {String(currentHour).padStart(2, '0')}:00 档 · 距下轮自动切换 {minsToNextHour} 分
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setManualShift((n) => n + 1)}
          className="rr-well inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-ink whitespace-nowrap active:scale-95"
        >
          <Shuffle className="size-3 text-pine" aria-hidden />
          <span>换一批</span>
        </button>
      </div>

      {/* Track Filter Pills (horizontally scrollable on narrow screens without overflowing page) */}
      <div className="-mx-1 overflow-x-auto px-1 pb-0.5">
        <RibbonSegmentedTabs
          ariaLabel="全网羊毛赛道筛选"
          value={groupFilter}
          onValueChange={(v) => setGroupFilter(v as 'all' | WoolGroup)}
          options={groups.map((g) => ({ value: g.id, label: g.label }))}
        />
      </div>

      {/* Cards */}
      {visibleItems.length === 0 ? (
        <div className="rr-card py-6 text-center">
          <p className="rr-outing-name text-[19px]">当前赛道卡片均已标记隐藏</p>
          <p className="mt-1 text-xs text-ink-secondary">点击下方按钮可恢复显示全部已采集机会。</p>
          {dismissedCount > 0 && (
            <button
              type="button"
              onClick={onRestoreAll}
              className="rr-well mt-3 inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-xs font-bold text-pine"
            >
              <RotateCcw className="size-3.5" aria-hidden />
              <span>恢复全部 {dismissedCount} 项</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleItems.map((item) => {
            const isExpanded = expandedId === item.id
            const isScout = item.group === 'profit_scout'
            return (
              <article key={item.id} className="rr-card space-y-2.5">
                {/* Badges row */}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                        isScout
                          ? 'bg-rose-tint text-poppy'
                          : item.group === 'fintech'
                          ? 'bg-sky-tint text-sky-ink'
                          : 'bg-emerald-tint text-emerald-ink'
                      }`}
                    >
                      {item.platform}
                    </span>
                    <span className="rr-well rounded-full px-2.5 py-0.5 text-[11px] font-bold text-ink-secondary whitespace-nowrap">
                      {item.freshness}
                    </span>
                  </div>
                  <span className="rr-data-mono text-ink-muted">{item.capital_need}</span>
                </div>

                <h3 className="rr-outing-name text-[19px] leading-snug">{item.title}</h3>

                {isScout && (
                  <div className="flex items-center gap-1.5 rounded-[12px] bg-amber-tint px-2.5 py-1.5 text-[11px] font-bold text-amber-ink">
                    <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
                    <span>纯利润试错观察 · 严禁动用3万主本金</span>
                  </div>
                )}

                <p className="text-xs leading-relaxed text-ink-secondary">
                  <TermText text={item.action_summary} />
                </p>

                {isExpanded && (
                  <div className="space-y-2 border-t border-hairline pt-2.5 text-xs">
                    <div className="rr-well rounded-[14px] p-3 leading-relaxed text-ink">
                      <strong className="text-pine">实操路径：</strong>
                      <TermText text={item.how_to} />
                    </div>
                    <div className="rounded-[14px] bg-amber-tint p-3 leading-relaxed text-amber-ink">
                      <strong>风控红线：</strong>
                      <span>{item.caution}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-ink-muted">
                      <span>风险分级：{item.risk_level}</span>
                      <span>采集时间：{item.crawled_at}</span>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                  <span className="rr-data-mono truncate font-bold text-emerald-ink">
                    {item.est_reward}
                  </span>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.copy_keyword && (
                      <button
                        type="button"
                        onClick={() => handleCopyKeyword(item.copy_keyword, item.platform)}
                        className="rr-well inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-xs font-bold text-ink whitespace-nowrap"
                      >
                        <Copy className="size-3" aria-hidden />
                        <span>复制词</span>
                      </button>
                    )}

                    {item.source_url && item.source_url.startsWith('http') && (
                      <a
                        href={item.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rr-well inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-xs font-bold text-ink-secondary whitespace-nowrap no-underline"
                      >
                        <ExternalLink className="size-3" aria-hidden />
                        <span>核实</span>
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => onDismiss(item.id)}
                      aria-label={`隐藏 ${item.title}`}
                      className="rr-well inline-flex size-[30px] items-center justify-center rounded-full text-ink-muted hover:text-ink"
                    >
                      <EyeOff className="size-3.5" aria-hidden />
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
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
      )}

      {dismissedCount > 0 && visibleItems.length > 0 && (
        <div className="flex items-center justify-between px-1 text-xs text-ink-muted">
          <span>已跳过或已薅 {dismissedCount} 项机会</span>
          <button
            type="button"
            onClick={onRestoreAll}
            className="inline-flex items-center gap-1 font-bold text-pine hover:underline"
          >
            <RotateCcw className="size-3" aria-hidden />
            <span>恢复显示</span>
          </button>
        </div>
      )}
    </section>
  )
}

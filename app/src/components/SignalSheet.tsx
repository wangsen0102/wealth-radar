import { useEffect, useState } from 'react'
import { Bookmark, Check, ChevronLeft, Copy, Lock } from 'lucide-react'
import { AnalogyArt } from '@/components/AnalogyArt'
import { BrokerPlaybook } from '@/components/BrokerPlaybook'
import { PhoneSimulator } from '@/components/PhoneSimulator'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { RibbonSlideToConfirm, toast } from '@/components/ribbon/RibbonPrimitives'
import { RibbonPlinth3D } from '@/components/ribbon/RibbonPlinth3D'
import { UnrolledProfileChart } from '@/components/ribbon/UnrolledProfileChart'
import { resolveSignalRamp } from '@/components/ribbon/colorRamps'
import type { BrokerGuide, LofItem, Signal } from '@/types/radar'

interface Props {
  signal: Signal | null
  lofItems: LofItem[]
  brokers: BrokerGuide[]
  isDone: boolean
  dark?: boolean
  onClose: () => void
  onConfirmOrder: (signal: Signal) => void
}

export function SignalSheet({
  signal,
  lofItems,
  brokers,
  isDone,
  dark = false,
  onClose,
  onConfirmOrder,
}: Props) {
  const { activeTerm } = useGlossary()
  const [bookmarked, setBookmarked] = useState(false)

  useEffect(() => {
    setBookmarked(false)
  }, [signal?.id])

  useEffect(() => {
    if (!signal) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeTerm) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [signal, activeTerm, onClose])

  if (!signal) return null

  const ramp = resolveSignalRamp(signal.category, signal.light)
  const isLof = signal.category === 'LOF一拖六'
  const confirmAmount = Math.min(10000, signal.max_amount || 10000)

  const handleCopy = async (label: string, text: string) => {
    const cleanLabel = label.replace(/^复制/, '')
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`已复制${cleanLabel}`, { description: '可直接粘贴发送或搜索' })
    } catch {
      toast.info(cleanLabel, { description: text })
    }
  }

  const stepPoints = (signal.steps.length > 0
    ? signal.steps
    : [{ screen: '准备', rows: [], tap: 0, caption: signal.plain_line }]
  ).map((st, idx, arr) => ({
    xLabel: `STEP ${idx + 1}`,
    value: Math.round(35 + ((idx + 1) / arr.length) * 55 + (st.tap % 3) * 8),
  }))

  const stepSplits = signal.steps.map((st, idx, arr) => ({
    label: `步${idx + 1} · ${st.screen}`,
    progress: (idx + 1) / Math.max(1, arr.length),
    rightText: `第${st.tap + 1}行`,
    deltaText: idx === arr.length - 1 ? '核心确认' : '',
    highlight: idx === arr.length - 1,
    ramp,
  }))

  const ribbonPts = [
    { height: 0.28, ramp },
    { height: 0.56, ramp },
    { height: signal.net_per_10k ? Math.min(0.98, 0.42 + signal.net_per_10k / 150) : 0.82, ramp },
    { height: 0.72, ramp },
    { height: 0.44, ramp },
  ]

  const timingShort =
    signal.light === 'green'
      ? '今日可做'
      : signal.light === 'yellow'
      ? '日常备用'
      : '暂停申购'

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-canvas"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signal-detail-title"
    >
      <div className="rr-shell-canvas rr-sky-wash relative mx-auto min-h-dvh w-full max-w-[430px]">
        {/* Top Detail Header */}
        <header className="safe-top relative z-10 flex items-center justify-between gap-2 px-[18px] pt-3 pb-1">
          <button
            type="button"
            onClick={onClose}
            aria-label="返回作战盘"
            className="rr-btn-circle shrink-0"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>

          <div className="min-w-0 text-center">
            <span className="rr-legend block truncate">
              {signal.category} · {signal.venue}
            </span>
            <h2 id="signal-detail-title" className="rr-outing-name truncate text-[21px]">
              {signal.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => handleCopy('入口代码', signal.code)}
            aria-label="复制入口代码"
            className="rr-btn-circle shrink-0"
          >
            <Copy className="size-4" aria-hidden />
          </button>
        </header>

        {/* 256px Rotated 3D Ribbon Hero */}
        <div className="mt-1">
          <RibbonPlinth3D
            points={ribbonPts}
            ramp={ramp}
            dark={dark}
            variant="detail"
            initialYaw={0.35}
            flagTitle={
              signal.net_per_10k !== null
                ? `每万净赚 ¥${signal.net_per_10k.toFixed(1)}`
                : signal.amount_hint
            }
            flagSubtitle={`${signal.code} · ${signal.timing}`}
            trailheadCaption={`START · ${signal.code} · ${
              signal.lock_days > 0 ? `LOCK ${signal.lock_days}D` : 'FLEXIBLE'
            }`}
          />
        </div>

        {/* Content body */}
        <div className="relative z-10 space-y-3 px-[18px] pb-32">
          {/* Four-figure bar */}
          <div className="rr-card grid grid-cols-4 gap-1.5 px-3 text-center">
            <div>
              <div className="rr-metric-figure text-[18px]">
                {signal.net_per_10k !== null ? `¥${signal.net_per_10k.toFixed(1)}` : '实时'}
              </div>
              <span className="rr-legend mt-1 block text-[9px]">每万净赚</span>
            </div>
            <div>
              <div className="rr-metric-figure text-[18px]">
                {signal.lock_days > 0 ? `${signal.lock_days}天` : '灵活'}
              </div>
              <span className="rr-legend mt-1 block text-[9px]">锁定期限</span>
            </div>
            <div>
              <div className="rr-metric-figure text-[18px]">
                {confirmAmount >= 10000 ? '¥1万' : `¥${confirmAmount}`}
              </div>
              <span className="rr-legend mt-1 block text-[9px]">单次上限</span>
            </div>
            <div>
              <div className="rr-metric-figure text-[17px]">{timingShort}</div>
              <span className="rr-legend mt-1 block text-[9px]">操作时机</span>
            </div>
          </div>

          {/* Plain summary strip */}
          <div className="rr-card space-y-1.5">
            <span className="rr-legend">PLAIN GUIDE · 一句话说明</span>
            <p className="text-[14px] leading-relaxed font-semibold text-ink">
              <TermText text={signal.plain_line} />
            </p>
            <p className="text-xs text-ink-secondary">
              <TermText text={signal.net_note} />
            </p>
          </div>

          {/* Unrolled Ribbon + Split Bars */}
          <UnrolledProfileChart
            title="RIBBON UNROLLED · 操作路径展开"
            rangeLabel={`${signal.steps.length} 步实操 · ${signal.amount_hint}`}
            points={stepPoints}
            ramp={ramp}
            dark={dark}
            valueFormatter={(v) => `${v}%`}
            splits={stepSplits}
          />

          {/* Analogy Animation */}
          <div className="rr-card">
            <AnalogyArt analogyId={signal.analogy_id} />
          </div>

          {/* Broker Playbook when applicable */}
          {signal.category === '券商新客' && brokers.length > 0 && (
            <BrokerPlaybook brokers={brokers} compact />
          )}

          {/* LOF Realtime Premium Table */}
          {isLof && lofItems.length > 0 && (
            <div className="rr-card space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="rr-legend">LOF PREMIUM · 实时溢价排行</span>
                <span className="rr-data-mono text-ink-muted">限购状态</span>
              </div>
              <div className="divide-y divide-hairline">
                {lofItems.slice(0, 6).map((l) => (
                  <div key={l.code} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div>
                        <span className="font-bold text-ink">{l.name}</span>
                        <span className="rr-data-mono ml-1.5 text-ink-muted">{l.code}</span>
                      </div>
                      {l.limit_note && (
                        <p className="mt-0.5 truncate text-[11px] text-ink-muted">{l.limit_note}</p>
                      )}
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span
                        className={`rr-metric-figure text-[16px] ${
                          l.premium_pct >= 3.5 ? 'text-poppy' : 'text-ink-secondary'
                        }`}
                      >
                        {l.premium_pct >= 0 ? `+${l.premium_pct}%` : `${l.premium_pct}%`}
                      </span>
                      <span
                        className={`ml-2 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          l.light === 'green'
                            ? 'bg-emerald-tint text-emerald-ink'
                            : 'bg-rose-tint text-rose-ink'
                        }`}
                      >
                        {l.sgzt}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-amber-ink">
                重要提示：QDII 基金净值滞后 1 到 2 天，溢价仅为估算。
              </p>
            </div>
          )}

          {/* Phone Simulator */}
          <div className="rr-card">
            <PhoneSimulator steps={signal.steps} />
          </div>

          {/* One-click Copy Scripts */}
          {signal.scripts && signal.scripts.length > 0 && (
            <div className="rr-card space-y-2.5">
              <span className="rr-legend block">QUICK COPY · 一键复制代码或话术</span>
              {signal.scripts.map((sc, idx) => (
                <div key={idx} className="rr-well space-y-2 rounded-[18px] p-3">
                  <p className="text-xs leading-relaxed text-ink-secondary">{sc.text}</p>
                  <button
                    type="button"
                    onClick={() => handleCopy(sc.label, sc.text)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-pine px-4 text-xs font-bold text-ink-inverse transition-transform active:scale-95"
                  >
                    <Copy className="size-3.5" aria-hidden />
                    <span>{sc.label}</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Risk Boundary */}
          <div className="rr-card bg-surface space-y-1.5">
            <span className="rr-legend text-poppy">RISK BOUNDARY · 风险边界</span>
            <p className="text-xs leading-relaxed text-ink-secondary">
              <TermText text={signal.risk_boundary} />
            </p>
            <p className="flex items-center gap-1 pt-1 text-[11px] text-ink-muted">
              <Lock className="size-3 shrink-0" aria-hidden />
              <span>数据仅存在你手机本地，来源：{signal.source}</span>
            </p>
          </div>
        </div>

        {/* Bottom Fixed 56px Pine CTA / SlideToConfirm + Companion 56px White Disc */}
        <div className="safe-bottom-dock rr-dock-scrim fixed inset-x-0 bottom-0 z-30 mx-auto max-w-[430px] px-[18px] pt-5">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              {isDone ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="rr-cta-pine flex w-full items-center justify-center gap-2 text-[17px]"
                >
                  <Check className="size-5 stroke-[2.8]" aria-hidden />
                  <span>已记入台账 · 返回作战盘</span>
                </button>
              ) : (
                <RibbonSlideToConfirm
                  pendingLabel="写入本机…"
                  successLabel="已记入台账"
                  onConfirm={async () => {
                    onConfirmOrder(signal)
                    onClose()
                  }}
                >
                  {`点击或右滑记录：我已下单 ¥${confirmAmount.toLocaleString()}`}
                </RibbonSlideToConfirm>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                setBookmarked((b) => !b)
                handleCopy('代码', signal.code)
              }}
              aria-label="收藏并复制代码"
              className="flex size-[56px] shrink-0 items-center justify-center rounded-full bg-surface transition-transform active:scale-95"
              style={{ boxShadow: 'var(--rr-shadow-button)' }}
            >
              <Bookmark
                className={`size-5 ${
                  bookmarked ? 'fill-poppy text-poppy' : 'text-poppy'
                }`}
                aria-hidden
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}


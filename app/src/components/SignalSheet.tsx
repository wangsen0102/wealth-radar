import { useEffect } from 'react'
import { Check, Copy, Lock, X } from 'lucide-react'
import { AnalogyArt } from '@/components/AnalogyArt'
import { BrokerPlaybook } from '@/components/BrokerPlaybook'
import { PhoneSimulator } from '@/components/PhoneSimulator'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { GlassSlideToConfirm } from '@/components/liquid-glass/glass-slide-to-confirm'
import { toast } from '@/components/liquid-glass/glass-toast'
import type { BrokerGuide, LofItem, Signal } from '@/types/radar'

interface Props {
  signal: Signal | null
  lofItems: LofItem[]
  brokers: BrokerGuide[]
  isDone: boolean
  onClose: () => void
  onConfirmOrder: (signal: Signal) => void
}

export function SignalSheet({ signal, lofItems, brokers, isDone, onClose, onConfirmOrder }: Props) {
  const { activeTerm } = useGlossary()

  useEffect(() => {
    if (!signal) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !activeTerm) {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [signal, activeTerm, onClose])

  if (!signal) return null

  const handleCopy = async (label: string, text: string) => {
    const cleanLabel = label.replace(/^复制/, '')
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`已复制${cleanLabel}`, { description: '可直接粘贴发送或搜索' })
    } catch {
      toast.info(cleanLabel, { description: text })
    }
  }

  const isLof = signal.category === 'LOF一拖六'
  const confirmAmount = Math.min(10000, signal.max_amount || 10000)

  return (
    <div
      className="modal-scrim fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signal-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="max-h-[88dvh] w-full max-w-[420px] space-y-4 overflow-y-auto rounded-[28px] bg-surface-solid p-5 shadow-modal">
        {/* 标题与关闭 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-extrabold text-emerald-ink">
                {signal.category}
              </span>
              <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-bold text-ink-secondary">
                {signal.venue}
              </span>
            </div>
            <h3 id="signal-sheet-title" className="mt-2 text-lg font-black text-ink">
              {signal.title}
            </h3>
            <p className="mt-0.5 text-xs text-ink-secondary">
              <TermText text={signal.plain_line} />
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭信号详情"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary"
          >
            <X className="size-4.5" aria-hidden />
          </button>
        </div>

        {/* 净收益速览 */}
        <div className="flex items-center justify-between rounded-2xl bg-emerald-tint px-4 py-3">
          <div>
            <span className="block text-xs text-ink-secondary">每 10,000 元扣费后预估净赚</span>
            <span className="mt-0.5 block text-xs text-ink-muted">
              <TermText text={signal.net_note} />
            </span>
          </div>
          <span className="text-2xl font-black text-emerald-ink tabular-nums">
            {signal.net_per_10k !== null ? `¥${signal.net_per_10k.toFixed(2)}` : '看页面'}
          </span>
        </div>

        {/* 1. 比喻动画图解 */}
        <AnalogyArt analogyId={signal.analogy_id} />

        {/* 1.5 如果是券商新客信号，直接展开 5 家实名推荐与防浪费核验 */}
        {signal.category === '券商新客' && brokers.length > 0 && (
          <BrokerPlaybook brokers={brokers} compact />
        )}

        {/* 2. LOF 信号额外展示实时溢价排行表 */}
        {isLof && lofItems.length > 0 && (
          <div className="space-y-2 rounded-2xl bg-surface-subtle p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-ink">全市场 LOF 实时溢价排行</span>
              <span className="text-xs font-semibold text-ink-muted">限购状态</span>
            </div>
            <div className="divide-y divide-line">
              {lofItems.slice(0, 6).map((l) => (
                <div key={l.code} className="flex items-center justify-between gap-2 py-2 text-xs">
                  <div className="min-w-0">
                    <div>
                      <span className="font-bold text-ink">{l.name}</span>
                      <span className="ml-1.5 text-ink-muted tabular-nums">{l.code}</span>
                    </div>
                    {l.limit_note && (
                      <p className="mt-0.5 truncate text-xs text-ink-muted">{l.limit_note}</p>
                    )}
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <span
                      className={`font-black ${
                        l.premium_pct >= 3.5 ? 'text-amber-ink' : 'text-ink-secondary'
                      }`}
                    >
                      {l.premium_pct >= 0 ? `+${l.premium_pct}%` : `${l.premium_pct}%`}
                    </span>
                    <span
                      className={`ml-2 rounded px-1.5 py-0.5 text-xs font-bold ${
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
            <p className="text-xs leading-relaxed text-amber-ink">
              重要提示：QDII 基金净值滞后 1 到 2 天，溢价仅为估算。
            </p>
          </div>
        )}

        {/* 3. 手机按钮一步一图模拟 */}
        <PhoneSimulator steps={signal.steps} />

        {/* 4. 一键复制代码或客户经理话术 */}
        {signal.scripts && signal.scripts.length > 0 && (
          <div className="space-y-2">
            <span className="block text-xs font-extrabold text-ink">一键复制（直接去粘贴）</span>
            {signal.scripts.map((sc, idx) => (
              <div key={idx} className="space-y-2 rounded-2xl bg-surface-subtle p-3">
                <p className="text-xs leading-relaxed text-ink-secondary">{sc.text}</p>
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-jade-deep text-on-brand"
                  icon={<Copy />}
                  iconPosition="start"
                  onClick={() => handleCopy(sc.label, sc.text)}
                >
                  {sc.label}
                </GlassButton>
              </div>
            ))}
          </div>
        )}

        {/* 5. 风险边界一句话 */}
        <div className="rounded-2xl bg-amber-tint px-3.5 py-2.5 text-xs leading-relaxed text-amber-ink">
          <strong className="font-extrabold">风险边界：</strong>
          <TermText text={signal.risk_boundary} />
        </div>

        {/* 6. 滑动确认下单并记入本机台账 */}
        <div className="pt-1">
          {isDone ? (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-emerald-ink">
                <Check className="size-5 stroke-[3]" />
                <span>已记入 3 万元台账</span>
              </div>
              <GlassButton
                size="md"
                material="tinted"
                className="bg-ink text-ink-inverse"
                onClick={onClose}
              >
                返回作战盘
              </GlassButton>
            </div>
          ) : (
            <div className="space-y-2">
              <GlassSlideToConfirm
                size="lg"
                fillClassName="bg-duo-green text-on-duo"
                pendingLabel="写入本机…"
                successLabel="已记入台账"
                onConfirm={async () => {
                  onConfirmOrder(signal)
                  setTimeout(() => onClose(), 850)
                }}
              >
                {`右滑记录：我已下单 ¥${confirmAmount.toLocaleString()}`}
              </GlassSlideToConfirm>
              <p className="flex items-center justify-center gap-1 text-xs text-ink-muted">
                <Lock className="size-3" />
                <span>数据仅存在你手机本地，来源：{signal.source}</span>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { ArrowUpRight, Plus, X, Zap } from 'lucide-react'
import { toast } from '@/components/ribbon/RibbonPrimitives'
import { getTodayStr } from '@/lib/storage'
import type { LedgerEntry, Signal } from '@/types/radar'

interface Props {
  open: boolean
  bestSignal: Signal | null
  onClose: () => void
  onOpenSignal: (signal: Signal) => void
  onQuickAddLedger: (entry: Omit<LedgerEntry, 'id'>) => void
}

export function QuickActionSheet({
  open,
  bestSignal,
  onClose,
  onOpenSignal,
  onQuickAddLedger,
}: Props) {
  const [mode, setMode] = useState<'menu' | 'ledger'>('menu')
  const [platform, setPlatform] = useState('')
  const [category, setCategory] = useState('银行立减金')
  const [amount, setAmount] = useState('')
  const [unlockDate, setUnlockDate] = useState('')
  const [reward, setReward] = useState('')

  // Lock background scroll cleanly while sheet is open
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    const prevOverscroll = document.body.style.overscrollBehavior
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'contain'
    return () => {
      document.body.style.overflow = prevOverflow
      document.body.style.overscrollBehavior = prevOverscroll
    }
  }, [open])

  if (!open) return null

  const resetAndClose = () => {
    setMode('menu')
    onClose()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!platform.trim() || !Number(amount) || Number(amount) <= 0) {
      toast.error('请填写机构名称和大于 0 的本金')
      return
    }
    onQuickAddLedger({
      platform: platform.trim(),
      category,
      amount: Number(amount),
      start_date: getTodayStr(),
      unlock_date: unlockDate,
      expected_reward: Number(reward) || 0,
      status: unlockDate ? 'locked' : 'idle',
      note: '快速记账入口写入',
    })
    toast.success('已写入本机金库台账', {
      description: `${platform.trim()} · ¥${Number(amount).toLocaleString()}`,
    })
    setPlatform('')
    setAmount('')
    setUnlockDate('')
    setReward('')
    resetAndClose()
  }

  return (
    <div
      className={`rr-modal-scrim fixed inset-0 z-[65] flex justify-center overflow-x-hidden overflow-y-auto overscroll-contain p-4 ${
        mode === 'ledger' ? 'items-start pt-10 sm:items-center sm:pt-4' : 'items-end pb-6 sm:items-center'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="快速行动面板"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose()
      }}
    >
      <div
        className="w-full max-w-[386px] min-w-0 overflow-hidden rounded-[24px] bg-surface p-5"
        style={{ boxShadow: 'var(--rr-shadow-modal)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="rr-legend text-poppy">QUICK ACTION · 快速入口</span>
            <h3 className="rr-outing-name mt-0.5 truncate">
              {mode === 'menu' ? '立即执行或记一笔' : '快速记入本机台账'}
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="关闭快速行动"
            className="rr-btn-circle shrink-0"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {mode === 'menu' ? (
          <div className="mt-4 space-y-3">
            {bestSignal && (
              <button
                type="button"
                onClick={() => {
                  onOpenSignal(bestSignal)
                  resetAndClose()
                }}
                className="rr-well flex w-full items-center justify-between gap-3 rounded-[20px] p-4 text-left transition-transform active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Zap className="size-3.5 text-poppy" aria-hidden />
                    <span className="rr-legend text-poppy">今日最高收益作战卡</span>
                  </div>
                  <div className="rr-outing-name mt-1 truncate text-[20px]">{bestSignal.title}</div>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">
                    {bestSignal.code} ·{' '}
                    {bestSignal.net_per_10k !== null
                      ? `每万净赚 ¥${bestSignal.net_per_10k.toFixed(1)}`
                      : bestSignal.amount_hint}
                  </p>
                </div>
                <span className="rr-ramp-run flex size-10 shrink-0 items-center justify-center rounded-full text-white">
                  <ArrowUpRight className="size-5" aria-hidden />
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setMode('ledger')}
              className="rr-cta-pine flex w-full items-center justify-center gap-2 text-[17px]"
            >
              <Plus className="size-5" aria-hidden />
              <span>快速记一笔在途资金</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 min-w-0" noValidate>
            <label className="block min-w-0 space-y-1">
              <span className="text-xs font-bold text-ink-secondary">机构或活动名称</span>
              <input
                type="text"
                placeholder="如：中金30天 / 华泰新客 / 工行立减"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="rr-well h-11 w-full min-w-0 rounded-[14px] px-3.5 text-base font-medium text-ink placeholder:text-ink-muted"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block min-w-0 space-y-1">
                <span className="text-xs font-bold text-ink-secondary">资金类型</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rr-well h-11 w-full min-w-0 rounded-[14px] px-3 text-base font-semibold text-ink"
                >
                  <option value="银行立减金">银行立减金</option>
                  <option value="券商新客">券商新客</option>
                  <option value="国债逆回购">国债逆回购</option>
                  <option value="稳健底仓">稳健底仓</option>
                  <option value="利润复投">利润复投</option>
                </select>
              </label>

              <label className="block min-w-0 space-y-1">
                <span className="text-xs font-bold text-ink-secondary">投入本金 (元)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  placeholder="20000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="rr-well h-11 w-full min-w-0 rounded-[14px] px-3 text-base font-bold text-ink tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block min-w-0 space-y-1">
                <span className="text-xs font-bold text-ink-secondary">到期解冻日</span>
                <input
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  aria-label="到期解冻日"
                  className="rr-well h-11 w-full min-w-0 rounded-[14px] px-3 text-base font-semibold text-ink"
                />
              </label>

              <label className="block min-w-0 space-y-1">
                <span className="text-xs font-bold text-ink-secondary">预计净赚 (元)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="106.03"
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  className="rr-well h-11 w-full min-w-0 rounded-[14px] px-3 text-base font-bold text-ink tabular-nums"
                />
              </label>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setMode('menu')}
                className="rr-well h-12 flex-1 rounded-full text-sm font-bold text-ink"
              >
                返回
              </button>
              <button type="submit" className="rr-cta-pine h-12 flex-1 text-[16px]">
                写入金库
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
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
    toast.success('已写入本机金库台账', { description: `${platform.trim()} · ¥${Number(amount).toLocaleString()}` })
    setPlatform('')
    setAmount('')
    setUnlockDate('')
    setReward('')
    resetAndClose()
  }

  return (
    <div
      className="rr-modal-scrim fixed inset-0 z-[65] flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="快速行动面板"
      onClick={(e) => {
        if (e.target === e.currentTarget) resetAndClose()
      }}
    >
      <div
        className="w-full max-w-[402px] rounded-[24px] bg-surface p-5"
        style={{ boxShadow: 'var(--rr-shadow-modal)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="rr-legend text-poppy">QUICK ACTION · 快速入口</span>
            <h3 className="rr-outing-name mt-0.5">
              {mode === 'menu' ? '立即执行或记一笔' : '快速记入本机台账'}
            </h3>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="关闭快速行动"
            className="rr-btn-circle"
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
          <form onSubmit={handleSubmit} className="mt-4 space-y-3" noValidate>
            <input
              type="text"
              placeholder="机构或活动名称（如：华泰新客 / 工行立减）"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="rr-well h-11 w-full rounded-[14px] px-3.5 text-sm font-medium text-ink placeholder:text-ink-muted"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rr-well h-11 w-full rounded-[14px] px-3 text-xs font-bold text-ink"
              >
                <option value="银行立减金">银行立减金</option>
                <option value="券商新客">券商新客</option>
                <option value="国债逆回购">国债逆回购</option>
                <option value="稳健底仓">稳健底仓</option>
                <option value="利润复投">利润复投</option>
              </select>
              <input
                type="number"
                inputMode="decimal"
                placeholder="投入本金 (元)"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="rr-well h-11 w-full rounded-[14px] px-3.5 text-sm font-bold text-ink tabular-nums"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={unlockDate}
                onChange={(e) => setUnlockDate(e.target.value)}
                aria-label="到期解冻日"
                className="rr-well h-11 w-full rounded-[14px] px-3 text-xs font-bold text-ink"
              />
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                placeholder="预计净赚 (元)"
                value={reward}
                onChange={(e) => setReward(e.target.value)}
                className="rr-well h-11 w-full rounded-[14px] px-3.5 text-sm font-bold text-ink tabular-nums"
              />
            </div>
            <div className="flex gap-2.5 pt-1">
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

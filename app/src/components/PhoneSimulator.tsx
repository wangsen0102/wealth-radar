import { useState } from 'react'
import { ChevronLeft, ChevronRight, Hand } from 'lucide-react'
import type { SignalStep } from '@/types/radar'

interface Props {
  steps: SignalStep[]
}

export function PhoneSimulator({ steps }: Props) {
  const [stepIdx, setStepIdx] = useState(0)
  if (!steps || steps.length === 0) return null

  const safeIdx = Math.min(stepIdx, steps.length - 1)
  const step = steps[safeIdx]

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-extrabold text-ink">手机按钮一步一图模拟</span>
        <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-bold text-ink-secondary tabular-nums">
          {safeIdx + 1} / {steps.length}
        </span>
      </div>

      {/* 仿真手机屏幕框 */}
      <div className="mx-auto max-w-[300px] rounded-[24px] border-2 border-phone-bezel bg-surface-solid p-3">
        <div className="mb-2 flex items-center justify-between border-b border-line pb-1.5">
          <span className="text-xs font-bold text-ink-muted">{step.screen}</span>
          <span className="h-2 w-10 rounded-full bg-surface-subtle" aria-hidden />
        </div>

        <div className="space-y-1.5">
          {step.rows.map((label, rIdx) => {
            const isTarget = rIdx === step.tap
            return (
              <div
                key={rIdx}
                className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs font-bold ${
                  isTarget
                    ? 'sim-tap-pulse bg-emerald-tint text-emerald-ink ring-2 ring-duo-green'
                    : 'bg-surface-subtle text-ink-secondary'
                }`}
              >
                <span>{label}</span>
                {isTarget && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-duo-green px-2 py-0.5 text-xs font-black text-on-duo">
                    <Hand className="size-3" />
                    点这里
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* 步骤说明与翻页 */}
      <p className="rounded-xl bg-surface-subtle px-3 py-2 text-xs leading-relaxed text-ink">
        {step.caption}
      </p>

      {steps.length > 1 && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-bold text-ink"
          >
            <ChevronLeft className="size-4" />
            <span>上一步</span>
          </button>
          <button
            type="button"
            disabled={safeIdx >= steps.length - 1}
            onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-duo-green px-3.5 text-xs font-extrabold text-on-duo"
          >
            <span>下一步</span>
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      <p className="text-center text-xs text-ink-muted">示意图，各券商和银行界面略有差异</p>
    </div>
  )
}

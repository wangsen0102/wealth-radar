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
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="rr-legend">SIMULATOR · 手机按钮一步一图</span>
        <span className="rr-data-mono rr-well rounded-full px-2.5 py-0.5 font-bold text-ink">
          {safeIdx + 1} / {steps.length}
        </span>
      </div>

      {/* Survey Phone Frame */}
      <div className="rr-well mx-auto max-w-[300px] rounded-[22px] p-3">
        <div className="mb-2 flex items-center justify-between border-b border-hairline pb-1.5">
          <span className="rr-data-mono text-ink-secondary">{step.screen}</span>
          <span className="h-1.5 w-8 rounded-full bg-pine/20" aria-hidden />
        </div>

        <div className="space-y-1.5">
          {step.rows.map((label, rIdx) => {
            const isTarget = rIdx === step.tap
            return (
              <div
                key={rIdx}
                className={`flex items-center justify-between rounded-[14px] px-3 py-2 text-xs font-bold ${
                  isTarget
                    ? 'sim-tap-pulse bg-surface text-pine'
                    : 'bg-surface/60 text-ink-secondary'
                }`}
                style={isTarget ? { boxShadow: 'var(--rr-shadow-card)' } : undefined}
              >
                <span>{label}</span>
                {isTarget && (
                  <span className="rr-ramp-run inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold text-white">
                    <Hand className="size-3" />
                    点这里
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </div>

      <p className="rr-well rounded-[14px] px-3 py-2 text-xs leading-relaxed text-ink">
        {step.caption}
      </p>

      {steps.length > 1 && (
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={safeIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            className="rr-well inline-flex min-h-[38px] items-center gap-1 rounded-full px-3.5 text-xs font-bold text-ink"
          >
            <ChevronLeft className="size-4" />
            <span>上一步</span>
          </button>
          <button
            type="button"
            disabled={safeIdx >= steps.length - 1}
            onClick={() => setStepIdx((i) => Math.min(steps.length - 1, i + 1))}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-full bg-pine px-4 text-xs font-bold text-ink-inverse"
          >
            <span>下一步</span>
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      <p className="text-center text-[11px] text-ink-muted">示意图，各券商和银行界面略有差异</p>
    </div>
  )
}

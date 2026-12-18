import { useMemo, useState } from 'react'
import { ChevronDown, ChevronUp, ShieldAlert, Sparkles } from 'lucide-react'
import { TermText } from '@/components/TermDrawer'
import { buildPersonalizedAdvice } from '@/lib/advisor'
import type { DailyData, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  userState: UserLocalState
}

export function RationalAdvisorCard({ data, userState }: Props) {
  const [showAvoid, setShowAvoid] = useState(false)
  const advice = useMemo(() => buildPersonalizedAdvice(data, userState), [data, userState])
  const aiNote = data.ai_advisor_note

  return (
    <section className="rr-card space-y-3.5" aria-label="每日个性化理性投顾">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <span className="rr-legend flex items-center gap-1.5">
            <Sparkles className="size-3 text-emerald-ink" aria-hidden />
            <span>RATIONAL ADVISOR · 基于你本机持仓</span>
          </span>
          <h2 className="rr-outing-name mt-1 text-[21px] leading-tight">
            {aiNote?.headline || advice.headline}
          </h2>
        </div>
        <span className="rr-data-mono shrink-0 rounded-full bg-emerald-tint px-2.5 py-1 font-bold text-emerald-ink whitespace-nowrap">
          {data.meta.ai_mode === 'live_gemini' ? 'AI+本地双引擎' : '4班次实时'}
        </span>
      </div>

      {/* 3 Telemetry Well Tiles */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rr-well rounded-[16px] p-2.5">
          <span className="rr-legend block text-[9px]">已锁稳仓</span>
          <div className="rr-metric-figure mt-1 text-[18px] whitespace-nowrap">
            ¥{Math.round(advice.lockedPrincipal).toLocaleString()}
          </div>
        </div>
        <div className="rr-well rounded-[16px] p-2.5">
          <span className="rr-legend block text-[9px]">可动闲钱</span>
          <div className="rr-metric-figure mt-1 text-[18px] text-sky-ink whitespace-nowrap">
            ¥{Math.round(advice.idleCash).toLocaleString()}
          </div>
        </div>
        <div className="rr-well rounded-[16px] p-2.5">
          <span className="rr-legend block text-[9px]">纯利试错上限</span>
          <div className="rr-metric-figure mt-1 text-[18px] text-emerald-ink whitespace-nowrap">
            ¥{advice.pureProfitTrialCap.toLocaleString()}
          </div>
        </div>
      </div>

      {/* 3 Rational Steps */}
      <div className="space-y-2.5">
        {advice.rationalSteps.map((st, idx) => {
          const dotCls =
            st.tone === 'run'
              ? 'rr-ramp-run'
              : st.tone === 'ride'
              ? 'rr-ramp-ride'
              : 'rr-ramp-hike'
          return (
            <div key={idx} className="rr-well rounded-[18px] p-3">
              <div className="flex items-center gap-2">
                <span
                  className={`flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white ${dotCls}`}
                >
                  {idx + 1}
                </span>
                <span className="rr-legend text-[9.5px] text-pine">{st.badge}</span>
              </div>
              <div className="mt-1.5 text-[13.5px] font-bold leading-snug text-ink">
                <TermText text={st.title} />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                <TermText text={st.detail} />
              </p>
            </div>
          )
        })}
      </div>

      {/* Pure-profit guardrail */}
      <div className="rounded-[14px] bg-emerald-tint px-3 py-2 text-[11.5px] font-semibold leading-relaxed text-emerald-ink">
        {advice.pureProfitRule}
      </div>

      {/* Collapsible Avoid & AI Supplement */}
      {(advice.avoidList.length > 0 || aiNote) && (
        <div className="border-t border-hairline pt-2.5">
          <button
            type="button"
            onClick={() => setShowAvoid((v) => !v)}
            className="flex w-full items-center justify-between text-left text-xs font-bold text-amber-ink"
          >
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="size-3.5 shrink-0" aria-hidden />
              <span>今日理性劝退红线 ({advice.avoidList.length} 项)</span>
            </span>
            {showAvoid ? (
              <ChevronUp className="size-4 shrink-0" aria-hidden />
            ) : (
              <ChevronDown className="size-4 shrink-0" aria-hidden />
            )}
          </button>

          {showAvoid && (
            <div className="mt-2 space-y-1.5">
              {advice.avoidList.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-[12px] bg-amber-tint px-3 py-2 text-xs leading-relaxed text-amber-ink"
                >
                  {item}
                </div>
              ))}
              {aiNote && aiNote.avoid && (
                <div className="rr-well rounded-[12px] px-3 py-2 text-xs leading-relaxed text-ink-secondary">
                  <strong className="text-ink">AI 补充提醒：</strong>
                  {aiNote.avoid}
                </div>
              )}
              {aiNote?.pure_profit_idea && (
                <div className="rounded-[12px] bg-sky-tint px-3 py-2 text-xs leading-relaxed text-sky-ink">
                  <strong>纯利润观察方向：</strong>
                  {aiNote.pure_profit_idea}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

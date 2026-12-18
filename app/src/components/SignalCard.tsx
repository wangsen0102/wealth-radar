import { ArrowUpRight, Check, Flame, ShieldAlert, Timer } from 'lucide-react'
import { TermText } from '@/components/TermDrawer'
import { MiniRibbonThumb } from '@/components/ribbon/MiniRibbonThumb'
import { resolveSignalRamp } from '@/components/ribbon/colorRamps'
import type { Signal } from '@/types/radar'

interface Props {
  signal: Signal
  isDone: boolean
  dark?: boolean
  index?: number
  onSelect: (signal: Signal) => void
}

export function SignalCard({ signal, isDone, dark = false, index = 0, onSelect }: Props) {
  const ramp = isDone ? 'hike' : resolveSignalRamp(signal.category, signal.light)

  const heights = [
    0.26,
    signal.light === 'green' ? 0.68 : 0.42,
    signal.net_per_10k ? Math.min(0.96, 0.35 + signal.net_per_10k / 160) : 0.62,
    0.52,
    signal.lock_days > 14 ? 0.84 : 0.48,
    0.34,
  ]

  const rampDotCls =
    ramp === 'run'
      ? 'rr-ramp-run'
      : ramp === 'ride'
      ? 'rr-ramp-ride'
      : 'rr-ramp-hike'

  const statusText = isDone
    ? '已下单'
    : signal.light === 'green'
    ? '可动手'
    : signal.light === 'yellow'
    ? '备选'
    : '停看'

  const StatusIcon =
    signal.light === 'green' ? Flame : signal.light === 'yellow' ? Timer : ShieldAlert

  const netText =
    signal.net_per_10k !== null && signal.net_per_10k !== undefined
      ? signal.net_per_10k.toFixed(1)
      : null

  return (
    <article
      onClick={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return
        onSelect(signal)
      }}
      className={`rr-card rr-card-interactive w-full cursor-pointer text-left ${
        isDone ? 'opacity-75' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left info column */}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex size-[18px] shrink-0 items-center justify-center rounded-full text-white ${rampDotCls}`}
              aria-hidden
            >
              {isDone ? <Check className="size-2.5 stroke-[3]" /> : <StatusIcon className="size-2.5" />}
            </span>
            <span className="rr-legend truncate">
              {signal.category} · {signal.venue}
            </span>
            <span
              className={`rr-font-mono rounded-full px-2 py-0.5 text-[9.5px] font-semibold whitespace-nowrap ${
                isDone
                  ? 'bg-emerald-tint text-emerald-ink'
                  : signal.light === 'green'
                  ? 'bg-rose-tint text-rose-ink'
                  : signal.light === 'yellow'
                  ? 'bg-sky-tint text-sky-ink'
                  : 'rr-well text-ink-secondary'
              }`}
            >
              {statusText}
            </span>
          </div>

          <h3 className="rr-outing-name mt-1.5 truncate text-[21px]">{signal.title}</h3>

          <div className="mt-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            {netText ? (
              <div className="flex items-baseline">
                <span className="rr-card-figure text-[30px]">¥{netText}</span>
                <span className="ml-1 text-[11.5px] font-semibold text-ink-secondary">/万净赚</span>
              </div>
            ) : (
              <div className="rr-card-figure text-[24px]">按页面实时</div>
            )}

            <span className="rr-data-mono text-ink-secondary">
              {signal.lock_days > 0 ? `锁${signal.lock_days}天` : '灵活'} · {signal.code}
            </span>
          </div>
        </div>

        {/* Right 118x92 mini 3D ribbon thumb */}
        <MiniRibbonThumb ramp={ramp} heights={heights} dark={dark} seed={index + 1} />
      </div>

      {/* Bottom hairline metadata + plain summary */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
        <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-ink-secondary">
          <TermText text={signal.plain_line} />
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSelect(signal)
          }}
          aria-label={`查看 ${signal.title} 详情`}
          className="rr-well inline-flex size-8 shrink-0 items-center justify-center rounded-full text-pine transition-transform active:scale-90"
        >
          <ArrowUpRight className="size-4" aria-hidden />
        </button>
      </div>
    </article>
  )
}

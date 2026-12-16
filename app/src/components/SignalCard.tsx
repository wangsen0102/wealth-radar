import { Check, ChevronRight } from 'lucide-react'
import { TermText } from '@/components/TermDrawer'
import type { Signal } from '@/types/radar'

interface Props {
  signal: Signal
  isDone: boolean
  onSelect: (signal: Signal) => void
}

export function SignalCard({ signal, isDone, onSelect }: Props) {
  const lightDotCls =
    signal.light === 'green'
      ? 'bg-light-go border-light-go-ring'
      : signal.light === 'yellow'
      ? 'bg-light-wait border-light-wait-ring'
      : 'bg-light-stop border-light-stop-ring'

  const lightBadge =
    signal.light === 'green'
      ? { text: '今日可动手', cls: 'bento-cta-go' }
      : signal.light === 'yellow'
      ? { text: '黄灯备选', cls: 'bg-light-wait-tint text-amber-ink' }
      : { text: '红灯停看', cls: 'bg-light-stop-tint text-rose-ink' }

  const netDisplay =
    signal.net_per_10k !== null && signal.net_per_10k !== undefined
      ? `¥${signal.net_per_10k.toFixed(1)}`
      : '看页面'

  const cardSurfaceCls = isDone
    ? 'bento-signal-go opacity-85'
    : signal.light === 'green'
    ? 'bento-signal-go'
    : signal.light === 'red'
    ? 'bento-signal-stop opacity-95'
    : 'bento-signal-wait'

  const isGreen = signal.light === 'green'

  return (
    <article
      onClick={(e) => {
        if (e.target instanceof HTMLElement && e.target.closest('button')) return
        onSelect(signal)
      }}
      className={`w-full cursor-pointer rounded-[24px] border p-4 text-left transition-transform active:scale-[0.99] ${cardSurfaceCls}`}
    >
      {/* 顶部标题行：实色红绿灯圆点 + 标题 + 高对比胶囊按钮 */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={`size-3.5 shrink-0 rounded-full border-2 ${lightDotCls}`}
            aria-hidden
          />
          <h3 className="truncate text-base font-black text-ink">{signal.title}</h3>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onSelect(signal)
            }}
            className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1 text-xs font-extrabold ${
              isDone ? 'bg-emerald-tint text-emerald-ink' : lightBadge.cls
            }`}
          >
            {isDone ? (
              <>
                <Check className="size-3.5 stroke-[3]" aria-hidden />
                <span>已下单</span>
              </>
            ) : (
              <span>{lightBadge.text}</span>
            )}
          </button>
          <ChevronRight className="size-4 text-ink-muted" aria-hidden />
        </div>
      </div>

      {/* 表面只放 4 个核心 Bento 胶囊：代码 / 投多少 / 何时买卖 / 净赚多少 */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-xl bg-surface-solid/80 px-2.5 py-2">
          <span className="block text-xs text-ink-muted">代码或入口</span>
          <strong className="mt-0.5 block truncate text-xs font-extrabold text-ink tabular-nums">
            {signal.code}
          </strong>
        </div>
        <div className="rounded-xl bg-surface-solid/80 px-2.5 py-2">
          <span className="block text-xs text-ink-muted">投多少</span>
          <strong className="mt-0.5 block truncate text-xs font-extrabold text-ink">
            {signal.amount_hint}
          </strong>
        </div>
        <div className="rounded-xl bg-surface-solid/80 px-2.5 py-2">
          <span className="block text-xs text-ink-muted">何时买卖</span>
          <strong className="mt-0.5 block truncate text-xs font-extrabold text-ink">
            {signal.timing}
          </strong>
        </div>
        <div
          className={`rounded-xl px-2.5 py-2 ${
            isGreen ? 'bento-profit-tile' : 'bg-emerald-tint'
          }`}
        >
          <span
            className={`block text-xs ${
              isGreen ? 'bento-profit-label' : 'text-emerald-ink'
            }`}
          >
            每1万扣费净赚
          </span>
          <strong
            className={`mt-0.5 block truncate text-xs font-black tabular-nums ${
              isGreen ? 'text-accent-lime' : 'text-emerald-ink'
            }`}
          >
            {netDisplay}
          </strong>
        </div>
      </div>

      {/* 一句大白话（带虚线的术语点一下 10 秒看懂） */}
      <p className="mt-2.5 text-xs leading-relaxed font-medium text-ink-secondary">
        <TermText text={signal.plain_line} />
      </p>
    </article>
  )
}

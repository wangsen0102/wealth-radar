import { Building2, CheckCircle2, Copy, ExternalLink, Phone, ShieldAlert } from 'lucide-react'
import { TermText } from '@/components/TermDrawer'
import { toast } from '@/components/ribbon/RibbonPrimitives'
import type { BrokerGuide } from '@/types/radar'

const BROKER_CHECKLIST_TEXT =
  '开户前请客户经理书面确认：1. 场内基金/ETF 佣金万0.5免5（无最低5元限制）；2. 场内LOF申购费1折；3. 支持深市一拖六加挂批量申购；4. 当期新客理财真实年化利率、单人额度上限、封闭天数与开户后可买截止日期。'

interface Props {
  brokers: BrokerGuide[]
  compact?: boolean
}

export function BrokerPlaybook({ brokers, compact = false }: Props) {
  if (!brokers || brokers.length === 0) return null

  const handleCopy = async (label: string, text: string, hint?: string) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(`已复制${label}`, { description: hint || text })
    } catch {
      toast.info(label, { description: text })
    }
  }

  return (
    <div className="space-y-3">
      {/* 3-rule Safeguard Card */}
      <div className="rr-card space-y-2.5">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 size-4.5 shrink-0 text-amber-ink" aria-hidden />
          <div className="min-w-0 space-y-1.5">
            <h3 className="text-sm font-bold text-ink">
              实名开户前防浪费 3 条铁律（千万先核实再开）
            </h3>
            <ul className="space-y-1 text-xs leading-relaxed text-ink-secondary">
              <li>
                <strong className="text-ink">1. 终身仅 3 个名额：</strong>
                <TermText text="全市场每人最多开 3 个 A股账户，每家券商新客理财终身仅 1 次；富途是港美股不占名额。" />
              </li>
              <li>
                <strong className="text-ink">2. 别在应用商店盲开：</strong>
                <TermText text="直接点默认链接开户常默认收高佣金且没有免五，先拨官方热线或找持牌经理问清当期真实新客额度再提交。" />
              </li>
              <li>
                <strong className="text-ink">3. 查真伪再加微信：</strong>
                <span>所有自称客户经理的人，必须先用姓名/编号在「中国证券业协会官网」核对在职状态为正常。</span>
              </li>
            </ul>
            <div className="flex flex-wrap gap-2 pt-1.5">
              <button
                type="button"
                onClick={() =>
                  handleCopy('开户必问4条话术', BROKER_CHECKLIST_TEXT, '发给客户经理书面确认后再开户')
                }
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-pine px-3.5 text-xs font-bold text-ink-inverse"
              >
                <Copy className="size-3.5" aria-hidden />
                <span>复制开户核实话术</span>
              </button>
              <a
                href="https://www.sac.net.cn/cyry/rygs/"
                target="_blank"
                rel="noopener noreferrer"
                className="rr-well inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-ink whitespace-nowrap no-underline"
              >
                <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                <span>中国证券业协会验真</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Broker Cards */}
      <div className="space-y-3">
        {(compact ? brokers.slice(0, 4) : brokers).map((b) => (
          <div key={b.id} className="rr-card space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Building2 className="size-4 shrink-0 text-pine" aria-hidden />
                  <span className="rr-outing-name text-[19px]">{b.name}</span>
                  <span className="rounded-full bg-emerald-tint px-2 py-0.5 text-[11px] font-bold text-emerald-ink whitespace-nowrap">
                    {b.slot_badge}
                  </span>
                </div>
                <p className="mt-1 text-xs text-ink-secondary">
                  官方 App：<strong className="text-ink">{b.app_name}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(`${b.name}官方热线`, b.hotline, '建议致电核实当期新客活动')}
                className="rr-well inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold text-ink whitespace-nowrap tabular-nums"
              >
                <Phone className="size-3 shrink-0 text-pine" aria-hidden />
                <span>热线 {b.hotline}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="rr-well rounded-[14px] px-2.5 py-2">
                <span className="rr-legend block text-[9px]">参考年化</span>
                <strong className="rr-metric-figure mt-0.5 block truncate text-[16px] text-emerald-ink">
                  {b.typical_rate}
                </strong>
              </div>
              <div className="rr-well rounded-[14px] px-2.5 py-2">
                <span className="rr-legend block text-[9px]">常见期限</span>
                <strong className="rr-metric-figure mt-0.5 block truncate text-[16px]">
                  {b.typical_term}
                </strong>
              </div>
              <div className="rr-well rounded-[14px] px-2.5 py-2">
                <span className="rr-legend block text-[9px]">常见额度</span>
                <strong className="rr-metric-figure mt-0.5 block truncate text-[16px]">
                  {b.typical_quota}
                </strong>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-ink-secondary">
              <TermText text={b.why_for_you} />
            </p>

            {!compact && (
              <ul className="space-y-1 border-t border-hairline pt-2.5">
                {b.check_items.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-xs leading-relaxed text-ink">
                    <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-ink" aria-hidden />
                    <TermText text={item} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

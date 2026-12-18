import { BookOpen, Landmark, Mountain, Plus, Radar } from 'lucide-react'

export type RibbonTabId = 'radar' | 'tree' | 'academy' | 'vault'

interface Props {
  activeTab: RibbonTabId
  onChangeTab: (tab: RibbonTabId) => void
  onPressStart: () => void
}

const LEFT_TABS: Array<{ id: RibbonTabId; label: string; Icon: typeof Radar }> = [
  { id: 'radar', label: 'TODAY · 作战', Icon: Radar },
  { id: 'tree', label: 'RELIEF · 金树', Icon: Mountain },
]

const RIGHT_TABS: Array<{ id: RibbonTabId; label: string; Icon: typeof Radar }> = [
  { id: 'academy', label: 'ROUTES · 学堂', Icon: BookOpen },
  { id: 'vault', label: 'VAULT · 金库', Icon: Landmark },
]

export function RibbonDock({ activeTab, onChangeTab, onPressStart }: Props) {
  const renderTab = (item: { id: RibbonTabId; label: string; Icon: typeof Radar }) => {
    const selected = activeTab === item.id
    const Icon = item.Icon
    const shortCn = item.label.split('·')[1]?.trim() || item.label
    const engCode = item.label.split('·')[0]?.trim() || ''

    return (
      <button
        key={item.id}
        type="button"
        aria-current={selected ? 'page' : undefined}
        onClick={() => onChangeTab(item.id)}
        className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 py-1 transition-colors ${
          selected ? 'text-pine' : 'text-ink-muted hover:text-ink-secondary'
        }`}
      >
        <Icon className={`size-[19px] ${selected ? 'stroke-[2.3]' : 'stroke-[1.8]'}`} aria-hidden />
        <span className="rr-font-mono text-[9.5px] leading-none font-semibold tracking-[0.5px] whitespace-nowrap">
          {shortCn}
        </span>
        <span className="sr-only">{engCode}</span>
      </button>
    )
  }

  return (
    <nav
      aria-label="底部主导航"
      className="safe-bottom-dock rr-dock-scrim pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-[18px] pt-5 md:sticky"
    >
      <div className="rr-dock-capsule pointer-events-auto flex w-full max-w-[394px] items-center justify-between px-2.5">
        <div className="flex flex-1 items-center justify-around">{LEFT_TABS.map(renderTab)}</div>

        <button
          type="button"
          onClick={onPressStart}
          aria-label="快速行动：记一笔或直达今日最佳信号"
          className="rr-start-disc mx-1.5 flex shrink-0 items-center justify-center"
        >
          <Plus className="size-6 stroke-[2.8]" aria-hidden />
        </button>

        <div className="flex flex-1 items-center justify-around">{RIGHT_TABS.map(renderTab)}</div>
      </div>
    </nav>
  )
}

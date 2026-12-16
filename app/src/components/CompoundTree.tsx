import { getTreeStageInfo } from '@/lib/storage'

interface Props {
  harvestedYuan: number
  lockedPrincipal: number
  embedded?: boolean
}

export function CompoundTree({ harvestedYuan, lockedPrincipal, embedded = false }: Props) {
  const stage = getTreeStageInfo(harvestedYuan)
  const lv = stage.current.level

  // 根据等级和累计利润动态生成树冠叶片、金果子与树干粗细
  const trunkW = 14 + lv * 3
  const canopyRx = 46 + lv * 9
  const canopyRy = 34 + lv * 6
  const fruitCount = Math.min(9, Math.max(0, lv >= 2 ? lv * 1 + Math.floor(harvestedYuan / 80) : 0))

  const fruitCoords = [
    { x: 132, y: 84 },
    { x: 186, y: 76 },
    { x: 158, y: 58 },
    { x: 112, y: 102 },
    { x: 204, y: 100 },
    { x: 152, y: 96 },
    { x: 174, y: 112 },
    { x: 124, y: 66 },
    { x: 192, y: 62 },
  ]

  const svgBlock = (
    <div className={`${embedded ? 'overflow-hidden rounded-2xl bg-surface-solid p-2' : 'my-3 overflow-hidden rounded-2xl bg-surface-subtle p-2'}`}>
      <svg
        viewBox="0 0 320 206"
        className="block h-[206px] w-full"
        role="img"
        aria-label="复利金树数据图"
      >
        {/* 土壤与本金根系区 */}
        <ellipse cx="160" cy="172" rx="126" ry="18" fill="var(--app-emerald-tint)" />
        <path
          d="M160 156 C140 166, 118 174, 96 176 M160 156 C180 166, 202 174, 224 176 M160 158 L160 180"
          stroke="var(--color-jade-deep)"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        {/* 树干 */}
        <rect
          x={160 - trunkW / 2}
          y={156 - (38 + lv * 7)}
          width={trunkW}
          height={42 + lv * 7}
          rx="8"
          fill="var(--color-duo-gold-deep)"
        />

        {/* 树冠（嫩芽以上展开） */}
        {lv === 1 ? (
          <g className="anim-pulse-soft" style={{ transformOrigin: '160px 118px' }}>
            <ellipse cx="148" cy="112" rx="18" ry="10" transform="rotate(-24 148 112)" fill="var(--color-duo-green)" />
            <ellipse cx="172" cy="112" rx="18" ry="10" transform="rotate(24 172 112)" fill="var(--color-duo-green-hi)" />
          </g>
        ) : (
          <g className="anim-pulse-soft" style={{ transformOrigin: '160px 88px' }}>
            <ellipse cx="160" cy="92" rx={canopyRx} ry={canopyRy} fill="var(--color-duo-green)" />
            <ellipse
              cx={160 - canopyRx * 0.42}
              cy="98"
              rx={canopyRx * 0.56}
              ry={canopyRy * 0.65}
              fill="var(--color-jade-mid)"
            />
            <ellipse
              cx={160 + canopyRx * 0.42}
              cy="96"
              rx={canopyRx * 0.56}
              ry={canopyRy * 0.65}
              fill="var(--color-duo-green-hi)"
            />
          </g>
        )}

        {/* 羊毛利润金果子 */}
        {fruitCoords.slice(0, fruitCount).map((pt, i) => (
          <g key={i} className="anim-stagger-fade" style={{ animationDelay: `${i * 0.12}s` }}>
            <circle cx={pt.x} cy={pt.y} r="7.5" fill="var(--color-duo-gold)" stroke="var(--app-surface-solid)" strokeWidth="1.5" />
            <circle cx={pt.x - 2} cy={pt.y - 2} r="2" fill="var(--app-on-brand)" opacity="0.7" />
          </g>
        ))}

        {/* 三处简洁标注 */}
        <text x="160" y="198" textAnchor="middle" fill="var(--app-ink-secondary)" fontSize="10" fontWeight="700">
          树根(稳健本金 ¥{Math.round(lockedPrincipal).toLocaleString()})   树干(底仓生息)   金果(羊毛利润 {fruitCount}颗)
        </text>
      </svg>
    </div>
  )

  if (embedded) return svgBlock

  return (
    <div className="rounded-3xl border border-line bg-surface p-4 shadow-card">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-extrabold text-emerald-ink">
            Lv.{lv} {stage.current.name}
          </span>
          <h2 className="mt-2 text-lg font-black text-ink">你的液态玻璃复利金树</h2>
          <p className="mt-0.5 text-xs text-ink-secondary">{stage.current.desc}</p>
        </div>
        <div className="text-right">
          <span className="block text-xs text-ink-muted">累计已记利润</span>
          <span className="text-xl font-black text-emerald-ink tabular-nums">
            ¥{harvestedYuan.toFixed(2)}
          </span>
        </div>
      </div>

      {/* 数据驱动 SVG 复利树：树根=本金底仓，树干=稳健收益，金果=羊毛利润 */}
      {svgBlock}

      {/* 距下一阶段进度条 */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-ink-secondary">
            {stage.next ? `距离「${stage.next.name}」还差 ¥${stage.needToNext}` : '已达最高森林阶段'}
          </span>
          <span className="text-emerald-ink tabular-nums">{stage.progressPct}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className="progress-bar-fill h-full w-full rounded-full"
            style={{ transform: `scaleX(${Math.max(0.06, stage.progressPct / 100)})` }}
          />
        </div>
      </div>
    </div>
  )
}

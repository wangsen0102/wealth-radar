import { getTreeStageInfo } from '@/lib/storage'

interface Props {
  harvestedYuan: number
  lockedPrincipal: number
  embedded?: boolean
}

export function CompoundTree({ harvestedYuan, lockedPrincipal, embedded = false }: Props) {
  const stage = getTreeStageInfo(harvestedYuan)
  const lv = stage.current.level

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
    <div className={embedded ? 'rr-well overflow-hidden rounded-[18px] p-2' : 'rr-well my-3 overflow-hidden rounded-[18px] p-2'}>
      <svg
        viewBox="0 0 320 206"
        className="block h-[206px] w-full"
        role="img"
        aria-label="复利金树数据图"
      >
        <ellipse cx="160" cy="172" rx="126" ry="18" fill="var(--app-emerald-tint)" />
        <path
          d="M160 156 C140 166, 118 174, 96 176 M160 156 C180 166, 202 174, 224 176 M160 158 L160 180"
          stroke="var(--color-jade-deep)"
          strokeWidth="3.5"
          strokeLinecap="round"
          fill="none"
        />

        <rect
          x={160 - trunkW / 2}
          y={156 - (38 + lv * 7)}
          width={trunkW}
          height={42 + lv * 7}
          rx="8"
          fill="var(--color-duo-gold-deep)"
        />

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

        {fruitCoords.slice(0, fruitCount).map((pt, i) => (
          <g key={i} className="anim-stagger-fade" style={{ animationDelay: `${i * 0.12}s` }}>
            <circle cx={pt.x} cy={pt.y} r="7.5" fill="var(--color-duo-gold)" stroke="var(--app-surface-solid)" strokeWidth="1.5" />
            <circle cx={pt.x - 2} cy={pt.y - 2} r="2" fill="#FFFFFF" opacity="0.7" />
          </g>
        ))}

        <text x="160" y="198" textAnchor="middle" fill="var(--app-ink-secondary)" fontSize="10" fontWeight="700">
          树根(稳健本金 ¥{Math.round(lockedPrincipal).toLocaleString()}) · 树干(底仓生息) · 金果(羊毛 {fruitCount}颗)
        </text>
      </svg>
    </div>
  )

  return svgBlock
}

interface Props {
  value: number
  maxTarget?: number
  label?: string
}

function polarToXY(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToXY(cx, cy, r, startDeg)
  const end = polarToXY(cx, cy, r, endDeg)
  const largeArc = endDeg - startDeg <= 180 ? 0 : 1
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export function TacticalArcDial({ value, maxTarget = 300, label = '每万净赚' }: Props) {
  const size = 122
  const cx = 61
  const cy = 62
  const r = 42
  const startDeg = 235
  const sweepDeg = 250
  const endDeg = startDeg + sweepDeg

  const ratio = Math.min(1, Math.max(0.16, value / Math.max(1, maxTarget)))
  const activeEndDeg = startDeg + sweepDeg * ratio
  const thumb = polarToXY(cx, cy, r, activeEndDeg)

  const ticks = Array.from({ length: 25 }, (_, i) => {
    const deg = startDeg + (i / 24) * sweepDeg
    const p1 = polarToXY(cx, cy, r + 9, deg)
    const p2 = polarToXY(cx, cy, r + 13.5, deg)
    const isMajor = i % 6 === 0
    return { p1, p2, isMajor, key: i }
  })

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
        role="img"
        aria-label={`今日绿灯${label} ¥${value}`}
      >
        <defs>
          <linearGradient id="tacticalDialGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--app-accent-lime)" />
            <stop offset="100%" stopColor="var(--app-accent-tungsten)" />
          </linearGradient>
        </defs>

        {/* 外圈刻度尺 */}
        <g aria-hidden>
          {ticks.map((t) => (
            <line
              key={t.key}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke="var(--app-obsidian-muted)"
              strokeOpacity={t.isMajor ? 0.55 : 0.24}
              strokeWidth={t.isMajor ? 1.8 : 1.1}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* 背景凹槽轨道 */}
        <path
          d={describeArc(cx, cy, r, startDeg, endDeg)}
          fill="none"
          stroke="var(--app-obsidian-muted)"
          strokeOpacity="0.22"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* 发光进度弧 */}
        <path
          d={describeArc(cx, cy, r, startDeg, activeEndDeg)}
          fill="none"
          stroke="url(#tacticalDialGrad)"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* 指示旋钮圆点 */}
        <circle
          cx={thumb.x}
          cy={thumb.y}
          r="5"
          fill="var(--app-obsidian-ink)"
          stroke="var(--app-accent-lime)"
          strokeWidth="2.4"
        />

        {/* 中心极简数字读数 */}
        <text
          x={cx}
          y={cy - 2}
          textAnchor="middle"
          fill="var(--app-obsidian-ink)"
          className="text-xl font-black tabular-nums"
        >
          ¥{value}
        </text>
        <text
          x={cx}
          y={cy + 15}
          textAnchor="middle"
          fill="var(--app-obsidian-muted)"
          className="text-[10px] font-bold"
        >
          {label}
        </text>
      </svg>
    </div>
  )
}

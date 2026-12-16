interface Props {
  backupCount: number
  autoEnabled: boolean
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

export function VaultHardwareDial({ backupCount, autoEnabled }: Props) {
  const size = 104
  const cx = 52
  const cy = 52
  const r = 36
  const startDeg = 225
  const sweepDeg = 270
  const endDeg = startDeg + sweepDeg

  const capped = Math.min(14, Math.max(0, backupCount))
  const ratio = capped === 0 ? 0.14 : Math.max(0.22, capped / 14)
  const activeEndDeg = startDeg + sweepDeg * ratio
  const thumb = polarToXY(cx, cy, r, activeEndDeg)

  const ticks = Array.from({ length: 24 }, (_, i) => {
    const deg = (i / 24) * 360
    const p1 = polarToXY(cx, cy, r + 8, deg)
    const p2 = polarToXY(cx, cy, r + 11.5, deg)
    return { p1, p2, key: i, major: i % 6 === 0 }
  })

  return (
    <div className="relative flex shrink-0 items-center justify-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="overflow-visible select-none"
        role="img"
        aria-label={`本机备份保险箱：已保留 ${capped} 份快照`}
      >
        <defs>
          <linearGradient id="vaultDialGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--app-accent-tungsten)" />
            <stop offset="100%" stopColor="var(--app-accent-lime)" />
          </linearGradient>
        </defs>

        {/* 物理滚花金属刻度圈 */}
        <g aria-hidden>
          {ticks.map((t) => (
            <line
              key={t.key}
              x1={t.p1.x}
              y1={t.p1.y}
              x2={t.p2.x}
              y2={t.p2.y}
              stroke="var(--app-accent-tungsten)"
              strokeOpacity={t.major ? 0.65 : 0.25}
              strokeWidth={t.major ? 1.8 : 1.1}
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* 内凹碳黑表盘底 */}
        <circle
          cx={cx}
          cy={cy}
          r={r - 6}
          fill="var(--app-obsidian-elevated)"
          stroke="var(--app-obsidian-muted)"
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        {/* 轨道底弧 */}
        <path
          d={describeArc(cx, cy, r, startDeg, endDeg)}
          fill="none"
          stroke="var(--app-obsidian-muted)"
          strokeOpacity="0.24"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        {/* 活跃钨金-翡翠弧 */}
        <path
          d={describeArc(cx, cy, r, startDeg, activeEndDeg)}
          fill="none"
          stroke="url(#vaultDialGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />

        <circle
          cx={thumb.x}
          cy={thumb.y}
          r="4"
          fill="var(--app-obsidian-ink)"
          stroke="var(--app-accent-tungsten)"
          strokeWidth="2"
        />

        <circle
          cx={cx}
          cy={cy - 14}
          r="2.8"
          fill={autoEnabled ? 'var(--app-accent-lime)' : 'var(--app-accent-tungsten)'}
        />

        <text
          x={cx}
          y={cy + 3}
          textAnchor="middle"
          fill="var(--app-obsidian-ink)"
          className="text-base font-black tabular-nums"
        >
          {capped}/14
        </text>
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          fill="var(--app-obsidian-muted)"
          className="text-[10px] font-bold"
        >
          日快照
        </text>
      </svg>
    </div>
  )
}

import { useState } from 'react'

export interface SnowballPoint {
  year: number
  safePrincipal: number
  profitPool: number
  snowballTotal: number
  baselineTotal: number
}

interface Props {
  points: SnowballPoint[]
}

function fmtYuan(n: number): string {
  return '¥' + Math.round(n).toLocaleString('zh-CN')
}

export function SnowballChart({ points }: Props) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null)
  if (points.length < 2) return null

  const width = 340
  const height = 196
  const pad = { top: 18, right: 16, bottom: 26, left: 48 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  const maxVal = Math.max(...points.map((p) => p.snowballTotal), 1000)
  const minVal = Math.min(...points.map((p) => p.baselineTotal)) * 0.94
  const span = Math.max(maxVal - minVal, 1000)

  const xOf = (i: number) => pad.left + (i / (points.length - 1)) * plotW
  const yOf = (v: number) => pad.top + plotH - ((v - minVal) / span) * plotH

  const buildCurve = (coords: Array<{ x: number; y: number }>) => {
    let d = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[Math.max(i - 1, 0)]
      const p1 = coords[i]
      const p2 = coords[i + 1]
      const p3 = coords[Math.min(i + 2, coords.length - 1)]
      const cp1x = p1.x + (p2.x - p0.x) / 6
      const cp1y = p1.y + (p2.y - p0.y) / 6
      const cp2x = p2.x - (p3.x - p1.x) / 6
      const cp2y = p2.y - (p3.y - p1.y) / 6
      d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    }
    return d
  }

  const snowCoords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.snowballTotal) }))
  const baseCoords = points.map((p, i) => ({ x: xOf(i), y: yOf(p.baselineTotal) }))
  const snowLine = buildCurve(snowCoords)
  const baseLine = buildCurve(baseCoords)
  const snowArea = `${snowLine} L ${snowCoords[snowCoords.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${snowCoords[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`

  const shownIdx = activeIdx ?? points.length - 1
  const activePoint = points[shownIdx]
  const activeSnow = snowCoords[shownIdx]
  const activeBase = baseCoords[shownIdx]
  const colW = plotW / Math.max(points.length - 1, 1)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-2xl bg-emerald-tint px-3.5 py-2.5 text-xs">
        <div>
          <span className="font-bold text-ink">
            {activePoint.year === 0 ? '起步时刻' : `第 ${activePoint.year} 年末`}
          </span>
          <span className="ml-2 text-ink-muted">
            利润池 {fmtYuan(activePoint.profitPool)}
          </span>
        </div>
        <div className="text-right tabular-nums">
          <span className="font-extrabold text-emerald-ink">
            {fmtYuan(activePoint.snowballTotal)}
          </span>
          <span className="ml-2 font-semibold text-amber-ink">
            +{fmtYuan(activePoint.snowballTotal - activePoint.baselineTotal)}
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="block h-[196px] w-full select-none touch-pan-y"
        role="img"
        aria-label="三层复投雪球增长曲线"
        onMouseLeave={() => setActiveIdx(null)}
      >
        <defs>
          <linearGradient id="duoSnowGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-snow)', stopOpacity: 0.30 }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-snow)', stopOpacity: 0.02 }} />
          </linearGradient>
        </defs>

        {[0, 0.33, 0.66, 1].map((ratio, idx) => {
          const y = pad.top + plotH * (1 - ratio)
          const val = minVal + span * ratio
          const label = val >= 10000 ? `${(val / 10000).toFixed(1)}万` : `${Math.round(val)}`
          return (
            <g key={idx}>
              <line
                x1={pad.left}
                y1={y}
                x2={width - pad.right}
                y2={y}
                stroke="currentColor"
                strokeOpacity={idx === 0 ? 0.16 : 0.09}
                strokeDasharray={idx === 0 ? undefined : '3 4'}
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-ink-muted text-[10px] tabular-nums"
              >
                {label}
              </text>
            </g>
          )
        })}

        {points.map((p, i) => {
          const skip = points.length > 8 ? 2 : 1
          if (i !== 0 && i !== points.length - 1 && i % skip !== 0) return null
          return (
            <text
              key={p.year}
              x={xOf(i)}
              y={height - 6}
              textAnchor="middle"
              className="fill-ink-muted text-[10px] tabular-nums"
            >
              {p.year === 0 ? '起点' : `${p.year}年`}
            </text>
          )
        })}

        <path d={snowArea} fill="url(#duoSnowGrad)" />
        <path
          d={baseLine}
          fill="none"
          style={{ stroke: 'var(--chart-base)' }}
          strokeWidth="2"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <path
          d={snowLine}
          fill="none"
          style={{ stroke: 'var(--chart-snow)' }}
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        <line
          x1={activeSnow.x}
          y1={pad.top}
          x2={activeSnow.x}
          y2={pad.top + plotH}
          style={{ stroke: 'var(--chart-snow)' }}
          strokeOpacity="0.38"
          strokeDasharray="3 3"
        />
        <circle
          cx={activeBase.x}
          cy={activeBase.y}
          r="4"
          style={{ fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-base)' }}
          strokeWidth="2.2"
        />
        <circle
          cx={activeSnow.x}
          cy={activeSnow.y}
          r="5.5"
          style={{ fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-snow)' }}
          strokeWidth="3"
        />

        {points.map((p, idx) => (
          <rect
            key={p.year}
            x={Math.max(pad.left, xOf(idx) - colW / 2)}
            y={pad.top}
            width={colW}
            height={plotH}
            fill="transparent"
            className="cursor-pointer"
            onMouseEnter={() => setActiveIdx(idx)}
            onTouchStart={() => setActiveIdx(idx)}
            onClick={() => setActiveIdx(idx)}
          />
        ))}
      </svg>

      <div className="flex items-center justify-between text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-3.5 rounded-full bg-duo-green" />
            三层复投雪球
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-3.5 rounded-full bg-duo-gold" />
            余额宝躺平 (0.8%)
          </span>
        </div>
        <span>点按年份看明细</span>
      </div>
    </div>
  )
}

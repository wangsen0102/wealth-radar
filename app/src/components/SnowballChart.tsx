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
  const height = 204
  const pad = { top: 20, right: 12, bottom: 26, left: 46 }
  const plotW = width - pad.left - pad.right
  const plotH = height - pad.top - pad.bottom

  const maxVal = Math.max(...points.map((p) => p.snowballTotal), 1000) * 1.04
  const minVal = Math.min(...points.map((p) => p.baselineTotal)) * 0.88
  const span = Math.max(maxVal - minVal, 1000)

  const count = points.length
  const slotW = plotW / count
  const barW = Math.min(20, Math.max(9, slotW * 0.62))
  const xCenter = (i: number) => pad.left + slotW * (i + 0.5)
  const yOf = (v: number) => pad.top + plotH - ((v - minVal) / span) * plotH
  const bottomY = pad.top + plotH

  const basePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xCenter(i).toFixed(1)} ${yOf(p.baselineTotal).toFixed(1)}`)
    .join(' ')

  const shownIdx = activeIdx ?? points.length - 1
  const activePoint = points[shownIdx]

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
        className="block h-[204px] w-full select-none touch-pan-y"
        role="img"
        aria-label="三层复投胶囊柱状增长图"
        onMouseLeave={() => setActiveIdx(null)}
      >
        <defs>
          <linearGradient id="capsuleBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" style={{ stopColor: 'var(--chart-capsule-top)', stopOpacity: 1 }} />
            <stop offset="56%" style={{ stopColor: 'var(--chart-capsule-mid)', stopOpacity: 0.92 }} />
            <stop offset="100%" style={{ stopColor: 'var(--chart-capsule-bot)', stopOpacity: 1 }} />
          </linearGradient>
        </defs>

        {/* 参考横线与万级刻度 */}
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
                strokeOpacity={idx === 0 ? 0.16 : 0.08}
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

        {/* Showcase 2 竖向圆角渐变胶囊柱 */}
        {points.map((p, idx) => {
          const cx = xCenter(idx)
          const topY = yOf(p.snowballTotal)
          const barH = Math.max(barW, bottomY - topY)
          const isSelected = idx === shownIdx
          const skip = points.length > 9 ? 2 : 1
          const showLabel = idx === 0 || idx === points.length - 1 || idx % skip === 0

          return (
            <g
              key={p.year}
              className="cursor-pointer"
              onMouseEnter={() => setActiveIdx(idx)}
              onTouchStart={() => setActiveIdx(idx)}
              onClick={() => setActiveIdx(idx)}
            >
              {/* 背景隐形点击槽 */}
              <rect
                x={pad.left + idx * slotW}
                y={pad.top}
                width={slotW}
                height={plotH}
                fill="transparent"
              />

              {/* 竖向渐变胶囊柱 */}
              <rect
                x={cx - barW / 2}
                y={bottomY - barH}
                width={barW}
                height={barH}
                rx={barW / 2}
                ry={barW / 2}
                fill="url(#capsuleBarGrad)"
                opacity={isSelected ? 1 : 0.56}
              />

              {/* 选中年份顶部发光圆环端点 */}
              {isSelected && (
                <circle
                  cx={cx}
                  cy={bottomY - barH + barW / 2}
                  r={Math.min(4.5, barW * 0.28)}
                  style={{ fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-capsule-mid)' }}
                  strokeWidth="2.2"
                />
              )}

              {showLabel && (
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  className={`text-[10px] tabular-nums ${
                    isSelected ? 'fill-ink font-extrabold' : 'fill-ink-muted'
                  }`}
                >
                  {p.year === 0 ? '起点' : `${p.year}年`}
                </text>
              )}
            </g>
          )
        })}

        {/* 余额宝 0.8% 基准对比虚线 */}
        <path
          d={basePath}
          fill="none"
          style={{ stroke: 'var(--chart-base-line)' }}
          strokeWidth="2.2"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
        <circle
          cx={xCenter(shownIdx)}
          cy={yOf(activePoint.baselineTotal)}
          r="3.8"
          style={{ fill: 'var(--chart-dot-fill)', stroke: 'var(--chart-base-line)' }}
          strokeWidth="2"
        />
      </svg>

      <div className="flex items-center justify-between text-xs text-ink-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-duo-green" />
            三层复投雪球胶囊
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1 w-3.5 rounded-full bg-duo-gold" />
            余额宝躺平 (0.8%)
          </span>
        </div>
        <span>点按胶囊看明细</span>
      </div>
    </div>
  )
}

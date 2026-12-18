import { useId, useMemo } from 'react'
import {
  getRampColors,
  mixWithColor,
  type MovementRamp,
} from '@/components/ribbon/colorRamps'

export interface UnrolledPoint {
  xLabel: string
  value: number
  baseline?: number
}

export interface SplitBarItem {
  label: string
  progress: number // 0..1
  rightText: string
  deltaText?: string
  highlight?: boolean
  ramp?: MovementRamp
}

interface Props {
  title: string
  rangeLabel: string
  points: UnrolledPoint[]
  ramp?: MovementRamp
  dark?: boolean
  valueFormatter?: (v: number) => string
  baselineLabel?: string
  splits?: SplitBarItem[]
}

export function UnrolledProfileChart({
  title,
  rangeLabel,
  points,
  ramp = 'run',
  dark = false,
  valueFormatter = (v) => `${Math.round(v)}`,
  baselineLabel,
  splits,
}: Props) {
  const uid = useId().replace(/:/g, '')
  const rampColors = getRampColors(ramp, dark)

  const chart = useMemo(() => {
    const W = 320
    const H = 104
    const padL = 8
    const padR = 8
    const padT = 18
    const padB = 22
    const plotW = W - padL - padR
    const plotH = H - padT - padB

    if (!points || points.length === 0) {
      return { W, H, areaPath: '', linePath: '', basePath: '', peak: null, ticks: [] }
    }

    const allVals = points.flatMap((p) =>
      p.baseline !== undefined ? [p.value, p.baseline] : [p.value]
    )
    const minVal = Math.min(...allVals) * 0.92
    const maxVal = Math.max(...allVals, minVal + 1)
    const span = Math.max(1, maxVal - minVal)

    const coords = points.map((p, idx) => {
      const x = padL + (points.length === 1 ? plotW / 2 : (idx / (points.length - 1)) * plotW)
      const y = padT + (1 - (p.value - minVal) / span) * plotH
      const yb =
        p.baseline !== undefined
          ? padT + (1 - (p.baseline - minVal) / span) * plotH
          : undefined
      return { x, y, yb, raw: p }
    })

    // Smooth Catmull-Rom / quadratic spline
    const buildCurve = (pts: Array<{ x: number; y: number }>) => {
      if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
      let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i]
        const p1 = pts[i + 1]
        const mx = ((p0.x + p1.x) / 2).toFixed(1)
        const my = ((p0.y + p1.y) / 2).toFixed(1)
        d += ` Q ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} ${mx} ${my}`
      }
      const last = pts[pts.length - 1]
      d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`
      return d
    }

    const linePath = buildCurve(coords)
    const bottomY = H - padB
    const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${bottomY} L ${coords[0].x.toFixed(1)} ${bottomY} Z`

    const hasBaseline = coords.every((c) => c.yb !== undefined)
    const basePath = hasBaseline
      ? buildCurve(coords.map((c) => ({ x: c.x, y: c.yb! })))
      : ''

    let peakIdx = 0
    for (let i = 1; i < coords.length; i++) {
      if (coords[i].raw.value > coords[peakIdx].raw.value) peakIdx = i
    }

    const tickIndices =
      coords.length <= 4
        ? coords.map((_, i) => i)
        : [0, Math.floor((coords.length - 1) / 3), Math.floor(((coords.length - 1) * 2) / 3), coords.length - 1]

    const ticks = tickIndices.map((idx) => ({
      x: coords[idx].x,
      label: coords[idx].raw.xLabel,
    }))

    return {
      W,
      H,
      bottomY,
      areaPath,
      linePath,
      basePath,
      peak: coords[peakIdx],
      ticks,
    }
  }, [points])

  const crestLine = mixWithColor(rampColors.high, '#FFFFFF', dark ? 0.35 : 0.65)
  const meltBase = dark ? '#15231F' : '#FFFFFF'

  return (
    <div className="rr-card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="rr-legend">{title}</span>
        <span className="rr-data-mono text-ink-secondary">{rangeLabel}</span>
      </div>

      <svg
        viewBox={`0 0 ${chart.W} ${chart.H}`}
        className="block w-full overflow-visible"
        role="img"
        aria-label={title}
      >
        <defs>
          <linearGradient id={`unroll-fill-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={rampColors.high} stopOpacity="0.92" />
            <stop offset="55%" stopColor={rampColors.low} stopOpacity="0.72" />
            <stop offset="100%" stopColor={meltBase} stopOpacity="0.12" />
          </linearGradient>
        </defs>

        {chart.areaPath && <path d={chart.areaPath} fill={`url(#unroll-fill-${uid})`} />}

        {chart.basePath && (
          <path
            d={chart.basePath}
            fill="none"
            stroke={dark ? '#9DB0AC' : '#56696A'}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
        )}

        {chart.linePath && (
          <path
            d={chart.linePath}
            fill="none"
            stroke={crestLine}
            strokeWidth="2"
            strokeLinecap="round"
          />
        )}

        {/* Axis baseline */}
        <line
          x1="8"
          y1={chart.bottomY}
          x2={chart.W - 8}
          y2={chart.bottomY}
          stroke="var(--rr-hairline)"
          strokeWidth="1"
        />

        {/* Ringed dot at peak */}
        {chart.peak && (
          <g>
            <circle
              cx={chart.peak.x}
              cy={chart.peak.y}
              r="4"
              fill="#FFFFFF"
              stroke="var(--rr-primary)"
              strokeWidth="1.8"
            />
            <text
              x={Math.min(chart.W - 28, Math.max(28, chart.peak.x))}
              y={Math.max(10, chart.peak.y - 8)}
              textAnchor="middle"
              fill="var(--rr-ink)"
              fontSize="9.5"
              fontWeight="700"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {valueFormatter(chart.peak.raw.value)}
            </text>
          </g>
        )}

        {/* Mono ticks */}
        {chart.ticks.map((tk, i) => (
          <text
            key={i}
            x={tk.x}
            y={chart.H - 4}
            textAnchor={i === 0 ? 'start' : i === chart.ticks.length - 1 ? 'end' : 'middle'}
            fill="var(--rr-tertiary)"
            fontSize="9"
            fontWeight="500"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            {tk.label}
          </text>
        ))}
      </svg>

      {baselineLabel && (
        <div className="flex items-center justify-end gap-3 text-[11px] text-ink-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="inline-block h-1 w-3 rounded-full"
              style={{ backgroundColor: rampColors.high }}
            />
            <span>复利雪球</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-3 border-t-2 border-dashed border-ink-secondary" />
            <span>{baselineLabel}</span>
          </span>
        </div>
      )}

      {/* Split Bars (7pt capsules on well track) */}
      {splits && splits.length > 0 && (
        <div className="space-y-2.5 border-t border-hairline pt-3">
          {splits.map((sp, i) => {
            const pct = Math.max(6, Math.min(100, Math.round(sp.progress * 100)))
            const barRamp = sp.highlight
              ? 'rr-ramp-run'
              : sp.ramp === 'ride'
              ? 'rr-ramp-ride'
              : sp.ramp === 'hike'
              ? 'rr-ramp-hike'
              : ''
            return (
              <div key={i} className="grid grid-cols-[minmax(0,1.35fr)_1fr_auto_auto] items-center gap-2">
                <span className="rr-data-mono truncate text-ink-secondary">
                  {sp.label}
                </span>
                <div className="rr-well h-[7px] overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      barRamp ? barRamp : 'bg-pine'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="rr-metric-figure whitespace-nowrap text-right text-[14px]">
                  {sp.rightText}
                </span>
                {sp.deltaText ? (
                  <span
                    className={`rr-data-mono whitespace-nowrap text-right text-[10px] ${
                      sp.highlight ? 'font-bold text-poppy' : 'text-ink-muted'
                    }`}
                  >
                    {sp.deltaText}
                  </span>
                ) : (
                  <span className="w-0" aria-hidden />
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

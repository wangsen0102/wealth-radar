import { useId, useMemo } from 'react'
import {
  mixWithColor,
  sampleRamp,
  type MovementRamp,
} from '@/components/ribbon/colorRamps'

interface Props {
  ramp: MovementRamp
  heights?: number[] // 5-8 control points in 0..1
  dark?: boolean
  seed?: number
}

export function MiniRibbonThumb({
  ramp,
  heights = [0.35, 0.72, 0.56, 0.88, 0.44, 0.65],
  dark = false,
  seed = 1,
}: Props) {
  const uid = useId().replace(/:/g, '')

  const segments = useMemo(() => {
    const N = 46
    const w = 118
    const h = 92
    const cx = w * 0.5
    const cy = 62
    const rx = 44
    const ry = 18.5
    const maxWall = 36
    const meltTarget = dark ? '#15231F' : '#FFFFFF'

    const pts: Array<{ px: number; py: number; ph: number; norm: number }> = []
    for (let i = 0; i < N; i++) {
      const t = i / N
      const a = t * Math.PI * 2 + seed * 0.65
      const rMod = 0.64 + 0.12 * Math.sin(a * 2 + seed)
      const pos = t * heights.length
      const i0 = Math.floor(pos) % heights.length
      const i1 = (i0 + 1) % heights.length
      const frac = pos - Math.floor(pos)
      const s = frac * frac * (3 - 2 * frac)
      const val = Math.max(0.18, Math.min(1, heights[i0] * (1 - s) + heights[i1] * s))
      pts.push({
        px: cx + Math.cos(a) * rx * rMod,
        py: cy + Math.sin(a) * ry * rMod,
        ph: val * maxWall,
        norm: val,
      })
    }

    const segs: Array<{
      id: number
      depth: number
      poly: string
      crest: string
      topCol: string
      botCol: string
      crestCol: string
    }> = []

    const sunX = 0.76
    const sunY = -0.65

    for (let i = 0; i < N; i++) {
      const p0 = pts[i]
      const p1 = pts[(i + 1) % N]
      const dx = p1.px - p0.px
      const dy = p1.py - p0.py
      const len = Math.hypot(dx, dy) || 1
      const dot = (dy / len) * sunX + (-dx / len) * sunY

      const baseCol = sampleRamp(ramp, (p0.norm + p1.norm) * 0.5, dark)
      const lit =
        dot > 0
          ? mixWithColor(baseCol, '#FFFFFF', dot * 0.2)
          : mixWithColor(baseCol, '#0B1614', Math.abs(dot) * 0.24)
      const bot = mixWithColor(lit, meltTarget, 0.48)
      const crestCol = mixWithColor(lit, '#FFFFFF', dark ? 0.42 : 0.66)

      segs.push({
        id: i,
        depth: (p0.py + p1.py) * 0.5,
        poly: `${p0.px.toFixed(1)},${p0.py.toFixed(1)} ${p0.px.toFixed(1)},${(
          p0.py - p0.ph
        ).toFixed(1)} ${p1.px.toFixed(1)},${(p1.py - p1.ph).toFixed(1)} ${p1.px.toFixed(
          1
        )},${p1.py.toFixed(1)}`,
        crest: `M${p0.px.toFixed(1)},${(p0.py - p0.ph).toFixed(1)} L${p1.px.toFixed(
          1
        )},${(p1.py - p1.ph).toFixed(1)}`,
        topCol: lit,
        botCol: bot,
        crestCol,
      })
    }

    segs.sort((a, b) => a.depth - b.depth)
    return segs
  }, [heights, ramp, dark, seed])

  return (
    <div
      className="rr-well relative h-[92px] w-[118px] shrink-0 overflow-hidden rounded-[20px]"
      aria-hidden
    >
      <svg viewBox="0 0 118 92" className="block h-full w-full">
        <defs>
          {segments.map((s) => (
            <linearGradient key={s.id} id={`mr-${uid}-${s.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.topCol} />
              <stop offset="100%" stopColor={s.botCol} />
            </linearGradient>
          ))}
        </defs>

        {/* Mini plinth disc & side */}
        <ellipse
          cx="59"
          cy="66"
          rx="45"
          ry="19"
          fill={dark ? '#0A1311' : 'rgba(18, 53, 107, 0.12)'}
        />
        <ellipse
          cx="59"
          cy="62"
          rx="45"
          ry="19"
          fill={dark ? '#1C2D28' : '#FFFFFF'}
        />
        <ellipse
          cx="59"
          cy="62"
          rx="32"
          ry="13.5"
          fill="none"
          stroke={dark ? 'rgba(238,243,236,0.12)' : 'rgba(14,42,38,0.09)'}
          strokeDasharray="1.5 3.5"
          strokeWidth="0.7"
        />

        {/* Painter-sorted ribbon segments */}
        {segments.map((s) => (
          <g key={s.id}>
            <polygon points={s.poly} fill={`url(#mr-${uid}-${s.id})`} />
            <path d={s.crest} stroke={s.crestCol} strokeWidth="1.3" strokeLinecap="round" />
          </g>
        ))}
      </svg>
    </div>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  getRampColors,
  lerpColor,
  mixWithColor,
  sampleRamp,
  type MovementRamp,
} from '@/components/ribbon/colorRamps'

export interface RibbonPoint {
  height: number // 0..1 normalized altitude
  label?: string
  ramp?: MovementRamp
}

interface Props {
  points: RibbonPoint[]
  ramp?: MovementRamp
  dark?: boolean
  variant?: 'hero' | 'detail'
  flagTitle?: string
  flagSubtitle?: string
  trailheadCaption?: string
  emptyCaption?: string
  initialYaw?: number
}

interface SegmentDraw {
  depth: number
  x0: number
  y0: number
  h0: number
  x1: number
  y1: number
  h1: number
  topColor: string
  footColor: string
  crestColor: string
  isKmTick: boolean
}

export function RibbonPlinth3D({
  points,
  ramp = 'run',
  dark = false,
  variant = 'hero',
  flagTitle,
  flagSubtitle,
  trailheadCaption,
  emptyCaption = 'NO TRACK YET · 暂无可执行赛道',
  initialYaw = 0,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [yaw, setYaw] = useState(initialYaw)
  const dragRef = useRef<{ active: boolean; startX: number; startYaw: number }>({
    active: false,
    startX: 0,
    startYaw: 0,
  })
  const [flagPos, setFlagPos] = useState<{ x: number; y: number; dotColor: string } | null>(null)
  const [trailPos, setTrailPos] = useState<{ x: number; y: number } | null>(null)

  const heightPx = variant === 'hero' ? 320 : 256

  // Resample input series into 200 smooth closed/looped path points
  const resampled = useMemo(() => {
    const N = 200
    if (!points || points.length === 0) return []

    const raw = points.map((p) => Math.max(0.14, Math.min(1, p.height)))
    const out: Array<{ angle: number; radius: number; h: number; ramp: MovementRamp }> = []

    for (let i = 0; i < N; i++) {
      const t = i / N
      const theta = t * Math.PI * 2 - Math.PI * 0.45
      // Organic survey loop path on plinth
      const radialMod =
        0.58 +
        0.13 * Math.sin(theta * 2 + 0.4) +
        0.07 * Math.cos(theta * 3 - 0.8) +
        0.04 * Math.sin(theta * 5 + 0.2)

      // Smooth cubic interpolation along input heights
      const pos = t * raw.length
      const i0 = Math.floor(pos) % raw.length
      const i1 = (i0 + 1) % raw.length
      const frac = pos - Math.floor(pos)
      const smoothFrac = frac * frac * (3 - 2 * frac)
      const hBase = raw[i0] * (1 - smoothFrac) + raw[i1] * smoothFrac
      // Add subtle topographic wave so single-item ribbons still sculpt gracefully
      const topo = 0.08 * Math.sin(theta * 3 + 0.7) + 0.05 * Math.cos(theta * 2 - 0.3)
      const h = Math.max(0.15, Math.min(1, hBase + topo * (raw.length <= 2 ? 1.4 : 0.45)))

      const pRamp = points[i0]?.ramp || ramp
      out.push({ angle: theta, radius: radialMod, h, ramp: pRamp })
    }
    return out
  }, [points, ramp])

  useEffect(() => {
    setYaw(initialYaw)
  }, [initialYaw])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = containerRef.current
    if (!canvas || !wrap) return

    const render = () => {
      const width = wrap.clientWidth || 366
      const height = heightPx
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5)

      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, width, height)

      const pitch = 0.42
      const cx = width * 0.5
      const rx = Math.min(width * 0.43, variant === 'hero' ? 166 : 144)
      const ry = rx * pitch
      const cy = variant === 'hero' ? height * 0.63 : height * 0.64
      const sideH = variant === 'hero' ? 13 : 11
      const maxRibbonH = variant === 'hero' ? 106 : 86

      const plinthTopStart = dark ? '#1E302B' : '#FFFFFF'
      const plinthTopEnd = dark ? '#14231F' : '#F3F6F0'
      const wallA = dark ? '#162421' : '#CBD6D2'
      const wallB = dark ? '#223631' : '#EEF2EC'
      const wallC = dark ? '#192925' : '#DDE5DF'
      const ringColor = dark ? 'rgba(238, 243, 236, 0.13)' : 'rgba(14, 42, 38, 0.10)'
      const tickColor = dark ? 'rgba(238, 243, 236, 0.24)' : 'rgba(14, 42, 38, 0.20)'
      const tickStrongColor = dark ? 'rgba(238, 243, 236, 0.50)' : 'rgba(14, 42, 38, 0.44)'
      const shadowColor = dark ? 'rgba(0, 0, 0, 0.42)' : 'rgba(18, 53, 107, 0.17)'
      const contactShadow = dark ? 'rgba(0, 0, 0, 0.48)' : 'rgba(18, 53, 107, 0.14)'
      const meltTarget = dark ? '#15231F' : '#FFFFFF'

      // 1. Soft blue contact shadow below plinth
      ctx.save()
      ctx.filter = 'blur(12px)'
      ctx.fillStyle = contactShadow
      ctx.beginPath()
      ctx.ellipse(cx - 4, cy + sideH + 8, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // 2. Plinth extruded side wall (13pt)
      ctx.save()
      const wallGrad = ctx.createLinearGradient(cx - rx, cy, cx + rx, cy)
      wallGrad.addColorStop(0, wallA)
      wallGrad.addColorStop(0.55, wallB)
      wallGrad.addColorStop(1, wallC)
      ctx.fillStyle = wallGrad
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false)
      ctx.lineTo(cx - rx, cy + sideH)
      ctx.ellipse(cx, cy + sideH, rx, ry, 0, Math.PI, 0, true)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      // 3. Plinth top face
      ctx.save()
      const topGrad = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry)
      topGrad.addColorStop(0, plinthTopStart)
      topGrad.addColorStop(1, plinthTopEnd)
      ctx.fillStyle = topGrad
      ctx.beginPath()
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()

      // Clip interior for rings, ticks, N marker, and ribbon shadow
      ctx.clip()

      // Three dotted survey rings
      ctx.strokeStyle = ringColor
      ctx.lineWidth = 0.85
      ctx.setLineDash([1.5, 4.5])
      ;[0.38, 0.62, 0.84].forEach((scale) => {
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx * scale, ry * scale, 0, 0, Math.PI * 2)
        ctx.stroke()
      })
      ctx.setLineDash([])

      // 72 bearing ticks along the outer rim
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2 + yaw * 0.25
        const isMajor = i % 6 === 0
        const innerScale = isMajor ? 0.90 : 0.945
        const outerScale = 0.985
        ctx.strokeStyle = isMajor ? tickStrongColor : tickColor
        ctx.lineWidth = isMajor ? 1.2 : 0.8
        ctx.beginPath()
        ctx.moveTo(cx + Math.cos(a) * rx * innerScale, cy + Math.sin(a) * ry * innerScale)
        ctx.lineTo(cx + Math.cos(a) * rx * outerScale, cy + Math.sin(a) * ry * outerScale)
        ctx.stroke()
      }

      // Mono 'N' at far north edge
      const northAngle = -Math.PI / 2 + yaw * 0.25
      ctx.fillStyle = tickStrongColor
      ctx.font = '600 10px "JetBrains Mono", ui-monospace, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('N', cx + Math.cos(northAngle) * rx * 0.81, cy + Math.sin(northAngle) * ry * 0.81)

      if (resampled.length === 0) {
        ctx.restore()
        setFlagPos(null)
        setTrailPos(null)
        return
      }

      // Compute projected 3D base & altitude points
      const worldPts = resampled.map((pt) => {
        const a = pt.angle + yaw
        const px = cx + Math.cos(a) * rx * pt.radius
        const py = cy + Math.sin(a) * ry * pt.radius
        const ph = pt.h * maxRibbonH
        return { px, py, ph, h: pt.h, ramp: pt.ramp, angle: a }
      })

      // 4. Cast single flattened blue shadow skewed toward viewer's left
      ctx.save()
      ctx.filter = 'blur(2.5px)'
      ctx.fillStyle = shadowColor
      ctx.beginPath()
      for (let i = 0; i < worldPts.length; i++) {
        const p = worldPts[i]
        const sx = p.px - p.ph * 0.56
        const sy = p.py + p.ph * 0.22
        if (i === 0) ctx.moveTo(sx, sy)
        else ctx.lineTo(sx, sy)
      }
      for (let i = worldPts.length - 1; i >= 0; i--) {
        const p = worldPts[i]
        ctx.lineTo(p.px, p.py)
      }
      ctx.closePath()
      ctx.fill()
      ctx.restore()
      ctx.restore() // end plinth clip so ribbon extrudes cleanly above rim

      // 5. Build 200 painter-sorted wall segments
      // Low sun sits top-right: light vector (0.76, -0.65)
      const sunX = 0.76
      const sunY = -0.65
      const segments: SegmentDraw[] = []

      for (let i = 0; i < worldPts.length; i++) {
        const p0 = worldPts[i]
        const p1 = worldPts[(i + 1) % worldPts.length]
        const dx = p1.px - p0.px
        const dy = p1.py - p0.py
        const len = Math.hypot(dx, dy) || 1
        // Wall normal in screen space
        const nx = dy / len
        const ny = -dx / len
        const dotSun = nx * sunX + ny * sunY

        const baseColor = sampleRamp(p0.ramp, (p0.h + p1.h) * 0.5, dark)
        let litColor = baseColor
        if (dotSun > 0) {
          litColor = mixWithColor(baseColor, '#FFFFFF', dotSun * 0.20)
        } else {
          litColor = mixWithColor(baseColor, '#0B1614', Math.abs(dotSun) * 0.24)
        }

        const footColor = mixWithColor(litColor, meltTarget, 0.46)
        const crestColor = mixWithColor(litColor, '#FFFFFF', dark ? 0.45 : 0.68)

        segments.push({
          depth: (p0.py + p1.py) * 0.5,
          x0: p0.px,
          y0: p0.py,
          h0: p0.ph,
          x1: p1.px,
          y1: p1.py,
          h1: p1.ph,
          topColor: litColor,
          footColor,
          crestColor,
          isKmTick: i % 20 === 0,
        })
      }

      segments.sort((a, b) => a.depth - b.depth)

      for (const seg of segments) {
        const midX = (seg.x0 + seg.x1) * 0.5
        const topY = Math.min(seg.y0 - seg.h0, seg.y1 - seg.h1)
        const botY = Math.max(seg.y0, seg.y1)
        const grad = ctx.createLinearGradient(midX, topY, midX, botY)
        grad.addColorStop(0, seg.topColor)
        grad.addColorStop(1, seg.footColor)

        ctx.fillStyle = grad
        ctx.beginPath()
        ctx.moveTo(seg.x0, seg.y0)
        ctx.lineTo(seg.x0, seg.y0 - seg.h0)
        ctx.lineTo(seg.x1, seg.y1 - seg.h1)
        ctx.lineTo(seg.x1, seg.y1)
        ctx.closePath()
        ctx.fill()
        // Seal subpixel hairline gaps between adjacent segments
        ctx.strokeStyle = grad
        ctx.lineWidth = 0.7
        ctx.stroke()

        // 1.5pt pale crest edge
        ctx.strokeStyle = seg.crestColor
        ctx.lineWidth = 1.6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(seg.x0, seg.y0 - seg.h0)
        ctx.lineTo(seg.x1, seg.y1 - seg.h1)
        ctx.stroke()

        // Short white distance/step ticks along crest
        if (seg.isKmTick) {
          ctx.strokeStyle = dark ? 'rgba(238, 243, 236, 0.75)' : 'rgba(255, 255, 255, 0.88)'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.moveTo(seg.x0, seg.y0 - seg.h0)
          ctx.lineTo(seg.x0, seg.y0 - seg.h0 + 6.5)
          ctx.stroke()
        }
      }

      // 6. Find summit point & front trailhead point for DOM flag/caption overlay
      let summitIdx = 0
      let frontIdx = 0
      for (let i = 1; i < worldPts.length; i++) {
        if (worldPts[i].h > worldPts[summitIdx].h) summitIdx = i
        if (worldPts[i].py > worldPts[frontIdx].py) frontIdx = i
      }

      const summit = worldPts[summitIdx]
      const summitDotColor = getRampColors(summit.ramp, dark).high
      const summitTopY = summit.py - summit.ph

      // 1pt pine stem + ringed white dot at summit
      ctx.strokeStyle = dark ? '#EEF3EC' : '#0E2A26'
      ctx.lineWidth = 1.1
      ctx.beginPath()
      ctx.moveTo(summit.px, summitTopY)
      ctx.lineTo(summit.px, Math.max(26, summitTopY - 22))
      ctx.stroke()

      ctx.fillStyle = '#FFFFFF'
      ctx.strokeStyle = dark ? '#EEF3EC' : '#0E2A26'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(summit.px, summitTopY, 3.6, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      // Trailhead ringed dot & dashed leader off front rim
      const trail = worldPts[frontIdx]
      ctx.fillStyle = '#FFFFFF'
      ctx.strokeStyle = dark ? '#EEF3EC' : '#0E2A26'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(trail.px, trail.py, 3.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()

      if (trailheadCaption) {
        const dropY = Math.min(height - 20, cy + ry + sideH + 22)
        ctx.strokeStyle = dark ? 'rgba(238, 243, 236, 0.45)' : 'rgba(14, 42, 38, 0.42)'
        ctx.lineWidth = 1
        ctx.setLineDash([2.2, 3.2])
        ctx.beginPath()
        ctx.moveTo(trail.px, trail.py + 4)
        ctx.lineTo(trail.px, dropY - 8)
        ctx.stroke()
        ctx.setLineDash([])
        setTrailPos({ x: trail.px, y: dropY })
      } else {
        setTrailPos(null)
      }

      setFlagPos({
        x: Math.max(82, Math.min(width - 82, summit.px)),
        y: Math.max(10, summitTopY - 54),
        dotColor: summitDotColor,
      })
    }

    render()
    const observer = new ResizeObserver(render)
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [resampled, dark, variant, heightPx, yaw, trailheadCaption])

  return (
    <div
      ref={containerRef}
      className="relative w-full touch-pan-y select-none"
      style={{ height: `${heightPx}px` }}
      onPointerDown={(e) => {
        dragRef.current = { active: true, startX: e.clientX, startYaw: yaw }
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active) return
        const dx = e.clientX - dragRef.current.startX
        setYaw(dragRef.current.startYaw + dx * 0.008)
      }}
      onPointerUp={() => {
        dragRef.current.active = false
      }}
      onPointerCancel={() => {
        dragRef.current.active = false
      }}
    >
      <canvas ref={canvasRef} className="block h-full w-full cursor-grab active:cursor-grabbing" />

      {/* Summit white flag (10px radius, 5pt ramp pip) */}
      {points.length > 0 && flagTitle && flagPos && (
        <div
          className="pointer-events-none absolute max-w-[calc(100%-24px)] -translate-x-1/2 overflow-hidden rounded-[10px] bg-surface px-2.5 py-1.5"
          style={{
            left: `${flagPos.x}px`,
            top: `${flagPos.y}px`,
            boxShadow: 'var(--rr-shadow-button)',
          }}
        >
          <div className="flex min-w-0 items-center gap-1.5 whitespace-nowrap">
            <span
              className="size-[5px] shrink-0 rounded-full"
              style={{ backgroundColor: flagPos.dotColor }}
              aria-hidden
            />
            <span className="rr-font-condensed truncate text-[15px] leading-none font-bold text-ink">
              {flagTitle}
            </span>
          </div>
          {flagSubtitle && (
            <div className="rr-legend mt-0.5 truncate text-[9.5px] whitespace-nowrap">{flagSubtitle}</div>
          )}
        </div>
      )}

      {/* Trailhead mono caption */}
      {points.length > 0 && trailheadCaption && trailPos && (
        <div
          className="rr-legend pointer-events-none absolute -translate-x-1/2 text-[9.5px] whitespace-nowrap"
          style={{ left: `${trailPos.x}px`, top: `${trailPos.y - 4}px` }}
        >
          {trailheadCaption}
        </div>
      )}

      {/* Empty outing state */}
      {points.length === 0 && (
        <div className="pointer-events-none absolute inset-x-0 bottom-8 text-center">
          <span className="rr-legend text-[10px]">{emptyCaption}</span>
        </div>
      )}
    </div>
  )
}

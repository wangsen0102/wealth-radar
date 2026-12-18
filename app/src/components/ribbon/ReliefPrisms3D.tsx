import { useId, useMemo, useState } from 'react'
import {
  getRampColors,
  mixWithColor,
  sampleRamp,
  type MovementRamp,
} from '@/components/ribbon/colorRamps'

export interface PrismCell {
  id: string
  row: number // 0..rows-1
  col: number // 0..cols-1
  value: number // 0 => rest/flat tile; <0 => dashed future tile
  normHeight: number // 0..1
  ramp: MovementRamp
  title: string
  subtitle: string
}

interface Props {
  cells: PrismCell[]
  rows?: number
  cols?: number
  colLabels?: string[]
  rowLabels?: string[]
  dark?: boolean
  peakTitle?: string
  peakSubtitle?: string
}

export function ReliefPrisms3D({
  cells,
  rows = 5,
  cols = 7,
  colLabels = ['1月', '3月', '5月', '7月', '9月', '11月', '12月'],
  rowLabels = ['Y1', 'Y2', 'Y3', 'Y4', 'Y5'],
  dark = false,
  peakTitle,
  peakSubtitle,
}: Props) {
  const uid = useId().replace(/:/g, '')
  const [activeId, setActiveId] = useState<string | null>(null)

  const cellMap = useMemo(() => {
    const m = new Map<string, PrismCell>()
    cells.forEach((c) => m.set(`${c.row}-${c.col}`, c))
    return m
  }, [cells])

  const peakCell = useMemo(() => {
    let best: PrismCell | null = null
    for (const c of cells) {
      if (c.value > 0 && (!best || c.normHeight > best.normHeight)) {
        best = c
      }
    }
    return best
  }, [cells])

  const activeCell = useMemo(
    () => (activeId ? cells.find((c) => c.id === activeId) || null : peakCell),
    [activeId, cells, peakCell]
  )

  // Isometric projection helpers
  const tileW = 24
  const tileH = 12
  const gap = 3.2
  const step = tileW + gap
  const ox = 166
  const oy = 136
  const maxPrismH = 112

  const project = (c: number, r: number, z = 0) => {
    const u = (c - (cols - 1) / 2) * 0.92
    const v = (r - (rows - 1) / 2) * 0.92
    const x = ox + (u - v) * (step * 0.68)
    const y = oy + (u + v) * (tileH * 0.95) - z
    return { x, y }
  }

  // Painter sort back-to-front by (row + col)
  const orderedCoords = useMemo(() => {
    const list: Array<{ r: number; c: number }> = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({ r, c })
      }
    }
    list.sort((a, b) => a.r + a.c - (b.r + b.c))
    return list
  }, [rows, cols])

  // White slab corners
  const slabA = project(-0.65, -0.65, -4)
  const slabB = project(cols - 0.35, -0.65, -4)
  const slabC = project(cols - 0.35, rows - 0.35, -4)
  const slabD = project(-0.65, rows - 0.35, -4)
  const slabDepth = 10

  const halfDx = step * 0.56
  const halfDy = tileH * 0.78

  const tileDiamond = (cx: number, cy: number) =>
    `${cx},${cy - halfDy} ${cx + halfDx},${cy} ${cx},${cy + halfDy} ${cx - halfDx},${cy}`

  const peakCoord = activeCell ? project(activeCell.col, activeCell.row, activeCell.normHeight * maxPrismH) : null

  return (
    <div className="relative w-full select-none">
      <svg viewBox="0 0 360 286" className="block w-full" role="img" aria-label="等轴测 3D 复利柱阵">
        <defs>
          <filter id={`prism-shadow-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="5" />
          </filter>
        </defs>

        {/* Slab contact shadow */}
        <polygon
          points={`${slabA.x - 4},${slabA.y + slabDepth + 8} ${slabB.x - 4},${slabB.y + slabDepth + 8} ${slabC.x - 4},${slabC.y + slabDepth + 8} ${slabD.x - 4},${slabD.y + slabDepth + 8}`}
          fill={dark ? 'rgba(0,0,0,0.52)' : 'rgba(18,53,107,0.14)'}
          filter={`url(#prism-shadow-${uid})`}
        />

        {/* Slab extruded left/right walls */}
        <polygon
          points={`${slabD.x},${slabD.y} ${slabC.x},${slabC.y} ${slabC.x},${slabC.y + slabDepth} ${slabD.x},${slabD.y + slabDepth}`}
          fill={dark ? '#182824' : '#CBD6D2'}
        />
        <polygon
          points={`${slabC.x},${slabC.y} ${slabB.x},${slabB.y} ${slabB.x},${slabB.y + slabDepth} ${slabC.x},${slabC.y + slabDepth}`}
          fill={dark ? '#20332E' : '#DDE5DF'}
        />

        {/* Slab top */}
        <polygon
          points={`${slabA.x},${slabA.y} ${slabB.x},${slabB.y} ${slabC.x},${slabC.y} ${slabD.x},${slabD.y}`}
          fill={dark ? '#15231F' : '#FFFFFF'}
        />

        {/* Column axis labels (bottom-left edge) */}
        {colLabels.slice(0, cols).map((lbl, c) => {
          const pt = project(c, rows - 0.05, -14)
          return (
            <text
              key={`c-${c}`}
              x={pt.x - 6}
              y={pt.y + 4}
              textAnchor="middle"
              fill={dark ? '#647672' : '#97A6A4'}
              fontSize="8.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {lbl}
            </text>
          )
        })}

        {/* Row axis labels (bottom-right edge) */}
        {rowLabels.slice(0, rows).map((lbl, r) => {
          const pt = project(cols - 0.02, r, -14)
          return (
            <text
              key={`r-${r}`}
              x={pt.x + 12}
              y={pt.y + 4}
              textAnchor="start"
              fill={dark ? '#647672' : '#97A6A4'}
              fontSize="8.5"
              fontWeight="600"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
            >
              {lbl}
            </text>
          )
        })}

        {/* Prisms & well tiles */}
        {orderedCoords.map(({ r, c }) => {
          const cell = cellMap.get(`${r}-${c}`)
          const base = project(c, r, 0)

          if (!cell || cell.value < 0) {
            // Outside/future dashed outline
            return (
              <polygon
                key={`${r}-${c}`}
                points={tileDiamond(base.x, base.y)}
                fill="none"
                stroke={dark ? '#2A3B36' : '#DCE2DB'}
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
            )
          }

          if (cell.value === 0) {
            // Flat well tile
            return (
              <polygon
                key={cell.id}
                points={tileDiamond(base.x, base.y)}
                fill={dark ? '#1E2E2A' : '#E9EDE6'}
              />
            )
          }

          const h = Math.max(10, cell.normHeight * maxPrismH)
          const topCenter = project(c, r, h)
          const col = sampleRamp(cell.ramp, cell.normHeight, dark)
          const isSelected = activeCell?.id === cell.id

          // Top-right sun: right face lit, left face shaded, top brightest
          const topFace = mixWithColor(col, '#FFFFFF', isSelected ? 0.34 : 0.22)
          const rightFace = mixWithColor(col, '#FFFFFF', 0.06)
          const leftFace = mixWithColor(col, '#0B1614', 0.22)

          const bx0 = base.x - halfDx
          const by0 = base.y
          const bx1 = base.x
          const by1 = base.y + halfDy
          const bx2 = base.x + halfDx
          const by2 = base.y

          const tx0 = topCenter.x - halfDx
          const ty0 = topCenter.y
          const tx1 = topCenter.x
          const ty1 = topCenter.y + halfDy
          const tx2 = topCenter.x + halfDx
          const ty2 = topCenter.y

          return (
            <g
              key={cell.id}
              onClick={() => setActiveId(cell.id)}
              className="cursor-pointer"
            >
              {/* Soft blue cast shadow */}
              <polygon
                points={`${bx0 - h * 0.16},${by0 + h * 0.06} ${bx1 - h * 0.16},${by1 + h * 0.06} ${bx1},${by1} ${bx0},${by0}`}
                fill={dark ? 'rgba(0,0,0,0.34)' : 'rgba(18,53,107,0.13)'}
              />
              {/* Left shaded wall */}
              <polygon
                points={`${bx0},${by0} ${bx1},${by1} ${tx1},${ty1} ${tx0},${ty0}`}
                fill={leftFace}
              />
              {/* Right lit wall */}
              <polygon
                points={`${bx1},${by1} ${bx2},${by2} ${tx2},${ty2} ${tx1},${ty1}`}
                fill={rightFace}
              />
              {/* Top diamond */}
              <polygon
                points={tileDiamond(topCenter.x, topCenter.y)}
                fill={topFace}
                stroke={isSelected ? '#FFFFFF' : 'none'}
                strokeWidth={isSelected ? 1.1 : 0}
              />
            </g>
          )
        })}

        {/* Active / Peak stem & ringed dot */}
        {activeCell && peakCoord && (
          <g className="pointer-events-none">
            <line
              x1={peakCoord.x}
              y1={peakCoord.y}
              x2={peakCoord.x}
              y2={Math.max(38, peakCoord.y - 24)}
              stroke={dark ? '#EEF3EC' : '#0E2A26'}
              strokeWidth="1.1"
            />
            <circle
              cx={peakCoord.x}
              cy={peakCoord.y}
              r="3.3"
              fill="#FFFFFF"
              stroke={dark ? '#EEF3EC' : '#0E2A26'}
              strokeWidth="1.4"
            />
          </g>
        )}
      </svg>

      {/* Floating white summit flag */}
      {activeCell && peakCoord && (
        <div
          className="pointer-events-none absolute -translate-x-1/2 rounded-[10px] bg-surface px-2.5 py-1.5"
          style={{
            left: `${Math.max(22, Math.min(78, (peakCoord.x / 360) * 100))}%`,
            top: `${Math.max(2, ((peakCoord.y - 54) / 286) * 100)}%`,
            boxShadow: 'var(--rr-shadow-button)',
          }}
        >
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="size-[5px] shrink-0 rounded-full"
              style={{ backgroundColor: getRampColors(activeCell.ramp, dark).high }}
              aria-hidden
            />
            <span className="rr-font-condensed text-[14px] leading-none font-bold text-ink">
              {activeId ? activeCell.title : peakTitle || activeCell.title}
            </span>
          </div>
          <div className="rr-legend mt-0.5 text-[9px] whitespace-nowrap">
            {activeId ? activeCell.subtitle : peakSubtitle || activeCell.subtitle}
          </div>
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'

interface Piece {
  id: number
  left: number
  delay: number
  duration: number
  color: string
  rotate: number
  size: number
}

const COLORS = ['#58cc02', '#ffc800', '#1cb0f6', '#ff9600', '#ce82ff', '#ff4b4b']

export function ConfettiBurst({ triggerKey }: { triggerKey: number }) {
  const [pieces, setPieces] = useState<Piece[]>([])

  useEffect(() => {
    if (triggerKey === 0) return
    const list: Piece[] = Array.from({ length: 28 }, (_, i) => ({
      id: triggerKey * 100 + i,
      left: 10 + Math.random() * 80,
      delay: Math.random() * 0.18,
      duration: 0.95 + Math.random() * 0.65,
      color: COLORS[i % COLORS.length],
      rotate: Math.round(Math.random() * 360),
      size: 6 + Math.round(Math.random() * 5),
    }))
    setPieces(list)
    const timer = setTimeout(() => setPieces([]), 1900)
    return () => clearTimeout(timer)
  }, [triggerKey])

  if (pieces.length === 0) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.id}
          className="duo-confetti"
          style={{
            left: `${p.left}%`,
            width: `${p.size}px`,
            height: `${Math.round(p.size * 1.4)}px`,
            backgroundColor: p.color,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
            transform: `rotate(${p.rotate}deg)`,
          }}
        />
      ))}
    </div>
  )
}

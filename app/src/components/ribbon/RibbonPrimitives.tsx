import { useEffect, useRef, useState } from 'react'
import { Check, ChevronRight, X } from 'lucide-react'

/* --------------------------------------------------------------------------
 * 1. Segmented Tabs (Well track + white floating active pill)
 * -------------------------------------------------------------------------- */
export interface TabOption {
  value: string
  label: string
}

export function RibbonSegmentedTabs({
  value,
  onValueChange,
  options,
  ariaLabel,
}: {
  value: string
  onValueChange: (val: string) => void
  options: TabOption[]
  ariaLabel?: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="rr-well inline-flex items-center gap-1 rounded-full p-1"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onValueChange(opt.value)}
            className={`min-h-[30px] rounded-full px-3 text-xs font-bold whitespace-nowrap transition-all ${
              active ? 'bg-surface text-pine' : 'text-ink-secondary hover:text-ink'
            }`}
            style={active ? { boxShadow: 'var(--rr-shadow-card)' } : undefined}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 2. Slide or Tap to Confirm (56px capsule, supports both Tap & Right Slide)
 * -------------------------------------------------------------------------- */
export function RibbonSlideToConfirm({
  children,
  pendingLabel = '写入本机…',
  successLabel = '已记入台账',
  onConfirm,
}: {
  children: string
  pendingLabel?: string
  successLabel?: string
  onConfirm: () => Promise<void> | void
}) {
  const trackRef = useRef<HTMLDivElement | null>(null)
  const [progress, setProgress] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [status, setStatus] = useState<'idle' | 'pending' | 'done'>('idle')
  const startXRef = useRef(0)
  const deltaXRef = useRef(0)

  const triggerConfirm = async () => {
    if (status !== 'idle') return
    setStatus('pending')
    setProgress(1)
    try {
      await onConfirm()
      setStatus('done')
    } catch {
      setStatus('idle')
      setProgress(0)
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (status !== 'idle') return
    try {
      e.currentTarget.setPointerCapture(e.pointerId)
    } catch {
      // ignore synthetic pointer events
    }
    startXRef.current = e.clientX
    deltaXRef.current = 0
    setDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || status !== 'idle' || !trackRef.current) return
    const maxSlide = Math.max(1, trackRef.current.clientWidth - 56)
    const dx = Math.max(0, e.clientX - startXRef.current)
    deltaXRef.current = dx
    setProgress(Math.min(1, dx / maxSlide))
  }

  const handlePointerUp = () => {
    if (!dragging || status !== 'idle') return
    setDragging(false)
    // 支持直接点按触发 (位移 < 10px) 或向右滑动超过 55% 触发
    if (deltaXRef.current < 10 || progress >= 0.55) {
      void triggerConfirm()
    } else {
      setProgress(0)
    }
  }

  const maxOffset = trackRef.current ? Math.max(0, trackRef.current.clientWidth - 56) : 220

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={0}
      aria-label={children}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setDragging(false)
        if (status === 'idle') setProgress(0)
      }}
      onKeyDown={(e) => {
        if (status === 'idle' && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          void triggerConfirm()
        }
      }}
      className="relative flex h-[56px] w-full cursor-pointer touch-pan-y items-center overflow-hidden rounded-full bg-pine px-1 select-none active:scale-[0.99]"
      style={{ boxShadow: 'var(--rr-shadow-button)' }}
    >
      {/* Ramp progress overlay */}
      <div
        className="rr-ramp-run pointer-events-none absolute inset-y-0 left-0 rounded-full opacity-90 transition-all"
        style={{
          width: `${Math.max(0, progress * 100)}%`,
          transitionDuration: dragging ? '0ms' : '220ms',
        }}
      />

      {/* Label */}
      <span className="rr-font-condensed pointer-events-none relative z-10 w-full pl-10 pr-3 text-center text-[16px] font-bold tracking-wide text-ink-inverse">
        {status === 'pending' ? pendingLabel : status === 'done' ? successLabel : children}
      </span>

      {/* Thumb disc */}
      <span
        aria-hidden
        className="pointer-events-none absolute left-1 z-20 flex size-[48px] shrink-0 items-center justify-center rounded-full bg-surface text-pine"
        style={{
          transform: `translateX(${progress * maxOffset}px)`,
          transition: dragging ? 'none' : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          boxShadow: 'var(--rr-shadow-card)',
        }}
      >
        {status === 'done' ? (
          <Check className="size-5 stroke-[2.8] text-poppy" />
        ) : (
          <ChevronRight className="size-5 stroke-[2.6]" />
        )}
      </span>
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 3. Slider (Clean Ribbon Relief range slider)
 * -------------------------------------------------------------------------- */
export function RibbonSlider({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = '',
  ramp = 'hike',
}: {
  label: string
  value: number
  onChange: (val: number) => void
  min: number
  max: number
  step?: number
  unit?: string
  ramp?: 'run' | 'ride' | 'hike'
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100))
  const rampCls = ramp === 'run' ? 'rr-ramp-run' : ramp === 'ride' ? 'rr-ramp-ride' : 'rr-ramp-hike'

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-ink-secondary">{label}</span>
        <span className="rr-metric-figure text-[17px]">
          {value.toLocaleString()}
          {unit && <span className="ml-0.5 text-[11px] font-medium text-ink-secondary">{unit}</span>}
        </span>
      </div>
      <div className="relative flex h-6 items-center">
        <div className="rr-well h-[7px] w-full overflow-hidden rounded-full">
          <div className={`h-full rounded-full ${rampCls}`} style={{ width: `${pct}%` }} />
        </div>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={label}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <div
          className="pointer-events-none absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-surface ring-2 ring-pine"
          style={{ left: `${pct}%`, boxShadow: 'var(--rr-shadow-card)' }}
          aria-hidden
        />
      </div>
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 4. Switch (Clean capsule switch)
 * -------------------------------------------------------------------------- */
export function RibbonSwitch({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="text-sm font-semibold text-ink">{label}</div>
        {description && <p className="mt-0.5 text-xs text-ink-secondary">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[30px] w-[52px] shrink-0 items-center rounded-full p-0.5 transition-colors ${
          checked ? 'bg-pine' : 'rr-well'
        }`}
      >
        <span
          className={`size-[24px] rounded-full bg-surface transition-transform ${
            checked ? 'translate-x-[22px]' : 'translate-x-0'
          }`}
          style={{ boxShadow: 'var(--rr-shadow-card)' }}
        />
      </button>
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 5. Toast System (Pure floating white pill with blue shadow)
 * -------------------------------------------------------------------------- */
interface ToastEntry {
  id: number
  kind: 'success' | 'info' | 'error'
  title: string
  description?: string
}

type Listener = (entry: ToastEntry) => void
const listeners = new Set<Listener>()
let nextId = 1

function emitToast(kind: ToastEntry['kind'], title: string, opts?: { description?: string }) {
  const entry: ToastEntry = { id: nextId++, kind, title, description: opts?.description }
  listeners.forEach((fn) => fn(entry))
}

export const toast = {
  success: (title: string, opts?: { description?: string }) => emitToast('success', title, opts),
  info: (title: string, opts?: { description?: string }) => emitToast('info', title, opts),
  error: (title: string, opts?: { description?: string }) => emitToast('error', title, opts),
}

export function RibbonToaster() {
  const [items, setItems] = useState<ToastEntry[]>([])

  useEffect(() => {
    const handler: Listener = (entry) => {
      setItems((prev) => [...prev.slice(-2), entry])
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== entry.id))
      }, 3200)
    }
    listeners.add(handler)
    return () => {
      listeners.delete(handler)
    }
  }, [])

  if (items.length === 0) return null

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-16 z-[80] flex flex-col items-center gap-2 px-4"
      aria-live="polite"
    >
      {items.map((item) => {
        const dotColor =
          item.kind === 'error'
            ? 'var(--rr-run-high)'
            : item.kind === 'success'
            ? 'var(--rr-hike-high)'
            : 'var(--rr-ride-high)'
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex max-w-[360px] items-center gap-2.5 rounded-full bg-surface px-4 py-2.5"
            style={{ boxShadow: 'var(--rr-shadow-dock)' }}
          >
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: dotColor }}
              aria-hidden
            />
            <div className="min-w-0">
              <div className="truncate text-xs font-bold text-ink">{item.title}</div>
              {item.description && (
                <div className="truncate text-[11px] text-ink-secondary">{item.description}</div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* --------------------------------------------------------------------------
 * 6. Modal Dialog (Borderless white 24px card + blue scrim)
 * -------------------------------------------------------------------------- */
export function RibbonDialog({
  open,
  title,
  description,
  confirmText = '确认',
  cancelText = '取消',
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description: string
  confirmText?: string
  cancelText?: string
  onConfirm: () => void
  onClose: () => void
}) {
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="rr-modal-scrim fixed inset-0 z-[70] flex items-center justify-center p-5"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="w-full max-w-[360px] rounded-[24px] bg-surface p-5"
        style={{ boxShadow: 'var(--rr-shadow-modal)' }}
      >
        <div className="flex items-start justify-between gap-2">
          <h3 className="rr-outing-name text-[22px]">{title}</h3>
          <button type="button" onClick={onClose} aria-label="关闭弹窗" className="rr-btn-circle">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">{description}</p>
        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="rr-well flex h-12 flex-1 items-center justify-center rounded-full text-sm font-bold text-ink"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex h-12 flex-1 items-center justify-center rounded-full bg-pine text-sm font-bold text-ink-inverse"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { BookOpen, Calculator, Lightbulb, ShieldCheck, X } from 'lucide-react'
import { GLOSSARY_TERMS, getTermById, tokenizeGlossaryText, type GlossaryTerm } from '@/lib/glossary'

interface GlossaryContextValue {
  activeTerm: GlossaryTerm | null
  openTerm: (id: string) => void
  closeTerm: () => void
}

const GlossaryContext = createContext<GlossaryContextValue>({
  activeTerm: null,
  openTerm: () => {},
  closeTerm: () => {},
})

export function useGlossary() {
  return useContext(GlossaryContext)
}

export function GlossaryProvider({ children }: { children: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  const openTerm = useCallback((id: string) => {
    if (document.activeElement instanceof HTMLElement) {
      triggerRef.current = document.activeElement
    }
    setActiveId(id)
  }, [])

  const closeTerm = useCallback(() => {
    setActiveId(null)
    const prev = triggerRef.current
    if (prev && prev.isConnected) {
      requestAnimationFrame(() => prev.focus())
    }
  }, [])

  const activeTerm = useMemo(() => (activeId ? getTermById(activeId) ?? null : null), [activeId])

  const value = useMemo(
    () => ({ activeTerm, openTerm, closeTerm }),
    [activeTerm, openTerm, closeTerm]
  )

  return <GlossaryContext.Provider value={value}>{children}</GlossaryContext.Provider>
}

export function TermText({ text, className }: { text: string; className?: string }) {
  const { openTerm } = useGlossary()
  const segments = useMemo(() => tokenizeGlossaryText(text), [text])

  return (
    <span className={className}>
      {segments.map((seg, idx) =>
        seg.termId ? (
          <button
            key={`${seg.termId}-${idx}`}
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              openTerm(seg.termId!)
            }}
            aria-label={`点开解释名词：${seg.text}`}
            className="term-chip"
          >
            {seg.text}
          </button>
        ) : (
          <span key={idx}>{seg.text}</span>
        )
      )}
    </span>
  )
}

export function TermDrawer() {
  const { activeTerm, openTerm, closeTerm } = useGlossary()
  const closeBtnRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!activeTerm) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    closeBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeTerm()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKeyDown, true)
    }
  }, [activeTerm, closeTerm])

  if (!activeTerm) return null

  return (
    <div
      className="rr-modal-scrim fixed inset-0 z-[75] flex items-end justify-center p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="term-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTerm()
      }}
    >
      <div
        className="max-h-[86dvh] w-full max-w-[402px] space-y-3.5 overflow-y-auto rounded-[24px] bg-surface p-5"
        style={{ boxShadow: 'var(--rr-shadow-modal)' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="rr-legend inline-flex items-center gap-1 text-emerald-ink">
              <BookOpen className="size-3" aria-hidden />
              <span>{activeTerm.category} · 10秒人话</span>
            </span>
            <h3 id="term-drawer-title" className="rr-outing-name mt-1">
              {activeTerm.term}
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeTerm}
            aria-label="关闭名词解释"
            className="rr-btn-circle shrink-0"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>

        {/* One-liner */}
        <div className="rr-well rounded-[18px] p-3.5">
          <span className="rr-legend block">WHAT IS IT · 到底是什么</span>
          <p className="mt-1 text-sm leading-relaxed font-semibold text-ink">{activeTerm.oneLiner}</p>
        </div>

        {/* Analogy */}
        <div className="rounded-[18px] bg-amber-tint p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-amber-ink">
            <Lightbulb className="size-3.5 shrink-0" aria-hidden />
            <span>生活大白话类比</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed text-ink">{activeTerm.analogy}</p>
        </div>

        {/* 10k example */}
        <div className="rounded-[18px] bg-sky-tint p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-sky-ink">
            <Calculator className="size-3.5 shrink-0" aria-hidden />
            <span>拿 10,000 元举个例子</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{activeTerm.example10k}</p>
        </div>

        {/* Action tip */}
        <div className="rounded-[18px] bg-emerald-tint p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-ink">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span>小白避坑记住这一句</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed font-semibold text-emerald-ink">
            {activeTerm.actionTip}
          </p>
        </div>

        {/* Quick switch terms */}
        <div className="border-t border-hairline pt-3">
          <span className="rr-legend mb-2 block">顺便点开看看</span>
          <div className="flex flex-wrap gap-1.5">
            {GLOSSARY_TERMS.filter((item) => item.id !== activeTerm.id)
              .slice(0, 7)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTerm(item.id)}
                  className="rr-well min-h-[32px] rounded-full px-3 text-xs font-bold text-ink-secondary hover:text-ink whitespace-nowrap"
                >
                  {item.term.split(' ')[0]}
                </button>
              ))}
          </div>
        </div>
      </div>
    </div>
  )
}

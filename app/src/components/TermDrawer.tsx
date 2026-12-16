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
    closeBtnRef.current?.focus()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        closeTerm()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [activeTerm, closeTerm])

  if (!activeTerm) return null

  return (
    <div
      className="modal-scrim fixed inset-0 z-[60] flex items-end justify-center p-3 sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby="term-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTerm()
      }}
    >
      <div className="max-h-[86dvh] w-full max-w-[420px] space-y-3.5 overflow-y-auto rounded-[28px] border border-line-strong bg-surface-solid p-5 shadow-modal">
        {/* 头部标题 + 关闭 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-extrabold text-emerald-ink">
              <BookOpen className="size-3" aria-hidden />
              <span>{activeTerm.category} · 10秒人话翻译</span>
            </span>
            <h3 id="term-drawer-title" className="mt-2 text-lg font-black text-ink">
              {activeTerm.term}
            </h3>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={closeTerm}
            aria-label="关闭名词解释"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-ink-secondary"
          >
            <X className="size-4.5" aria-hidden />
          </button>
        </div>

        {/* 一句话说清楚 */}
        <div className="rounded-2xl border border-line bg-surface-subtle p-3.5">
          <span className="block text-xs font-extrabold text-ink-muted">到底是什么？</span>
          <p className="mt-1 text-sm leading-relaxed font-bold text-ink">{activeTerm.oneLiner}</p>
        </div>

        {/* 生活类比 */}
        <div className="rounded-2xl bg-amber-tint p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-amber-ink">
            <Lightbulb className="size-3.5 shrink-0" aria-hidden />
            <span>生活大白话类比</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed text-ink">{activeTerm.analogy}</p>
        </div>

        {/* 1 万元举例 */}
        <div className="rounded-2xl border border-line bg-surface p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-sky-ink">
            <Calculator className="size-3.5 shrink-0" aria-hidden />
            <span>拿 10,000 元举个例子</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{activeTerm.example10k}</p>
        </div>

        {/* 小白记住这一句 */}
        <div className="rounded-2xl bg-emerald-tint p-3.5">
          <span className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-ink">
            <ShieldCheck className="size-3.5 shrink-0" aria-hidden />
            <span>小白避坑记住这一句</span>
          </span>
          <p className="mt-1 text-xs leading-relaxed font-semibold text-emerald-ink">
            {activeTerm.actionTip}
          </p>
        </div>

        {/* 快速切换其他词条 */}
        <div className="border-t border-line pt-3">
          <span className="mb-2 block text-xs font-bold text-ink-muted">顺便点开看看：</span>
          <div className="flex flex-wrap gap-1.5">
            {GLOSSARY_TERMS.filter((item) => item.id !== activeTerm.id)
              .slice(0, 7)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openTerm(item.id)}
                  className="min-h-[34px] rounded-full border border-line-strong bg-surface-subtle px-2.5 text-xs font-bold text-ink-secondary hover:text-ink whitespace-nowrap"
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

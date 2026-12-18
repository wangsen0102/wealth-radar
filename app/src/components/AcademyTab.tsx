import { useState } from 'react'
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  GraduationCap,
  Play,
} from 'lucide-react'
import { AnalogyArt } from '@/components/AnalogyArt'
import { BrokerPlaybook } from '@/components/BrokerPlaybook'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { toast } from '@/components/ribbon/RibbonPrimitives'
import { GLOSSARY_TERMS } from '@/lib/glossary'
import { ANALOGY_LESSONS } from '@/lib/storage'
import type { DailyData, Signal, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  userState: UserLocalState
  onMarkLessonLearned: (lessonId: Signal['analogy_id'], xp: number) => void
}

const BROKER_CHECKLIST_TEXT =
  '开户前请客户经理书面确认：1. 场内基金/ETF 佣金万0.5免5（无最低5元限制）；2. 场内LOF申购费1折；3. 支持深市一拖六加挂批量申购；4. 新客理财当期年化利率、额度上限、封闭天数与募集期天数。'

export function AcademyTab({ data, userState, onMarkLessonLearned }: Props) {
  const { openTerm } = useGlossary()
  const [openLesson, setOpenLesson] = useState<Signal['analogy_id'] | null>('repo')

  const copyBrokerChecklist = async () => {
    try {
      await navigator.clipboard.writeText(BROKER_CHECKLIST_TEXT)
      toast.success('已复制开户谈判清单', { description: '发给券商客户经理逐条书面确认' })
    } catch {
      toast.info('开户确认清单', { description: BROKER_CHECKLIST_TEXT })
    }
  }

  return (
    <div className="space-y-5 pb-6">
      {/* 1. Screen Title */}
      <section className="flex items-end justify-between gap-2 px-1">
        <div>
          <span className="rr-legend block">ROUTES · 新手护航与3户接力</span>
          <h1 className="rr-screen-title mt-1">拾金学堂</h1>
        </div>
        <button
          type="button"
          onClick={copyBrokerChecklist}
          aria-label="复制开户必问清单"
          className="rr-btn-circle"
        >
          <Copy className="size-4" aria-hidden />
        </button>
      </section>

      {/* 2. Broker Negotiation Banner Card */}
      <div className="rr-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="rr-legend text-poppy">MUST ASK · 先书面确认再开户</span>
          <span className="rr-data-mono rounded-full bg-rose-tint px-2.5 py-0.5 font-bold text-poppy">
            4 条铁律
          </span>
        </div>
        <h2 className="rr-outing-name text-[21px]">券商开户谈判必问清单</h2>
        <p className="text-xs leading-relaxed text-ink-secondary">
          先用官方热线或持牌经理核实当期新客理财确有在售额度，并书面确认免五与一折一拖六后再提交开户。
        </p>
        <button
          type="button"
          onClick={copyBrokerChecklist}
          className="rr-cta-pine flex h-12 w-full items-center justify-center gap-2 text-[16px]"
        >
          <Copy className="size-4" aria-hidden />
          <span>一键复制谈判话术</span>
        </button>
      </div>

      {/* 3. Glossary Dictionary Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="rr-outing-name flex items-center gap-1.5 text-[21px]">
            <BookOpen className="size-4 text-pine" aria-hidden />
            <span>0 基础小白词典</span>
          </h2>
          <span className="rr-data-mono text-ink-muted">共 {GLOSSARY_TERMS.length} 词</span>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {GLOSSARY_TERMS.slice(0, 8).map((term) => (
            <button
              key={term.id}
              type="button"
              onClick={() => openTerm(term.id)}
              className="rr-tile rr-card-interactive flex min-h-[82px] flex-col justify-between p-3.5 text-left"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-pine">{term.term.split(' ')[0]}</span>
                <span className="rr-well rounded-full px-2 py-0.5 text-[10px] font-bold text-ink-secondary">
                  点看
                </span>
              </div>
              <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-ink-secondary">
                {term.oneLiner}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* 4. 3-Broker Relay Guide */}
      <section className="space-y-3">
        <h2 className="rr-outing-name flex items-center gap-1.5 px-1 text-[21px]">
          <Building2 className="size-4 text-pine" aria-hidden />
          <span>去哪家券商开户？（3 户推荐）</span>
        </h2>
        <BrokerPlaybook brokers={data.recommended_brokers || []} />
      </section>

      {/* 5. 6 Analogy Micro-lessons */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="rr-outing-name flex items-center gap-1.5 text-[21px]">
            <GraduationCap className="size-4 text-pine" aria-hidden />
            <span>30 秒看懂赚钱原理</span>
          </h2>
          <span className="rr-data-mono text-ink-secondary">
            已学会 {userState.learnedLessons.length}/{ANALOGY_LESSONS.length}
          </span>
        </div>

        {ANALOGY_LESSONS.map((lesson) => {
          const isOpen = openLesson === lesson.id
          const learned = userState.learnedLessons.includes(lesson.id)
          return (
            <div key={lesson.id} className="rr-card">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenLesson(isOpen ? null : lesson.id)}
                className="flex min-h-[40px] w-full items-center justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="rr-outing-name text-[19px]">{lesson.title}</h3>
                    {learned && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-tint px-2 py-0.5 text-[11px] font-bold text-emerald-ink">
                        <Check className="size-3 stroke-[2.8]" aria-hidden />
                        已学会
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-secondary">{lesson.metaphor}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="size-4 shrink-0 text-ink-muted" aria-hidden />
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
                )}
              </button>

              {isOpen && (
                <div className="mt-3 space-y-3 border-t border-hairline pt-3">
                  <AnalogyArt analogyId={lesson.id} />
                  <ul className="space-y-1.5">
                    {lesson.points.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-hike-high" />
                        <TermText text={pt} />
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-[14px] bg-amber-tint px-3 py-2 text-xs leading-relaxed text-amber-ink">
                    <TermText text={lesson.boundary} />
                  </div>
                  {!learned && (
                    <button
                      type="button"
                      onClick={() => {
                        onMarkLessonLearned(lesson.id, lesson.xp)
                        toast.success(`掌握「${lesson.title}」`, {
                          description: `获得 +${lesson.xp} XP`,
                        })
                      }}
                      className="rr-cta-pine h-11 w-full text-[15px]"
                    >
                      我学会了 (+{lesson.xp} XP)
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </section>

      {/* 6. Bilibili Video Tutorials */}
      <section className="space-y-3 pt-1">
        <h2 className="rr-outing-name flex items-center gap-1.5 px-1 text-[21px]">
          <Play className="size-4 text-sky-ink" aria-hidden />
          <span>B站实操短视频</span>
        </h2>
        {(data.bilibili_tutorials || []).map((v) => (
          <div key={v.id} className="rr-card space-y-3">
            <div>
              <span className="rr-data-mono rounded-full bg-sky-tint px-2.5 py-0.5 font-bold text-sky-ink">
                {v.duration}
              </span>
              <h3 className="rr-outing-name mt-2 text-[19px]">{v.title}</h3>
            </div>
            <a
              href={v.search_url}
              target="_blank"
              rel="noopener noreferrer"
              className="rr-cta-pine flex h-11 w-full items-center justify-center gap-1.5 text-[15px] no-underline"
            >
              <ExternalLink className="size-4" aria-hidden />
              <span>打开 B站观看实操演示</span>
            </a>
          </div>
        ))}
      </section>
    </div>
  )
}

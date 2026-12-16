import { useState } from 'react'
import { BookOpen, Building2, Check, ChevronDown, ChevronUp, Copy, ExternalLink, GraduationCap, Play } from 'lucide-react'
import { AnalogyArt } from '@/components/AnalogyArt'
import { BrokerPlaybook } from '@/components/BrokerPlaybook'
import { TermText, useGlossary } from '@/components/TermDrawer'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import { toast } from '@/components/liquid-glass/glass-toast'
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
    <div className="space-y-5 pb-4">
      {/* 1. 券商开户谈判清单置顶卡 */}
      <div className="obsidian-bento-card rounded-[28px] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-black text-obsidian-ink">券商开户谈判必问 4 条</span>
          <span className="rounded-full bg-accent-tungsten px-2.5 py-0.5 text-xs font-extrabold text-accent-lime-ink whitespace-nowrap">
            先书面确认再开户
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-obsidian-muted">
          先用官方热线或持牌经理核实当期新客理财确有在售额度，并书面确认免五与一折一拖六后再提交开户。
        </p>
        <div className="mt-3">
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-accent-lime text-accent-lime-ink"
            icon={<Copy aria-hidden />}
            iconPosition="start"
            onClick={copyBrokerChecklist}
          >
            一键复制谈判话术
          </GlassButton>
        </div>
      </div>

      {/* 1.5 0 基础小白名词人话字典（全 14 个词一键弹窗） */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="flex items-center gap-1.5 text-base font-black text-ink">
            <BookOpen className="size-4 text-emerald-ink" aria-hidden />
            <span>0基础小白词典（点开秒懂）</span>
          </h2>
          <span className="text-xs font-bold text-ink-muted">共 {GLOSSARY_TERMS.length} 词</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          {GLOSSARY_TERMS.slice(0, 8).map((term) => (
            <button
              key={term.id}
              type="button"
              onClick={() => openTerm(term.id)}
              className="frosted-specular-card flex min-h-[78px] flex-col justify-between rounded-2xl border border-line p-3 text-left transition-transform active:scale-[0.98]"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-black text-emerald-ink">{term.term.split(' ')[0]}</span>
                <span className="rounded bg-surface-subtle px-1.5 py-0.5 text-xs font-bold text-ink-muted">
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

      {/* 2. 实名持牌券商开户指南 */}
      <section className="space-y-2.5">
        <h2 className="flex items-center gap-1.5 px-1 text-base font-black text-ink">
          <Building2 className="size-4 text-emerald-ink" aria-hidden />
          <span>去哪家券商开户？（3 户推荐）</span>
        </h2>
        <BrokerPlaybook brokers={data.recommended_brokers || []} />
      </section>

      {/* 3. 6 堂新手动画比喻微课 */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h2 className="flex items-center gap-1.5 text-base font-black text-ink">
            <GraduationCap className="size-4 text-emerald-ink" aria-hidden />
            <span>30秒看懂赚钱原理</span>
          </h2>
          <span className="text-xs font-bold text-ink-muted tabular-nums">
            已学会 {userState.learnedLessons.length} / {ANALOGY_LESSONS.length}
          </span>
        </div>

        {ANALOGY_LESSONS.map((lesson) => {
          const isOpen = openLesson === lesson.id
          const learned = userState.learnedLessons.includes(lesson.id)
          return (
            <div
              key={lesson.id}
              className={`frosted-specular-card rounded-3xl border p-4 ${
                learned ? 'border-duo-green' : 'border-line'
              }`}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenLesson(isOpen ? null : lesson.id)}
                className="flex min-h-[40px] w-full items-center justify-between gap-2 text-left"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-ink">{lesson.title}</h3>
                    {learned && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-tint px-2 py-0.5 text-xs font-extrabold text-emerald-ink">
                        <Check className="size-3 stroke-[3]" aria-hidden />
                        已学会
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-ink-muted">{lesson.metaphor}</p>
                </div>
                {isOpen ? (
                  <ChevronUp className="size-4 shrink-0 text-ink-muted" aria-hidden />
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
                )}
              </button>

              {isOpen && (
                <div className="mt-3 space-y-3 border-t border-line pt-3">
                  <AnalogyArt analogyId={lesson.id} />
                  <ul className="space-y-1.5">
                    {lesson.points.map((pt, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs leading-relaxed text-ink">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-duo-green" />
                        <TermText text={pt} />
                      </li>
                    ))}
                  </ul>
                  <div className="rounded-xl bg-amber-tint px-3 py-2 text-xs leading-relaxed text-amber-ink">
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
                      className="duo-node-btn duo-chunky-green min-h-[40px] w-full rounded-xl text-xs font-black"
                    >
                      我学会了 (+{lesson.xp} XP)
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 3. B 站国内秒开实操视频课 */}
      <div className="space-y-2.5 pt-1">
        <h2 className="flex items-center gap-1.5 px-1 text-base font-black text-ink">
          <Play className="size-4 text-pink-ink" aria-hidden />
          <span>B站实操短视频</span>
        </h2>
        {(data.bilibili_tutorials || []).map((v) => (
          <div key={v.id} className="frosted-specular-card rounded-3xl border border-line p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="rounded-full bg-pink-tint px-2.5 py-0.5 text-xs font-extrabold text-pink-ink">
                  {v.duration}
                </span>
                <h3 className="mt-1.5 text-sm font-black text-ink">{v.title}</h3>
              </div>
            </div>
            <div className="mt-3">
              <GlassButton
                asChild
                size="sm"
                material="tinted"
                className="w-full bg-ink text-ink-inverse"
                icon={<ExternalLink />}
              >
                <a href={v.search_url} target="_blank" rel="noopener noreferrer">
                  打开 B站观看实操演示
                </a>
              </GlassButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

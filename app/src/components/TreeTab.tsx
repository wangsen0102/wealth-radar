import { useMemo, useState } from 'react'
import { Layers } from 'lucide-react'
import { CompoundTree } from '@/components/CompoundTree'
import { SnowballChart, type SnowballPoint } from '@/components/SnowballChart'
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider'
import { GlassCounter } from '@/components/liquid-glass/glass-counter'
import { getTreeStageInfo } from '@/lib/storage'
import type { DailyData, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  userState: UserLocalState
}

export function TreeTab({ data, userState }: Props) {
  const [principal, setPrincipal] = useState(30000)
  const [monthlyWool, setMonthlyWool] = useState(150)
  const [monthlySave, setMonthlySave] = useState(0)
  const [years, setYears] = useState(5)
  const [treeView, setTreeView] = useState<'3d' | 'diagram'>('3d')

  const harvestedYuan = useMemo(
    () =>
      userState.ledger.reduce(
        (sum, x) => sum + (Number(x.expected_reward) || 0),
        0
      ),
    [userState.ledger]
  )

  const activePrincipal = useMemo(
    () =>
      userState.ledger
        .filter((x) => x.status !== 'done')
        .reduce((sum, x) => sum + (Number(x.amount) || 0), 0),
    [userState.ledger]
  )

  const stage = useMemo(() => getTreeStageInfo(harvestedYuan), [harvestedYuan])

  const simResult = useMemo(() => {
    const baseRate = 0.018
    const profitRate = 0.065
    const yebRate = 0.008

    let safeP = principal
    let profitPool = 0
    let baseline = principal

    const pts: SnowballPoint[] = [
      { year: 0, safePrincipal: safeP, profitPool: 0, snowballTotal: safeP, baselineTotal: baseline },
    ]

    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        const baseInt = safeP * (baseRate / 12)
        profitPool = profitPool * (1 + profitRate / 12) + baseInt + monthlyWool
        safeP += monthlySave
        baseline = baseline * (1 + yebRate / 12) + monthlySave
      }
      pts.push({
        year: y,
        safePrincipal: safeP,
        profitPool,
        snowballTotal: safeP + profitPool,
        baselineTotal: baseline,
      })
    }

    const last = pts[pts.length - 1]
    return {
      points: pts,
      endTotal: Math.round(last.snowballTotal),
      extraGain: Math.round(Math.max(0, last.snowballTotal - last.baselineTotal)),
      profitPoolEnd: Math.round(last.profitPool),
    }
  }, [principal, monthlyWool, monthlySave, years])

  return (
    <div className="space-y-4 pb-4">
      {/* 1. 复利金盆景 Obsidian 3D 主卡 / 结构图切换 */}
      <section className="obsidian-bento-card rounded-[28px] p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="obsidian-subtile inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-extrabold text-accent-lime">
              Lv.{stage.current.level} {stage.current.name}
            </span>
            <h2 className="mt-2 text-lg font-black text-obsidian-ink">你的翡翠鎏金复利盆景</h2>
            <p className="mt-0.5 text-xs text-obsidian-muted">{stage.current.desc}</p>
          </div>

          <div
            role="group"
            aria-label="金树视图切换"
            className="obsidian-subtile inline-flex shrink-0 items-center gap-1 rounded-full p-1"
          >
            <button
              type="button"
              onClick={() => setTreeView('3d')}
              className={`rounded-full px-2.5 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                treeView === '3d' ? 'bg-accent-lime text-accent-lime-ink' : 'text-obsidian-muted'
              }`}
            >
              3D实景
            </button>
            <button
              type="button"
              onClick={() => setTreeView('diagram')}
              className={`rounded-full px-2.5 py-1 text-xs font-extrabold whitespace-nowrap transition-colors ${
                treeView === 'diagram' ? 'bg-accent-lime text-accent-lime-ink' : 'text-obsidian-muted'
              }`}
            >
              结构图
            </button>
          </div>
        </div>

        {treeView === '3d' ? (
          <div className="mt-3 grid grid-cols-12 items-center gap-3">
            <div className="col-span-6 flex items-center justify-center">
              <img
                src="./art/tree-bonsai-3d.webp"
                alt="3D 翡翠鎏金复利金盆景"
                width={156}
                height={156}
                className="art-3d-blend size-36 object-contain select-none"
              />
            </div>
            <div className="col-span-6 space-y-2">
              <div className="obsidian-subtile rounded-2xl p-2.5">
                <span className="block text-xs text-obsidian-muted whitespace-nowrap">累计已记利润</span>
                <strong className="mt-0.5 block text-xl font-black text-accent-lime tabular-nums">
                  ¥{harvestedYuan.toFixed(2)}
                </strong>
              </div>
              <div className="obsidian-subtile rounded-2xl p-2.5">
                <span className="block text-xs text-obsidian-muted whitespace-nowrap">稳健护城河本金</span>
                <strong className="mt-0.5 block text-sm font-black text-obsidian-ink tabular-nums">
                  ¥{Math.round(activePrincipal).toLocaleString()}
                </strong>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-3">
            <CompoundTree harvestedYuan={harvestedYuan} lockedPrincipal={activePrincipal} embedded />
          </div>
        )}

        {/* 距下一阶段进度条 */}
        <div className="mt-3 space-y-1.5 border-t border-obsidian-muted/20 pt-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-obsidian-muted">
              {stage.next ? `距离「${stage.next.name}」还差 ¥${stage.needToNext}` : '已达最高森林阶段'}
            </span>
            <span className="text-accent-lime tabular-nums">{stage.progressPct}%</span>
          </div>
          <div className="obsidian-subtile h-2.5 w-full overflow-hidden rounded-full">
            <div
              className="progress-bar-fill h-full w-full rounded-full"
              style={{ transform: `scaleX(${Math.max(0.06, stage.progressPct / 100)})` }}
            />
          </div>
        </div>
      </section>

      {/* 2. 动态滚雪球沙盘 */}
      <div className="frosted-specular-card rounded-[26px] border border-line p-4">
        <div className="mb-3 flex items-baseline justify-between gap-2">
          <div>
            <h3 className="text-base font-black text-ink">{years} 年后雪球总资产</h3>
            <p className="text-xs text-ink-muted">本金守底仓，纯利润按月滚动复投</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-black text-emerald-ink tabular-nums">
              ¥<GlassCounter value={simResult.endTotal} locales="zh-CN" />
            </div>
            <div className="text-xs font-extrabold text-amber-ink tabular-nums whitespace-nowrap">
              比余额宝多赚 +¥{simResult.extraGain.toLocaleString()}
            </div>
          </div>
        </div>

        <SnowballChart points={simResult.points} />

        <div className="mt-4 space-y-3 border-t border-line pt-4">
          <RangeSlider
            label="起步稳健本金 (元)"
            value={principal}
            onChange={setPrincipal}
            min={10000}
            max={100000}
            step={5000}
            color="#58cc02"
            size="sm"
          />
          <RangeSlider
            label="每月薅羊毛与省下立减金 (元)"
            value={monthlyWool}
            onChange={setMonthlyWool}
            min={0}
            max={500}
            step={25}
            color="#f59e0b"
            size="sm"
          />
          <RangeSlider
            label="每月额外定存 (选填 元)"
            value={monthlySave}
            onChange={setMonthlySave}
            min={0}
            max={2000}
            step={200}
            color="#1cb0f6"
            size="sm"
          />
          <RangeSlider
            label="坚持复投年数 (年)"
            value={years}
            onChange={setYears}
            min={1}
            max={15}
            step={1}
            color="#10b981"
            size="sm"
          />
        </div>

        <div className="mt-3 rounded-2xl bg-amber-tint px-3.5 py-2.5 text-xs font-semibold text-amber-ink">
          {years} 年后独立的「纯利润池」可滚大到{' '}
          <strong className="font-black tabular-nums">¥{simResult.profitPoolEnd.toLocaleString()}</strong>
        </div>
      </div>

      {/* 3. 三层资金漏斗精简执行铁律 */}
      <div className="space-y-2.5">
        <h3 className="flex items-center gap-1.5 px-1 text-sm font-black text-ink">
          <Layers className="size-4 text-emerald-ink" aria-hidden />
          <span>三层复投铁律</span>
        </h3>
        {(data.compounding?.tiers || []).map((tier, idx) => (
          <div key={idx} className="frosted-specular-card rounded-2xl border border-line p-3.5">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-black text-ink">
                {tier.tier.replace(' · ', ' ')}
              </strong>
              <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-extrabold text-emerald-ink whitespace-nowrap">
                {tier.allocation_30k > 0 ? `配 ¥${tier.allocation_30k.toLocaleString()}` : '只投纯利润'}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{tier.rule}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

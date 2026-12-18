import { useMemo, useState } from 'react'
import { Layers } from 'lucide-react'
import { CompoundTree } from '@/components/CompoundTree'
import { ReliefPrisms3D, type PrismCell } from '@/components/ribbon/ReliefPrisms3D'
import { RibbonSegmentedTabs, RibbonSlider } from '@/components/ribbon/RibbonPrimitives'
import { UnrolledProfileChart } from '@/components/ribbon/UnrolledProfileChart'
import { getTreeStageInfo } from '@/lib/storage'
import type { DailyData, UserLocalState } from '@/types/radar'

interface Props {
  data: DailyData
  userState: UserLocalState
  dark?: boolean
}

export function TreeTab({ data, userState, dark = false }: Props) {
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

    const pts = [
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

  // Build 5x7 isometric relief prism cells representing multi-year snowball growth
  const prismCells = useMemo<PrismCell[]>(() => {
    const cells: PrismCell[] = []
    const totalCols = 7
    const totalRows = 5
    const maxVal = Math.max(1, simResult.endTotal - principal)

    for (let r = 0; r < totalRows; r++) {
      for (let c = 0; c < totalCols; c++) {
        const stepIdx = r * totalCols + c
        const maxSteps = totalRows * totalCols - 1
        const yearProgress = (stepIdx / maxSteps) * years
        const yFloor = Math.floor(yearProgress)
        const yCeil = Math.min(years, yFloor + 1)
        const frac = yearProgress - yFloor
        const p0 = simResult.points[yFloor] || simResult.points[0]
        const p1 = simResult.points[yCeil] || simResult.points[simResult.points.length - 1]
        const interpGain =
          (p0.snowballTotal - principal) * (1 - frac) + (p1.snowballTotal - principal) * frac

        const isRestSlot = stepIdx === 0
        const normH = isRestSlot ? 0 : Math.max(0.14, Math.min(1, interpGain / maxVal))
        const ramp = r === 4 ? 'run' : r >= 2 ? 'ride' : 'hike'

        cells.push({
          id: `p-${r}-${c}`,
          row: r,
          col: c,
          value: isRestSlot ? 0 : Math.round(principal + interpGain),
          normHeight: normH,
          ramp,
          title: `第${yearProgress.toFixed(1)}年 · ¥${Math.round(principal + interpGain).toLocaleString()}`,
          subtitle: `纯利池 +¥${Math.round(interpGain).toLocaleString()}`,
        })
      }
    }
    return cells
  }, [simResult, principal, years])

  const unrolledPoints = useMemo(
    () =>
      simResult.points.map((pt) => ({
        xLabel: pt.year === 0 ? '起点' : `${pt.year}Y`,
        value: Math.round(pt.snowballTotal),
        baseline: Math.round(pt.baselineTotal),
      })),
    [simResult.points]
  )

  const tiers = data.compounding?.tiers || []

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Screen Title & Mode Switch */}
      <section className="flex items-end justify-between gap-2 px-1">
        <div>
          <span className="rr-legend block">
            MONTH IN RELIEF · LV.{stage.current.level} {stage.current.name}
          </span>
          <h1 className="rr-screen-title mt-1">复利金树</h1>
        </div>
        <RibbonSegmentedTabs
          ariaLabel="金树视图切换"
          value={treeView}
          onValueChange={(v) => setTreeView(v as '3d' | 'diagram')}
          options={[
            { value: '3d', label: '3D柱阵' },
            { value: 'diagram', label: '结构图' },
          ]}
        />
      </section>

      {/* 2. Isometric 3D Relief Prisms (Screen 3 Hero) or Structural Tree */}
      {treeView === '3d' ? (
        <div className="-mx-2">
          <ReliefPrisms3D
            cells={prismCells}
            dark={dark}
            colLabels={['M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7']}
            rowLabels={['1Y', '2Y', '3Y', '4Y', `${years}Y`]}
            peakTitle={`${years}年雪球 ¥${simResult.endTotal.toLocaleString()}`}
            peakSubtitle={`纯利池 +¥${simResult.profitPoolEnd.toLocaleString()}`}
          />
        </div>
      ) : (
        <div className="rr-card">
          <CompoundTree harvestedYuan={harvestedYuan} lockedPrincipal={activePrincipal} embedded />
          <p className="mt-2 text-center text-xs text-ink-secondary">{stage.current.desc}</p>
        </div>
      )}

      {/* 3. Three KPI Cards Row (Screen 3 style) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rr-tile p-3.5">
          <span className="rr-legend block text-[9.5px]">累计已记</span>
          <div className="rr-card-figure mt-1.5 text-[24px]">
            ¥{harvestedYuan.toFixed(0)}
          </div>
          <span className="rr-data-mono mt-1 block text-emerald-ink">
            {stage.progressPct}% 进度
          </span>
        </div>

        <div className="rr-tile p-3.5">
          <span className="rr-legend block text-[9.5px]">护城河本金</span>
          <div className="rr-card-figure mt-1.5 text-[22px]">
            ¥{Math.round(activePrincipal / 1000)}k
          </div>
          <span className="rr-data-mono mt-1 block text-ink-secondary">
            ¥{Math.round(activePrincipal).toLocaleString()}
          </span>
        </div>

        <div className="rr-tile p-3.5">
          <span className="rr-legend block text-[9.5px]">{years}年多赚</span>
          <div className="rr-card-figure mt-1.5 text-[22px] text-poppy">
            +¥{Math.round(simResult.extraGain / 1000)}k
          </div>
          <span className="rr-data-mono mt-1 block text-ink-secondary">对比余额宝</span>
        </div>
      </div>

      {/* 4. BY MOVEMENT / Funnel Allocation Capsule Bar */}
      <div className="rr-card space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="rr-legend">BY LAYER · 三层复利漏斗配比</span>
          <span className="rr-data-mono text-ink-muted">¥{principal.toLocaleString()}</span>
        </div>
        <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full">
          <div className="rr-ramp-ride h-full rounded-l-full" style={{ width: '50%' }} />
          <div className="rr-ramp-hike h-full" style={{ width: '35%' }} />
          <div className="rr-ramp-run h-full rounded-r-full" style={{ width: '15%' }} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-ink">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-ride-high" />
            <span>底仓守本 50%</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-hike-high" />
            <span>套利接力 35%</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-run-high" />
            <span>纯利复投 15%</span>
          </span>
        </div>
      </div>

      {/* 5. Unrolled Snowball Curve + Interactive Sliders */}
      <UnrolledProfileChart
        title="SNOWBALL PROFILE · 复利滚雪球剖面"
        rangeLabel={`${years} 年终点 ¥${simResult.endTotal.toLocaleString()}`}
        points={unrolledPoints}
        ramp="hike"
        dark={dark}
        valueFormatter={(v) => `¥${(v / 10000).toFixed(1)}万`}
        baselineLabel="余额宝基准"
      />

      <div className="rr-card space-y-3.5">
        <div className="flex items-center justify-between">
          <span className="rr-legend">SANDBOX · 调节你的复利参数</span>
          <span className="rr-data-mono text-emerald-ink">
            纯利池 ¥{simResult.profitPoolEnd.toLocaleString()}
          </span>
        </div>

        <RibbonSlider
          label="起步稳健本金"
          value={principal}
          onChange={setPrincipal}
          min={10000}
          max={100000}
          step={5000}
          unit="元"
          ramp="hike"
        />
        <RibbonSlider
          label="每月薅羊毛与省下立减金"
          value={monthlyWool}
          onChange={setMonthlyWool}
          min={0}
          max={500}
          step={25}
          unit="元"
          ramp="run"
        />
        <RibbonSlider
          label="每月额外定存 (选填)"
          value={monthlySave}
          onChange={setMonthlySave}
          min={0}
          max={2000}
          step={200}
          unit="元"
          ramp="ride"
        />
        <RibbonSlider
          label="坚持复投年数"
          value={years}
          onChange={setYears}
          min={1}
          max={15}
          step={1}
          unit="年"
          ramp="hike"
        />

        <div className="rr-well rounded-[16px] px-3.5 py-2.5 text-xs text-ink-secondary">
          {stage.next
            ? `距离下一金树阶段「${stage.next.name}」还差 ¥${stage.needToNext}（当前 ${stage.progressPct}%）`
            : '已达成最高森林阶段，利润池自动复利运转中'}
        </div>
      </div>

      {/* 6. Three Compounding Tiers */}
      <div className="space-y-3 pt-1">
        <div className="flex items-center gap-1.5 px-1">
          <Layers className="size-4 text-pine" aria-hidden />
          <h2 className="rr-outing-name text-[21px]">三层复投铁律</h2>
        </div>
        {tiers.map((tier, idx) => (
          <div key={idx} className="rr-card space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <strong className="rr-outing-name text-[19px]">
                {tier.tier.replace(' · ', ' ')}
              </strong>
              <span className="rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-bold text-emerald-ink whitespace-nowrap">
                {tier.allocation_30k > 0
                  ? `配 ¥${tier.allocation_30k.toLocaleString()}`
                  : '只投纯利润'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-ink-secondary">{tier.rule}</p>
          </div>
        ))}
      </div>
    </div>
  )
}

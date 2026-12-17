import { useCallback, useEffect, useState } from 'react'
import { GraduationCap, Monitor, Radar, Shield, Smartphone, TreePine } from 'lucide-react'
import { AcademyTab } from '@/components/AcademyTab'
import { ConfettiBurst } from '@/components/ConfettiBurst'
import { RadarTab } from '@/components/RadarTab'
import { TermDrawer, GlossaryProvider } from '@/components/TermDrawer'
import { TreeTab } from '@/components/TreeTab'
import { VaultTab } from '@/components/VaultTab'
import { GlassTabs } from '@/components/liquid-glass/glass-tabs'
import { GlassToaster, toast } from '@/components/liquid-glass/glass-toast'
import {
  addDaysStr,
  ensureDailyAutoBackup,
  getTodayStr,
  loadBackups,
  loadLocalState,
  saveLocalState,
} from '@/lib/storage'
import type { DailyBackupSnapshot, DailyData, LedgerEntry, Signal, UserLocalState } from '@/types/radar'

type TabId = 'radar' | 'tree' | 'academy' | 'vault'

export default function App() {
  const [data, setData] = useState<DailyData | null>(null)
  const [userState, setUserState] = useState<UserLocalState | null>(null)
  const [backups, setBackups] = useState<DailyBackupSnapshot[]>([])
  const [activeTab, setActiveTab] = useState<TabId>('radar')
  const [confettiKey, setConfettiKey] = useState(0)
  const [desktopMode, setDesktopMode] = useState<'iphone' | 'wide'>('iphone')
  const [loadError, setLoadError] = useState<string | null>(null)

  const fetchDailyData = useCallback(async () => {
    const resp = await fetch(`./data/daily.json?t=${Date.now()}`, { cache: 'no-store' })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const json = (await resp.json()) as DailyData
    setData(json)
    return json
  }, [])

  useEffect(() => {
    fetchDailyData()
      .then((json) => {
        const loaded = loadLocalState(json.default_ledger_seed || [])
        setUserState(loaded)
        const { snapshots, createdNow } = ensureDailyAutoBackup(loaded, false)
        setBackups(snapshots)
        if (createdNow) {
          setTimeout(() => {
            toast.success('今日自动本地备份已完成', {
              description: '数据仅保存在本机，未上传任何云端',
            })
          }, 800)
        }
      })
      .catch((err) => {
        setLoadError(String(err))
      })
  }, [fetchDailyData])

  useEffect(() => {
    if (!userState) return
    document.documentElement.classList.toggle('dark', userState.darkMode)
    if (userState.darkMode) {
      document.documentElement.setAttribute('data-theme', 'dark')
    } else {
      document.documentElement.removeAttribute('data-theme')
    }
  }, [userState?.darkMode])

  const updateState = useCallback((updater: (prev: UserLocalState) => UserLocalState) => {
    setUserState((prev) => {
      if (!prev) return prev
      const next = updater(prev)
      saveLocalState(next)
      return next
    })
  }, [])

  const handleConfirmSignal = useCallback(
    (signal: Signal) => {
      const amount = Math.min(10000, signal.max_amount || 10000)
      const reward = typeof signal.net_per_10k === 'number' ? Number(((signal.net_per_10k * amount) / 10000).toFixed(2)) : 0
      const unlockDate = addDaysStr(signal.lock_days || 1)
      const entry: LedgerEntry = {
        id: `sig-${Date.now()}`,
        platform: `${signal.title} (${signal.code})`,
        category: signal.category,
        amount,
        start_date: getTodayStr(),
        unlock_date: unlockDate,
        expected_reward: reward,
        status: 'locked',
        note: signal.plain_line,
      }

      updateState((prev) => ({
        ...prev,
        xp: prev.xp + 60,
        doneSignals: prev.doneSignals.includes(signal.id)
          ? prev.doneSignals
          : [...prev.doneSignals, signal.id],
        ledger: [entry, ...prev.ledger],
      }))
      setConfettiKey((k) => k + 1)
      toast.success(`已记录「${signal.title}」`, {
        description: `本金 ¥${amount.toLocaleString()}，到期日 ${unlockDate}`,
      })
    },
    [updateState]
  )

  const handleUndoSignal = useCallback(
    (signalId: string) => {
      updateState((prev) => ({
        ...prev,
        doneSignals: prev.doneSignals.filter((id) => id !== signalId),
      }))
      toast.info('已恢复显示该作战卡')
    },
    [updateState]
  )

  const handleMarkLessonLearned = useCallback(
    (lessonId: Signal['analogy_id'], xp: number) => {
      updateState((prev) => {
        if (prev.learnedLessons.includes(lessonId)) return prev
        return {
          ...prev,
          xp: prev.xp + xp,
          learnedLessons: [...prev.learnedLessons, lessonId],
        }
      })
      setConfettiKey((k) => k + 1)
    },
    [updateState]
  )

  const handleUpdateBankStatus = useCallback(
    (bankId: string, status: 'todo' | 'enrolled' | 'done') => {
      updateState((prev) => ({
        ...prev,
        bankStatuses: { ...prev.bankStatuses, [bankId]: status },
      }))
      if (status === 'done') {
        setConfettiKey((k) => k + 1)
        toast.success('本月银行立减金已领奖', { description: '记得把省下的现金划入复投金树池' })
      } else if (status === 'enrolled') {
        toast.info('已标记为「已报名」')
      }
    },
    [updateState]
  )

  const handleAddLedger = useCallback(
    (entry: Omit<LedgerEntry, 'id'>) => {
      updateState((prev) => ({
        ...prev,
        ledger: [{ ...entry, id: `u-${Date.now()}` }, ...prev.ledger],
      }))
    },
    [updateState]
  )

  const handleMarkLedgerDone = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        ledger: prev.ledger.map((x) => (x.id === id ? { ...x, status: 'done' } : x)),
      }))
      setConfettiKey((k) => k + 1)
    },
    [updateState]
  )

  const handleDeleteLedger = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        ledger: prev.ledger.filter((x) => x.id !== id),
      }))
    },
    [updateState]
  )

  const handleManualBackup = useCallback(async () => {
    if (!userState) return
    await new Promise((r) => setTimeout(r, 320))
    const { snapshots } = ensureDailyAutoBackup(userState, true)
    setBackups(snapshots)
    toast.success('手动快照已写入本机保险箱')
  }, [userState])

  const handleRestoreBackup = useCallback((snap: DailyBackupSnapshot) => {
    saveLocalState(snap.payload)
    setUserState(snap.payload)
    setBackups(loadBackups())
  }, [])

  const handleImportState = useCallback((parsed: UserLocalState) => {
    saveLocalState(parsed)
    setUserState(parsed)
    const { snapshots } = ensureDailyAutoBackup(parsed, true)
    setBackups(snapshots)
  }, [])

  if (loadError) {
    return (
      <div className="liquid-ambient-bg flex min-h-dvh items-center justify-center p-6 text-center">
        <div className="max-w-sm rounded-3xl bg-surface-solid p-6 shadow-modal">
          <h1 className="text-lg font-black text-ink">本地数据加载受限</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            请通过启动服务后的地址（电脑或手机浏览器访问局域网 IP）打开，不要直接双击单个 HTML 文件。
          </p>
        </div>
      </div>
    )
  }

  if (!data || !userState) {
    return (
      <div className="liquid-ambient-bg flex min-h-dvh items-center justify-center">
        <div className="rounded-3xl bg-surface-solid px-6 py-4 text-sm font-extrabold text-emerald-ink shadow-card">
          正在唤醒拾金作战盘…
        </div>
      </div>
    )
  }

  return (
    <GlossaryProvider>
    <div className="liquid-ambient-bg min-h-dvh w-full text-ink">
      <ConfettiBurst triggerKey={confettiKey} />
      <GlassToaster side="top" align="center" gather={false} />
      <TermDrawer />

      {/* 桌面端 iPhone 15 视图 / 宽屏模式切换 */}
      <div className="hidden items-center justify-center gap-3 pt-4 md:flex">
        <span className="rounded-full bg-surface px-4 py-1.5 text-xs font-bold text-ink-secondary">
          iPhone 15 主屏幕 Web App 原型
        </span>
        <div
          role="group"
          aria-label="桌面预览比例"
          className="inline-flex items-center gap-1 rounded-full border border-line-strong bg-surface p-1"
        >
          <button
            type="button"
            aria-pressed={desktopMode === 'iphone'}
            onClick={() => setDesktopMode('iphone')}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition-colors ${
              desktopMode === 'iphone'
                ? 'bg-jade-deep text-on-brand'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Smartphone className="size-3.5" />
            <span>iPhone 15 视图</span>
          </button>
          <button
            type="button"
            aria-pressed={desktopMode === 'wide'}
            onClick={() => setDesktopMode('wide')}
            className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition-colors ${
              desktopMode === 'wide'
                ? 'bg-jade-deep text-on-brand'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Monitor className="size-3.5" />
            <span>电脑宽屏视图</span>
          </button>
        </div>
      </div>

      {/* 主容器 */}
      <div
        className={`studio-shell-canvas relative mx-auto min-h-dvh overflow-x-clip md:my-4 md:min-h-[852px] ${
          desktopMode === 'iphone'
            ? 'w-full max-w-[430px] md:rounded-[48px] md:border-8 md:border-phone-bezel md:shadow-phone'
            : 'w-full max-w-[920px] md:rounded-3xl md:border md:border-line-strong md:shadow-phone'
        }`}
      >
        {desktopMode === 'iphone' && (
          <div className="hidden justify-center pt-3 md:flex" aria-hidden>
            <div className="h-[26px] w-[108px] rounded-full bg-phone-island" />
          </div>
        )}

        {/* 顶部栏 */}
        <header className="safe-top frosted-specular-card sticky top-0 z-30 flex items-center justify-between border-b border-line px-4 pt-2 pb-3">
          <div className="flex items-center gap-2.5">
            <img
              src="./favicon.png"
              alt="拾金作战盘 3D 图标"
              width={36}
              height={36}
              className="size-9 shrink-0 rounded-xl object-cover shadow-card"
            />
            <div>
              <h1 className="text-base leading-tight font-black tracking-tight text-ink">拾金作战盘</h1>
              <span className="block text-xs font-semibold text-ink-muted">1万元精锐套利与复利金树</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              updateState((prev) => ({
                ...prev,
                darkMode: !prev.darkMode,
              }))
            }
            className="flex min-h-[36px] items-center gap-2 rounded-full border border-line-strong bg-surface-solid px-3.5 text-xs font-extrabold text-ink whitespace-nowrap active:scale-95"
          >
            <span>{userState.darkMode ? '切亮色' : '暗夜钨金'}</span>
            <span className="h-3 w-px bg-line-strong" aria-hidden />
            <span className="text-emerald-ink tabular-nums">XP {userState.xp}</span>
          </button>
        </header>

        {/* 主内容区 */}
        <main className="px-4 pt-4 pb-32">
          {activeTab === 'radar' && (
            <RadarTab
              data={data}
              brokers={data.recommended_brokers || []}
              userState={userState}
              onConfirmSignal={handleConfirmSignal}
              onUndoSignal={handleUndoSignal}
              onUpdateBankStatus={handleUpdateBankStatus}
              onRefreshNow={async () => {
                await fetchDailyData()
              }}
            />
          )}
          {activeTab === 'tree' && <TreeTab data={data} userState={userState} />}
          {activeTab === 'academy' && (
            <AcademyTab
              data={data}
              userState={userState}
              onMarkLessonLearned={handleMarkLessonLearned}
            />
          )}
          {activeTab === 'vault' && (
            <VaultTab
              userState={userState}
              backups={backups}
              onAddLedger={handleAddLedger}
              onMarkLedgerDone={handleMarkLedgerDone}
              onDeleteLedger={handleDeleteLedger}
              onManualBackup={handleManualBackup}
              onRestoreBackup={handleRestoreBackup}
              onImportState={handleImportState}
              onToggleAutoBackup={(v) => updateState((p) => ({ ...p, autoBackupEnabled: v }))}
              onToggleRefreshAlert={(v) => updateState((p) => ({ ...p, refreshAlertEnabled: v }))}
              onToggleDarkMode={(v) => updateState((p) => ({ ...p, darkMode: v }))}
            />
          )}
        </main>

        {/* 底部悬浮胶囊 Dock（4个全新 Tab：作战 / 金树 / 学堂 / 金库） */}
        <div className="safe-bottom-dock dock-scrim pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pt-5 md:sticky">
          <div className="floating-capsule-dock pointer-events-auto rounded-full p-1">
            <GlassTabs
              aria-label="底部主导航"
              size="lg"
              value={activeTab}
              onValueChange={(v) => {
                setActiveTab(v as TabId)
                window.scrollTo({ top: 0, behavior: 'auto' })
              }}
              highlightClassName="bg-dock-active"
              options={[
                { value: 'radar', label: '作战', icon: <Radar /> },
                { value: 'tree', label: '金树', icon: <TreePine /> },
                { value: 'academy', label: '学堂', icon: <GraduationCap /> },
                { value: 'vault', label: '金库', icon: <Shield /> },
              ]}
            />
          </div>
        </div>
      </div>
    </div>
    </GlossaryProvider>
  )
}

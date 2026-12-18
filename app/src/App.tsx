import { useCallback, useEffect, useMemo, useState } from 'react'
import { Monitor, Moon, RefreshCw, Smartphone, Sun } from 'lucide-react'
import { AcademyTab } from '@/components/AcademyTab'
import { ConfettiBurst } from '@/components/ConfettiBurst'
import { RadarTab } from '@/components/RadarTab'
import { SignalSheet } from '@/components/SignalSheet'
import { GlossaryProvider, TermDrawer } from '@/components/TermDrawer'
import { TreeTab } from '@/components/TreeTab'
import { VaultTab } from '@/components/VaultTab'
import { QuickActionSheet } from '@/components/ribbon/QuickActionSheet'
import { RibbonDock, type RibbonTabId } from '@/components/ribbon/RibbonDock'
import { RibbonToaster, toast } from '@/components/ribbon/RibbonPrimitives'
import {
  addDaysStr,
  ensureDailyAutoBackup,
  getTodayStr,
  loadBackups,
  loadLocalState,
  saveLocalState,
} from '@/lib/storage'
import type { DailyBackupSnapshot, DailyData, LedgerEntry, Signal, UserLocalState } from '@/types/radar'

export default function App() {
  const [data, setData] = useState<DailyData | null>(null)
  const [userState, setUserState] = useState<UserLocalState | null>(null)
  const [backups, setBackups] = useState<DailyBackupSnapshot[]>([])
  const [activeTab, setActiveTab] = useState<RibbonTabId>('radar')
  const [selectedSignal, setSelectedSignal] = useState<Signal | null>(null)
  const [quickActionOpen, setQuickActionOpen] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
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
      const reward =
        typeof signal.net_per_10k === 'number'
          ? Number(((signal.net_per_10k * amount) / 10000).toFixed(2))
          : 0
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

  const handleUpdatePlatformStatus = useCallback(
    (platformId: string, status: 'todo' | 'enrolled' | 'done') => {
      updateState((prev) => ({
        ...prev,
        platformStatuses: { ...(prev.platformStatuses || {}), [platformId]: status },
      }))
      if (status === 'done') {
        setConfettiKey((k) => k + 1)
        toast.success('平台羊毛已领奖', { description: '记得把白赚的收益划入复利金树池' })
      } else if (status === 'enrolled') {
        toast.info('已标记为「已报名」')
      }
    },
    [updateState]
  )

  const handleDismissWool = useCallback(
    (woolId: string) => {
      updateState((prev) => ({
        ...prev,
        dismissedWoolIds: (prev.dismissedWoolIds || []).includes(woolId)
          ? prev.dismissedWoolIds
          : [...(prev.dismissedWoolIds || []), woolId],
      }))
      toast.info('已隐藏该条机会（底部可随时恢复）')
    },
    [updateState]
  )

  const handleRestoreAllWool = useCallback(() => {
    updateState((prev) => ({
      ...prev,
      dismissedWoolIds: [],
    }))
    toast.success('已恢复全部全网羊毛卡片')
  }, [updateState])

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

  const bestSignal = useMemo(() => {
    if (!data || !userState) return null
    const active = (data.signals || []).filter((s) => !userState.doneSignals.includes(s.id))
    const greens = active.filter((s) => s.light === 'green')
    const pool = greens.length > 0 ? greens : active.length > 0 ? active : data.signals || []
    return [...pool].sort((a, b) => (b.net_per_10k || 0) - (a.net_per_10k || 0))[0] || null
  }, [data, userState])

  const handleRefreshAll = async () => {
    setRefreshing(true)
    try {
      const next = await fetchDailyData()
      toast.success('已同步最新班次数据', { description: `更新于 ${next.meta.updated_at}` })
    } catch {
      toast.error('同步失败，保留当前本地缓存')
    } finally {
      setRefreshing(false)
    }
  }

  if (loadError) {
    return (
      <div className="rr-outer-backdrop flex min-h-dvh items-center justify-center p-6 text-center">
        <div className="rr-card max-w-sm">
          <h1 className="rr-outing-name">本地数据加载受限</h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            请通过启动服务后的地址（电脑或手机浏览器访问局域网 IP）打开，不要直接双击单个 HTML 文件。
          </p>
        </div>
      </div>
    )
  }

  if (!data || !userState) {
    return (
      <div className="rr-outer-backdrop flex min-h-dvh items-center justify-center">
        <div className="rr-card px-6 py-4 text-sm font-bold text-pine">
          正在唤醒 Ribbon Relief 拾金作战盘…
        </div>
      </div>
    )
  }

  const dark = userState.darkMode

  return (
    <GlossaryProvider>
      <div className="rr-outer-backdrop min-h-dvh w-full text-ink">
        <ConfettiBurst triggerKey={confettiKey} />
        <RibbonToaster />
        <TermDrawer />

        {/* Desktop Preview Mode Switcher */}
        <div className="hidden items-center justify-center gap-3 pt-4 md:flex">
          <span className="rr-legend rounded-full bg-surface px-4 py-1.5" style={{ boxShadow: 'var(--rr-shadow-card)' }}>
            RIBBON RELIEF · iPhone 17 Pro 402PT
          </span>
          <div
            role="group"
            aria-label="桌面预览比例"
            className="rr-well inline-flex items-center gap-1 rounded-full p-1"
          >
            <button
              type="button"
              aria-pressed={desktopMode === 'iphone'}
              onClick={() => setDesktopMode('iphone')}
              className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition-all ${
                desktopMode === 'iphone' ? 'bg-surface text-pine' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Smartphone className="size-3.5" aria-hidden />
              <span>手机视图</span>
            </button>
            <button
              type="button"
              aria-pressed={desktopMode === 'wide'}
              onClick={() => setDesktopMode('wide')}
              className={`inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-bold whitespace-nowrap transition-all ${
                desktopMode === 'wide' ? 'bg-surface text-pine' : 'text-ink-secondary hover:text-ink'
              }`}
            >
              <Monitor className="size-3.5" aria-hidden />
              <span>宽屏视图</span>
            </button>
          </div>
        </div>

        {/* Main Mobile Container */}
        <div
          data-sky={activeTab === 'radar' ? 'today' : 'list'}
          className={`rr-shell-canvas rr-sky-wash relative mx-auto min-h-dvh overflow-x-clip md:my-4 md:min-h-[874px] ${
            desktopMode === 'iphone'
              ? 'w-full max-w-[402px] md:rounded-[48px] md:border-8 md:border-phone-bezel md:shadow-phone'
              : 'w-full max-w-[920px] md:rounded-3xl md:shadow-phone'
          }`}
        >
          {desktopMode === 'iphone' && (
            <div className="relative z-10 hidden justify-center pt-3 md:flex" aria-hidden>
              <div className="h-[26px] w-[108px] rounded-full bg-phone-island" />
            </div>
          )}

          {/* Lightweight Transparent Header Bar (matching reference top controls) */}
          <header className="safe-top relative z-20 flex items-center justify-between px-[18px] pt-3 pb-2">
            <div className="flex items-center gap-2.5">
              <img
                src="./favicon.png"
                alt="拾金作战盘图标"
                width={32}
                height={32}
                className="size-8 shrink-0 rounded-full object-cover"
                style={{ boxShadow: 'var(--rr-shadow-card)' }}
              />
              <div className="min-w-0">
                <span className="rr-legend block text-[9.5px]">
                  SHIJIN · XP {userState.xp}
                </span>
                <span className="rr-font-condensed block text-[15px] leading-none font-bold text-ink">
                  1万元稳健套利
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={refreshing}
                onClick={handleRefreshAll}
                aria-label="刷新最新行情"
                className="rr-btn-circle"
              >
                <RefreshCw className={`size-4 ${refreshing ? 'animate-spin' : ''}`} aria-hidden />
              </button>
              <button
                type="button"
                onClick={() =>
                  updateState((prev) => ({
                    ...prev,
                    darkMode: !prev.darkMode,
                  }))
                }
                aria-label={dark ? '切换到亮色晨光模式' : '切换到暗夜深松模式'}
                className="rr-btn-circle"
              >
                {dark ? (
                  <Sun className="size-4 text-run-low" aria-hidden />
                ) : (
                  <Moon className="size-4 text-pine" aria-hidden />
                )}
              </button>
            </div>
          </header>

          {/* Main Tab Views */}
          <main className="relative z-10 px-[18px] pt-1 pb-28">
            {activeTab === 'radar' && (
              <RadarTab
                data={data}
                brokers={data.recommended_brokers || []}
                userState={userState}
                dark={dark}
                onSelectSignal={setSelectedSignal}
                onUndoSignal={handleUndoSignal}
                onUpdateBankStatus={handleUpdateBankStatus}
                onUpdatePlatformStatus={handleUpdatePlatformStatus}
                onDismissWool={handleDismissWool}
                onRestoreAllWool={handleRestoreAllWool}
              />
            )}
            {activeTab === 'tree' && (
              <TreeTab data={data} userState={userState} dark={dark} />
            )}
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
                dark={dark}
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

          {/* 4+1 Floating White Capsule Dock */}
          <RibbonDock
            activeTab={activeTab}
            onChangeTab={(tab) => {
              setActiveTab(tab)
              window.scrollTo({ top: 0, behavior: 'auto' })
            }}
            onPressStart={() => setQuickActionOpen(true)}
          />

          {/* Full-screen Screen 4 Detail View */}
          <SignalSheet
            signal={selectedSignal}
            lofItems={data.lof_arbitrage || []}
            brokers={data.recommended_brokers || []}
            isDone={selectedSignal ? userState.doneSignals.includes(selectedSignal.id) : false}
            dark={dark}
            onClose={() => setSelectedSignal(null)}
            onConfirmOrder={handleConfirmSignal}
          />

          {/* Quick Action Sheet triggered by central Poppy disc */}
          <QuickActionSheet
            open={quickActionOpen}
            bestSignal={bestSignal}
            onClose={() => setQuickActionOpen(false)}
            onOpenSignal={(sig) => setSelectedSignal(sig)}
            onQuickAddLedger={handleAddLedger}
          />
        </div>
      </div>
    </GlossaryProvider>
  )
}

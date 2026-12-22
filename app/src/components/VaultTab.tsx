import { useRef, useState } from 'react'
import {
  Check,
  Copy,
  Download,
  HardDrive,
  History,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react'
import { RibbonDialog, RibbonSwitch, toast } from '@/components/ribbon/RibbonPrimitives'
import { resolveCategoryRamp } from '@/components/ribbon/colorRamps'
import { daysUntilDate, getTodayStr } from '@/lib/storage'
import type { DailyBackupSnapshot, LedgerEntry, UserLocalState } from '@/types/radar'

interface Props {
  userState: UserLocalState
  backups: DailyBackupSnapshot[]
  dark?: boolean
  onAddLedger: (entry: Omit<LedgerEntry, 'id'>) => void
  onMarkLedgerDone: (id: string) => void
  onDeleteLedger: (id: string) => void
  onManualBackup: () => Promise<void>
  onRestoreBackup: (snap: DailyBackupSnapshot) => void
  onImportState: (parsed: UserLocalState) => void
  onToggleAutoBackup: (v: boolean) => void
  onToggleRefreshAlert: (v: boolean) => void
  onToggleDarkMode: (v: boolean) => void
}

export function VaultTab({
  userState,
  backups,
  onAddLedger,
  onMarkLedgerDone,
  onDeleteLedger,
  onManualBackup,
  onRestoreBackup,
  onImportState,
  onToggleAutoBackup,
  onToggleRefreshAlert,
  onToggleDarkMode,
}: Props) {
  const [showAddForm, setShowAddForm] = useState(false)
  const [platform, setPlatform] = useState('')
  const [category, setCategory] = useState('银行立减金')
  const [amount, setAmount] = useState('')
  const [unlockDate, setUnlockDate] = useState('')
  const [reward, setReward] = useState('')
  const [note, setNote] = useState('')
  const [formError, setFormError] = useState('')
  const [backingUp, setBackingUp] = useState(false)

  const [pendingRestore, setPendingRestore] = useState<DailyBackupSnapshot | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const activeCap = userState.ledger
    .filter((x) => x.status !== 'done')
    .reduce((s, x) => s + (Number(x.amount) || 0), 0)
  const lockedCap = userState.ledger
    .filter((x) => x.status === 'locked')
    .reduce((s, x) => s + (Number(x.amount) || 0), 0)
  const totalReward = userState.ledger.reduce((s, x) => s + (Number(x.expected_reward) || 0), 0)

  const today = getTodayStr()
  const todayBackup = backups.find((b) => b.date === today)

  const lockedPct = activeCap > 0 ? Math.min(100, Math.round((lockedCap / activeCap) * 100)) : 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!platform.trim()) {
      setFormError('请填写机构或活动名称，例如：工行升金有礼')
      return
    }
    if (!Number(amount) || Number(amount) <= 0) {
      setFormError('请填写大于 0 的投入本金金额')
      return
    }
    setFormError('')
    onAddLedger({
      platform: platform.trim(),
      category,
      amount: Number(amount),
      start_date: today,
      unlock_date: unlockDate,
      expected_reward: Number(reward) || 0,
      status: unlockDate ? 'locked' : 'idle',
      note: note.trim(),
    })
    setPlatform('')
    setAmount('')
    setUnlockDate('')
    setReward('')
    setNote('')
    setShowAddForm(false)
    toast.success('已记入本机台账', { description: '数据仅存在你的手机，不出设备' })
  }

  const handleExportJson = () => {
    const payload = {
      app: '拾金作战盘',
      exported_at: new Date().toISOString(),
      state: userState,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `拾金作战盘_本机备份_${today}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('已导出 JSON 备份文件', { description: '可存入 iPhone「文件」或微信文件传输助手' })
  }

  const handleCopyBackupText = async () => {
    const text = JSON.stringify({
      app: '拾金作战盘',
      exported_at: new Date().toISOString(),
      state: userState,
    })
    try {
      await navigator.clipboard.writeText(text)
      toast.success('已复制完整本机备份码', { description: '粘贴发给微信「文件传输助手」即可安全留档' })
    } catch {
      toast.error('剪贴板受限，请改用导出 JSON 文件')
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        const targetState = parsed?.state || parsed
        if (targetState && Array.isArray(targetState.ledger)) {
          onImportState(targetState)
          toast.success('本机台账与打卡记录已恢复')
        } else {
          toast.error('备份文件格式不匹配')
        }
      } catch {
        toast.error('无法解析该备份文件')
      }
    }
    reader.readAsText(f)
    e.target.value = ''
  }

  return (
    <div className="space-y-4 pb-6">
      {/* 1. Screen Title */}
      <section className="flex items-end justify-between gap-2 px-1">
        <div>
          <span className="rr-legend flex items-center gap-1.5">
            <ShieldCheck className="size-3 text-emerald-ink" aria-hidden />
            <span>LOCAL VAULT · 数据不出手机</span>
          </span>
          <h1 className="rr-screen-title mt-1">私有金库</h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddForm((v) => !v)
            setFormError('')
          }}
          aria-label={showAddForm ? '收起记一笔' : '记一笔'}
          className="rr-btn-circle"
        >
          <Plus className={`size-5 transition-transform ${showAddForm ? 'rotate-45' : ''}`} aria-hidden />
        </button>
      </section>

      {/* 2. Three KPI Tiles */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rr-tile min-w-0 p-3">
          <span className="rr-legend block text-[9.5px]">在管本金</span>
          <div className="rr-card-figure mt-1.5 text-[22px] whitespace-nowrap">
            ¥{Math.round(activeCap).toLocaleString()}
          </div>
          <span className="rr-data-mono mt-1 block text-ink-muted">ACTIVE</span>
        </div>

        <div className="rr-tile min-w-0 p-3">
          <span className="rr-legend block text-[9.5px]">锁定中</span>
          <div className="rr-card-figure mt-1.5 text-[22px] whitespace-nowrap">
            ¥{Math.round(lockedCap).toLocaleString()}
          </div>
          <span className="rr-data-mono mt-1 block text-sky-ink">{lockedPct}% 锁定</span>
        </div>

        <div className="rr-tile min-w-0 p-3">
          <span className="rr-legend block text-[9.5px]">累计羊毛</span>
          <div className="rr-card-figure mt-1.5 text-[22px] whitespace-nowrap text-emerald-ink">
            ¥{totalReward.toFixed(0)}
          </div>
          <span className="rr-data-mono mt-1 block text-ink-muted">HARVEST</span>
        </div>
      </div>

      {/* 3. Ledger Card with Split Bars */}
      <div className="rr-card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="rr-legend block">LEDGER & UNLOCK · 在途台账</span>
            <h2 className="rr-outing-name mt-0.5 text-[21px]">资金与解冻提醒</h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowAddForm((v) => !v)
              setFormError('')
            }}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-pine px-3.5 text-xs font-bold text-ink-inverse"
          >
            <Plus className="size-3.5" aria-hidden />
            <span>{showAddForm ? '收起' : '记一笔'}</span>
          </button>
        </div>

        {showAddForm && (
          <form onSubmit={handleSubmit} className="rr-well space-y-3 rounded-[18px] p-3.5" noValidate>
            <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
              <span>机构或活动名称</span>
              <input
                type="text"
                required
                placeholder="例如：工行升金有礼 / 银河新客"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-3 text-base font-semibold text-ink"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
                <span>资金类型</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-2.5 text-base font-semibold text-ink"
                >
                  <option value="银行立减金">银行立减金</option>
                  <option value="券商新客">券商新客</option>
                  <option value="互联网短锁">互联网短锁</option>
                  <option value="国债逆回购">国债逆回购</option>
                  <option value="稳健底仓">稳健底仓</option>
                  <option value="利润复投">利润复投</option>
                </select>
              </label>

              <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
                <span>投入本金 (元)</span>
                <input
                  type="number"
                  required
                  inputMode="decimal"
                  placeholder="10000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-3 text-base font-semibold text-ink tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
                <span>到期解冻日 (选填)</span>
                <input
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-2.5 text-base font-semibold text-ink"
                />
              </label>

              <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
                <span>预计奖励或利息 (元)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="50.00"
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-3 text-base font-semibold text-ink tabular-nums"
                />
              </label>
            </div>

            <label className="block min-w-0 space-y-1 text-xs font-bold text-ink">
              <span>备注 (选填)</span>
              <input
                type="text"
                placeholder="例如：到期后利润转入红利复投池"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-[44px] w-full min-w-0 rounded-[12px] bg-surface px-3 text-base font-semibold text-ink"
              />
            </label>

            {formError && (
              <p className="text-xs font-bold text-poppy" role="alert">
                {formError}
              </p>
            )}

            <button type="submit" className="rr-cta-pine h-12 w-full text-[16px]">
              保存到本机台账
            </button>
          </form>
        )}

        {userState.ledger.length === 0 ? (
          <div className="rr-well rounded-[18px] p-5 text-center">
            <p className="text-sm font-bold text-ink">台账目前是空的</p>
            <p className="mt-1 text-xs text-ink-muted">
              点右上角「记一笔」或底部中央橙红按钮，记录转入与解冻日期。
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline">
            {userState.ledger.map((item) => {
              const left = daysUntilDate(item.unlock_date)
              const isUnlockable = item.status === 'locked' && left !== null && left <= 0
              const ramp = resolveCategoryRamp(item.category)
              const barPct =
                item.status === 'done'
                  ? 100
                  : left === null
                  ? 28
                  : left <= 0
                  ? 100
                  : Math.max(15, Math.min(92, Math.round((1 - left / 35) * 100)))

              return (
                <div key={item.id} className="space-y-2 py-3.5 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rr-legend text-[9.5px]">{item.category}</span>
                        {item.status === 'done' ? (
                          <span className="rounded-full bg-emerald-tint px-2 py-0.5 text-[10.5px] font-bold text-emerald-ink">
                            已解冻
                          </span>
                        ) : item.status === 'locked' && left !== null ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
                              left <= 0
                                ? 'bg-rose-tint text-poppy'
                                : 'bg-sky-tint text-sky-ink'
                            }`}
                          >
                            {left <= 0 ? '今日可提现' : `剩 ${left} 天`}
                          </span>
                        ) : (
                          <span className="rr-well rounded-full px-2 py-0.5 text-[10.5px] font-bold text-ink-secondary">
                            待配置
                          </span>
                        )}
                      </div>
                      <div className="rr-outing-name mt-1 truncate text-[18px]">
                        {item.platform}
                      </div>
                      {item.note && (
                        <p className="mt-0.5 text-xs leading-snug text-ink-muted">{item.note}</p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="rr-metric-figure">
                        ¥{Number(item.amount).toLocaleString()}
                      </div>
                      {item.expected_reward > 0 && (
                        <div className="rr-data-mono text-emerald-ink">
                          +¥{Number(item.expected_reward).toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 7pt Split Bar + inline actions */}
                  <div className="flex items-center gap-2.5">
                    <div className="rr-well h-[7px] flex-1 overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full ${
                          isUnlockable
                            ? 'rr-ramp-run'
                            : item.status === 'done'
                            ? 'rr-ramp-hike'
                            : ramp === 'ride'
                            ? 'rr-ramp-ride'
                            : 'bg-pine'
                        }`}
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {item.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => {
                            onMarkLedgerDone(item.id)
                            toast.success('已标记完成，记得把利润划入复投池')
                          }}
                          aria-label="标记解冻完成"
                          className="flex size-8 items-center justify-center rounded-full bg-emerald-tint text-emerald-ink"
                        >
                          <Check className="size-3.5 stroke-[2.6]" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteLedger(item.id)}
                        aria-label="删除记录"
                        className="rr-well flex size-8 items-center justify-center rounded-full text-ink-secondary"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 4. Local Daily Auto-backup Vault */}
      <div className="rr-card space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="rr-legend flex items-center gap-1.5">
              <HardDrive className="size-3 text-sky-ink" aria-hidden />
              <span>SNAPSHOTS · 14天本机快照</span>
            </span>
            <h2 className="rr-outing-name mt-0.5 text-[21px]">每日自动备份保险箱</h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {todayBackup
                ? `今日已自动备份 (${todayBackup.createdAt.slice(11)})，滚动保留最近 14 天`
                : '每天首次打开自动生成快照，断网也可回滚'}
            </p>
          </div>
          <span className="rr-data-mono shrink-0 rounded-full bg-sky-tint px-2.5 py-1 font-bold text-sky-ink">
            {backups.length} 份
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={backingUp}
            onClick={async () => {
              setBackingUp(true)
              try {
                await onManualBackup()
              } finally {
                setBackingUp(false)
              }
            }}
            className="rr-cta-pine flex h-11 items-center justify-center gap-1.5 text-[15px]"
          >
            <ShieldCheck className="size-4" aria-hidden />
            <span>{backingUp ? '写入中…' : '立即备份本机'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="rr-well flex h-11 items-center justify-center gap-1.5 rounded-full text-xs font-bold text-ink"
          >
            <Download className="size-4" aria-hidden />
            <span>导出 JSON</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyBackupText}
            className="rr-well inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-ink whitespace-nowrap"
          >
            <Copy className="size-3.5" />
            <span>复制发微信文件助手</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="rr-well inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-ink whitespace-nowrap"
          >
            <Upload className="size-3.5" />
            <span>导入备份文件</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        {backups.length > 0 && (
          <div className="border-t border-hairline pt-3">
            <div className="mb-2 flex items-center gap-1.5">
              <History className="size-3.5 text-ink-muted" />
              <span className="rr-legend">HISTORY · 最近快照</span>
            </div>
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {backups.slice(0, 7).map((snap, i) => (
                <div
                  key={`${snap.createdAt}-${i}`}
                  className="rr-well flex items-center justify-between rounded-[14px] px-3 py-2 text-xs"
                >
                  <div>
                    <span className="rr-data-mono font-bold text-ink">{snap.createdAt}</span>
                    <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-bold text-emerald-ink">
                      {snap.reason === 'auto' ? '自动' : '手动'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(snap)}
                    className="inline-flex min-h-[30px] items-center gap-1 px-2 text-xs font-bold text-sky-ink whitespace-nowrap"
                  >
                    <RotateCcw className="size-3.5" />
                    <span>恢复</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 5. Preferences */}
      <div className="rr-card space-y-4">
        <span className="rr-legend block">PREFERENCES · 系统设置</span>
        <RibbonSwitch
          label="每日自动本机备份"
          description="每天首次打开自动生成一份快照，数据绝不出手机"
          checked={userState.autoBackupEnabled}
          onChange={onToggleAutoBackup}
        />
        <RibbonSwitch
          label="每日四班次刷新提醒"
          description="顶部倒计时提醒 08:00 / 12:00 / 16:00 / 20:00 最新行情"
          checked={userState.refreshAlertEnabled}
          onChange={onToggleRefreshAlert}
        />
        <RibbonSwitch
          label="深松夜间模式 (Dark Theme)"
          description="适合晚间 20:00 班次在 OLED 屏幕浏览"
          checked={userState.darkMode}
          onChange={onToggleDarkMode}
        />
      </div>

      {/* 6. Add to iPhone Home Screen Guide */}
      <div className="rr-card space-y-2 text-xs leading-relaxed text-ink">
        <div className="flex items-center gap-1.5 font-bold text-sky-ink">
          <Smartphone className="size-4" aria-hidden />
          <span>添加到 iPhone 主屏幕（满屏 PWA 体验）</span>
        </div>
        <ol className="space-y-1.5 text-ink-secondary">
          <li>1. 如果之前保存过旧版图标，请先长按删除桌面旧书签（iOS 会缓存旧图标）。</li>
          <li>2. 用 Safari 打开本网址，点击底部正中间「分享」按钮，选「添加到主屏幕」。</li>
          <li>3. 点右上角「添加」，即可像原生 App 一样全屏秒开无地址栏。</li>
        </ol>
      </div>

      {/* Restore Confirmation Dialog */}
      <RibbonDialog
        open={pendingRestore !== null}
        title="恢复此日备份？"
        description={
          pendingRestore
            ? `将本机台账与闯关进度回滚到 ${pendingRestore.createdAt} 的本地快照，当前未备份的修改会被替换。`
            : ''
        }
        confirmText="确认恢复"
        cancelText="取消"
        onClose={() => setPendingRestore(null)}
        onConfirm={() => {
          if (pendingRestore) {
            onRestoreBackup(pendingRestore)
            setPendingRestore(null)
            toast.success('已成功恢复到所选日期快照')
          }
        }}
      />
    </div>
  )
}

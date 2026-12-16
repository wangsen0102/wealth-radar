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
import { VaultHardwareDial } from '@/components/VaultHardwareDial'
import { Switch } from '@/components/liquid-glass/controls/Switch'
import { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
import { GlassButton } from '@/components/liquid-glass/glass-button'
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from '@/components/liquid-glass/glass-dialog'
import { toast } from '@/components/liquid-glass/glass-toast'
import { daysUntilDate, getTodayStr } from '@/lib/storage'
import type { DailyBackupSnapshot, LedgerEntry, UserLocalState } from '@/types/radar'

interface Props {
  userState: UserLocalState
  backups: DailyBackupSnapshot[]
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
      app: '拾金闯关',
      exported_at: new Date().toISOString(),
      state: userState,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `拾金闯关_本机备份_${today}.json`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success('已导出 JSON 备份文件', { description: '可存入 iPhone「文件」或微信文件传输助手' })
  }

  const handleCopyBackupText = async () => {
    const text = JSON.stringify({ app: '拾金闯关', exported_at: new Date().toISOString(), state: userState })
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
    <div className="space-y-4 pb-4">
      {/* 1. 数据不出手机总览 (Obsidian 隐私硬件表盘主卡) */}
      <section className="obsidian-bento-card rounded-[28px] p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="obsidian-subtile inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-extrabold text-accent-lime">
                <ShieldCheck className="size-3.5" aria-hidden />
                <span>数据不出手机</span>
              </span>
              <span className="rounded-full bg-accent-tungsten px-2.5 py-0.5 text-xs font-extrabold text-accent-lime-ink whitespace-nowrap">
                零上传
              </span>
            </div>
            <h2 className="text-base font-black text-obsidian-ink">本机私有金库保险箱</h2>
            <p className="text-xs leading-relaxed text-obsidian-muted">
              台账、打卡与每日 14 天快照全部加密留在你的设备本地，不经任何云端服务器。
            </p>
          </div>
          <VaultHardwareDial backupCount={backups.length} autoEnabled={userState.autoBackupEnabled} />
        </div>

        <div className="mt-3.5 grid grid-cols-3 gap-2">
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <div className="text-xs text-obsidian-muted">在管本金</div>
            <div className="mt-0.5 text-base font-black text-obsidian-ink tabular-nums">
              ¥{Math.round(activeCap).toLocaleString()}
            </div>
          </div>
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <div className="text-xs text-obsidian-muted">锁定中</div>
            <div className="mt-0.5 text-base font-black text-accent-tungsten tabular-nums">
              ¥{Math.round(lockedCap).toLocaleString()}
            </div>
          </div>
          <div className="obsidian-subtile rounded-2xl px-2.5 py-2">
            <div className="text-xs text-obsidian-muted">累计羊毛</div>
            <div className="mt-0.5 text-base font-black text-accent-lime tabular-nums">
              ¥{totalReward.toFixed(2)}
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3 万元在途台账列表 + 记一笔 */}
      <div className="frosted-specular-card rounded-[26px] border border-line p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-black text-ink">我的在途资金与解冻提醒</h3>
          <GlassButton
            size="sm"
            material="tinted"
            className="bg-duo-green text-on-duo"
            icon={<Plus />}
            iconPosition="start"
            onClick={() => {
              setShowAddForm((v) => !v)
              setFormError('')
            }}
          >
            {showAddForm ? '收起' : '记一笔'}
          </GlassButton>
        </div>

        {showAddForm && (
          <form onSubmit={handleSubmit} className="mt-3.5 space-y-3 rounded-2xl bg-emerald-tint p-3.5" noValidate>
            <label className="block space-y-1 text-xs font-bold text-ink">
              <span>机构或活动名称</span>
              <input
                type="text"
                required
                placeholder="例如：工行升金有礼 / 银河新客"
                value={platform}
                onChange={(e) => setPlatform(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-semibold text-ink"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1 text-xs font-bold text-ink">
                <span>资金类型</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-2.5 text-xs font-semibold text-ink"
                >
                  <option value="银行立减金">银行立减金</option>
                  <option value="券商新客">券商新客</option>
                  <option value="互联网短锁">互联网短锁</option>
                  <option value="国债逆回购">国债逆回购</option>
                  <option value="稳健底仓">稳健底仓</option>
                  <option value="利润复投">利润复投</option>
                </select>
              </label>

              <label className="block space-y-1 text-xs font-bold text-ink">
                <span>投入本金 (元)</span>
                <input
                  type="number"
                  required
                  inputMode="decimal"
                  placeholder="10000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-semibold text-ink tabular-nums"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1 text-xs font-bold text-ink">
                <span>到期解冻日 (选填)</span>
                <input
                  type="date"
                  value={unlockDate}
                  onChange={(e) => setUnlockDate(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-2.5 text-xs font-semibold text-ink"
                />
              </label>

              <label className="block space-y-1 text-xs font-bold text-ink">
                <span>预计奖励或利息 (元)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  placeholder="50.00"
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-semibold text-ink tabular-nums"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-bold text-ink">
              <span>备注 (选填)</span>
              <input
                type="text"
                placeholder="例如：到期后利润转入红利复投池"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-semibold text-ink"
              />
            </label>

            {formError && (
              <p className="text-xs font-bold text-rose-ink" role="alert">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="duo-node-btn duo-chunky-green min-h-[44px] w-full rounded-xl text-sm font-black"
            >
              保存到本机台账
            </button>
          </form>
        )}

        {userState.ledger.length === 0 ? (
          <div className="mt-4 rounded-2xl bg-surface-subtle p-5 text-center">
            <p className="text-sm font-bold text-ink">台账目前是空的</p>
            <p className="mt-1 text-xs text-ink-muted">点右上角「记一笔」记录你的转入与解冻日期，防止错过提现。</p>
          </div>
        ) : (
          <div className="mt-3 divide-y divide-line">
            {userState.ledger.map((item) => {
              const left = daysUntilDate(item.unlock_date)
              return (
                <div key={item.id} className="flex items-start justify-between gap-2.5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.status === 'done' ? (
                        <span className="rounded-md bg-emerald-tint px-2 py-0.5 text-xs font-extrabold text-emerald-ink">
                          已解冻
                        </span>
                      ) : item.status === 'locked' && left !== null ? (
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs font-extrabold ${
                            left <= 0 ? 'bg-rose-tint text-rose-ink' : 'bg-amber-tint text-amber-ink'
                          }`}
                        >
                          {left <= 0 ? '今日可提现' : `剩 ${left} 天解冻`}
                        </span>
                      ) : (
                        <span className="rounded-md bg-surface-subtle px-2 py-0.5 text-xs font-bold text-ink-secondary">
                          待配置
                        </span>
                      )}
                      <span className="text-xs font-semibold text-ink-muted">{item.category}</span>
                    </div>
                    <div className="mt-1 text-sm font-extrabold text-ink">{item.platform}</div>
                    {item.note && <p className="mt-0.5 text-xs leading-snug text-ink-muted">{item.note}</p>}
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-sm font-black text-ink tabular-nums">
                      ¥{Number(item.amount).toLocaleString()}
                    </div>
                    {item.expected_reward > 0 && (
                      <div className="text-xs font-bold text-emerald-ink tabular-nums">
                        +¥{Number(item.expected_reward).toFixed(2)}
                      </div>
                    )}
                    <div className="mt-2 flex justify-end gap-2">
                      {item.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => {
                            onMarkLedgerDone(item.id)
                            toast.success('已标记完成，记得把利润划入复投池')
                          }}
                          aria-label="标记解冻完成"
                          className="flex size-9 items-center justify-center rounded-xl bg-emerald-tint text-emerald-ink"
                        >
                          <Check className="size-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteLedger(item.id)}
                        aria-label="删除记录"
                        className="flex size-9 items-center justify-center rounded-xl bg-surface-subtle text-ink-secondary"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* 3. 每日自动本地备份保险箱 */}
      <div className="frosted-specular-card rounded-[26px] border border-line p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="flex items-center gap-1.5 text-base font-black text-ink">
              <HardDrive className="size-4 text-sky-ink" />
              <span>本机每日自动备份保险箱</span>
            </h3>
            <p className="mt-0.5 text-xs text-ink-muted">
              {todayBackup
                ? `今日已自动备份 (${todayBackup.createdAt.slice(11)})，滚动保留最近 14 天`
                : '每天首次打开自动在本机生成一份时间快照，断网也可随时回滚'}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-sky-tint px-2.5 py-0.5 text-xs font-extrabold text-sky-ink tabular-nums">
            {backups.length} 份快照
          </span>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <GlassActionButton
            size="md"
            material="tinted"
            className="bg-ink text-ink-inverse"
            pendingLabel="正在写入本机…"
            successLabel="已安全备份"
            resetAfter={2400}
            onAction={onManualBackup}
          >
            立即备份本机
          </GlassActionButton>

          <GlassButton
            size="md"
            material="tinted"
            className="bg-jade-deep text-on-brand"
            icon={<Download />}
            iconPosition="start"
            onClick={handleExportJson}
          >
            导出 JSON
          </GlassButton>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleCopyBackupText}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-bold text-ink whitespace-nowrap"
          >
            <Copy className="size-3.5" />
            <span>复制发微信文件助手</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface-solid px-3 text-xs font-bold text-ink whitespace-nowrap"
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
          <div className="mt-4 border-t border-line pt-3">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink-muted">
              <History className="size-3.5" />
              <span>本机每日快照历史</span>
            </div>
            <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
              {backups.slice(0, 7).map((snap, i) => (
                <div
                  key={`${snap.createdAt}-${i}`}
                  className="flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-ink tabular-nums">{snap.createdAt}</span>
                    <span className="ml-2 rounded bg-emerald-tint px-1.5 py-0.5 text-xs font-bold text-emerald-ink">
                      {snap.reason === 'auto' ? '每日自动' : '手动备份'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPendingRestore(snap)}
                    className="inline-flex min-h-[34px] items-center gap-1 px-2 text-xs font-extrabold text-sky-ink whitespace-nowrap"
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

      {/* 4. WebGL2 液态玻璃原生开关设置 */}
      <div className="frosted-specular-card space-y-4 rounded-[26px] border border-line p-4">
        <Switch
          label="每日自动本机备份"
          description="每天首次打开自动生成一份快照，数据绝不出手机"
          color="#58cc02"
          checked={userState.autoBackupEnabled}
          onChange={onToggleAutoBackup}
        />
        <Switch
          label="早晚双班次刷新提醒"
          description="顶部状态栏倒计时提醒 08:00 与 20:00 最新行情"
          color="#1cb0f6"
          checked={userState.refreshAlertEnabled}
          onChange={onToggleRefreshAlert}
        />
        <Switch
          label="暗夜液态玻璃模式"
          description="适合晚间 20:00 班次在 iPhone 15 OLED 屏浏览"
          color="#f59e0b"
          checked={userState.darkMode}
          onChange={onToggleDarkMode}
        />
      </div>

      {/* 5. 添加到 iPhone 主屏幕 3 步图示指南 */}
      <div className="frosted-specular-card rounded-[26px] border border-line bg-sky-tint p-4 text-xs leading-relaxed text-ink">
        <div className="flex items-center gap-1.5 font-black text-sky-ink">
          <Smartphone className="size-4" aria-hidden />
          <span>添加到 iPhone 15 主屏幕（3D 翡翠鎏金图标 · 满屏手势）</span>
        </div>
        <ol className="mt-2 space-y-1.5 text-ink-secondary">
          <li>1. 如果之前保存过旧版灰色图标，请先长按删除桌面旧书签（iOS 系统会缓存旧图标）。</li>
          <li>2. 用 iPhone 15 自带 Safari 打开本网址，点击底部正中间「分享」按钮（方框带向上箭头），选「添加到主屏幕」。</li>
          <li>3. 点右上角「添加」后，桌面会出现全新 3D 翡翠鎏金「拾金作战盘」图标，点击全屏秒开无地址栏。</li>
        </ol>
      </div>

      {/* Apple HIG 风格 WebGL2 GlassDialog 恢复确认弹窗 */}
      <GlassDialog
        alert
        open={pendingRestore !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null)
        }}
      >
        <GlassDialogContent>
          <GlassDialogTitle>恢复此日备份？</GlassDialogTitle>
          <GlassDialogDescription>
            {pendingRestore
              ? `将本机台账与闯关进度回滚到 ${pendingRestore.createdAt} 的本地快照，当前未备份的修改会被替换。`
              : ''}
          </GlassDialogDescription>
          <GlassDialogFooter>
            <GlassDialogClose>取消</GlassDialogClose>
            <GlassDialogClose
              variant="solid"
              onClick={() => {
                if (pendingRestore) {
                  onRestoreBackup(pendingRestore)
                  setPendingRestore(null)
                  toast.success('已成功恢复到所选日期快照')
                }
              }}
            >
              确认恢复
            </GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </div>
  )
}

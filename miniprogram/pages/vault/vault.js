const { daysUntilDate, getTodayStr } = require('../../utils/storage')

const app = getApp()
const CATEGORIES = ['银行立减金', '券商新客', '互联网短锁', '国债逆回购', '稳健底仓', '利润复投']

Page({
  data: {
    statusBarHeight: 47,
    navBarHeight: 44,
    darkMode: false,
    autoBackupEnabled: true,
    refreshAlertEnabled: true,
    activeCapStr: '30,000',
    lockedCapStr: '2,000',
    totalRewardStr: '20.13',
    ledgerList: [],
    backups: [],
    todayBackupHint: '',

    showAddForm: false,
    categories: CATEGORIES,
    fCatIdx: 0,
    fPlatform: '',
    fAmount: '',
    fUnlockDate: '',
    fReward: '',
    fNote: '',

    showImportBox: false,
    importText: '',
  },

  onLoad() {
    this.setData({
      statusBarHeight: app.globalData.statusBarHeight,
      navBarHeight: app.globalData.navBarHeight,
    })
  },

  onShow() {
    this.syncTabBar()
    this.refreshView()
  },

  syncTabBar() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 3,
        darkMode: !!(app.globalData.userState && app.globalData.userState.darkMode),
      })
    }
  },

  refreshView() {
    const st = app.globalData.userState
    const backups = app.globalData.backups || []
    if (!st) return

    const ledger = st.ledger || []
    const activeCap = ledger.filter((x) => x.status !== 'done').reduce((s, x) => s + (Number(x.amount) || 0), 0)
    const lockedCap = ledger.filter((x) => x.status === 'locked').reduce((s, x) => s + (Number(x.amount) || 0), 0)
    const totalReward = ledger.reduce((s, x) => s + (Number(x.expected_reward) || 0), 0)

    const ledgerList = ledger.map((item) => {
      const left = daysUntilDate(item.unlock_date)
      let badgeCls = 'pill-subtle'
      let badgeText = '待配置'
      if (item.status === 'done') {
        badgeCls = 'pill-emerald'
        badgeText = '已解冻'
      } else if (item.status === 'locked' && left !== null) {
        badgeCls = left <= 0 ? 'pill-rose' : 'pill-amber'
        badgeText = left <= 0 ? '今日可提现' : `剩 ${left} 天解冻`
      }
      return Object.assign({}, item, {
        badgeCls,
        badgeText,
        amountStr: Number(item.amount || 0).toLocaleString(),
        rewardStr: Number(item.expected_reward || 0).toFixed(2),
      })
    })

    const today = getTodayStr()
    const todaySnap = backups.find((b) => b.date === today)
    const todayBackupHint = todaySnap
      ? `今日已自动备份 (${todaySnap.createdAt.slice(11)})，滚动保留 14 天`
      : '每天首次打开自动生成本机快照，断网可恢复'

    this.setData({
      darkMode: !!st.darkMode,
      autoBackupEnabled: !!st.autoBackupEnabled,
      refreshAlertEnabled: !!st.refreshAlertEnabled,
      activeCapStr: Math.round(activeCap).toLocaleString(),
      lockedCapStr: Math.round(lockedCap).toLocaleString(),
      totalRewardStr: totalReward.toFixed(2),
      ledgerList,
      backups: backups.slice(0, 7),
      todayBackupHint,
    })
  },

  toggleAddForm() {
    this.setData({ showAddForm: !this.data.showAddForm })
  },

  onFormInput(e) {
    this.setData({ [e.currentTarget.dataset.field]: e.detail.value })
  },

  onCatChange(e) {
    this.setData({ fCatIdx: Number(e.detail.value) || 0 })
  },

  onDateChange(e) {
    this.setData({ fUnlockDate: e.detail.value })
  },

  submitLedger() {
    const platform = this.data.fPlatform.trim()
    const amount = Number(this.data.fAmount)
    if (!platform) {
      wx.showToast({ title: '请填写机构或活动名称', icon: 'none' })
      return
    }
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请填写正确本金金额', icon: 'none' })
      return
    }
    const entry = {
      id: `u-${Date.now()}`,
      platform,
      category: CATEGORIES[this.data.fCatIdx] || '银行立减金',
      amount,
      start_date: getTodayStr(),
      unlock_date: this.data.fUnlockDate,
      expected_reward: Number(this.data.fReward) || 0,
      status: this.data.fUnlockDate ? 'locked' : 'idle',
      note: this.data.fNote.trim(),
    }
    app.updateUserState((prev) =>
      Object.assign({}, prev, {
        ledger: [entry].concat(prev.ledger || []),
      })
    )
    this.setData({
      showAddForm: false,
      fPlatform: '',
      fAmount: '',
      fUnlockDate: '',
      fReward: '',
      fNote: '',
    })
    wx.vibrateShort({ type: 'light' })
    wx.showToast({ title: '已保存到本机台账', icon: 'success' })
    this.refreshView()
  },

  markDone(e) {
    const id = e.currentTarget.dataset.id
    app.updateUserState((prev) =>
      Object.assign({}, prev, {
        ledger: (prev.ledger || []).map((x) => (x.id === id ? Object.assign({}, x, { status: 'done' }) : x)),
      })
    )
    wx.vibrateShort({ type: 'medium' })
    wx.showToast({ title: '已标记解冻完成', icon: 'success' })
    this.refreshView()
  },

  delLedger(e) {
    const id = e.currentTarget.dataset.id
    app.updateUserState((prev) =>
      Object.assign({}, prev, {
        ledger: (prev.ledger || []).filter((x) => x.id !== id),
      })
    )
    this.refreshView()
  },

  onManualBackup() {
    app.runManualBackup()
    wx.vibrateShort({ type: 'medium' })
    wx.showToast({ title: '已写入本机保险箱', icon: 'success' })
    this.refreshView()
  },

  onCopyBackupText() {
    const payload = JSON.stringify({
      app: '拾金闯关',
      exported_at: new Date().toISOString(),
      state: app.globalData.userState,
    })
    wx.setClipboardData({
      data: payload,
      success() {
        wx.showToast({ title: '已复制，可发微信文件助手', icon: 'none', duration: 2200 })
      },
    })
  },

  onShareBackupFile() {
    const fs = wx.getFileSystemManager()
    const filePath = `${wx.env.USER_DATA_PATH}/拾金闯关_本机备份_${getTodayStr()}.json`
    const content = JSON.stringify(
      { app: '拾金闯关', exported_at: new Date().toISOString(), state: app.globalData.userState },
      null,
      2
    )
    try {
      fs.writeFileSync(filePath, content, 'utf8')
      if (wx.shareFileMessage) {
        wx.shareFileMessage({
          filePath,
          fileName: `拾金闯关_本机备份_${getTodayStr()}.json`,
          fail: () => {
            this.onCopyBackupText()
          },
        })
      } else {
        this.onCopyBackupText()
      }
    } catch (e) {
      this.onCopyBackupText()
    }
  },

  toggleImportBox() {
    this.setData({ showImportBox: !this.data.showImportBox, importText: '' })
  },

  onImportInput(e) {
    this.setData({ importText: e.detail.value })
  },

  confirmImportText() {
    try {
      const parsed = JSON.parse(this.data.importText.trim())
      const target = parsed && parsed.state ? parsed.state : parsed
      if (!target || !Array.isArray(target.ledger)) {
        wx.showToast({ title: '备份码格式不正确', icon: 'none' })
        return
      }
      app.updateUserState(target)
      app.runManualBackup()
      this.setData({ showImportBox: false, importText: '' })
      wx.showToast({ title: '本机数据已恢复', icon: 'success' })
      this.syncTabBar()
      this.refreshView()
    } catch (e) {
      wx.showToast({ title: '无法解析备份码', icon: 'none' })
    }
  },

  onTapRestore(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const snap = this.data.backups[idx]
    if (!snap) return
    wx.showModal({
      title: '恢复此日备份？',
      content: `将本机台账与闯关进度回滚到 ${snap.createdAt} 的本地快照。`,
      confirmText: '确认恢复',
      confirmColor: '#046c4e',
      success: (res) => {
        if (res.confirm) {
          app.restoreSnapshot(snap)
          wx.showToast({ title: '已恢复到所选快照', icon: 'success' })
          this.syncTabBar()
          this.refreshView()
        }
      },
    })
  },

  onToggleAutoBackup(e) {
    app.updateUserState((p) => Object.assign({}, p, { autoBackupEnabled: !!e.detail.value }))
    this.refreshView()
  },

  onToggleRefreshAlert(e) {
    app.updateUserState((p) => Object.assign({}, p, { refreshAlertEnabled: !!e.detail.value }))
    this.refreshView()
  },

  onToggleDarkMode(e) {
    app.updateUserState((p) => Object.assign({}, p, { darkMode: !!e.detail.value }))
    this.syncTabBar()
    this.refreshView()
  },
})

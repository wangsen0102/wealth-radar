const app = getApp()

const STATUS_VALUES = ['todo', 'enrolled', 'done']
const STATUS_LABELS = ['未巡检', '已报名', '已领奖']

Page({
  data: {
    statusBarHeight: 47,
    navBarHeight: 44,
    darkMode: false,
    subTab: 'opps',
    baseCapital: 10000,
    updatedAt: '',
    expandedOpp: '',
    expandedBank: '',
    checkedBanks: 0,
    statusLabels: STATUS_LABELS,
    oppList: [],
    digestList: [],
    bankList: [],
    repoSource: '',
    repoSignalTitle: '',
    repoSignalDesc: '',
    repoItems: [],
    fundItems: [],
    cbondItems: [],
  },

  onLoad() {
    this.setData({
      statusBarHeight: app.globalData.statusBarHeight,
      navBarHeight: app.globalData.navBarHeight,
    })
  },

  onShow() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 1,
        darkMode: !!(app.globalData.userState && app.globalData.userState.darkMode),
      })
    }
    this.refreshView()
  },

  onPullDownRefresh() {
    app.trySyncRemoteData(true).then(() => {
      this.refreshView()
      wx.stopPullDownRefresh()
    })
  },

  onManualSync() {
    app.trySyncRemoteData(true).then(() => this.refreshView())
  },

  refreshView() {
    const daily = app.globalData.dailyData
    const st = app.globalData.userState
    if (!daily || !st) return

    const base = this.data.baseCapital
    const oppList = (daily.opportunities || []).map((o) => {
      let scaled = (Math.min(base, o.max_amount || 50000) / 10000) * (o.profit_per_10k || 0)
      let capNote = base > (o.max_amount || 50000) ? `单人上限 ¥${o.max_amount}` : ''
      if (o.id === 'jd-xjk-01') {
        scaled = 20.13
        capNote = '该档限 2,000 元封顶'
      }
      return Object.assign({}, o, {
        scaledProfit: scaled.toFixed(1),
        capNote,
      })
    })

    const statuses = st.bankStatuses || {}
    let checkedBanks = 0
    const bankList = (daily.user_banks || []).map((b) => {
      const cur = statuses[b.id] || 'todo'
      if (cur !== 'todo') checkedBanks += 1
      return Object.assign({}, b, {
        status: cur,
        statusIdx: Math.max(0, STATUS_VALUES.indexOf(cur)),
      })
    })

    const repos = daily.reverse_repos || {}
    const repoItems = (repos.items || []).map((r) =>
      Object.assign({}, r, {
        rateStr: r.rate > 0 ? `${Number(r.rate).toFixed(3)}%` : '暂缺',
        netStr: Number(r.net_per_10k || 0).toFixed(2),
      })
    )

    const fundItems = (daily.funds || []).map((f) => {
      const rateStr =
        f.kind === 'money' && f.seven_day_rate != null
          ? `${Number(f.seven_day_rate).toFixed(2)}%`
          : f.return_1y != null
          ? `${Number(f.return_1y).toFixed(2)}%`
          : '暂缺'
      return Object.assign({}, f, {
        rateStr,
        yearStr: Math.round(Number(f.est_year_per_10k || 0)),
      })
    })

    this.setData({
      darkMode: !!st.darkMode,
      updatedAt: (daily.meta && daily.meta.updated_at) || '',
      expandedOpp: this.data.expandedOpp || (oppList[0] ? oppList[0].id : ''),
      checkedBanks,
      oppList,
      digestList: daily.cross_platform_digest || [],
      bankList,
      repoSource: repos.source || '公开行情',
      repoSignalTitle: repos.signal_title || '',
      repoSignalDesc: repos.signal_desc || '',
      repoItems,
      fundItems,
      cbondItems: (daily.convertible_bonds || []).slice(0, 6),
    })
  },

  switchSub(e) {
    this.setData({ subTab: e.currentTarget.dataset.tab })
  },

  onBaseSlider(e) {
    this.setData({ baseCapital: Number(e.detail.value) || 10000 }, () => this.refreshView())
  },

  setQuickBase(e) {
    this.setData({ baseCapital: Number(e.currentTarget.dataset.val) || 10000 }, () => this.refreshView())
  },

  toggleOpp(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ expandedOpp: this.data.expandedOpp === id ? '' : id })
  },

  toggleBank(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ expandedBank: this.data.expandedBank === id ? '' : id })
  },

  copyKeyword(e) {
    const kw = e.currentTarget.dataset.kw
    const appName = e.currentTarget.dataset.app
    wx.setClipboardData({
      data: kw,
      success() {
        wx.showToast({
          title: `已复制，去${appName}搜索`,
          icon: 'none',
          duration: 2000,
        })
      },
    })
  },

  onBankStatusChange(e) {
    const id = e.currentTarget.dataset.id
    const idx = Number(e.detail.value) || 0
    const nextStatus = STATUS_VALUES[idx] || 'todo'
    app.updateUserState((prev) => {
      const nextMap = Object.assign({}, prev.bankStatuses || {})
      nextMap[id] = nextStatus
      return Object.assign({}, prev, { bankStatuses: nextMap })
    })
    if (nextStatus === 'done') {
      wx.vibrateShort({ type: 'medium' })
      wx.showToast({ title: '已领奖！记得转利润池', icon: 'success' })
    }
    this.refreshView()
  },
})

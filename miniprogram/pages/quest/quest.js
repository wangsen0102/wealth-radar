const {
  WEALTH_QUESTS,
  daysUntilDate,
  getNextRefreshInfo,
} = require('../../utils/storage')

const app = getApp()

Page({
  data: {
    statusBarHeight: 47,
    navBarHeight: 44,
    darkMode: false,
    baseUnit: 10000,
    streakDays: 1,
    xp: 120,
    totalEarned: '20.13',
    edition: '早报 08:00 班次',
    nextSlot: '20:00',
    countdownText: '0小时00分',
    monthlyExtra: '49.81',
    jdyRate: '1.31',
    r001Rate: '0.94',
    progressPct: 17,
    mascotLine: '',
    questList: [],
    activeQuest: null,
    slideX: 0,
    lastSlideX: 0,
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

  onPullDownRefresh() {
    app.trySyncRemoteData(true).then(() => {
      this.refreshView()
      wx.stopPullDownRefresh()
    })
  },

  syncTabBar() {
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({
        selected: 0,
        darkMode: !!(app.globalData.userState && app.globalData.userState.darkMode),
      })
    }
  },

  refreshView() {
    const daily = app.globalData.dailyData
    const st = app.globalData.userState
    if (!daily || !st) return

    const refresh = getNextRefreshInfo()
    const jdy = (daily.funds || []).find((f) => f.code === '003711')
    const yeb = (daily.funds || []).find((f) => f.code === '000198')
    const r001 = ((daily.reverse_repos && daily.reverse_repos.items) || []).find((r) => r.code === '131810')

    const base = this.data.baseUnit
    const broker30 = base * 0.068 * (30 / 365)
    const yeb30 = base * (((yeb && yeb.seven_day_rate) || 0.74) / 100) * (30 / 365)
    const monthlyExtra = Math.max(0, broker30 - yeb30).toFixed(2)

    const totalEarned = (st.ledger || [])
      .reduce((sum, x) => sum + (Number(x.expected_reward) || 0), 0)
      .toFixed(2)

    const completed = st.completedQuests || []
    const currentNode =
      WEALTH_QUESTS.find((q) => !completed.includes(q.id)) ||
      WEALTH_QUESTS[WEALTH_QUESTS.length - 1]

    const questList = WEALTH_QUESTS.map((q) => {
      const isDone = completed.includes(q.id)
      const isCurrent = q.id === currentNode.id
      const est = base === 10000 ? q.estProfit10k : q.estProfit30k
      return Object.assign({}, q, {
        isDone,
        isCurrent,
        estLabel: `按${base === 10000 ? '1万' : '3万'}约赚 ¥${Math.round(est)}`,
      })
    })

    const progressPct = Math.round((completed.length / WEALTH_QUESTS.length) * 100)

    const lockedList = (st.ledger || [])
      .filter((x) => x.status === 'locked' && x.unlock_date)
      .map((x) => Object.assign({}, x, { left: daysUntilDate(x.unlock_date) }))
      .sort((a, b) => (a.left == null ? 99 : a.left) - (b.left == null ? 99 : b.left))
    const nearest = lockedList[0]

    let mascotLine = `已完成 ${completed.length}/${WEALTH_QUESTS.length} 关，跟着绿色主线一步步点，绝不让你研究半天。`
    if (nearest && nearest.left !== null && nearest.left <= 2 && nearest.left >= 0) {
      mascotLine =
        nearest.left === 0
          ? `京东小金库 ¥${nearest.amount} 今天解冻啦！提回卡后直接冲第 2 关券商新客。`
          : `棒极了！京东小金库还剩 ${nearest.left} 天解冻，手头 2.8 万现在就能开第 1 家券商赚约 ¥150。`
    } else if (completed.length >= WEALTH_QUESTS.length) {
      mascotLine = '全部新手关卡已通关！继续每月 1 号 8 行轮动，把利润源源不断喂给雪球池。'
    }

    this.setData({
      darkMode: !!st.darkMode,
      streakDays: st.streakDays || 1,
      xp: st.xp || 0,
      totalEarned,
      edition: (daily.meta && daily.meta.edition ? daily.meta.edition.replace(' · ', ' ') : refresh.currentEdition),
      nextSlot: refresh.nextSlotLabel,
      countdownText: refresh.countdownText,
      monthlyExtra,
      jdyRate: jdy && jdy.seven_day_rate ? jdy.seven_day_rate.toFixed(2) : '1.31',
      r001Rate: r001 && r001.rate ? r001.rate.toFixed(2) : '0.94',
      progressPct,
      mascotLine,
      questList,
    })

    if (this.data.activeQuest) {
      this.syncActiveQuest(this.data.activeQuest.id)
    }
  },

  onSwitchBase(e) {
    const unit = Number(e.currentTarget.dataset.unit) || 10000
    this.setData({ baseUnit: unit }, () => this.refreshView())
  },

  openQuest(e) {
    const id = e.currentTarget.dataset.id
    this.setData({ slideX: 0, lastSlideX: 0 })
    this.syncActiveQuest(id)
  },

  syncActiveQuest(id) {
    const q = WEALTH_QUESTS.find((x) => x.id === id)
    if (!q) return
    const st = app.globalData.userState
    const isDone = (st.completedQuests || []).includes(q.id)
    const checkedArr = (st.completedQuestSteps && st.completedQuestSteps[q.id]) || []
    const stepsWithCheck = q.steps.map((text, idx) => ({
      text,
      checked: checkedArr.includes(idx),
    }))
    this.setData({
      activeQuest: Object.assign({}, q, { isDone, stepsWithCheck }),
    })
  },

  closeQuest() {
    this.setData({ activeQuest: null, slideX: 0, lastSlideX: 0 })
  },

  noop() {},

  toggleStep(e) {
    const idx = Number(e.currentTarget.dataset.idx)
    const q = this.data.activeQuest
    if (!q) return
    app.updateUserState((prev) => {
      const map = Object.assign({}, prev.completedQuestSteps || {})
      const curr = (map[q.id] || []).slice()
      const pos = curr.indexOf(idx)
      if (pos >= 0) curr.splice(pos, 1)
      else curr.push(idx)
      map[q.id] = curr
      return Object.assign({}, prev, { completedQuestSteps: map })
    })
    wx.vibrateShort({ type: 'light' })
    this.syncActiveQuest(q.id)
  },

  onSlideChange(e) {
    this.setData({ lastSlideX: e.detail.x })
  },

  onSlideEnd() {
    // 滑动超过 180px 视为确认通关（适配 iPhone 15 393px 宽度）
    if (this.data.lastSlideX >= 175 && this.data.activeQuest) {
      this.completeActiveQuest()
    } else {
      // 未滑到底弹回起点
      this.setData({ slideX: 1 }, () => {
        this.setData({ slideX: 0, lastSlideX: 0 })
      })
    }
  },

  completeActiveQuest() {
    const q = this.data.activeQuest
    if (!q) return
    app.updateUserState((prev) => {
      if ((prev.completedQuests || []).includes(q.id)) return prev
      const nextLedger = q.linkedLedger
        ? [Object.assign({}, q.linkedLedger, { id: `q-${Date.now()}` })].concat(prev.ledger || [])
        : prev.ledger || []
      const stepMap = Object.assign({}, prev.completedQuestSteps || {})
      stepMap[q.id] = q.steps.map((_, i) => i)
      return Object.assign({}, prev, {
        xp: (prev.xp || 0) + q.xp,
        completedQuests: (prev.completedQuests || []).concat([q.id]),
        completedQuestSteps: stepMap,
        ledger: nextLedger,
      })
    })
    wx.vibrateShort({ type: 'medium' })
    wx.showToast({
      title: `通关成功 +${q.xp} XP`,
      icon: 'success',
      duration: 1800,
    })
    this.refreshView()
    setTimeout(() => this.closeQuest(), 700)
  },

  goIntel() {
    wx.switchTab({ url: '/pages/intel/intel' })
  },

  goCompound() {
    wx.switchTab({ url: '/pages/compound/compound' })
  },
})

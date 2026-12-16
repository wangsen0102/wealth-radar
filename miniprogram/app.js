// 拾金闯关 · 微信小程序入口
const {
  loadLocalState,
  saveLocalState,
  ensureDailyAutoBackup,
  loadBackups,
} = require('./utils/storage')
const bundledData = require('./data/dailyData')

// 可选：部署腾讯云 EdgeOne Pages 后，把线上 daily.json 网址填到这里，并在微信后台配置 request 合法域名
// 不填也能 100% 离线/本地流畅运行！
const REMOTE_DAILY_JSON_URL = ''

App({
  globalData: {
    statusBarHeight: 47, // iPhone 15 默认安全状态栏高度
    navBarHeight: 44,
    capsuleTop: 54,
    capsuleHeight: 32,
    dailyData: bundledData,
    userState: null,
    backups: [],
    remoteUrl: REMOTE_DAILY_JSON_URL,
  },

  onLaunch() {
    this.initLayoutMetrics()
    this.initLocalData()
    this.trySyncRemoteData(false)
  },

  initLayoutMetrics() {
    try {
      const win = wx.getWindowInfo ? wx.getWindowInfo() : wx.getSystemInfoSync()
      const menu = wx.getMenuButtonBoundingClientRect ? wx.getMenuButtonBoundingClientRect() : null
      this.globalData.statusBarHeight = win.statusBarHeight || 47
      if (menu && menu.top) {
        this.globalData.capsuleTop = menu.top
        this.globalData.capsuleHeight = menu.height
        this.globalData.navBarHeight = (menu.top - this.globalData.statusBarHeight) * 2 + menu.height
      }
    } catch (e) {
      // 保持 iPhone 15 默认值
    }
  },

  initLocalData() {
    const seed = (this.globalData.dailyData && this.globalData.dailyData.default_ledger_seed) || []
    const state = loadLocalState(seed)
    this.globalData.userState = state

    // 每日自动本地备份一次（数据绝对不出手机）
    const { snapshots, createdNow } = ensureDailyAutoBackup(state, false)
    this.globalData.backups = snapshots
    if (createdNow) {
      setTimeout(() => {
        wx.showToast({
          title: '今日已自动本机备份',
          icon: 'none',
          duration: 2000,
        })
      }, 600)
    }
  },

  updateUserState(updater) {
    const prev = this.globalData.userState
    const next = typeof updater === 'function' ? updater(prev) : updater
    this.globalData.userState = next
    saveLocalState(next)
    return next
  },

  runManualBackup() {
    const { snapshots } = ensureDailyAutoBackup(this.globalData.userState, true)
    this.globalData.backups = snapshots
    return snapshots
  },

  restoreSnapshot(snap) {
    saveLocalState(snap.payload)
    this.globalData.userState = snap.payload
    this.globalData.backups = loadBackups()
    return this.globalData.userState
  },

  /**
   * 尝试拉取线上 08:00 / 20:00 定时更新的 daily.json（若未配置远程地址则直接使用内置最新数据）
   */
  trySyncRemoteData(showFeedback) {
    return new Promise((resolve) => {
      const url = this.globalData.remoteUrl
      if (!url) {
        if (showFeedback) {
          wx.showToast({ title: '已为当前最新内置数据', icon: 'none' })
        }
        resolve(this.globalData.dailyData)
        return
      }
      wx.request({
        url: `${url}?t=${Date.now()}`,
        method: 'GET',
        timeout: 8000,
        success: (res) => {
          if (res.statusCode === 200 && res.data && res.data.meta) {
            this.globalData.dailyData = res.data
            wx.setStorageSync('shijin_cached_daily_v1', res.data)
            if (showFeedback) {
              wx.showToast({ title: '已同步最新班次情报', icon: 'success' })
            }
          }
          resolve(this.globalData.dailyData)
        },
        fail: () => {
          const cached = wx.getStorageSync('shijin_cached_daily_v1')
          if (cached && cached.meta) {
            this.globalData.dailyData = cached
          }
          if (showFeedback) {
            wx.showToast({ title: '网络离线，展示本机缓存', icon: 'none' })
          }
          resolve(this.globalData.dailyData)
        },
      })
    })
  },
})

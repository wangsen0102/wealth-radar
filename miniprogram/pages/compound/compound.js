const app = getApp()

Page({
  data: {
    statusBarHeight: 47,
    navBarHeight: 44,
    darkMode: false,
    subTab: 'sandbox',
    coreAnswer: '',
    tiers: [],
    tutorials: [],

    principal: 30000,
    monthlyWool: 150,
    monthlySave: 0,
    years: 5,
    endTotalStr: '43,720',
    extraGainStr: '12,500',
    profitPoolStr: '13,720',
    chartBars: [],

    calcAmt: '2000',
    calcDays: '3',
    calcReward: '20.13',
    calcBase: '1.31',
    promoAnnual: '123.77',
    promoVerdict: '极高性价比',
    promoTone: 'emerald',
    promoTip: '',
    promoTotal: '20.35',
    promoPer10k: '101.73',
    promoVsYeb: '20.22',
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
        selected: 2,
        darkMode: !!(app.globalData.userState && app.globalData.userState.darkMode),
      })
    }
    const daily = app.globalData.dailyData
    const st = app.globalData.userState
    const comp = (daily && daily.compounding) || {}
    const tiers = (comp.tiers || []).map((t) =>
      Object.assign({}, t, {
        tier: String(t.tier || '').replace(' · ', ' '),
        allocLabel: t.allocation_30k > 0 ? `配 ¥${t.allocation_30k}` : '只投纯利润',
      })
    )
    this.setData(
      {
        darkMode: !!(st && st.darkMode),
        coreAnswer: comp.core_answer || '',
        tiers,
        tutorials: (daily && daily.bilibili_tutorials) || [],
      },
      () => {
        this.recalcSnowball()
        this.recalcPromo()
      }
    )
  },

  switchSub(e) {
    this.setData({ subTab: e.currentTarget.dataset.tab })
  },

  onPrincipal(e) {
    this.setData({ principal: Number(e.detail.value) }, () => this.recalcSnowball())
  },
  onWool(e) {
    this.setData({ monthlyWool: Number(e.detail.value) }, () => this.recalcSnowball())
  },
  onSave(e) {
    this.setData({ monthlySave: Number(e.detail.value) }, () => this.recalcSnowball())
  },
  onYears(e) {
    this.setData({ years: Number(e.detail.value) }, () => this.recalcSnowball())
  },

  recalcSnowball() {
    const { principal, monthlyWool, monthlySave, years } = this.data
    const baseRate = 0.018
    const profitRate = 0.065
    const yebRate = 0.008

    let safeP = principal
    let profitPool = 0
    let baseline = principal
    const rawPts = []

    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) {
        const baseInt = safeP * (baseRate / 12)
        profitPool = profitPool * (1 + profitRate / 12) + baseInt + monthlyWool
        safeP += monthlySave
        baseline = baseline * (1 + yebRate / 12) + monthlySave
      }
      rawPts.push({
        year: y,
        snow: safeP + profitPool,
        base: baseline,
        pool: profitPool,
      })
    }

    const last = rawPts[rawPts.length - 1]
    const maxVal = Math.max(last.snow, 1000)

    // 最多抽样展示 6 根清晰柱子
    const sampleStep = Math.max(1, Math.ceil(rawPts.length / 6))
    const picked = rawPts.filter((_, idx) => idx % sampleStep === 0 || idx === rawPts.length - 1).slice(-6)
    const chartBars = picked.map((p) => ({
      year: p.year,
      shortTotal: p.snow >= 10000 ? `${(p.snow / 10000).toFixed(1)}万` : `${Math.round(p.snow)}`,
      snowPct: Math.max(18, Math.round((p.snow / maxVal) * 100)),
      basePct: Math.max(14, Math.round((p.base / maxVal) * 100)),
    }))

    this.setData({
      endTotalStr: Math.round(last.snow).toLocaleString(),
      extraGainStr: Math.round(Math.max(0, last.snow - last.base)).toLocaleString(),
      profitPoolStr: Math.round(last.pool).toLocaleString(),
      chartBars,
    })
  },

  onCalcInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ [field]: e.detail.value }, () => this.recalcPromo())
  },

  applyPreset(e) {
    const p = e.currentTarget.dataset.preset
    if (p === 'jd') {
      this.setData({ calcAmt: '2000', calcDays: '3', calcReward: '20.13', calcBase: '1.31' }, () => this.recalcPromo())
    } else if (p === 'bank') {
      this.setData({ calcAmt: '30000', calcDays: '30', calcReward: '60', calcBase: '1.5' }, () => this.recalcPromo())
    } else if (p === 'broker') {
      this.setData({ calcAmt: '30000', calcDays: '28', calcReward: '156.49', calcBase: '0' }, () => this.recalcPromo())
    }
  },

  recalcPromo() {
    const amt = Math.max(1, Number(this.data.calcAmt) || 0)
    const d = Math.max(1, Number(this.data.calcDays) || 1)
    const r = Math.max(0, Number(this.data.calcReward) || 0)
    const b = Math.max(0, Number(this.data.calcBase) || 0) / 100
    const total = r + amt * b * (d / 365)
    const annual = (total / amt) * (365 / d) * 100
    const per10k = (total / amt) * 10000
    const vsYeb = total - amt * 0.008 * (d / 365)

    let verdict = '值得参与'
    let tone = 'emerald'
    let tip = '明显跑赢余额宝和定存，只要确认在官方 App 操作即可上车。'
    if (annual >= 8) {
      verdict = '极高性价比'
      tip = '属于大平台真金白银补贴，远超常规理财。确认 R1/R2 底层后放心锁定。'
    } else if (annual < 1.5) {
      verdict = '建议跳过'
      tone = 'amber'
      tip = '折合年化不如货基或银行月度立减金，不必专门挪钱折腾。'
    }

    this.setData({
      promoAnnual: annual.toFixed(2),
      promoVerdict: verdict,
      promoTone: tone,
      promoTip: tip,
      promoTotal: total.toFixed(2),
      promoPer10k: per10k.toFixed(2),
      promoVsYeb: vsYeb.toFixed(2),
    })
  },

  copyVideoLink(e) {
    const url = e.currentTarget.dataset.url
    wx.setClipboardData({
      data: url,
      success() {
        wx.showToast({
          title: '链接已复制，打开浏览器或B站观看',
          icon: 'none',
          duration: 2200,
        })
      },
    })
  },
})

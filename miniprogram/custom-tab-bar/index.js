Component({
  data: {
    selected: 0,
    darkMode: false,
    list: [
      { pagePath: '/pages/quest/quest', text: '闯关', glyph: '★' },
      { pagePath: '/pages/intel/intel', text: '情报', glyph: '◈' },
      { pagePath: '/pages/compound/compound', text: '复投', glyph: '▲' },
      { pagePath: '/pages/vault/vault', text: '金库', glyph: '◆' },
    ],
  },
  methods: {
    switchTab(e) {
      const { path, index } = e.currentTarget.dataset
      if (index === this.data.selected) return
      wx.switchTab({ url: path })
    },
  },
})

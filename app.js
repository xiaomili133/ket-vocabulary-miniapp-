App({
  globalData: {
    userInfo: null
  },

  onLaunch() {
    console.log('小程序启动')
    this.initStorage()
    this.initCloud()
  },

  // 初始化本地存储
  initStorage() {
    const userProgress = wx.getStorageSync('userProgress')
    if (!userProgress) {
      wx.setStorageSync('userProgress', {})
    }

    const todayMust = wx.getStorageSync('todayMust')
    if (!todayMust) {
      wx.setStorageSync('todayMust', [])
    }
  },

  // 初始化云开发
  initCloud() {
    wx.cloud.init({
      env: 'cloudbase-d7g8hrr4ydd6e5ae5',
      traceUser: true
    })
    console.log('云开发初始化成功')
  }
})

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

    // 执行复习数据迁移（修复存量数据）
    this.migrateReviewData()
  },

  // 迁移脚本：修复缺少 reviewCount 的学习进度
  migrateReviewData() {
    try {
      const userProgress = wx.getStorageSync('userProgress') || {}
      const today = new Date().toISOString().split('T')[0]
      let migratedCount = 0

      for (const word in userProgress) {
        const progress = userProgress[word]

        // 只处理已学习但缺少 reviewCount 的单词
        if (progress.status === 'learning' && typeof progress.reviewCount === 'undefined') {
          progress.reviewCount = 0
          progress.nextReviewAt = today

          if (!progress.firstLearnedAt) {
            progress.firstLearnedAt = new Date().toISOString()
          }

          migratedCount++
        }
      }

      if (migratedCount > 0) {
        wx.setStorageSync('userProgress', userProgress)
        console.log(`[Migrate] 完成，修复 ${migratedCount} 个单词`)
      }
    } catch (err) {
      console.error('[Migrate] 迁移失败:', err)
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

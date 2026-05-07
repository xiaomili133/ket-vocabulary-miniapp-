// 迁移脚本：修复存量学习进度数据
// 给 status='learning' 但缺少 reviewCount 的单词补上字段

const STORAGE_KEYS = {
  USER_PROGRESS: 'userProgress'
}

function migrateReviewData() {
  try {
    const userProgress = wx.getStorageSync(STORAGE_KEYS.USER_PROGRESS) || {}
    const today = new Date().toISOString().split('T')[0]
    let migratedCount = 0

    for (const word in userProgress) {
      const progress = userProgress[word]

      // 只处理已学习但缺少 reviewCount 的单词
      if (progress.status === 'learning' && typeof progress.reviewCount === 'undefined') {
        // 补上 reviewCount: 0
        progress.reviewCount = 0

        // 设置下次复习时间为今天（让这些单词进入今天的复习队列）
        // 如果是昨天学的，今天正好是第1天复习
        progress.nextReviewAt = today

        // 如果没有首次学习时间，补上
        if (!progress.firstLearnedAt) {
          progress.firstLearnedAt = new Date().toISOString()
        }

        migratedCount++
        console.log(`[Migrate] 修复单词: ${word}, reviewCount: 0, nextReviewAt: ${today}`)
      }
    }

    // 保存回本地存储
    wx.setStorageSync(STORAGE_KEYS.USER_PROGRESS, userProgress)

    console.log(`[Migrate] 完成，共修复 ${migratedCount} 个单词`)
    return {
      success: true,
      migratedCount,
      message: `成功修复 ${migratedCount} 个单词的学习进度`
    }
  } catch (err) {
    console.error('[Migrate] 迁移失败:', err)
    return {
      success: false,
      error: err.message
    }
  }
}

module.exports = {
  migrateReviewData
}

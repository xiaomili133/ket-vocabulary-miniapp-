const { getImageStats, wordImageMap } = require('../../utils/wordImageLoader.js')

Page({
  data: {
    stats: {
      total: 0,
      hasImage: 0,
      missing: 0
    },
    missingWords: []
  },

  onLoad() {
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  // 加载图片统计
  loadStats() {
    const stats = getImageStats()

    // 找出缺少图片的单词
    const allWords = require('../../data/words.js')
    const missingWords = allWords
      .filter(w => !wordImageMap[w.word.toLowerCase()])
      .map(w => w.word)

    this.setData({
      stats,
      missingWords
    })
  },

  // 复制缺失单词列表
  copyMissingWords() {
    const words = this.data.missingWords.join(', ')
    wx.setClipboardData({
      data: words,
      success: () => {
        wx.showToast({ title: '已复制', icon: 'success' })
      }
    })
  },

  // 显示帮助
  showHelp() {
    wx.showModal({
      title: '图片管理说明',
      content: '单词图片应在开发阶段通过脚本批量生成。运行 scripts/generate-images.js 即可为所有单词下载配图。',
      showCancel: false
    })
  }
})

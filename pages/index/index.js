const storage = require('./storage.js')

// 初始化本地存储
function initStorage() {
  const vocabulary = wx.getStorageSync('vocabulary')
  if (!vocabulary || vocabulary.length === 0) {
    try {
      const defaultWords = require('../../data/words.js')
      wx.setStorageSync('vocabulary', defaultWords)
    } catch (err) {
      console.error('加载默认词库失败:', err)
      wx.setStorageSync('vocabulary', [])
    }
  }
  if (!wx.getStorageSync('userProgress')) {
    wx.setStorageSync('userProgress', {})
  }
  if (!wx.getStorageSync('todayMust')) {
    wx.setStorageSync('todayMust', [])
  }
}

Page({
  data: {
    stats: {
      totalWords: 0,
      learnedWords: 0,
      reviewCount: 0,
      todayMustCount: 0
    },
    todayMust: [],
    isUploading: false,
    uploadBtnText: '上传图片到云存储',
    uploadStatus: '',
    uploadProgress: 0,
    uploadTotal: 0,
    uploadCurrent: 0
  },

  onLoad() {
    initStorage()
    this.loadStats()
  },

  onShow() {
    this.loadStats()
  },

  // 加载统计数据 - 首页使用轻量方式，避免加载大数据文件
  loadStats() {
    const userProgress = storage.getUserProgress()
    // 不传autoFill，避免触发getVocabulary加载
    const todayMust = storage.getTodayMust(false)
    const totalWords = 1273 // 固定值，避免加载words.js

    let learnedCount = 0
    Object.values(userProgress).forEach(progress => {
      if (progress.status === 'learning' || progress.status === 'mastered') {
        learnedCount++
      }
    })

    // 计算需要复习的单词数量（从本地存储计算，不加载词库）
    const today = new Date().toISOString().split('T')[0]
    let reviewCount = 0
    Object.values(userProgress).forEach(progress => {
      if (progress.status === 'learning' && progress.nextReviewAt && progress.nextReviewAt <= today) {
        reviewCount++
      }
    })

    this.setData({
      stats: {
        totalWords: totalWords,
        learnedWords: learnedCount,
        reviewCount: reviewCount,
        todayMustCount: todayMust.length,
        newWordsCount: todayMust.length
      },
      todayMust: todayMust
    })
  },

  // 开始学习
  goToLearn() {
    wx.navigateTo({
      url: '/package-learn/pages/learn/learn'
    })
  },

  // 开始复习
  goToReview() {
    const reviewWords = storage.getTodayReviewWords()
    if (reviewWords.length === 0) {
      wx.showToast({
        title: '今天没有要复习的单词',
        icon: 'none'
      })
      return
    }
    wx.navigateTo({
      url: '/package-review/pages/review/review'
    })
  },

  // 单词管理
  goToManage() {
    wx.navigateTo({
      url: '/package-manage/pages/manage/manage'
    })
  },

  // 测试今日必背单词
  testTodayMust() {
    const todayMust = storage.getTodayMust(true)
    if (todayMust.length === 0) {
      wx.showToast({
        title: '请先设置今日必背单词',
        icon: 'none'
      })
      return
    }
    wx.navigateTo({
      url: '/package-test/pages/test/test?mode=todayMust'
    })
  },

  // ========== 临时：上传图片到云存储 ==========
  uploadImagesToCloud() {
    if (this.data.isUploading) return

    console.log('开始上传...')
    this.setData({
      isUploading: true,
      uploadBtnText: '上传中(0%)...',
      uploadStatus: '正在加载图片列表...'
    })

    // 使用定时器避免阻塞UI
    setTimeout(() => {
      this.doUpload()
    }, 100)
  },

  async doUpload() {
    try {
      // 加载数据
      const wordImages = require('../../data/wordImages.js')
      const words = Object.keys(wordImages)
      const total = words.length

      console.log('单词数量:', total)

      let successCount = 0
      let failCount = 0
      const mapping = {}

      for (let i = 0; i < words.length; i++) {
        const word = words[i]
        const imagePath = wordImages[word]
        const imageName = imagePath.split('/').pop()

        // 更新进度
        if (i % 5 === 0) {
          const progress = Math.round((i / total) * 100)
          this.setData({
            uploadBtnText: `上传中(${progress}%)...`,
            uploadStatus: `${i}/${total}`,
            uploadProgress: progress,
            uploadCurrent: i,
            uploadTotal: total
          })
        }

        try {
          const res = await wx.cloud.uploadFile({
            cloudPath: `words/${imageName}`,
            filePath: `/images/words/${imageName}`
          })
          mapping[word.toLowerCase()] = res.fileID
          successCount++
        } catch (e) {
          console.log('上传失败:', word, e)
          failCount++
        }

        // 每10张暂停一下
        if (i % 10 === 0 && i > 0) {
          await new Promise(r => setTimeout(r, 500))
        }
      }

      // 保存结果
      wx.setStorageSync('wordImageCloudMapping', mapping)

      this.setData({
        isUploading: false,
        uploadBtnText: '上传完成',
        uploadStatus: `成功:${successCount} 失败:${failCount}`,
        uploadProgress: 100
      })

      wx.showModal({
        title: '上传完成',
        content: `成功: ${successCount}张\n失败: ${failCount}张`,
        showCancel: false
      })

    } catch (err) {
      console.error('上传出错:', err)
      this.setData({
        isUploading: false,
        uploadBtnText: '上传失败',
        uploadStatus: '错误:' + err.message
      })
    }
  }
})

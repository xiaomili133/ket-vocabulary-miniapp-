// 本地存储管理工具

const STORAGE_KEYS = {
  VOCABULARY: 'vocabulary',
  USER_PROGRESS: 'userProgress',
  TODAY_MUST: 'todayMust',
  WRONG_WORDS: 'wrongWords'
}

// 懒加载单词库（避免首页加载大数据文件）
let allWordsCache = null
function getAllWords() {
  if (!allWordsCache) {
    allWordsCache = require('../data/words.js')
  }
  return allWordsCache
}

module.exports = {
  // 获取单词库 - 返回默认词库 + 用户自定义单词
  getVocabulary() {
    const defaultWords = getAllWords()
    const localVocab = wx.getStorageSync(STORAGE_KEYS.VOCABULARY) || []

    // 合并默认词库和用户自定义单词（用户添加的单词可能不在默认词库中）
    if (localVocab.length === 0) {
      return defaultWords
    }

    // 找出用户添加的自定义单词（不在默认词库中的）
    const defaultWordSet = new Set(defaultWords.map(w => w.word.toLowerCase()))
    const customWords = localVocab.filter(w => !defaultWordSet.has(w.word.toLowerCase()))

    // 合并默认词库和自定义单词
    return [...defaultWords, ...customWords]
  },

  // 保存单词库
  saveVocabulary(vocabulary) {
    wx.setStorageSync(STORAGE_KEYS.VOCABULARY, vocabulary)
  },

  // 获取用户学习进度
  getUserProgress() {
    return wx.getStorageSync(STORAGE_KEYS.USER_PROGRESS) || {}
  },

  // 保存单个单词进度
  saveWordProgress(word, progress) {
    const allProgress = this.getUserProgress()
    allProgress[word] = {
      ...allProgress[word],
      ...progress,
      updatedAt: new Date().toISOString()
    }
    wx.setStorageSync(STORAGE_KEYS.USER_PROGRESS, allProgress)
  },

  // 获取单个单词进度
  getWordProgress(word) {
    const allProgress = this.getUserProgress()
    return allProgress[word] || {
      word: word,
      status: 'unlearned',
      reviewCount: 0,
      errorCount: 0,
      isTodayMust: false
    }
  },

  // 获取今日必背单词
  // autoFill: 如果为true且今日必背为空，则随机从词库选10个
  getTodayMust(autoFill = false) {
    const today = new Date().toISOString().split('T')[0]
    const todayMust = wx.getStorageSync(STORAGE_KEYS.TODAY_MUST) || []
    const todayMustDate = wx.getStorageSync('todayMustDate') || ''

    // 检查是否是今天的列表，如果不是则清空
    if (todayMustDate !== today) {
      // 日期变化，需要重新生成
      if (autoFill) {
        const vocabulary = this.getVocabulary()
        if (vocabulary.length > 0) {
          // 随机选10个新单词（优先选择未学习过的）
          const userProgress = this.getUserProgress()
          let candidates = vocabulary.filter(word => {
            const progress = userProgress[word.word]
            return !progress || progress.status === 'unlearned'
          })

          // 如果没有足够的未学单词，从全部单词中随机选
          if (candidates.length < 10) {
            candidates = vocabulary
          }

          const shuffled = [...candidates].sort(() => Math.random() - 0.5)
          const selected = shuffled.slice(0, Math.min(10, shuffled.length))
          this.setTodayMust(selected)
          wx.setStorageSync('todayMustDate', today)
          return selected
        }
      } else {
        // 不自动填充，返回空数组
        return []
      }
    }

    // 是今天的列表，直接返回
    if (todayMust.length > 0 || !autoFill) {
      return todayMust
    }

    // today's list is empty and autoFill is true
    const vocabulary = this.getVocabulary()
    if (vocabulary.length > 0) {
      const shuffled = [...vocabulary].sort(() => Math.random() - 0.5)
      const selected = shuffled.slice(0, Math.min(10, shuffled.length))
      this.setTodayMust(selected)
      wx.setStorageSync('todayMustDate', today)
      return selected
    }

    return todayMust
  },

  // 设置今日必背单词
  setTodayMust(words) {
    wx.setStorageSync(STORAGE_KEYS.TODAY_MUST, words)
  },

  // 获取错题本
  getWrongWords() {
    return wx.getStorageSync(STORAGE_KEYS.WRONG_WORDS) || []
  },

  // 添加错题
  addWrongWord(word) {
    const wrongWords = this.getWrongWords()
    if (!wrongWords.includes(word)) {
      wrongWords.push(word)
      wx.setStorageSync(STORAGE_KEYS.WRONG_WORDS, wrongWords)
    }
  },

  // 移除错题
  removeWrongWord(word) {
    const wrongWords = this.getWrongWords()
    const index = wrongWords.indexOf(word)
    if (index > -1) {
      wrongWords.splice(index, 1)
      wx.setStorageSync(STORAGE_KEYS.WRONG_WORDS, wrongWords)
    }
  },

  // 根据艾宾浩斯曲线计算下次复习时间
  calculateNextReview(reviewCount) {
    const intervals = [1, 2, 4, 7, 15] // 第1天、第2天、第4天、第7天、第15天
    const interval = intervals[Math.min(reviewCount, intervals.length - 1)]
    const nextDate = new Date()
    nextDate.setDate(nextDate.getDate() + interval)
    return nextDate.toISOString().split('T')[0]
  },

  // 获取今日需要复习的单词
  getTodayReviewWords() {
    const vocabulary = this.getVocabulary()
    const userProgress = this.getUserProgress()
    const today = new Date().toISOString().split('T')[0]

    return vocabulary.filter(word => {
      const progress = userProgress[word.word]
      if (!progress) return false
      if (progress.status !== 'learning') return false
      if (!progress.nextReviewAt) return false
      return progress.nextReviewAt <= today
    })
  },

  // 获取待学习的新单词
  getNewWords(limit = 10) {
    const vocabulary = this.getVocabulary()
    const userProgress = this.getUserProgress()

    return vocabulary.filter(word => {
      const progress = userProgress[word.word]
      return !progress || progress.status === 'unlearned'
    }).slice(0, limit)
  }
}

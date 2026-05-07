const storage = require('../../utils/storage.js')

Page({
  data: {
    allWords: [],
    filteredWords: [],
    searchKeyword: '',
    stats: {
      total: 0,
      learning: 0,
      mastered: 0
    }
  },

  onLoad() {
    this.loadProgressWords()
  },

  onShow() {
    this.loadProgressWords()
  },

  // 加载已学习的单词
  loadProgressWords() {
    const vocabulary = storage.getVocabulary()
    const userProgress = storage.getUserProgress()

    // 筛选出已完成学习的单词（status='learning' 且 reviewCount >= 0）
    const learnedWords = []

    for (const word of vocabulary) {
      const progress = userProgress[word.word]
      if (progress && progress.status === 'learning') {
        const reviewCount = progress.reviewCount || 0
        const reviewStage = Math.min(reviewCount, 4)

        learnedWords.push({
          word: word.word,
          meaning: word.meaning,
          reviewStage: reviewStage,
          stageText: this.getStageText(reviewStage),
          updatedAt: progress.updatedAt || ''
        })
      }
    }

    // 按最近学习时间倒序排列
    learnedWords.sort((a, b) => {
      return new Date(b.updatedAt) - new Date(a.updatedAt)
    })

    // 计算统计
    const stats = {
      total: learnedWords.length,
      learning: learnedWords.filter(w => w.reviewStage < 4).length,
      mastered: learnedWords.filter(w => w.reviewStage >= 4).length
    }

    this.setData({
      allWords: learnedWords,
      filteredWords: learnedWords,
      stats: stats
    })
  },

  // 获取阶段文本
  getStageText(stage) {
    const texts = ['已背诵', '阶段 1', '阶段 2', '阶段 3', '已掌握']
    return texts[stage] || '已背诵'
  },

  // 搜索输入
  onSearchInput(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: keyword })
    this.filterWords(keyword)
  },

  // 清除搜索
  clearSearch() {
    this.setData({ searchKeyword: '' })
    this.filterWords('')
  },

  // 筛选单词
  filterWords(keyword) {
    if (!keyword) {
      this.setData({ filteredWords: this.data.allWords })
      return
    }

    const filtered = this.data.allWords.filter(item => {
      return item.word.toLowerCase().includes(keyword)
    })

    this.setData({ filteredWords: filtered })
  }
})

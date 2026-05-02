const storage = require('../../utils/storage.js')

Page({
  data: {
    reviewWords: [],
    today: ''
  },

  onLoad() {
    const today = new Date().toISOString().split('T')[0]
    this.setData({ today })
    this.loadReviewWords()
  },

  onShow() {
    this.loadReviewWords()
  },

  loadReviewWords() {
    const words = storage.getTodayReviewWords()
    this.setData({
      reviewWords: words
    })
  },

  startReview() {
    if (this.data.reviewWords.length === 0) {
      wx.showToast({
        title: '今天没有需要复习的单词',
        icon: 'none'
      })
      return
    }
    wx.redirectTo({
      url: '/package-test/pages/test/test?mode=review'
    })
  },

  goBack() {
    wx.navigateBack()
  }
})

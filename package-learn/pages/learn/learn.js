const storage = require('../../utils/storage.js')
const audio = require('../../utils/audio.js')
const imageLoader = require('../../utils/imageLoader.js')

// 测试 imageLoader 是否可用
console.log('imageLoader:', imageLoader)
console.log('getLocalImage:', imageLoader.getLocalImage)

Page({
  data: {
    currentWord: null,
    currentIndex: 0,
    words: [],
    totalCount: 0,
    isRecording: false,
    recordFilePath: '',
    recordDuration: 0,
    recordStartTime: 0,
    showRecordFeedback: false,
    showStartButton: true  // 显示开始按钮，用户点击后才能播放音频
  },

  // 自动朗读定时器
  autoPlayTimer: null,

  onLoad() {
    // 不立即加载，等待用户点击开始按钮
  },

  // 用户点击开始按钮，开始学习
  startLearning() {
    this.setData({ showStartButton: false })
    this.loadWords()
  },

  // 加载单词
  loadWords() {
    // 优先加载今日必背单词，其次是新单词
    let words = storage.getTodayMust(true)
    if (words.length === 0) {
      words = storage.getNewWords(10)
    }

    if (words.length === 0) {
      wx.showToast({
        title: '恭喜！已学完所有单词',
        icon: 'success'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    // 同步加载本地图片
    words = this.loadLocalImages(words)

    this.setData({
      words: words,
      totalCount: words.length,
      currentWord: words[0],
      currentIndex: 0
    })

    // 标记为学习中
    this.markAsLearning(words[0].word)

    // 用户点击开始按钮后才加载，此时已获得播放权限，自动朗读第一个单词
    this.scheduleAutoPlay()
  },

  // 加载图片（使用 CDN 替换本地路径）
  loadLocalImages(words) {
    console.log('loadLocalImages called, words count:', words.length)
    console.log('imageLoader module:', imageLoader)
    console.log('getLocalImage function:', typeof imageLoader.getLocalImage)

    // 测试调用
    const testUrl = imageLoader.getLocalImage('apple')
    console.log('Test URL for apple:', testUrl)

    return words.map(word => {
      const imageUrl = imageLoader.getLocalImage(word.word)
      console.log('Word:', word.word, 'CDN URL:', imageUrl)
      if (imageUrl) {
        return { ...word, image: imageUrl }
      }
      return word
    })
  },

  // 标记单词为学习中
  markAsLearning(word) {
    const progress = storage.getWordProgress(word)
    // 只有未学习过的单词才初始化学习进度
    if (progress.status === 'unlearned') {
      storage.saveWordProgress(word, {
        status: 'learning',
        reviewCount: 0,
        firstLearnedAt: new Date().toISOString(),
        nextReviewAt: new Date().toISOString().split('T')[0]
      })
    }
  },

  // 播放发音
  playAudio() {
    const word = this.data.currentWord
    if (word) {
      // 第一次播放时提示用户关闭静音模式
      const hasShownMuteTip = wx.getStorageSync('hasShownMuteTip')
      if (!hasShownMuteTip) {
        wx.showToast({
          title: '如果无声音，请关闭手机静音',
          icon: 'none',
          duration: 2000
        })
        wx.setStorageSync('hasShownMuteTip', true)
      }
      audio.playWord(word.word)
    }
  },

  // 开始录音
  startRecord() {
    this.setData({
      isRecording: true,
      recordStartTime: Date.now(),
      showRecordFeedback: false,
      recordFilePath: ''
    })
    audio.startRecord((res) => {
      const duration = ((Date.now() - this.data.recordStartTime) / 1000).toFixed(1)
      this.setData({
        isRecording: false,
        recordFilePath: res.tempFilePath,
        recordDuration: duration,
        showRecordFeedback: true
      })
      // 自动播放录音
      this.playMyRecord()
    })
  },

  // 停止录音
  stopRecord() {
    this.setData({ isRecording: false })
    audio.stopRecord()
  },

  // 播放我的录音
  playMyRecord() {
    const filePath = this.data.recordFilePath
    if (!filePath) {
      wx.showToast({
        title: '没有录音',
        icon: 'none'
      })
      return
    }

    const innerAudioContext = wx.createInnerAudioContext()
    innerAudioContext.src = filePath
    innerAudioContext.play()

    wx.showToast({
      title: '播放录音中...',
      icon: 'none'
    })
  },

  // 重新录音
  reRecord() {
    this.setData({
      recordFilePath: '',
      recordDuration: 0,
      showRecordFeedback: false
    })
    // 延迟一点再开始，避免界面闪烁
    setTimeout(() => {
      this.startRecord()
    }, 300)
  },

  // 调度自动朗读（带防错乱处理）
  scheduleAutoPlay() {
    // 清除上一个定时器
    if (this.autoPlayTimer) {
      clearTimeout(this.autoPlayTimer)
      this.autoPlayTimer = null
    }
    // 延迟 200ms 后朗读
    this.autoPlayTimer = setTimeout(() => {
      this.autoPlayTimer = null
      this.playAudio()
    }, 200)
  },

  // 关闭录音反馈
  closeRecordFeedback() {
    this.setData({
      showRecordFeedback: false
    })
  },

  // 上一个单词
  prevWord() {
    if (this.data.currentIndex > 0) {
      const newIndex = this.data.currentIndex - 1
      let newWord = this.data.words[newIndex]

      // 使用 CDN 图片 URL（如果还没有的话）
      const imageUrl = imageLoader.getLocalImage(newWord.word)
      if (imageUrl && (!newWord.image || !newWord.image.startsWith('https://'))) {
        const words = this.data.words
        words[newIndex].image = imageUrl
        newWord = words[newIndex]
        this.setData({ words })
      }

      this.setData({
        currentIndex: newIndex,
        currentWord: newWord
      })

      // 自动朗读
      this.scheduleAutoPlay()
    }
  },

  // 下一个单词
  nextWord() {
    if (this.data.currentIndex < this.data.words.length - 1) {
      const newIndex = this.data.currentIndex + 1
      let newWord = this.data.words[newIndex]

      // 使用 CDN 图片 URL（如果还没有的话）
      const imageUrl = imageLoader.getLocalImage(newWord.word)
      if (imageUrl && (!newWord.image || !newWord.image.startsWith('https://'))) {
        const words = this.data.words
        words[newIndex].image = imageUrl
        newWord = words[newIndex]
        this.setData({ words })
      }

      this.setData({
        currentIndex: newIndex,
        currentWord: newWord
      })
      this.markAsLearning(newWord.word)

      // 自动朗读
      this.scheduleAutoPlay()
    } else {
      // 学习完成，进入配对练习
      wx.showModal({
        title: '恭喜完成学习',
        content: '恭喜完成学习，下面进入单词测试～',
        showCancel: false,
        success: () => {
          // 跳转到配对页面，传递所有单词，配对页面会分5个一组
          // 使用 redirectTo 避免 learn 页面留在页面栈中
          const allWords = this.data.words
          wx.redirectTo({
            url: `/package-learn/pages/learn/match?words=${encodeURIComponent(JSON.stringify(allWords))}`
          })
        }
      })
    }
  },

})

const storage = require('../../utils/storage.js')
const testGenerator = require('../../utils/testGenerator.js')
const audio = require('../../utils/audio.js')

Page({
  data: {
    questions: [],
    currentIndex: 0,
    currentQuestion: null,
    userAnswer: [],
    showResult: false,
    isCorrect: false,
    wrongQuestions: [],
    mode: 'learn',
    modeLabel: '学习测试',
    isRetest: false
  },

  onLoad(options) {
    const mode = options.mode || 'learn'
    let modeLabel = '学习测试'
    if (mode === 'review') modeLabel = '复习测试'
    if (mode === 'todayMust') modeLabel = '今日必背测试'
    if (mode === 'match') modeLabel = '配对后测试'

    this.setData({
      mode: mode,
      modeLabel: modeLabel
    })

    wx.setNavigationBarTitle({
      title: modeLabel
    })

    // 从配对页面传入的单词
    let words = null
    if (options.words) {
      try {
        words = JSON.parse(decodeURIComponent(options.words))
      } catch (e) {
        console.error('解析单词参数失败:', e)
      }
    }

    this.loadQuestions(words)
  },

  // 页面卸载时正常返回，系统会自动回到上一页

  loadQuestions(wordsParam) {
    let words = wordsParam || []

    if (words.length === 0) {
      if (this.data.mode === 'todayMust') {
        words = storage.getTodayMust(true)
      } else if (this.data.mode === 'review') {
        words = storage.getTodayReviewWords()
      } else {
        words = storage.getNewWords(10)
      }
    }

    if (words.length === 0) {
      wx.showToast({
        title: '没有可测试的单词',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    const questions = testGenerator.generateTest(words)
    this.setData({
      questions: questions,
      currentIndex: 0,
      currentQuestion: questions[0],
      userAnswer: new Array(questions[0].answers.length).fill(''),
      wrongQuestions: [],
      showResult: false
    })
  },

  // 获取显示索引对应的答案索引
  getAnswerIndex(displayIndex) {
    const display = this.data.currentQuestion.display
    let answerIndex = 0
    for (let i = 0; i < displayIndex; i++) {
      if (display[i] === '_') {
        answerIndex++
      }
    }
    if (display[displayIndex] === '_') {
      return answerIndex
    }
    return -1
  },

  selectLetter(e) {
    if (this.data.showResult) return

    const letter = e.currentTarget.dataset.letter
    const userAnswer = this.data.userAnswer

    for (let i = 0; i < userAnswer.length; i++) {
      if (!userAnswer[i]) {
        userAnswer[i] = letter
        break
      }
    }

    this.setData({ userAnswer })

    if (userAnswer.every(char => char !== '')) {
      this.checkAnswer()
    }
  },

  clearAnswer(e) {
    if (this.data.showResult) return

    const index = parseInt(e.currentTarget.dataset.index)
    const userAnswer = this.data.userAnswer

    if (userAnswer[index]) {
      userAnswer[index] = ''
      this.setData({ userAnswer })
    }
  },

  checkAnswer() {
    const question = this.data.currentQuestion
    const userAnswer = this.data.userAnswer
    const correct = question.answers.join('').toLowerCase() === userAnswer.join('').toLowerCase()

    this.setData({
      showResult: true,
      isCorrect: correct
    })

    const word = question.word.word
    if (correct) {
      const progress = storage.getWordProgress(word)
      const newReviewCount = (progress.reviewCount || 0) + 1
      storage.saveWordProgress(word, {
        status: 'learning',
        reviewCount: newReviewCount,
        nextReviewAt: storage.calculateNextReview(newReviewCount)
      })
      storage.removeWrongWord(word)
    } else {
      storage.addWrongWord(word)
      const wrongQuestions = this.data.wrongQuestions
      if (!wrongQuestions.find(q => q.word.word === word)) {
        wrongQuestions.push(question)
      }
      this.setData({ wrongQuestions })

      const progress = storage.getWordProgress(word)
      storage.saveWordProgress(word, {
        errorCount: (progress.errorCount || 0) + 1
      })

      // 错误提示音
      this.playErrorSound()
    }
  },

  // 播放错误提示音
  playErrorSound() {
    wx.vibrateLong()
  },

  // 播放单词发音
  playWordAudio() {
    const word = this.data.currentQuestion.word.word
    if (word) {
      audio.playWord(word)
    }
  },

  // 重新填写当前题目
  retryQuestion() {
    this.setData({
      userAnswer: new Array(this.data.currentQuestion.answers.length).fill(''),
      showResult: false,
      isCorrect: false
    })
  },

  nextQuestion() {
    console.log('nextQuestion被调用, currentIndex:', this.data.currentIndex, 'questions.length:', this.data.questions.length)
    if (this.data.currentIndex < this.data.questions.length - 1) {
      const newIndex = this.data.currentIndex + 1
      const newQuestion = this.data.questions[newIndex]
      this.setData({
        currentIndex: newIndex,
        currentQuestion: newQuestion,
        userAnswer: new Array(newQuestion.answers.length).fill(''),
        showResult: false
      })
    } else {
      // 最后一题完成，直接返回首页
      console.log('最后一题完成，准备返回首页')
      wx.showToast({
        title: '测试完成！',
        icon: 'success',
        duration: 1500
      })
      setTimeout(() => {
        console.log('执行goBack')
        this.goBack()
      }, 1500)
    }
  },

  testComplete() {
    const wrongCount = this.data.wrongQuestions.length

    if (wrongCount > 0 && !this.data.isRetest) {
      wx.showModal({
        title: '测试完成',
        content: `共${this.data.questions.length}题，答对${this.data.questions.length - wrongCount}题，答错${wrongCount}题。\n是否重做错题？`,
        success: (res) => {
          if (res.confirm) {
            this.setData({
              questions: this.data.wrongQuestions,
              currentIndex: 0,
              currentQuestion: this.data.wrongQuestions[0],
              userAnswer: new Array(this.data.wrongQuestions[0].answers.length).fill(''),
              wrongQuestions: [],
              showResult: false,
              isRetest: true
            })
          } else {
            this.goBack()
          }
        }
      })
    } else {
      wx.showModal({
        title: this.data.isRetest ? '错题重测完成' : '测试完成',
        content: '恭喜！全部答对！',
        showCancel: false,
        success: () => {
          this.goBack()
        }
      })
    }
  },

  goBack() {
    wx.reLaunch({
      url: '/pages/index/index'
    })
  }
})

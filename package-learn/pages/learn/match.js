// 配对练习页面
const audio = require('../../utils/audio.js')

Page({
  data: {
    allWords: [],           // 所有单词
    currentGroupIndex: 0,   // 当前第几组（从0开始）
    wordsPerGroup: 5,       // 每组5个单词
    matchList: [],
    shuffledMeanings: [],
    selectedEnglish: null,
    selectedChineseId: null,
    selectedChineseWord: null,
    completedCount: 0,
    totalCount: 5,
    groupTitle: ''
  },

  onLoad(options) {
    console.log('match页面 onLoad, options:', options)
    let allWords = []
    try {
      if (options.words) {
        allWords = JSON.parse(decodeURIComponent(options.words))
        console.log('解析后的所有单词:', allWords)
      } else {
        console.log('没有收到words参数')
      }
    } catch (e) {
      console.error('解析单词参数失败:', e)
      allWords = []
    }

    if (!allWords || allWords.length === 0) {
      wx.showToast({
        title: '没有可配对的单词',
        icon: 'none'
      })
      setTimeout(() => {
        wx.navigateBack()
      }, 1500)
      return
    }

    this.setData({
      allWords: allWords,
      currentGroupIndex: 0
    })

    this.loadCurrentGroup()
  },

  // 页面卸载时正常返回，由于 learn 页面已使用 redirectTo 关闭
  // 系统返回会直接回到首页，无需额外处理

  // 加载当前组
  loadCurrentGroup() {
    const { allWords, currentGroupIndex, wordsPerGroup } = this.data
    const startIndex = currentGroupIndex * wordsPerGroup
    const endIndex = Math.min(startIndex + wordsPerGroup, allWords.length)
    const currentWords = allWords.slice(startIndex, endIndex)

    const totalGroups = Math.ceil(allWords.length / wordsPerGroup)
    const groupTitle = `第 ${currentGroupIndex + 1}/${totalGroups} 组`

    this.initMatchData(currentWords, groupTitle)
  },

  // 初始化配对数据
  initMatchData(words, groupTitle) {
    console.log('initMatchData called with', words.length, 'words')
    const matchList = words.map((word, index) => ({
      id: index,  // 添加唯一标识
      word: word.word,
      meaning: word.meaning,
      status: '' // '', 'correct', 'wrong'
    }))
    console.log('matchList created:', matchList)

    const shuffledMeanings = this.shuffleArray([...matchList.map(item => ({
      id: item.id,  // 保持相同的id
      word: item.word,
      meaning: item.meaning,
      status: ''
    }))])

    this.setData({
      matchList: matchList,
      shuffledMeanings: shuffledMeanings,
      totalCount: matchList.length,
      completedCount: 0,
      selectedEnglish: null,
      selectedChineseId: null,  // 改为记录id而不是meaning
      selectedChineseWord: null,
      groupTitle: groupTitle
    })
  },

  // 打乱数组
  shuffleArray(array) {
    const newArray = [...array]
    for (let i = newArray.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [newArray[i], newArray[j]] = [newArray[j], newArray[i]]
    }
    return newArray
  },

  // 选择英文单词
  selectEnglish(e) {
    const word = e.currentTarget.dataset.word
    const item = this.data.matchList.find(item => item.word === word)
    if (item.status === 'correct') return
    if (this.data.selectedEnglish === word) {
      this.setData({ selectedEnglish: null })
      return
    }
    this.setData({ selectedEnglish: word })
    if (this.data.selectedChineseId !== null) {
      this.checkMatch()
    }
  },

  // 选择中文释义
  selectChinese(e) {
    const id = parseInt(e.currentTarget.dataset.id)
    const word = e.currentTarget.dataset.word
    const item = this.data.shuffledMeanings.find(item => item.id === id)
    if (item.status === 'correct') return
    if (this.data.selectedChineseId === id) {
      this.setData({ selectedChineseId: null, selectedChineseWord: null })
      return
    }
    this.setData({ selectedChineseId: id, selectedChineseWord: word })
    if (this.data.selectedEnglish) {
      this.checkMatch()
    }
  },

  // 检查配对是否正确
  checkMatch() {
    const { selectedEnglish, selectedChineseId, selectedChineseWord } = this.data
    const isCorrect = selectedEnglish === selectedChineseWord
    if (isCorrect) {
      this.handleCorrectMatch()
    } else {
      this.handleWrongMatch()
    }
  },

  // 处理正确配对
  handleCorrectMatch() {
    const { selectedEnglish, selectedChineseId, matchList, shuffledMeanings, completedCount } = this.data

    const newMatchList = matchList.map(item => {
      if (item.word === selectedEnglish) {
        return { ...item, status: 'correct' }
      }
      return item
    })

    const newShuffledMeanings = shuffledMeanings.map(item => {
      if (item.id === selectedChineseId) {
        return { ...item, status: 'correct' }
      }
      return item
    })

    const newCompletedCount = completedCount + 1

    this.setData({
      matchList: newMatchList,
      shuffledMeanings: newShuffledMeanings,
      completedCount: newCompletedCount,
      selectedEnglish: null,
      selectedChineseId: null,
      selectedChineseWord: null
    })

    // 检查当前组是否全部完成
    if (newCompletedCount >= this.data.totalCount) {
      setTimeout(() => {
        this.handleGroupComplete()
      }, 500)
    }
  },

  // 处理当前组完成
  handleGroupComplete() {
    const { allWords, currentGroupIndex, wordsPerGroup } = this.data
    const totalGroups = Math.ceil(allWords.length / wordsPerGroup)

    if (currentGroupIndex + 1 < totalGroups) {
      // 还有下一组，自动进入
      wx.showToast({
        title: '进入下一组',
        icon: 'success',
        duration: 1000
      })
      setTimeout(() => {
        this.setData({
          currentGroupIndex: currentGroupIndex + 1
        })
        this.loadCurrentGroup()
      }, 1000)
    } else {
      // 所有组都完成了
      wx.showToast({
        title: '全部配对成功！',
        icon: 'success',
        duration: 1500
      })
      setTimeout(() => {
        this.goToFillTest()
      }, 1500)
    }
  },

  // 进入填空测试
  goToFillTest() {
    // 传递所有单词给填空测试
    const allWords = this.data.allWords.map(item => ({
      word: item.word,
      meaning: item.meaning
    }))
    wx.redirectTo({
      url: `/package-test/pages/test/test?mode=match&words=${encodeURIComponent(JSON.stringify(allWords))}`
    })
  },

  // 处理错误配对
  handleWrongMatch() {
    const { selectedEnglish, selectedChineseId, matchList, shuffledMeanings } = this.data

    // 标记错误状态（显示红色抖动）
    const newMatchList = matchList.map(item => {
      if (item.word === selectedEnglish) {
        return { ...item, status: 'wrong' }
      }
      return item
    })

    const newShuffledMeanings = shuffledMeanings.map(item => {
      if (item.id === selectedChineseId) {
        return { ...item, status: 'wrong' }
      }
      return item
    })

    this.setData({
      matchList: newMatchList,
      shuffledMeanings: newShuffledMeanings
    })

    // 播放错误音效和震动
    this.playErrorSound()
    wx.vibrateShort({ type: 'heavy' })

    // 延迟后清除错误状态和选择
    setTimeout(() => {
      const clearedMatchList = newMatchList.map(item => {
        if (item.word === selectedEnglish) {
          return { ...item, status: '' }
        }
        return item
      })
      const clearedShuffledMeanings = newShuffledMeanings.map(item => {
        if (item.id === selectedChineseId) {
          return { ...item, status: '' }
        }
        return item
      })
      this.setData({
        matchList: clearedMatchList,
        shuffledMeanings: clearedShuffledMeanings,
        selectedEnglish: null,
        selectedChineseId: null,
        selectedChineseWord: null
      })
    }, 500)
  },

  // 播放错误提示音
  playErrorSound() {
    audio.playErrorSound()
  },

  // 返回首页
  goBack() {
    wx.redirectTo({
      url: '/pages/index/index'
    })
  }
})

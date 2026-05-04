const storage = require('../../utils/storage.js')
const dictionary = require('../../utils/dictionary.js')

// 初始化本地存储
function initStorage() {
  const vocabulary = wx.getStorageSync('vocabulary')
  if (!vocabulary || vocabulary.length === 0) {
    // 首次使用，加载默认词库
    try {
      const defaultWords = require('../../data/words.js')
      wx.setStorageSync('vocabulary', defaultWords)
    } catch (err) {
      console.error('加载默认词库失败:', err)
      wx.setStorageSync('vocabulary', [])
    }
  }

  const userProgress = wx.getStorageSync('userProgress')
  if (!userProgress) {
    wx.setStorageSync('userProgress', {})
  }

  const todayMust = wx.getStorageSync('todayMust')
  if (!todayMust) {
    wx.setStorageSync('todayMust', [])
  }
}

Page({
  data: {
    todayMust: [],          // 今日必背单词列表
    searchKeyword: '',      // 搜索关键词
    // 搜索结果状态：'idle' | 'found' | 'notfound' | 'adding'
    searchStatus: 'idle',
    searchResult: null,     // 找到的单词详情（status='found'时使用）
    offsetX: {},            // 滑动删除的位置
    showAddForm: false,     // 是否显示添加表单
    form: {
      word: '',
      phonetic: '',
      meaning: '',
      sentence: ''
    },
    autoDefine: {
      status: 'idle'
    }
  },

  onLoad() {
    initStorage()
    this.loadTodayMust()
    // 初始化防抖定时器
    this.debounceTimer = null
    // 初始化请求 ID（用于竞态控制）
    this._requestId = 0
  },

  onShow() {
    this.loadTodayMust()
  },

  // 加载今日必背单词（自动去重）
  loadTodayMust() {
    let todayMust = storage.getTodayMust()
    // 去重：只保留第一次出现的单词
    const seen = new Set()
    todayMust = todayMust.filter(item => {
      if (seen.has(item.word)) {
        return false
      }
      seen.add(item.word)
      return true
    })
    // 如果有重复，保存清理后的数据
    if (todayMust.length !== storage.getTodayMust().length) {
      storage.setTodayMust(todayMust)
    }
    this.setData({
      todayMust: todayMust.map(item => ({...item, offsetX: 0}))
    })
  },

  // 搜索输入（统一入口：查词库 / 添加新词）
  onSearchInput(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: keyword })

    // 清除之前的定时器
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }

    // 空输入时重置状态
    if (!keyword) {
      this.setData({
        searchStatus: 'idle',
        searchResult: null
      })
      return
    }

    // 至少输入3个字符才开始查询（避免w、wa这种无意义查询）
    if (keyword.length < 3) {
      this.setData({
        searchStatus: 'typing',
        searchResult: null
      })
      return
    }

    // 延迟搜索，避免频繁查询（800ms更合理）
    this.debounceTimer = setTimeout(() => {
      this.performUnifiedSearch(keyword)
    }, 800)
  },

  // 统一搜索：查词库或查询词典API
  performUnifiedSearch(keyword) {
    const vocabulary = storage.getVocabulary()

    // 优先查找精确匹配
    const exactMatch = vocabulary.find(w => w.word.toLowerCase() === keyword)

    if (exactMatch) {
      // 找到单词，显示详情
      const todayMustWords = storage.getTodayMust().map(w => w.word)
      this.setData({
        searchStatus: 'found',
        searchResult: {
          ...exactMatch,
          inTodayMust: todayMustWords.includes(exactMatch.word)
        }
      })
    } else if (keyword.length >= 3) {
      // 未找到且输入足够长，查询词典API
      this.queryDictionaryAndAsk(keyword)
    } else {
      // 未找到但输入太短，不查询API，保持typing状态
      this.setData({
        searchStatus: 'typing'
      })
    }
  },

  // 查询词典并询问是否添加
  queryDictionaryAndAsk(word) {
    this.setData({ searchStatus: 'loading' })

    dictionary.getDefinition(word).then(res => {
      if (res.success) {
        // 查到释义，询问是否加入单词库
        this.askAddToVocabulary(res.data)
      } else {
        // 未查到，显示添加表单（手动输入）
        this.setData({
          searchStatus: 'notfound',
          searchResult: null
        })
      }
    })
  },

  // 询问是否加入单词库
  askAddToVocabulary(wordData) {
    wx.showModal({
      title: '添加到单词库？',
      content: `「${wordData.word}」\n${wordData.phonetic}\n${wordData.meaning.substring(0, 50)}...`,
      confirmText: '添加',
      cancelText: '取消',
      success: (res) => {
        if (res.confirm) {
          // 构建新单词对象
          const newWord = {
            word: wordData.word.toLowerCase(),
            phonetic: wordData.phonetic,
            phonics: this.splitIntoSyllables(wordData.word),
            meaning: wordData.meaning,
            image: '',
            sentence: wordData.sentence
          }

          // 添加到词库
          const vocabulary = storage.getVocabulary()
          vocabulary.unshift(newWord)
          storage.saveVocabulary(vocabulary)

          wx.showToast({
            title: '已加入单词库',
            icon: 'success'
          })

          // 再问是否加入今日必背
          setTimeout(() => {
            this.askAddToTodayMust(newWord)
          }, 500)
        }

        // 清空搜索
        this.setData({
          searchKeyword: '',
          searchStatus: 'idle',
          searchResult: null
        })
      }
    })
  },

  // 询问是否加入今日必背
  askAddToTodayMust(word) {
    wx.showModal({
      title: '加入今日必背？',
      content: `是否将「${word.word}」加入今日必背单词？`,
      confirmText: '加入',
      cancelText: '暂不',
      success: (res) => {
        if (res.confirm) {
          // 加入今日必背
          const todayMust = storage.getTodayMust()
          const alreadyExists = todayMust.some(w => w.word === word.word)
          if (!alreadyExists) {
            todayMust.push(word)
            storage.setTodayMust(todayMust)
            wx.showToast({
              title: '已加入今日必背',
              icon: 'success'
            })
            this.loadTodayMust()
          }
        }
      }
    })
  },

  // 从搜索结果直接添加单词（手动模式，用于词典中找不到的单词）
  addFromSearch() {
    const word = this.data.searchKeyword
    if (!word) return

    // 检查是否已存在
    const existing = storage.getVocabulary().find(w => w.word.toLowerCase() === word)
    if (existing) {
      wx.showToast({ title: '该单词已存在', icon: 'none' })
      return
    }

    // 显示添加表单（手动输入）
    this.setData({
      searchStatus: 'adding',
      showAddForm: true,
      form: {
        word: word,
        phonetic: '',
        meaning: '',
        sentence: ''
      },
      autoDefine: { status: 'idle' }
    })
  },

  // 切换今日必背状态（从搜索结果）
  toggleTodayMustFromSearch(e) {
    const word = e.currentTarget.dataset.word
    const inTodayMust = word.inTodayMust
    let todayMust = storage.getTodayMust()

    if (inTodayMust) {
      // 从今日必背移除
      todayMust = todayMust.filter(w => w.word !== word.word)
      wx.showToast({ title: '已移除', icon: 'success' })
    } else {
      // 添加到今日必背（先检查是否已存在）
      const alreadyExists = todayMust.some(w => w.word === word.word)
      if (!alreadyExists) {
        todayMust.push(word)
        wx.showToast({ title: '已添加', icon: 'success' })
      } else {
        wx.showToast({ title: '已在今日必背', icon: 'none' })
      }
    }

    storage.setTodayMust(todayMust)
    this.loadTodayMust()

    // 更新搜索结果状态
    this.setData({
      'searchResult.inTodayMust': !inTodayMust
    })
  },

  // 关闭添加表单
  closeAddForm() {
    this.setData({
      showAddForm: false,
      searchStatus: 'idle',
      searchResult: null,
      searchKeyword: ''
    })
  },

  // 单词输入处理
  onWordInput(e) {
    const word = e.detail.value.trim()
    this.setData({
      'form.word': word
    })

    // 清除之前的定时器
    if (this.debounceTimer) {
      clearTimeout(this.debounceTimer)
      this.debounceTimer = null
    }

    // 如果单词无效，不触发查询
    if (!word || !/^[a-zA-Z]+$/.test(word)) {
      return
    }

    const wordToQuery = word.toLowerCase()

    // 设置新的定时器，300ms 后触发查询
    this.debounceTimer = setTimeout(() => {
      this.handleAutoDefine(wordToQuery)
      this.debounceTimer = null
    }, 300)
  },

  // 音标输入
  onPhoneticInput(e) {
    this.setData({ 'form.phonetic': e.detail.value })
  },

  // 释义输入
  onMeaningInput(e) {
    this.setData({ 'form.meaning': e.detail.value })
  },

  // 例句输入
  onSentenceInput(e) {
    this.setData({ 'form.sentence': e.detail.value })
  },

  // 自动查询释义
  handleAutoDefine(word) {
    // 请求 ID 递增，用于竞态控制
    this._requestId += 1
    const currentId = this._requestId

    // 设置 loading 状态
    this.setData({
      autoDefine: { status: 'loading' }
    })

    dictionary.getDefinition(word).then(res => {
      // 只有最新的请求才能更新 UI
      if (currentId !== this._requestId) {
        return
      }

      if (res.success) {
        // 查询成功，填充表单
        this.setData({
          'form.phonetic': res.data.phonetic,
          'form.meaning': res.data.meaning,
          'form.sentence': res.data.sentence,
          autoDefine: { status: 'success' }
        })
      } else {
        // 查询失败
        this.setData({
          autoDefine: { status: 'error' }
        })
      }
    })
  },

  // 确认添加单词（手动模式）
  confirmAddWord() {
    const { form } = this.data
    const word = form.word.trim().toLowerCase()

    if (!word) {
      wx.showToast({ title: '请输入单词', icon: 'none' })
      return
    }

    // 检查是否已存在
    const existingWord = storage.getVocabulary().find(w => w.word.toLowerCase() === word)
    if (existingWord) {
      wx.showToast({ title: '该单词已存在', icon: 'none' })
      return
    }

    // 构建新单词对象
    const newWord = {
      word: word,
      phonetic: form.phonetic,
      phonics: this.splitIntoSyllables(word),
      meaning: form.meaning || '（请手动补充释义）',
      image: '',
      sentence: form.sentence
    }

    // 关闭表单并保存到词库
    this.setData({
      showAddForm: false,
      searchKeyword: '',
      searchStatus: 'idle'
    })

    // 添加到词库
    const vocabulary = storage.getVocabulary()
    vocabulary.unshift(newWord)
    storage.saveVocabulary(vocabulary)

    wx.showToast({
      title: '已加入单词库',
      icon: 'success'
    })

    // 询问是否加入今日必背
    setTimeout(() => {
      this.askAddToTodayMust(newWord)
    }, 500)
  },

  // 简单音节拆分
  splitIntoSyllables(word) {
    const vowels = 'aeiou'
    const result = []
    let current = ''

    for (let i = 0; i < word.length; i++) {
      current += word[i]
      if (vowels.includes(word[i])) {
        if (i + 1 < word.length && !vowels.includes(word[i + 1])) {
          result.push(current)
          current = ''
        }
      }
    }

    if (current) {
      result.push(current)
    }

    if (result.length <= 1 && word.length > 3) {
      const groups = []
      for (let i = 0; i < word.length; i += 2) {
        groups.push(word.slice(i, i + 2))
      }
      return groups
    }

    return result.length > 0 ? result : [word]
  },

  // 返回首页
  goBack() {
    wx.navigateBack({
      fail: () => {
        wx.switchTab({
          url: '/pages/index/index'
        })
      }
    })
  },

  // 编辑单词（支持从参数或事件调用）
  editWord(e) {
    const word = typeof e === 'string' ? e : e.currentTarget.dataset.word
    const wordData = storage.getVocabulary().find(w => w.word === word)
    if (!wordData) {
      console.log('未找到单词:', word)
      return
    }

    wx.showActionSheet({
      itemList: ['修改中文释义', '修改音标', '修改例句', '删除单词'],
      success: (res) => {
        switch (res.tapIndex) {
          case 0:
            this.editField(word, 'meaning', '中文释义', wordData.meaning)
            break
          case 1:
            this.editField(word, 'phonetic', '音标', wordData.phonetic)
            break
          case 2:
            this.editField(word, 'sentence', '例句', wordData.sentence)
            break
          case 3:
            this.deleteWord(word)
            break
        }
      }
    })
  },

  // 编辑具体字段
  editField(word, field, fieldName, currentValue) {
    const isPlaceholder = currentValue && currentValue.includes('请手动')
    wx.showModal({
      title: `修改${fieldName}`,
      content: isPlaceholder ? '' : (currentValue || ''),
      editable: true,
      placeholderText: isPlaceholder ? currentValue : `请输入${fieldName}`,
      success: (res) => {
        if (res.confirm) {
          // 更新词库
          const words = storage.getVocabulary()
          const index = words.findIndex(w => w.word === word)
          if (index > -1) {
            words[index][field] = res.content
            storage.saveVocabulary(words)
          }

          // 同步更新今日必背列表
          let todayMust = storage.getTodayMust()
          const todayIndex = todayMust.findIndex(w => w.word === word)
          if (todayIndex > -1) {
            todayMust[todayIndex][field] = res.content
            storage.setTodayMust(todayMust)
          }

          this.loadTodayMust()

          wx.showToast({
            title: '修改成功',
            icon: 'success'
          })
        }
      }
    })
  },

  // 删除单词
  deleteWord(word) {
    wx.showModal({
      title: '确认删除',
      content: `确定要删除单词 "${word}" 吗？`,
      success: (res) => {
        if (res.confirm) {
          // 从词库删除
          let words = storage.getVocabulary()
          words = words.filter(w => w.word !== word)
          storage.saveVocabulary(words)

          // 从今日必背删除
          let todayMust = storage.getTodayMust()
          todayMust = todayMust.filter(w => w.word !== word)
          storage.setTodayMust(todayMust)

          this.loadTodayMust()

          wx.showToast({
            title: '已删除',
            icon: 'success'
          })
        }
      }
    })
  },

  // 触摸开始（滑动删除）
  touchStart(e) {
    const index = e.currentTarget.dataset.index
    this.touchStartX = e.touches[0].clientX
    this.currentSwipeIndex = index

    // 关闭其他已滑开的项
    const todayMust = this.data.todayMust
    let hasChange = false
    todayMust.forEach((item, i) => {
      if (i !== index && item.offsetX < 0) {
        item.offsetX = 0
        hasChange = true
      }
    })
    if (hasChange) {
      this.setData({ todayMust: [...todayMust] })
    }
  },

  // 触摸移动
  touchMove(e) {
    const index = e.currentTarget.dataset.index
    const moveX = e.touches[0].clientX
    const diff = moveX - this.touchStartX

    let offsetX = diff
    if (offsetX > 0) offsetX = 0
    if (offsetX < -120) offsetX = -120

    const todayMust = this.data.todayMust
    todayMust[index].offsetX = offsetX
    this.setData({ todayMust: [...todayMust] })
  },

  // 触摸结束
  touchEnd(e) {
    const index = e.currentTarget.dataset.index
    const todayMust = this.data.todayMust
    const offsetX = todayMust[index].offsetX || 0

    if (offsetX < -60) {
      todayMust[index].offsetX = -100
    } else {
      todayMust[index].offsetX = 0
    }

    this.setData({ todayMust: [...todayMust] })
  },

  // 从今日必背删除
  deleteTodayMust(e) {
    const index = e.currentTarget.dataset.index
    const todayMust = this.data.todayMust
    const word = todayMust[index]

    todayMust.splice(index, 1)
    storage.setTodayMust(todayMust.map(item => ({...item, offsetX: undefined})))
    this.setData({ todayMust: todayMust })

    wx.showToast({
      title: `已移除`,
      icon: 'success'
    })
  },

  // 清除搜索
  clearSearch() {
    this.setData({
      searchKeyword: '',
      searchStatus: 'idle',
      searchResult: null
    })
  },

  // 跳转到AI图片生成页面
  goToAIImages() {
    wx.navigateTo({
      url: '/package-manage/pages/manage/ai-images'
    })
  },

  // ========== 测试：词典API ==========
  testDictionary() {
    const testWord = this.data.searchKeyword || 'apple'
    console.log(`[Test] 开始查询: ${testWord}`)

    dictionary.getDefinition(testWord).then(res => {
      console.log('[Test] 查询结果:', res)
    })
  }
})

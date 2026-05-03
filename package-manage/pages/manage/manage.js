const storage = require('../../utils/storage.js')
const dictionary = require('../../utils/dictionary.js')

Page({
  data: {
    todayMust: [],          // 今日必背单词列表
    searchKeyword: '',      // 搜索关键词
    searchResults: [],      // 搜索结果（从词库搜索）
    showSearchResults: false, // 是否显示搜索结果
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
    this.loadTodayMust()
    // 初始化防抖定时器
    this.debounceTimer = null
    // 初始化请求 ID（用于竞态控制）
    this._requestId = 0
  },

  onShow() {
    this.loadTodayMust()
  },

  // 加载今日必背单词
  loadTodayMust() {
    const todayMust = storage.getTodayMust().map(item => ({...item, offsetX: 0}))
    this.setData({
      todayMust: todayMust
    })
  },

  // 搜索输入（仅更新关键词，不执行搜索）
  onSearchInput(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: keyword })

    if (!keyword) {
      this.setData({
        searchResults: [],
        showSearchResults: false
      })
      return
    }

    // 只执行搜索，不显示"未找到"提示
    this.performSearch(keyword, false)
  },

  // 确认搜索（点击搜索按钮或回车时调用）
  onSearchConfirm(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    if (!keyword) return

    // 执行搜索并显示"未找到"提示
    this.performSearch(keyword, true)
  },

  // 执行搜索
  // showNotFound: 是否显示"未找到"提示（仅在用户确认搜索时显示）
  performSearch(keyword, showNotFound = false) {
    const vocabulary = storage.getVocabulary()

    // 搜索词库
    const results = vocabulary.filter(word =>
      word.word.toLowerCase().includes(keyword) ||
      word.meaning.includes(keyword)
    )

    // 添加是否在今日必背中的标记
    const todayMustWords = storage.getTodayMust().map(w => w.word)
    const resultsWithStatus = results.map(word => ({
      ...word,
      inTodayMust: todayMustWords.includes(word.word)
    }))

    this.setData({
      searchResults: resultsWithStatus,
      showSearchResults: true
    })

    // 只有在用户确认搜索时才显示"未找到"提示
    if (results.length === 0 && showNotFound) {
      this.showAddNewWordConfirm(keyword)
    }
  },

  // 询问是否添加新单词
  showAddNewWordConfirm(word) {
    wx.showModal({
      title: '未找到单词',
      content: `"${word}" 不在单词库中，是否添加为新单词？`,
      success: (res) => {
        if (res.confirm) {
          this.addNewWordWithCheck(word)
        }
      }
    })
  },

  // 添加新单词（自动查询释义）
  addNewWordWithCheck(englishWord) {
    // 检查是否已存在
    const existingWord = storage.getVocabulary().find(w => w.word.toLowerCase() === englishWord)
    if (existingWord) {
      wx.showToast({
        title: '该单词已存在',
        icon: 'none'
      })
      return
    }

    // 在完整词库中查找
    const defaultWords = require('../../data/words.js')
    const wordInfo = defaultWords.find(w => w.word.toLowerCase() === englishWord)

    if (wordInfo) {
      // 词库中有完整信息，直接添加
      this.saveNewWordAndAskTodayMust({ ...wordInfo })
      return
    }

    // 词库中没有，自动查询释义
    this.autoDefineAndAdd(englishWord)
  },

  // 自动查询释义并展示（供搜索未找到时使用）
  autoDefineAndAdd(englishWord) {
    // 显示添加表单
    this.setData({
      showAddForm: true,
      form: {
        word: englishWord,
        phonetic: '',
        meaning: '',
        sentence: ''
      },
      autoDefine: {
        status: 'idle'
      }
    })

    // 统一走 handleAutoDefine，保证所有查询都经过同一出口
    this.handleAutoDefine(englishWord)
  },

  // 保存单词并询问是否加入今日必背
  saveNewWordAndAskTodayMust(newWord) {
    // 添加到词库（最前面）
    const vocabulary = storage.getVocabulary()
    vocabulary.unshift(newWord)
    storage.saveVocabulary(vocabulary)

    // 询问是否加入今日必背
    wx.showModal({
      title: '添加到今日必背？',
      content: `是否将 "${newWord.word}" 加入今日必背单词？`,
      success: (res) => {
        if (res.confirm) {
          // 加入今日必背
          const todayMust = storage.getTodayMust()
          todayMust.push(newWord)
          storage.setTodayMust(todayMust)
          wx.showToast({
            title: '已添加到今日必背',
            icon: 'success'
          })
        } else {
          wx.showToast({
            title: '已添加到词库',
            icon: 'success'
          })
        }

        this.loadTodayMust()
        this.setData({
          searchKeyword: '',
          searchResults: [],
          showSearchResults: false
        })
      }
    })
  },

  // 切换今日必背状态（从搜索结果）
  toggleTodayMustFromSearch(e) {
    const word = e.currentTarget.dataset.word
    const inTodayMust = e.currentTarget.dataset.intodaymust
    let todayMust = storage.getTodayMust()

    if (inTodayMust) {
      // 从今日必背移除
      todayMust = todayMust.filter(w => w.word !== word.word)
      wx.showToast({ title: '已移除', icon: 'success' })
    } else {
      // 添加到今日必背
      todayMust.push(word)
      wx.showToast({ title: '已添加', icon: 'success' })
    }

    storage.setTodayMust(todayMust)
    this.loadTodayMust()

    // 更新搜索结果状态
    const searchResults = this.data.searchResults.map(item => {
      if (item.word === word.word) {
        return { ...item, inTodayMust: !inTodayMust }
      }
      return item
    })
    this.setData({ searchResults })
  },

  // 添加自定义单词按钮
  addCustomWord() {
    // 显示添加表单
    this.setData({
      showAddForm: true,
      form: {
        word: '',
        phonetic: '',
        meaning: '',
        sentence: ''
      },
      autoDefine: {
        status: 'idle'
      }
    })
  },

  // 关闭添加表单
  closeAddForm() {
    this.setData({ showAddForm: false })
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

  // 确认添加单词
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

    // 关闭表单并保存
    this.setData({ showAddForm: false })
    this.saveNewWordAndAskTodayMust(newWord)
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

          // 如果正在显示搜索结果，刷新搜索结果
          if (this.data.showSearchResults) {
            this.performSearch(this.data.searchKeyword)
          }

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

          // 刷新搜索结果
          if (this.data.showSearchResults) {
            this.performSearch(this.data.searchKeyword)
          }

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
      searchResults: [],
      showSearchResults: false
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

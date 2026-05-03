const storage = require('../../utils/storage.js')
const dictionary = require('../../utils/dictionary.js')

Page({
  data: {
    todayMust: [],          // 今日必背单词列表
    searchKeyword: '',      // 搜索关键词
    searchResults: [],      // 搜索结果（从词库搜索）
    showSearchResults: false, // 是否显示搜索结果
    offsetX: {}             // 滑动删除的位置
  },

  onLoad() {
    this.loadTodayMust()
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

  // 自动查询释义并添加
  autoDefineAndAdd(englishWord) {
    // 显示加载提示
    wx.showLoading({ title: '查询中...', mask: true })

    dictionary.getDefinition(englishWord).then(res => {
      wx.hideLoading()

      if (res.success) {
        // 查询成功，自动填充
        const newWord = {
          word: englishWord,
          phonetic: res.data.phonetic,
          phonics: this.splitIntoSyllables(englishWord),
          meaning: res.data.meaning,
          image: '',
          sentence: res.data.sentence
        }

        // 显示确认弹窗
        wx.showModal({
          title: `添加 "${englishWord}"`,
          content: `音标: ${newWord.phonetic || '无'}\n释义: ${newWord.meaning.length > 50 ? newWord.meaning.substring(0, 50) + '...' : newWord.meaning}`,
          confirmText: '确认添加',
          cancelText: '修改',
          success: (modalRes) => {
            if (modalRes.confirm) {
              // 直接添加
              this.saveNewWordAndAskTodayMust(newWord)
            } else {
              // 用户想修改，进入手动编辑流程
              this.manualAddWord(englishWord)
            }
          }
        })
      } else {
        // 查询失败，提示用户并允许手动输入
        wx.showModal({
          title: '查询失败',
          content: `${res.error.message}\n是否手动添加？`,
          confirmText: '手动添加',
          cancelText: '取消',
          success: (modalRes) => {
            if (modalRes.confirm) {
              this.manualAddWord(englishWord)
            }
          }
        })
      }
    })
  },

  // 手动添加单词（当自动查询失败时）
  manualAddWord(englishWord) {
    const newWord = {
      word: englishWord,
      phonetic: '',
      phonics: this.splitIntoSyllables(englishWord),
      meaning: '',
      image: '',
      sentence: ''
    }

    wx.showModal({
      title: '添加释义',
      content: '',
      editable: true,
      placeholderText: '请输入中文释义（可选）',
      success: (res) => {
        if (res.confirm && res.content) {
          newWord.meaning = res.content
        } else {
          newWord.meaning = '（请手动补充释义）'
        }
        this.saveNewWordAndAskTodayMust(newWord)
      }
    })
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
    wx.showModal({
      title: '添加单词',
      content: '',
      editable: true,
      placeholderText: '请输入英文单词，如：hello',
      success: (res) => {
        if (res.confirm && res.content) {
          const englishWord = res.content.trim().toLowerCase()
          this.addNewWordWithCheck(englishWord)
        }
      }
    })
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

      if (res.success) {
        wx.showModal({
          title: '查询成功',
          content: `单词: ${res.data.word}\n音标: ${res.data.phonetic}\n释义: ${res.data.meaning}`,
          showCancel: false
        })
      } else {
        wx.showModal({
          title: '查询失败',
          content: `错误: ${res.error.code}\n${res.error.message}`,
          showCancel: false
        })
      }
    })
  }
})

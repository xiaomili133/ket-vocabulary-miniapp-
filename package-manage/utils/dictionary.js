// 词典查询工具 - 获取单词释义、音标、例句
// 使用 Free Dictionary API + 爱词霸中文释义（HTTPS，无需 Key）

const API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/'
const ICIBA_URL = 'https://dict-mobile.iciba.com/interface/index.php?c=word&m=getsuggest&num=1&word='
const CACHE_KEY = 'word_definition_cache'

const ErrorCode = {
  NETWORK_ERROR: 'NETWORK_ERROR',
  NOT_FOUND: 'NOT_FOUND'
}

/**
 * 从缓存获取
 * @param {string} word - 单词
 * @returns {object|null} - 缓存的数据或 null
 */
function getFromCache(word) {
  try {
    const cache = wx.getStorageSync(CACHE_KEY) || {}
    const cached = cache[word.toLowerCase()]
    if (cached && cached.data) {
      console.log(`[Dictionary] 缓存命中: ${word}`)
      return cached.data
    }
  } catch (err) {
    console.error('[Dictionary] 读取缓存失败:', err)
  }
  return null
}

/**
 * 保存到缓存
 * @param {string} word - 单词
 * @param {object} data - 要缓存的数据
 */
function saveToCache(word, status, data) {
  try {
    const cache = wx.getStorageSync(CACHE_KEY) || {}
    cache[word.toLowerCase()] = {
      status: status,
      data: data,
      cachedAt: Date.now()
    }
    wx.setStorageSync(CACHE_KEY, cache)
    console.log(`[Dictionary] 已写入缓存: ${word} (${status})`)
  } catch (err) {
    console.error('[Dictionary] 写入缓存失败:', err)
  }
}

/**
 * 查询爱词霸获取中文释义
 * @param {string} word - 英文单词
 * @returns {Promise<string>} - 中文释义
 */
function getChineseMeaning(word) {
  return new Promise((resolve) => {
    wx.request({
      url: ICIBA_URL + encodeURIComponent(word),
      method: 'GET',
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        console.log(`[Dictionary] 爱词霸返回: ${word}`, res.data)
        if (res.statusCode === 200 && res.data) {
          // 爱词霸API返回格式: { message: [{ key, paraphrase, value }] }
          const messages = res.data.message || []
          if (messages.length > 0 && messages[0].paraphrase) {
            // 使用第一个匹配的释义
            console.log(`[Dictionary] 中文释义: ${word} -> ${messages[0].paraphrase}`)
            resolve(messages[0].paraphrase)
            return
          }
        }
        resolve('')
      },
      fail: () => {
        resolve('')
      }
    })
  })
}

/**
 * 查询单词释义
 * @param {string} word - 英文单词
 * @returns {Promise<{success: boolean, data?: {word: string, phonetic: string, meaning: string, sentence: string}, error?: {code: string, message: string}}>}
 */
function getDefinition(word) {
  if (!word || typeof word !== 'string') {
    console.error('[Dictionary] 无效输入: word 为空或非字符串')
    return Promise.resolve({
      success: false,
      error: {
        code: ErrorCode.NOT_FOUND,
        message: '无效输入'
      }
    })
  }

  const cleanWord = word.trim().toLowerCase()
  if (!cleanWord) {
    console.error('[Dictionary] 无效输入: word 为空字符串')
    return Promise.resolve({
      success: false,
      error: {
        code: ErrorCode.NOT_FOUND,
        message: '单词不能为空'
      }
    })
  }

  // 1. 先查缓存
  const cached = getFromCache(cleanWord)
  if (cached) {
    console.log(`[Dictionary] 缓存命中: ${cleanWord}`, cached)
    if (cached.status === 'not_found') {
      return Promise.resolve({
        success: false,
        error: {
          code: ErrorCode.NOT_FOUND,
          message: `未找到单词 "${cleanWord}"`
        }
      })
    }
    return Promise.resolve({
      success: true,
      data: cached.data
    })
  }

  // 2. 未命中，同时调用两个API
  return new Promise((resolve) => {
    // Free Dictionary API - 获取音标、英文释义、例句
    const freeDictPromise = new Promise((resolveRequest) => {
      wx.request({
        url: API_URL + encodeURIComponent(cleanWord),
        method: 'GET',
        header: {
          'Content-Type': 'application/json'
        },
        success: (res) => {
          if (res.statusCode === 200 && res.data && res.data.length > 0) {
            resolveRequest({
              success: true,
              data: res.data[0]
            })
          } else if (res.statusCode === 404) {
            resolveRequest({
              success: false,
              notFound: true
            })
          } else {
            resolveRequest({
              success: false,
              error: `查询失败，状态码: ${res.statusCode}`
            })
          }
        },
        fail: () => {
          resolveRequest({
            success: false,
            error: '网络错误'
          })
        }
      })
    })

    // 爱词霸API - 获取中文释义
    const icibaPromise = getChineseMeaning(cleanWord)

    // 等待两个请求完成
    Promise.all([freeDictPromise, icibaPromise]).then(([freeDictResult, chineseMeaning]) => {
      if (freeDictResult.notFound) {
        console.log(`[Dictionary] 单词未找到: ${cleanWord}`)
        saveToCache(cleanWord, 'not_found', null)
        resolve({
          success: false,
          error: {
            code: ErrorCode.NOT_FOUND,
            message: `未找到单词 "${cleanWord}"`
          }
        })
        return
      }

      if (!freeDictResult.success) {
        console.error(`[Dictionary] 查询失败: ${cleanWord}`)
        resolve({
          success: false,
          error: {
            code: ErrorCode.NETWORK_ERROR,
            message: freeDictResult.error || '查询失败'
          }
        })
        return
      }

      // 合并两个API的结果
      console.log(`[Dictionary] 合并结果: ${cleanWord}, 中文释义=${chineseMeaning}`)
      const result = parseResponse(cleanWord, freeDictResult.data, chineseMeaning)
      console.log(`[Dictionary] 最终结果: ${cleanWord}`, result)
      if (result) {
        saveToCache(cleanWord, 'success', result)
        resolve({
          success: true,
          data: result
        })
      } else {
        console.error(`[Dictionary] 解析失败: ${cleanWord}`)
        resolve({
          success: false,
          error: {
            code: ErrorCode.NOT_FOUND,
            message: `解析 "${cleanWord}" 失败`
          }
        })
      }
    })
  })
}

/**
 * 简单音节拆分
 */
function splitIntoSyllables(word) {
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
}

/**
 * 解析 API 响应
 * 返回固定结构: { word, phonetic, phonics, meaning, sentence, image }
 * @param {string} word - 单词
 * @param {object} data - Free Dictionary API 返回的数据
 * @param {string} chineseMeaning - 爱词霸返回的中文释义
 */
function parseResponse(word, data, chineseMeaning = '') {
  try {
    // 音标
    let phonetic = ''
    if (data.phonetic) {
      phonetic = data.phonetic
    } else if (data.phonetics && data.phonetics.length > 0) {
      const ph = data.phonetics.find(p => p.text)
      if (ph) phonetic = ph.text
    }

    // 释义：优先使用中文释义，如果没有则使用英文释义
    let meaning = ''
    if (chineseMeaning) {
      // 使用爱词霸的中文释义
      meaning = chineseMeaning
    } else if (data.meanings && data.meanings.length > 0) {
      // 降级：使用英文释义
      const meanings = []
      for (const m of data.meanings.slice(0, 3)) {
        if (m.definitions && m.definitions.length > 0) {
          const defs = m.definitions.slice(0, 2).map(d => d.definition)
          meanings.push(`${m.partOfSpeech} ${defs.join('；')}`)
        }
      }
      meaning = meanings.join(' ')
    }

    // 例句
    let sentence = ''
    if (data.meanings && data.meanings.length > 0) {
      for (const m of data.meanings) {
        if (m.definitions && m.definitions.length > 0) {
          const example = m.definitions[0].example
          if (example) {
            sentence = example
            break
          }
        }
      }
    }

    // 如果没有释义
    if (!meaning) {
      return null
    }

    // 用户添加的单词不自动生成自然拼读，保持为空（可在编辑页面手动添加）
    const phonics = []

    // 返回固定结构
    return {
      word: word,
      phonetic: phonetic || '',
      phonics: phonics,
      meaning: meaning,
      sentence: sentence || '',
      image: ''
    }
  } catch (err) {
    console.error('[Dictionary] 解析响应失败:', err)
    return null
  }
}

module.exports = {
  getDefinition
}

// 词典查询工具 - 获取单词释义、音标、例句
// 使用 Free Dictionary API（HTTPS，无需 Key）

const API_URL = 'https://api.dictionaryapi.dev/api/v2/entries/en/'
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

  // 2. 未命中，调用 API
  return new Promise((resolve) => {
    wx.request({
      url: API_URL + encodeURIComponent(cleanWord),
      method: 'GET',
      header: {
        'Content-Type': 'application/json'
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data && res.data.length > 0) {
          const result = parseResponse(cleanWord, res.data[0])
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
        } else if (res.statusCode === 404) {
          console.log(`[Dictionary] 单词未找到: ${cleanWord}`)
          saveToCache(cleanWord, 'not_found', null)
          resolve({
            success: false,
            error: {
              code: ErrorCode.NOT_FOUND,
              message: `未找到单词 "${cleanWord}"`
            }
          })
        } else {
          console.error(`[Dictionary] 查询失败: ${cleanWord}, status: ${res.statusCode}`)
          resolve({
            success: false,
            error: {
              code: ErrorCode.NOT_FOUND,
              message: `查询失败，状态码: ${res.statusCode}`
            }
          })
        }
      },
      fail: (err) => {
        console.error(`[Dictionary] 网络请求失败: ${cleanWord}`, err)
        resolve({
          success: false,
          error: {
            code: ErrorCode.NETWORK_ERROR,
            message: '网络错误，请检查网络连接'
          }
        })
      }
    })
  })
}

/**
 * 解析 API 响应
 */
function parseResponse(word, data) {
  try {
    // 音标
    let phonetic = ''
    if (data.phonetic) {
      phonetic = data.phonetic
    } else if (data.phonetics && data.phonetics.length > 0) {
      const ph = data.phonetics.find(p => p.text)
      if (ph) phonetic = ph.text
    }

    // 释义
    let meaning = ''
    if (data.meanings && data.meanings.length > 0) {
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

    return {
      word: word,
      phonetic: phonetic || '',
      meaning: meaning,
      sentence: sentence
    }
  } catch (err) {
    console.error('[Dictionary] 解析响应失败:', err)
    return null
  }
}

module.exports = {
  getDefinition
}

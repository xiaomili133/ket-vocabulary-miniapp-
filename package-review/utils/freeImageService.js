// 免费图片服务 - 使用 Unsplash API
// 官网: https://unsplash.com/developers
// 免费额度: 50次/小时，足够生成1500张（分几天生成即可）

const UNSPLASH_API_URL = 'https://api.unsplash.com/search/photos'

// 设置 Unsplash API Key
function setUnsplashKey(key) {
  wx.setStorageSync('unsplash_api_key', key)
}

// 获取 API Key
function getUnsplashKey() {
  return wx.getStorageSync('unsplash_api_key') || ''
}

/**
 * 为单词搜索免费图片
 * @param {string} word - 英文单词
 * @param {string} meaning - 中文释义（用于优化搜索）
 * @returns {Promise<string>} - 返回图片URL
 */
async function searchWordImage(word, meaning) {
  const apiKey = getUnsplashKey()

  // 如果没有API Key，返回空
  if (!apiKey) {
    console.warn('没有Unsplash API Key，跳过图片获取')
    return ''
  }

  try {
    // 构建搜索关键词（英文单词 + 简单描述）
    const searchQuery = buildSearchQuery(word, meaning)
    console.log(`搜索图片: ${word} -> "${searchQuery}"`)

    return new Promise((resolve, reject) => {
      wx.request({
        url: UNSPLASH_API_URL,
        method: 'GET',
        header: {
          'Authorization': `Client-ID ${apiKey}`
        },
        data: {
          query: searchQuery,
          per_page: 10,
          orientation: 'squarish'
        },
        success: (res) => {
          console.log(`Unsplash响应 ${word}:`, res.statusCode, res.data?.results?.length || 0)

          if (res.statusCode === 200 && res.data.results && res.data.results.length > 0) {
            // 选择第一张图片的合适尺寸
            const image = res.data.results[0]
            const imageUrl = image.urls.small || image.urls.regular || image.urls.raw
            resolve(imageUrl)
          } else if (res.statusCode === 403) {
            console.error('Unsplash API Key无效或超过限额')
            resolve('')
          } else if (res.statusCode === 401) {
            console.error('Unsplash API Key未授权')
            resolve('')
          } else {
            console.warn(`未找到 ${word} 的相关图片`)
            resolve('')
          }
        },
        fail: (err) => {
          console.error('Unsplash 请求失败:', err)
          resolve('')
        }
      })
    })
  } catch (error) {
    console.error('搜索图片失败:', error)
    return ''
  }
}

/**
 * 构建搜索关键词
 */
function buildSearchQuery(word, meaning) {
  // 根据单词类型优化搜索
  const wordLower = word.toLowerCase()

  // 基础搜索词
  let query = word

  // 添加类别修饰词以获得更好的结果
  if (isAnimal(wordLower)) {
    query = `${word} animal cute cartoon illustration`
  } else if (isFood(wordLower)) {
    query = `${word} food photo`
  } else if (isObject(wordLower)) {
    query = `${word} object isolated`
  } else if (isPlace(wordLower)) {
    query = `${word} building place`
  } else {
    // 通用搜索，添加illustration获得更适合儿童的图片
    query = `${word} illustration simple`
  }

  return query
}

// 分类判断辅助函数
function isAnimal(word) {
  const animals = ['dog', 'cat', 'bird', 'fish', 'lion', 'tiger', 'bear', 'elephant',
    'rabbit', 'mouse', 'horse', 'cow', 'pig', 'sheep', 'monkey', 'duck', 'chicken']
  return animals.includes(word)
}

function isFood(word) {
  const foods = ['apple', 'banana', 'bread', 'cake', 'egg', 'meat', 'rice', 'noodle',
    'pizza', 'hamburger', 'ice cream', 'chocolate', 'water', 'milk', 'juice']
  return foods.includes(word)
}

function isObject(word) {
  const objects = ['book', 'pen', 'pencil', 'bag', 'ball', 'car', 'bike', 'toy',
    'phone', 'computer', 'table', 'chair', 'desk', 'door', 'window']
  return objects.includes(word)
}

function isPlace(word) {
  const places = ['school', 'home', 'house', 'park', 'shop', 'store', 'hospital',
    'airport', 'station', 'library', 'restaurant', 'cinema', 'zoo']
  return places.includes(word)
}

/**
 * 批量生成单词图片
 * @param {Array} words - 单词数组 [{word, meaning}]
 * @param {Function} onProgress - 进度回调 (current, total, word, imageUrl)
 */
async function batchSearchImages(words, onProgress) {
  const results = []
  const total = words.length

  for (let i = 0; i < words.length; i++) {
    const wordItem = words[i]

    try {
      // 搜索图片
      const imageUrl = await searchWordImage(wordItem.word, wordItem.meaning)

      results.push({
        word: wordItem.word,
        image: imageUrl
      })

      if (onProgress) {
        onProgress(i + 1, total, wordItem.word, imageUrl)
      }

      // 添加延迟，避免请求过快（Unsplash免费版限制50次/小时）
      if (i < words.length - 1) {
        await sleep(1500) // 1.5秒间隔，确保安全
      }

    } catch (error) {
      console.error(`搜索 ${wordItem.word} 图片失败:`, error)
      results.push({
        word: wordItem.word,
        image: ''
      })
    }
  }

  return results
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

module.exports = {
  searchWordImage,
  batchSearchImages,
  setUnsplashKey,
  getUnsplashKey
}

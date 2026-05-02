// AI图片生成工具 - 使用 SiliconFlow API
// 官网: https://siliconflow.cn

let API_KEY = '' // 从存储或调用方获取
const API_URL = 'https://api.siliconflow.cn/v1/images/generations'

// 设置API Key
function setApiKey(key) {
  API_KEY = key
}

// 获取API Key（优先从参数，其次从存储）
function getApiKey(providedKey) {
  if (providedKey) return providedKey
  if (API_KEY) return API_KEY
  return wx.getStorageSync('siliconflow_api_key') || ''
}

/**
 * 为单词生成AI图片
 * @param {string} word - 英文单词
 * @param {string} meaning - 中文释义
 * @returns {Promise<string>} - 返回图片URL
 */
async function generateWordImage(word, meaning) {
  // 构建提示词
  const prompt = buildPrompt(word, meaning)

  try {
    const result = await callAIAPI(prompt)
    return result
  } catch (error) {
    console.error('AI图片生成失败:', error)
    // 失败时返回空，让上层使用备选方案
    return ''
  }
}

/**
 * 构建AI绘画提示词
 */
function buildPrompt(word, meaning) {
  // 只使用英文描述，避免中文被当成要生成的文字
  const wordLower = word.toLowerCase()

  // 基础提示词模板
  let prompt = `A simple, cute cartoon illustration of ${word}, flat design, bright colors, white background, children's book style, centered composition, minimal details, no text, no letters, no words`

  // 针对特定类别优化
  if (isAnimal(wordLower)) {
    prompt = `A cute cartoon ${word}, friendly expression, bright colors, simple shapes, white background, children's book illustration style, no text`
  } else if (isFood(wordLower)) {
    prompt = `A delicious cartoon ${word}, appetizing appearance, bright colors, simple flat design, white background, food icon style, children's illustration, no text`
  } else if (isObject(wordLower)) {
    prompt = `A simple cartoon illustration of a ${word}, clear outline, bright colors, white background, educational material style, easy to recognize, no text`
  } else if (isPlace(wordLower)) {
    prompt = `A cartoon scene of ${word}, simple buildings/landscape, bright sky, cheerful atmosphere, white background, children's book style, minimal details, no text`
  }

  return prompt.replace(/\s+/g, ' ').trim()
}

/**
 * 调用AI API生成图片
 */
async function callAIAPI(prompt) {
  // 检查API Key是否设置
  if (!API_KEY || API_KEY === '你的API_KEY') {
    console.warn('请先设置SiliconFlow API Key')
    return ''
  }

  return new Promise((resolve, reject) => {
    wx.request({
      url: API_URL,
      method: 'POST',
      header: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${API_KEY}`
      },
      data: {
        model: 'Qwen/Qwen-Image', // 通义千问图像生成模型
        prompt: prompt,
        image_size: '512x512', // 适合小程序的大小
        seed: Math.floor(Math.random() * 1000000), // 随机种子
        num_inference_steps: 20 // 推理步数，影响质量和速度
      },
      success: (res) => {
        if (res.statusCode === 200 && res.data.images && res.data.images[0]) {
          // 返回图片URL
          resolve(res.data.images[0].url)
        } else {
          console.error('API返回错误:', res)
          reject(new Error('API返回格式错误'))
        }
      },
      fail: (err) => {
        console.error('请求失败:', err)
        reject(err)
      }
    })
  })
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
 * 批量生成单词图片（后台生成）
 * @param {Array} words - 单词数组 [{word, meaning}]
 * @param {Function} onProgress - 进度回调 (current, total, word, imageUrl)
 */
async function batchGenerateImages(words, onProgress) {
  const results = []
  const total = words.length

  for (let i = 0; i < words.length; i++) {
    const wordItem = words[i]

    try {
      // 先生成图片
      const imageUrl = await generateWordImage(wordItem.word, wordItem.meaning)

      if (imageUrl) {
        // 下载图片到本地（小程序需要本地路径才能显示）
        const localPath = await downloadImage(imageUrl, wordItem.word)

        results.push({
          word: wordItem.word,
          image: localPath || imageUrl
        })

        if (onProgress) {
          onProgress(i + 1, total, wordItem.word, localPath || imageUrl)
        }
      } else {
        results.push({
          word: wordItem.word,
          image: ''
        })
      }

      // 添加延迟，避免请求过快
      if (i < words.length - 1) {
        await sleep(1000)
      }

    } catch (error) {
      console.error(`生成 ${wordItem.word} 图片失败:`, error)
      results.push({
        word: wordItem.word,
        image: ''
      })
    }
  }

  return results
}

/**
 * 下载网络图片到本地
 */
function downloadImage(url, word) {
  return new Promise((resolve, reject) => {
    wx.downloadFile({
      url: url,
      success: (res) => {
        if (res.statusCode === 200) {
          // 保存到本地文件系统
          const fs = wx.getFileSystemManager()
          const filePath = `${wx.env.USER_DATA_PATH}/word_${word}_${Date.now()}.jpg`

          fs.saveFile({
            tempFilePath: res.tempFilePath,
            filePath: filePath,
            success: () => resolve(filePath),
            fail: () => resolve(res.tempFilePath) // 保存失败就用临时路径
          })
        } else {
          reject(new Error('下载失败'))
        }
      },
      fail: reject
    })
  })
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

module.exports = {
  generateWordImage,
  batchGenerateImages,
  buildPrompt,
  setApiKey
}

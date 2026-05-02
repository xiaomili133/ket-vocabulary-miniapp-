// 单词图片加载器 - 读取预生成的本地图片

// 导入图片映射
let wordImageMap = {}
try {
  wordImageMap = require('../data/wordImages.json')
} catch (e) {
  console.log('未找到图片映射文件，使用默认逻辑')
}

// CDN 配置 - GitHub + jsDelivr
const CDN_CONFIG = {
  enabled: true,  // 设置为 false 可切换回本地图片
  baseUrl: 'https://cdn.jsdelivr.net/gh/xiaomili133/ket-vocabulary-images@main'
}

// 默认图片（当单词没有对应图片时）
const DEFAULT_IMAGE = '/images/default-word.png'

/**
 * 获取单词图片路径
 * @param {string} word - 英文单词
 * @returns {string} - 图片路径
 */
function getWordImage(word) {
  if (!word) return DEFAULT_IMAGE

  const wordLower = word.toLowerCase()

  // 先查映射表
  if (wordImageMap[wordLower]) {
    const imagePath = wordImageMap[wordLower]

    // 如果 CDN 启用，转换为完整 CDN URL
    if (CDN_CONFIG.enabled) {
      // 从路径中提取文件名（如 images/words/apple.jpg -> apple.jpg）
      const fileName = imagePath.split('/').pop()
      return `${CDN_CONFIG.baseUrl}/${fileName}`
    }

    return imagePath
  }

  // 尝试直接拼路径
  if (CDN_CONFIG.enabled) {
    return `${CDN_CONFIG.baseUrl}/${wordLower}.jpg`
  }
  return `/images/words/${wordLower}.jpg`
}

/**
 * 批量获取单词图片
 * @param {Array} words - 单词数组 [{word, meaning}]
 * @returns {Array} - 带图片路径的单词数组
 */
function getWordsWithImages(words) {
  return words.map(w => ({
    ...w,
    image: getWordImage(w.word)
  }))
}

/**
 * 检查单词是否有图片
 * @param {string} word - 英文单词
 * @returns {boolean}
 */
function hasWordImage(word) {
  if (!word) return false
  const wordLower = word.toLowerCase()
  return !!wordImageMap[wordLower]
}

/**
 * 获取图片加载统计
 */
function getImageStats() {
  const totalWords = require('../data/words.js').length
  const imagesWithPath = Object.keys(wordImageMap).length

  return {
    total: totalWords,
    hasImage: imagesWithPath,
    missing: totalWords - imagesWithPath
  }
}

module.exports = {
  getWordImage,
  getWordsWithImages,
  hasWordImage,
  getImageStats,
  wordImageMap
}

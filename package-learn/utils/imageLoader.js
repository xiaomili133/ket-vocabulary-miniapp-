// 单词图片获取工具

const storage = require('./storage.js')
const { generateWordImage, batchGenerateImages } = require('./aiImageGenerator.js')
const wordImageLoader = require('./wordImageLoader.js')

// CDN 配置 - GitHub + jsDelivr
const CDN_CONFIG = {
  enabled: true,
  baseUrl: 'https://cdn.jsdelivr.net/gh/xiaomili133/ket-vocabulary-images@main'
}

// 图片缓存键
const IMAGE_CACHE_KEY = 'wordImageCache'

// 获取单词图片
async function getWordImage(word, meaning) {
  // 1. 先查本地缓存
  const cache = getImageCache()
  if (cache[word]) {
    return cache[word]
  }

  // 2. 尝试获取本地图片
  const localUrl = getLocalImage(word)
  if (localUrl) {
    saveImageCache(word, localUrl)
    return localUrl
  }

  // 3. 使用AI生成图片
  const aiImageUrl = await generateWordImage(word, meaning)
  if (aiImageUrl) {
    saveImageCache(word, aiImageUrl)
    return aiImageUrl
  }

  // 4. 返回默认占位图
  return ''
}

// 测试图片 - 使用固定图片验证功能
const TEST_IMAGES = {
  'apple': 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=400&h=300&fit=crop',
  'dog': 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=300&fit=crop',
  'cat': 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=400&h=300&fit=crop',
  'book': 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=300&fit=crop',
  'car': 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=400&h=300&fit=crop',
  'school': 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=400&h=300&fit=crop',
  'water': 'https://images.unsplash.com/photo-1555412654-72a95a495858?w=400&h=300&fit=crop',
  'food': 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=400&h=300&fit=crop'
}

// 本地图片路径映射 - 使用 base64 内嵌图片，无需外部文件
const LOCAL_IMAGES = {
  // 苹果 - 红色圆形
  'apple': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMTAiIHI9IjgwIiBmaWxsPSIjZmY1NzUwIi8+PHBhdGggZD0iTTEwMCAzMCBMODAgNTAiIHN0cm9rZT0iIzY2NjY2NiIgc3Ryb2tlLXdpZHRoPSI2IiBmaWxsPSJub25lIi8+PC9zdmc+',
  // 狗 - 棕色圆形
  'dog': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMTAiIHI9IjgwIiBmaWxsPSIjOGQ2ZTYzIi8+PGNpcmNsZSBjeD0iNzAiIGN5PSI5MCIgcj0iMTAiIGZpbGw9IiMzMzMiLz48Y2lyY2xlIGN4PSIxMzAiIGN5PSI5MCIgcj0iMTAiIGZpbGw9IiMzMzMiLz48ZWxsaXBzZSBjeD0iMTAwIiBjeT0iMTIwIiByeD0iMjAiIHJ5PSIxMCIgZmlsbD0iIzMzMyIvPjwvc3ZnPg==',
  // 猫 - 黄色圆形
  'cat': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMjAiIHI9IjcwIiBmaWxsPSIjZmZjMTA3Ii8+PHBhdGggZD0iTTYwIDYwIEw4MCA5MCBMNDAgOTAgWiIgZmlsbD0iI2ZmYzEwNyIvPjxwYXRoIGQ9Ik0xNDAgNjAgTDE2MCA5MCBMMTIwIDkwIFoiIGZpbGw9IiNmZmMxMDciLz48Y2lyY2xlIGN4PSI4MCIgY3k9IjEwMCIgcj0iOCIgZmlsbD0iIzMzMyIvPjxjaXJjbGUgY3g9IjEyMCIgY3k9IjEwMCIgcj0iOCIgZmlsbD0iIzMzMyIvPjwvc3ZnPg==',
  // 书 - 蓝色矩形
  'book': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB4PSI0MCIgeT0iNDAiIHdpZHRoPSIxMjAiIGhlaWdodD0iMTQwIiBmaWxsPSIjMjE5NmYzIiByeD0iNSIvPjxsaW5lIHgxPSIxMDAiIHkxPSI1MCIgeDI9IjEwMCIgeTI9IjE3MCIgc3Ryb2tlPSIjZmZmIiBzdHJva2Utd2lkdGg9IjMiLz48L3N2Zz4=',
  // 车 - 绿色圆形
  'car': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB4PSIzMCIgeT0iODAiIHdpZHRoPSIxNDAiIGhlaWdodD0iNjAiIGZpbGw9IiM0Y2FmNTAiIHJ4PSIxMCIvPjxjaXJjbGUgY3g9IjYwIiBjeT0iMTUwIiByPSIyMCIgZmlsbD0iIzMzMyIvPjxjaXJjbGUgY3g9IjE0MCIgY3k9IjE1MCIgcj0iMjAiIGZpbGw9IiMzMzMiLz48cmVjdCB4PSI1MCIgeT0iNjAiIHdpZHRoPSI4MCIgaGVpZ2h0PSI0MCIgZmlsbD0iIzgxYjc4YSIvPjwvc3ZnPg==',
  // 水 - 蓝色波浪
  'water': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0iI2UzZjJmZCIvPjxwYXRoIGQ9Ik0wIDEwMCBRNTAgODAgMTAwIDEwMCBUMjAwIDEwMCBWMjAwIEgwIFoiIGZpbGw9IiMyMTk2ZjMiIG9wYWNpdHk9IjAuNiIvPjxwYXRoIGQ9Ik0wIDEzMCBRNTAgMTEwIDEwMCAxMzAgVDIwMCAxMzAgVjIwMCBIMCBaIiBmaWxsPSIjMjE5NmYzIiBvcGFjaXR5PSIwLjgiLz48L3N2Zz4=',
  // 食物 - 橙色圆形
  'food': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9IjgwIiBmaWxsPSIjZmY5ODAwIi8+PGNpcmNsZSBjeD0iMTAwIiBjeT0iMTAwIiByPSI1MCIgZmlsbD0iI2ZmYzEwNyIvPjwvc3ZnPg==',
  // 学校 - 红色房子
  'school': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB4PSI1MCIgeT0iMTAwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjgwIiBmaWxsPSIjZTY1NDUwIi8+PHBhdGggZD0iTTMwIDEwMCBMMTAwIDQwIEwxNzAgMTAwIFoiIGZpbGw9IiNjMTQ1NDMiLz48cmVjdCB4PSI4NSIgeT0iMTQwIiB3aWR0aD0iMzAiIGhlaWdodD0iNDAiIGZpbGw9IiM3OTU1NDgiLz48L3N2Zz4=',
  // 光晕 - 黄色星形
  'halo': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9IjcwIiBmaWxsPSIjZmZlZTQ1IiBvcGFjaXR5PSIwLjgiLz48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9IjUwIiBmaWxsPSIjZmZmZmZmIiBvcGFjaXR5PSIwLjkiLz48Y2lyY2xlIGN4PSIxMDAiIGN5PSIxMDAiIHI9IjMwIiBmaWxsPSIjZmZlZTQ1Ii8+PC9zdmc+',
  // 妈妈 - 粉色人像
  'mama': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSI3MCIgcj0iNDAiIGZpbGw9IiNmOGJiZDkiLz48ZWxsaXBzZSBjeD0iMTAwIiBjeT0iMTYwIiByeD0iNjAiIHJ5PSI3MCIgZmlsbD0iI2U5MWU2MyIvPjwvc3ZnPg==',
  // 纸 - 白色矩形
  'paper': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB4PSI0MCIgeT0iMzAiIHdpZHRoPSIxMjAiIGhlaWdodD0iMTQwIiBmaWxsPSIjZmZmIiBzdHJva2U9IiNjY2MiIHN0cm9rZS13aWR0aD0iMiIvPjxsaW5lIHgxPSI2MCIgeTE9IjYwIiB4Mj0iMTQwIiB5Mj0iNjAiIHN0cm9rZT0iI2RkZCIvPjxsaW5lIHgxPSI2MCIgeTE9IjgwIiB4Mj0iMTQwIiB5Mj0iODAiIHN0cm9rZT0iI2RkZCIvPjxsaW5lIHgxPSI2MCIgeTE9IjEwMCIgeDI9IjE0MCIgeTI9IjEwMCIgc3Ryb2tlPSIjZGRkIi8+PC9zdmc+',
  // 爸爸 - 蓝色人像
  'papa': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48Y2lyY2xlIGN4PSIxMDAiIGN5PSI3MCIgcj0iNDAiIGZpbGw9IiM5MGM1ZTkiLz48ZWxsaXBzZSBjeD0iMTAwIiBjeT0iMTYwIiByeD0iNjAiIHJ5PSI3MCIgZmlsbD0iIzIxOTZmMyIvPjwvc3ZnPg=='
}

// 获取本地图片
function getLocalImage(word) {
  // 1. 优先使用 CDN URL（从 wordImageLoader 获取）
  if (wordImageLoader.hasWordImage(word)) {
    return wordImageLoader.getWordImage(word)
  }

  // 2. 检查 LOCAL_IMAGES（测试图片，兜底）
  if (LOCAL_IMAGES[word.toLowerCase()]) {
    return LOCAL_IMAGES[word.toLowerCase()]
  }

  // 3. 尝试直接生成 CDN URL
  if (CDN_CONFIG.enabled) {
    return `${CDN_CONFIG.baseUrl}/${word.toLowerCase()}.jpg`
  }

  return ''
}

// 使用百度翻译 API 获取图片（需要申请 AppID 和 Key）
async function getBaiduTranslateImage(word) {
  // 百度翻译 API 需要申请，这里预留接口
  // 申请地址：https://fanyi-api.baidu.com/
  // 部分单词会返回图片 URL
  return ''
}

// AI 生成图片（文心一格/通义万相，约 0.02元/张）
async function generateAIImage(word, meaning) {
  // 预留 AI 生成接口
  // 可以接入百度文心一格或阿里通义万相
  const prompt = `A simple illustration of "${word}" (${meaning}), cartoon style, white background, suitable for children education`
  console.log('AI 生成提示词:', prompt)
  // 实际调用需要接入相应 API
  return ''
}

// 获取本地缓存
function getImageCache() {
  return wx.getStorageSync(IMAGE_CACHE_KEY) || {}
}

// 保存图片缓存
function saveImageCache(word, url) {
  const cache = getImageCache()
  cache[word] = url
  wx.setStorageSync(IMAGE_CACHE_KEY, cache)
}

// 批量预加载图片（用于后台生成）
async function preloadWordsImages(words) {
  const results = []
  for (const word of words) {
    const imageUrl = await getWordImage(word.word, word.meaning)
    results.push({
      word: word.word,
      image: imageUrl
    })
  }
  return results
}

module.exports = {
  getWordImage,
  getLocalImage,
  generateAIImage,
  preloadWordsImages,
  getImageCache,
  saveImageCache,
  batchGenerateImages // 导出批量生成功能
}

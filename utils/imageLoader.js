// 单词图片获取工具

// 图片缓存键
const IMAGE_CACHE_KEY = 'wordImageCache'

// GitHub 原始链接配置（无需配置域名，直接可用）
const GITHUB_USER = 'xiaomili133'
const GITHUB_REPO = 'ket-vocabulary-images'
const GITHUB_BRANCH = 'main'
const GITHUB_RAW_URL = `https://raw.githubusercontent.com/${GITHUB_USER}/${GITHUB_REPO}/${GITHUB_BRANCH}`

console.log('GITHUB_RAW_URL:', GITHUB_RAW_URL)

// 从 GitHub 获取图片 URL（永久有效）
function getCloudImageUrl(word) {
  if (!word) {
    console.log('getCloudImageUrl: word is empty')
    return ''
  }
  // 使用原始单词（保持大小写和空格），GitHub 文件名区分大小写
  // encodeURIComponent 会正确处理空格为 %20
  const encodedWord = encodeURIComponent(word)
  const url = `${GITHUB_RAW_URL}/${encodedWord}.jpg`
  console.log('getCloudImageUrl for word:', word, 'encoded:', encodedWord, 'URL:', url)
  return url
}

// 获取单词图片
function getWordImage(word, meaning) {
  if (!word) return ''

  // 1. 先查本地缓存
  const cache = getImageCache()
  if (cache[word]) {
    return cache[word]
  }

  // 2. 获取云存储固定 URL
  const imageUrl = getLocalImage(word)
  if (imageUrl) {
    saveImageCache(word, imageUrl)
    return imageUrl
  }

  // 3. 返回空（让页面显示占位图）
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

// 获取本地图片（同步返回云存储固定 URL）
function getLocalImage(word) {
  if (!word) return ''

  // 使用原始单词（保持大小写和空格），GitHub 文件名区分大小写
  // encodeURIComponent 会正确处理空格为 %20
  const imageUrl = getCloudImageUrl(word)
  console.log('getLocalImage for word:', word, 'URL:', imageUrl)
  return imageUrl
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

module.exports = {
  getWordImage,
  getLocalImage,
  getImageCache,
  saveImageCache
}

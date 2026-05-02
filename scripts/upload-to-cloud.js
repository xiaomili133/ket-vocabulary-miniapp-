/**
 * 批量上传图片到微信云存储
 * 运行方式：在微信开发者工具控制台中执行
 */

const fs = wx.getFileSystemManager()
const cloud = wx.cloud

// 云存储路径前缀
const CLOUD_BASE_PATH = 'words/'

// 本地图片目录（相对于小程序根目录）
const LOCAL_IMAGE_DIR = '/images/words/'

// 获取所有单词图片文件列表
function getLocalImageFiles() {
  try {
    // 读取本地图片目录
    const files = fs.readdirSync(`${wx.env.USER_DATA_PATH}/images/words`)
    return files.filter(f => f.endsWith('.jpg') || f.endsWith('.png'))
  } catch (e) {
    console.error('读取本地图片目录失败:', e)
    // 备选：从 wordImages.json 获取列表
    const wordImages = require('../data/wordImages.json')
    return Object.keys(wordImages).map(word => `${word}.jpg`)
  }
}

// 上传单张图片
async function uploadImage(fileName) {
  const localPath = `${LOCAL_IMAGE_DIR}${fileName}`
  const cloudPath = `${CLOUD_BASE_PATH}${fileName}`

  try {
    const res = await wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: localPath
    })
    console.log(`上传成功: ${fileName} -> ${res.fileID}`)
    return { success: true, fileName, fileID: res.fileID }
  } catch (e) {
    console.error(`上传失败: ${fileName}`, e)
    return { success: false, fileName, error: e.message }
  }
}

// 批量上传
async function batchUpload() {
  console.log('开始批量上传图片到微信云存储...')

  // 初始化云开发
  if (!cloud.inited) {
    wx.cloud.init({
      env: 'your-env-id', // 替换为你的云开发环境ID
      traceUser: true
    })
  }

  const files = getLocalImageFiles()
  console.log(`共找到 ${files.length} 张图片待上传`)

  const results = []
  const mapping = {}

  // 分批上传，避免同时上传过多
  const batchSize = 10
  for (let i = 0; i < files.length; i += batchSize) {
    const batch = files.slice(i, i + batchSize)
    console.log(`正在上传第 ${i + 1} 到 ${Math.min(i + batchSize, files.length)} 张...`)

    const batchResults = await Promise.all(batch.map(uploadImage))
    results.push(...batchResults)

    // 记录成功的映射关系
    batchResults.forEach(r => {
      if (r.success) {
        const word = r.fileName.replace('.jpg', '').replace('.png', '')
        mapping[word] = r.fileID
      }
    })

    // 延迟一下，避免请求过快
    if (i + batchSize < files.length) {
      await new Promise(resolve => setTimeout(resolve, 1000))
    }
  }

  // 保存映射关系到本地存储
  wx.setStorageSync('wordImageCloudMapping', mapping)

  // 生成结果报告
  const successCount = results.filter(r => r.success).length
  const failCount = results.filter(r => !r.success).length

  console.log('上传完成!')
  console.log(`成功: ${successCount} 张`)
  console.log(`失败: ${failCount} 张`)

  if (failCount > 0) {
    console.log('失败的文件:', results.filter(r => !r.success).map(r => r.fileName))
  }

  return { successCount, failCount, mapping }
}

// 导出供外部调用
module.exports = { batchUpload }

// 如果直接运行
if (typeof window !== 'undefined') {
  batchUpload()
}

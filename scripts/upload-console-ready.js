/**
 * 微信云存储图片批量上传工具
 * 复制此代码到微信开发者工具控制台运行
 */

(async function() {
  console.log('========================================')
  console.log('  微信云存储图片批量上传工具')
  console.log('========================================')

  // ==================== 配置 ====================
  const CONFIG = {
    // 替换为你的云开发环境 ID
    env: 'cloudbase-d7g8hrr4ydd6e5ae5',

    // 云存储路径
    cloudPath: 'words/',

    // 本地图片路径映射（从 wordImages.json）
    wordImages: require('../data/wordImages.json')
  }

  // 检查配置
  if (CONFIG.env === 'your-env-id-here') {
    console.error('错误：请先修改脚本中的 env 为你的云开发环境 ID')
    console.log('获取方式：微信开发者工具 → 云开发 → 设置 → 环境设置 → 环境 ID')
    return
  }

  // ==================== 初始化云开发 ====================
  console.log('正在初始化云开发...')
  wx.cloud.init({
    env: CONFIG.env,
    traceUser: true
  })
  console.log('云开发初始化成功！\n')

  // ==================== 上传函数 ====================

  // 上传单张图片
  async function uploadImage(word, imageName) {
    const localPath = `/images/words/${imageName}`
    const cloudFileName = `${CONFIG.cloudPath}${imageName}`

    try {
      const res = await wx.cloud.uploadFile({
        cloudPath: cloudFileName,
        filePath: localPath
      })

      console.log(`✓ ${word} -> ${res.fileID}`)
      return {
        success: true,
        word: word,
        fileID: res.fileID
      }
    } catch (error) {
      console.error(`✗ ${word} 上传失败:`, error.message || error)
      return {
        success: false,
        word: word,
        error: error.message || error
      }
    }
  }

  // ==================== 批量上传 ====================

  async function batchUpload() {
    const words = Object.keys(CONFIG.wordImages)
    console.log(`共找到 ${words.length} 个单词需要上传\n`)

    const mapping = {}
    const failed = []

    // 分批上传，每批 5 个
    const batchSize = 5
    for (let i = 0; i < words.length; i += batchSize) {
      const batch = words.slice(i, i + batchSize)
      console.log(`\n[${i + 1}-${Math.min(i + batchSize, words.length)}/${words.length}] 上传中...`)

      const results = await Promise.all(
        batch.map(word => uploadImage(word, CONFIG.wordImages[word]))
      )

      results.forEach(r => {
        if (r.success) {
          mapping[r.word.toLowerCase()] = r.fileID
        } else {
          failed.push(r.word)
        }
      })

      // 延迟，避免请求过快
      if (i + batchSize < words.length) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }

    // ==================== 保存结果 ====================
    console.log('\n\n========================================')
    console.log('  上传完成！')
    console.log('========================================')
    console.log(`成功: ${Object.keys(mapping).length} 张`)
    console.log(`失败: ${failed.length} 张`)

    if (failed.length > 0) {
      console.log('\n失败的单词:', failed)
    }

    // 保存到本地存储
    wx.setStorageSync('wordImageCloudMapping', mapping)
    console.log('\n映射关系已保存到本地存储')

    // 打印前 5 个作为示例
    const entries = Object.entries(mapping)
    console.log(`\n示例 (前 5 个):`)
    entries.slice(0, 5).forEach(([word, fileID]) => {
      console.log(`  ${word}: ${fileID}`)
    })

    return { mapping, failed }
  }

  // 开始上传
  batchUpload()

})()

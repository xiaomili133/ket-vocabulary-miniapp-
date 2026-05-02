// 批量生成单词图片脚本（开发者使用）
// 运行: node scripts/generate-images.js
// 支持断点续传（中断后重新运行会自动跳过已下载的）

const fs = require('fs')
const path = require('path')
const https = require('https')

// 配置
const CONFIG = {
  // Unsplash Access Key（必填）- 请替换为你自己的 Key
  // 获取地址：https://unsplash.com/developers
  UNSPLASH_KEY: 'YOUR_UNSPLASH_ACCESS_KEY_HERE',

  // 图片保存目录
  OUTPUT_DIR: path.join(__dirname, '../images/words'),

  // 并发数（控制请求速度）
  CONCURRENCY: 3, // 降低并发，避免触发限制

  // 每个单词之间的延迟(ms)
  DELAY: 2000, // 2秒间隔，每小时约1800秒/2=900次，但限制是50次/小时，所以更安全

  // 图片尺寸
  IMAGE_SIZE: '400x400'
}

// 从words.js导入单词列表
const words = require('../data/words.js')

// 进度文件路径
const PROGRESS_FILE = path.join(__dirname, '.download-progress.json')

// 读取进度
function loadProgress() {
  try {
    if (fs.existsSync(PROGRESS_FILE)) {
      return JSON.parse(fs.readFileSync(PROGRESS_FILE, 'utf8'))
    }
  } catch (e) {}
  return { completed: [], failed: [] }
}

// 保存进度
function saveProgress(progress) {
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2))
}

// 确保输出目录存在
function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

// 检查图片是否已存在
function imageExists(word) {
  const outputPath = path.join(CONFIG.OUTPUT_DIR, `${word}.jpg`)
  return fs.existsSync(outputPath)
}

// 下载图片
function downloadImage(url, outputPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(outputPath)
    https.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`HTTP ${response.statusCode}`))
        return
      }
      response.pipe(file)
      file.on('finish', () => {
        file.close()
        resolve(outputPath)
      })
    }).on('error', reject)
  })
}

// 从Unsplash搜索图片
async function searchUnsplash(word) {
  const query = encodeURIComponent(word)
  const url = `https://api.unsplash.com/search/photos?query=${query}&per_page=1&orientation=squarish`

  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: {
        'Authorization': `Client-ID ${CONFIG.UNSPLASH_KEY}`
      }
    }, (res) => {
      let data = ''
      res.on('data', chunk => data += chunk)
      res.on('end', () => {
        try {
          const json = JSON.parse(data)
          if (json.results && json.results.length > 0) {
            const image = json.results[0]
            resolve({
              url: image.urls.small,
              thumb: image.urls.thumb,
              description: image.description || image.alt_description
            })
          } else {
            resolve(null)
          }
        } catch (e) {
          reject(e)
        }
      })
    }).on('error', reject)
  })
}


// 主函数
async function main() {
  // 检查配置
  if (CONFIG.UNSPLASH_KEY === 'YOUR_UNSPLASH_ACCESS_KEY_HERE') {
    console.error('❌ 请先设置 UNSPLASH_KEY')
    console.log('1. 访问 https://unsplash.com/developers 获取 Access Key')
    console.log('2. 修改本文件中的 UNSPLASH_KEY 配置')
    process.exit(1)
  }

  ensureDir(CONFIG.OUTPUT_DIR)

  // 加载进度
  const progress = loadProgress()
  console.log(`📊 已下载: ${progress.completed.length} 个, 失败: ${progress.failed.length} 个\n`)

  // 过滤出需要下载的单词
  const wordsToDownload = words.filter(w => {
    // 跳过已完成的
    if (progress.completed.includes(w.word)) return false
    // 跳过已存在的文件
    if (imageExists(w.word)) {
      progress.completed.push(w.word)
      return false
    }
    return true
  })

  const total = words.length
  const remaining = wordsToDownload.length

  console.log(`📥 开始下载图片...`)
  console.log(`总单词数: ${total}`)
  console.log(`已完成: ${total - remaining}`)
  console.log(`待下载: ${remaining}`)
  console.log(`预估时间: ${Math.ceil(remaining / 50)} 小时（按每小时50张计算）`)
  console.log(`输出目录: ${CONFIG.OUTPUT_DIR}\n`)

  if (remaining === 0) {
    console.log('✅ 所有图片已下载完成！')
    generateMappingFileFromDisk()
    process.exit(0)
  }

  // 分批处理
  for (let i = 0; i < wordsToDownload.length; i += CONFIG.CONCURRENCY) {
    const batch = wordsToDownload.slice(i, i + CONFIG.CONCURRENCY)
    const currentBatch = Math.floor(i / CONFIG.CONCURRENCY) + 1
    const totalBatches = Math.ceil(wordsToDownload.length / CONFIG.CONCURRENCY)

    console.log(`\n📦 批次 ${currentBatch}/${totalBatches} (${batch.length} 个单词)`)

    await Promise.all(batch.map(async (wordObj, index) => {
      const word = wordObj.word
      const current = progress.completed.length + i + index + 1

      try {
        process.stdout.write(`  [${current}/${total}] ${word}... `)

        // 搜索图片
        const result = await searchUnsplash(word)

        if (!result) {
          console.log('⚠️ 未找到')
          if (!progress.failed.includes(word)) {
            progress.failed.push(word)
          }
          return
        }

        // 下载图片
        const outputPath = path.join(CONFIG.OUTPUT_DIR, `${word}.jpg`)
        await downloadImage(result.url, outputPath)

        console.log('✓')
        progress.completed.push(word)

      } catch (error) {
        console.log(`✗ ${error.message}`)
        if (!progress.failed.includes(word)) {
          progress.failed.push(word)
        }
      }
    }))

    // 保存进度
    saveProgress(progress)
    console.log(`  💾 进度已保存（已完成 ${progress.completed.length}/${total}）`)

    // 延迟，避免请求过快（Unsplash演示模式限制50次/小时）
    if (i + CONFIG.CONCURRENCY < wordsToDownload.length) {
      console.log(`  ⏳ 等待 ${CONFIG.DELAY/1000} 秒...`)
      await new Promise(r => setTimeout(r, CONFIG.DELAY))
    }
  }

  // 最终统计
  console.log(`\n========== 下载完成 ==========`)
  console.log(`✅ 成功: ${progress.completed.length} 个`)
  console.log(`❌ 失败: ${progress.failed.length} 个`)
  console.log(`==============================\n`)

  // 生成映射文件
  generateMappingFileFromDisk()

  // 输出失败的单词
  if (progress.failed.length > 0) {
    console.log('以下单词下载失败，可以重新运行脚本重试:')
    progress.failed.forEach(w => console.log(`  - ${w}`))
  }

  // 删除进度文件（如果全部完成）
  if (progress.failed.length === 0 && fs.existsSync(PROGRESS_FILE)) {
    fs.unlinkSync(PROGRESS_FILE)
    console.log('\n🎉 全部完成！进度文件已清理。')
  }
}

// 从已下载的文件生成映射
function generateMappingFileFromDisk() {
  const mapping = {}
  const files = fs.readdirSync(CONFIG.OUTPUT_DIR)

  files.filter(f => f.endsWith('.jpg')).forEach(file => {
    const word = file.replace('.jpg', '')
    mapping[word] = `images/words/${file}`
  })

  const mappingPath = path.join(__dirname, '../data/wordImages.json')
  fs.writeFileSync(mappingPath, JSON.stringify(mapping, null, 2))
  console.log(`📝 映射文件已生成: ${mappingPath} (${Object.keys(mapping).length} 个单词)`)
}

// 运行
main().catch(console.error)

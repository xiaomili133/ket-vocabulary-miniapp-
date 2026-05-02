// 数据验证脚本
// 运行: npm run validate

const fs = require('fs')
const path = require('path')

console.log('🔍 开始数据验证...\n')

const errors = []
const warnings = []

// 1. 检查词汇数据
console.log('1. 检查词汇数据...')
try {
  const words = require('../data/words.js')

  if (!Array.isArray(words)) {
    errors.push('words.js 必须导出数组')
  } else {
    console.log(`   ✓ 共有 ${words.length} 个单词`)

    // 检查必需字段
    const requiredFields = ['word', 'phonetic', 'meaning', 'sentence']
    words.forEach((w, index) => {
      requiredFields.forEach(field => {
        if (!w[field]) {
          errors.push(`单词 #${index}: 缺少 ${field} 字段`)
        }
      })
    })

    // 检查重复
    const wordSet = new Set()
    words.forEach(w => {
      if (wordSet.has(w.word)) {
        errors.push(`重复单词: ${w.word}`)
      }
      wordSet.add(w.word)
    })

    // 检查图片路径
    let withImage = 0
    words.forEach(w => {
      if (w.image) {
        withImage++
        if (!w.image.startsWith('images/') && !w.image.startsWith('/images/')) {
          warnings.push(`${w.word}: 图片路径格式可能不正确: ${w.image}`)
        }
      }
    })
    console.log(`   ✓ ${withImage} 个单词有图片 (${Math.round(withImage/words.length*100)}%)`)
  }
} catch (e) {
  errors.push(`无法加载 words.js: ${e.message}`)
}

// 2. 检查图片文件
console.log('2. 检查图片文件...')
const imageDir = path.join(__dirname, '../images/words')
if (fs.existsSync(imageDir)) {
  const images = fs.readdirSync(imageDir).filter(f => f.endsWith('.jpg'))
  console.log(`   ✓ 共有 ${images.length} 张图片`)
} else {
  warnings.push('图片目录不存在: images/words/')
}

// 3. 检查敏感信息
console.log('3. 检查敏感信息...')
const suspiciousFiles = ['scripts/generate-images.js']
suspiciousFiles.forEach(file => {
  const filePath = path.join(__dirname, '..', file)
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8')
    // 检查是否有类似 API Key 的字符串（20位以上字母数字组合）
    const apiKeyPattern = /['"][a-zA-Z0-9_-]{20,}['"]/g
    const matches = content.match(apiKeyPattern)
    if (matches) {
      matches.forEach(match => {
        if (!match.includes('YOUR_') && !match.includes('example')) {
          warnings.push(`${file}: 可能包含硬编码密钥: ${match.substring(0, 20)}...`)
        }
      })
    }
  }
})

// 4. 输出结果
console.log('\n' + '='.repeat(50))
if (errors.length === 0 && warnings.length === 0) {
  console.log('✅ 验证通过！')
  process.exit(0)
} else {
  if (errors.length > 0) {
    console.log(`❌ 发现 ${errors.length} 个错误:`)
    errors.forEach(e => console.log(`   - ${e}`))
  }
  if (warnings.length > 0) {
    console.log(`⚠️  发现 ${warnings.length} 个警告:`)
    warnings.forEach(w => console.log(`   - ${w}`))
  }
  process.exit(errors.length > 0 ? 1 : 0)
}

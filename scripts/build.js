// 构建脚本
// 运行: npm run build

const fs = require('fs')
const path = require('path')

console.log('🔨 开始构建...\n')

// 1. 创建生成目录
const generatedDir = path.join(__dirname, '../data/generated')
if (!fs.existsSync(generatedDir)) {
  fs.mkdirSync(generatedDir, { recursive: true })
}

// 2. 加载所有扩展词汇
console.log('1. 加载词汇数据...')
const words = require('../data/words.js')
console.log(`   ✓ 加载了 ${words.length} 个单词`)

// 3. 验证数据
console.log('2. 验证数据...')
const uniqueWords = [...new Map(words.map(w => [w.word, w])).values()]
if (uniqueWords.length !== words.length) {
  console.error(`   ❌ 发现 ${words.length - uniqueWords.length} 个重复单词`)
  process.exit(1)
}
console.log('   ✓ 无重复单词')

// 4. 统计信息
const withImage = words.filter(w => w.image).length
console.log(`   ✓ ${withImage} 个单词有图片 (${Math.round(withImage/words.length*100)}%)`)

// 5. 生成统计报告
const report = {
  generatedAt: new Date().toISOString(),
  totalWords: words.length,
  withImage: withImage,
  withoutImage: words.length - withImage
}

fs.writeFileSync(
  path.join(generatedDir, 'build-report.json'),
  JSON.stringify(report, null, 2)
)

console.log('\n' + '='.repeat(50))
console.log('✅ 构建完成!')
console.log(`   总计: ${words.length} 个单词`)
console.log(`   图片: ${withImage} 个`)
console.log(`   缺失: ${words.length - withImage} 个`)

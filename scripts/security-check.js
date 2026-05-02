// 安全检查脚本
// 运行: npm run security-check

const fs = require('fs')
const path = require('path')

console.log('🔐 开始安全检查...\n')

const errors = []
const warnings = []

// 1. 检查 .gitignore
console.log('1. 检查 .gitignore...')
const gitignorePath = path.join(__dirname, '..', '.gitignore')
if (fs.existsSync(gitignorePath)) {
  const gitignore = fs.readFileSync(gitignorePath, 'utf8')
  const requiredPatterns = ['.env', 'node_modules/', 'images/words/']

  requiredPatterns.forEach(pattern => {
    if (!gitignore.includes(pattern)) {
      warnings.push(`.gitignore 缺少: ${pattern}`)
    }
  })
  console.log('   ✓ .gitignore 检查完成')
} else {
  errors.push('缺少 .gitignore 文件')
}

// 2. 检查环境变量文件
console.log('2. 检查环境变量...')
const envPath = path.join(__dirname, '..', '.env')
const envExamplePath = path.join(__dirname, '..', '.env.example')

if (fs.existsSync(envPath)) {
  console.log('   ⚠️  发现 .env 文件，确保它已在 .gitignore 中')
}

if (!fs.existsSync(envExamplePath)) {
  warnings.push('缺少 .env.example 模板文件')
}

// 3. 扫描代码中的敏感信息
console.log('3. 扫描代码中的敏感信息...')
const jsFiles = [
  'scripts/generate-images.js',
  'utils/aiImageGenerator.js',
  'utils/freeImageService.js'
]

const suspiciousPatterns = [
  { pattern: /['"][a-zA-Z0-9_-]{30,}['"]/g, name: '可能的 API Key' },
  { pattern: /password\s*[:=]\s*['"][^'"]+['"]/gi, name: '硬编码密码' },
  { pattern: /secret\s*[:=]\s*['"][^'"]+['"]/gi, name: '硬编码 Secret' }
]

jsFiles.forEach(file => {
  const filePath = path.join(__dirname, '..', file)
  if (fs.existsSync(filePath)) {
    const content = fs.readFileSync(filePath, 'utf8')

    suspiciousPatterns.forEach(({ pattern, name }) => {
      const matches = content.match(pattern)
      if (matches) {
        matches.forEach(match => {
          // 排除占位符
          if (!match.includes('YOUR_') &&
              !match.includes('example') &&
              !match.includes('placeholder')) {
            errors.push(`${file}: 发现 ${name}: ${match.substring(0, 30)}...`)
          }
        })
      }
    })
  }
})

// 4. 输出结果
console.log('\n' + '='.repeat(50))
if (errors.length === 0 && warnings.length === 0) {
  console.log('✅ 安全检查通过！')
  console.log('   未发现敏感信息泄露风险')
} else {
  if (errors.length > 0) {
    console.log(`❌ 发现 ${errors.length} 个安全问题:`)
    errors.forEach(e => console.log(`   - ${e}`))
  }
  if (warnings.length > 0) {
    console.log(`⚠️  发现 ${warnings.length} 个警告:`)
    warnings.forEach(w => console.log(`   - ${w}`))
  }
}

process.exit(errors.length > 0 ? 1 : 0)

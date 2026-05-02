# 小程序开发指南

> 基于 KET 词汇小程序开发经验的复盘总结

## 🎯 核心原则

```
1. 先设计数据流，再写代码
2. 先写测试，再实现功能
3. 先 commit，再改下一个功能
```

---

## 📁 推荐目录结构

```
project/
├── README.md                 # 项目说明
├── DEVELOPMENT_GUIDE.md      # 本文件
├── package.json              # npm 脚本和依赖
├── .gitignore               # Git 忽略规则
├── .env.example             # 环境变量模板
│
├── data/                    # 数据文件
│   ├── sources/            # 源数据（手写维护）
│   │   ├── core.json
│   │   ├── extended-1.json
│   │   └── ...
│   ├── generated/          # 生成数据（不入版本库）
│   │   └── words-final.json
│   └── images-map.json     # 图片映射
│
├── images/                 # 图片资源
│   └── words/             # 单词图片（不入版本库）
│
├── pages/                 # 小程序页面
├── utils/                 # 工具函数
│
└── scripts/              # 构建脚本
    ├── build.js          # 主构建脚本
    ├── validate.js       # 数据验证
    ├── download-images.js # 图片下载
    └── dev.js            # 开发模式
```

---

## 🚀 快速开始

### 1. 初始化项目

```bash
# 初始化 Git
git init

# 创建初始提交
git add .
git commit -m "feat: 初始化项目"

# 安装依赖
npm install
```

### 2. 配置环境变量

```bash
# 复制模板
cp .env.example .env

# 编辑 .env 填入你的密钥
UNSPLASH_KEY=your_key_here
```

### 3. 生成数据

```bash
# 构建词汇数据
npm run build

# 验证数据完整性
npm run validate
```

### 4. 下载图片（如有需要）

```bash
# 批量下载单词图片
npm run download:images
```

---

## 📝 开发流程

### 阶段 1：准备（1 小时）

- [ ] 初始化 Git 仓库
- [ ] 创建 README.md 记录技术决策
- [ ] 搭建目录结构
- [ ] 配置 ESLint + Prettier
- [ ] 创建 .gitignore
- [ ] 安装测试框架 Jest

### 阶段 2：数据架构（2 小时）

- [ ] 设计数据接口类型
- [ ] 创建源数据目录（`data/sources/`）
- [ ] 编写数据构建脚本（`scripts/build.js`）
- [ ] 编写数据验证脚本（`scripts/validate.js`）
- [ ] 运行测试确保 100% 通过

### 阶段 3：功能开发（循环）

```bash
# 1. 创建功能分支
git checkout -b feature/xxx

# 2. 先写测试
# __tests__/xxx.test.js

# 3. 实现功能
# pages/xxx/xxx.js

# 4. 运行测试
npm test

# 5. 手动验证（真机/开发者工具）

# 6. 提交
git add .
git commit -m "feat: 添加 xxx 功能"

# 7. 合并到 main
git checkout main
git merge feature/xxx
```

### 阶段 4：发布前检查

- [ ] 运行 `npm run security-check` 检查密钥泄露
- [ ] 运行 `npm run validate` 验证数据完整性
- [ ] 运行 `npm test` 确保所有测试通过
- [ ] 真机全面测试
- [ ] 清理构建产物重新生成
- [ ] 更新版本号

---

## 🔧 关键配置文件

### .gitignore

```gitignore
# 生成文件
data/generated/
scripts/.download-progress.json
image-generation.log
loop-download.log

# 图片资源（大文件）
images/words/*.jpg

# 敏感信息
.env

# 依赖
node_modules/

# 编辑器
.idea/
.vscode/
*.swp
*.swo

# 系统文件
.DS_Store
Thumbs.db
```

### .env.example

```bash
# Unsplash API Key（图片下载）
# 获取地址：https://unsplash.com/developers
UNSPLASH_KEY=your_unsplash_access_key_here

# 环境
development
```

### package.json 脚本

```json
{
  "scripts": {
    "dev": "node scripts/dev.js",
    "build": "node scripts/build.js",
    "test": "jest",
    "lint": "eslint .",
    "format": "prettier --write .",
    "validate": "node scripts/validate.js",
    "download:images": "node scripts/download-images.js",
    "security-check": "node scripts/security-check.js",
    "precommit": "npm run lint && npm run test && npm run validate"
  },
  "devDependencies": {
    "jest": "^29.0.0",
    "eslint": "^8.0.0",
    "prettier": "^3.0.0",
    "husky": "^8.0.0"
  }
}
```

---

## 🧪 测试规范

### 数据验证测试

```javascript
// __tests__/data.test.js
const words = require('../data/generated/words-final.json');
const fs = require('fs');
const path = require('path');

describe('词汇数据验证', () => {
  test('所有单词都有必需字段', () => {
    words.forEach(w => {
      expect(w.word).toBeDefined();
      expect(w.phonetic).toBeDefined();
      expect(w.meaning).toBeDefined();
      expect(w.sentence).toBeDefined();
    });
  });

  test('图片路径格式正确', () => {
    words.forEach(w => {
      if (w.image) {
        expect(w.image).toMatch(/^images\/words\/\w+\.jpg$/);
      }
    });
  });

  test('无重复单词', () => {
    const unique = new Set(words.map(w => w.word));
    expect(unique.size).toBe(words.length);
  });

  test('所有图片文件存在', () => {
    const imageDir = path.join(__dirname, '../images/words');

    words.forEach(w => {
      if (w.image) {
        const imagePath = path.join(__dirname, '..', w.image);
        expect(fs.existsSync(imagePath)).toBe(true);
      }
    });
  });
});
```

### 安全扫描测试

```javascript
// __tests__/security.test.js
const fs = require('fs');
const path = require('path');

describe('安全检查', () => {
  test('代码中不包含硬编码密钥', () => {
    const forbiddenPatterns = [
      /['"][a-zA-Z0-9_-]{20,}['"]/g,  // 可能的 API Key
      /password\s*[=:]\s*['"]/gi,
      /secret\s*[=:]\s*['"]/gi,
    ];

    const jsFiles = glob.sync('**/*.js', { ignore: ['node_modules/**'] });

    jsFiles.forEach(file => {
      const content = fs.readFileSync(file, 'utf8');
      forbiddenPatterns.forEach(pattern => {
        expect(content).not.toMatch(pattern);
      });
    });
  });

  test('.env 文件在 .gitignore 中', () => {
    const gitignore = fs.readFileSync('.gitignore', 'utf8');
    expect(gitignore).toContain('.env');
  });
});
```

---

## 📊 数据管理规范

### 源数据格式

```json
// data/sources/core.json
[
  {
    "word": "apple",
    "phonetic": "/ˈæpl/",
    "phonics": ["ap", "ple"],
    "meaning": "苹果",
    "sentence": "An apple a day."
  }
]
```

### 构建脚本示例

```javascript
// scripts/build.js
const fs = require('fs');
const path = require('path');

// 1. 加载所有源数据
const sources = [
  require('../data/sources/core.json'),
  require('../data/sources/extended-1.json'),
  // ...
];

// 2. 合并去重
const allWords = sources.flat();
const uniqueWords = [...new Map(allWords.map(w => [w.word, w])).values()];

// 3. 添加图片路径
const imageMap = require('../data/images-map.json');
const wordsWithImages = uniqueWords.map(w => ({
  ...w,
  image: imageMap[w.word] || ''
}));

// 4. 验证
if (wordsWithImages.length !== uniqueWords.length) {
  console.error('数据验证失败：存在重复单词');
  process.exit(1);
}

// 5. 输出
const outputPath = path.join(__dirname, '../data/generated/words-final.json');
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(wordsWithImages, null, 2));

console.log(`✅ 构建完成: ${wordsWithImages.length} 个单词`);
```

---

## ⚠️ 常见陷阱 & 解决方案

### 陷阱 1：小程序 require JSON

**问题：** 小程序不支持 `require('./data.json')`

**解决：**
- 构建时将 JSON 转为 JS 文件
- 或使用 `wx.getFileSystemManager().readFile`

### 陷阱 2：图片路径解析

**问题：** `/images/xxx` 在子页面解析错误

**解决：**
- 使用绝对路径 `/images/words/xxx.jpg`
- 或使用 `<image src="{{'/images/' + name}}">`

### 陷阱 3：缓存导致数据不更新

**问题：** 修改代码后小程序仍显示旧数据

**解决：**
- 开发者工具：「清缓存」→「清除所有缓存」
- 代码中主动更新版本号，检测后清空存储

### 陷阱 4：敏感信息泄露

**问题：** API Key 提交到 GitHub

**解决：**
- 使用 `.env` 文件
- 添加 `scripts/security-check.js` 自动扫描
- 使用 GitHub Secret Scanning

---

## 🎓 学习资源

- [微信小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)
- [Jest 测试框架](https://jestjs.io/)
- [ESLint 配置指南](https://eslint.org/docs/user-guide/configuring)
- [Git 工作流](https://www.atlassian.com/git/tutorials/comparing-workflows)

---

## 📌 本次项目复盘要点

### 做得好的
- ✅ 成功扩展到 1500 词汇
- ✅ 实现了自动化图片下载
- ✅ 完成了完整的测试流程

### 需要改进
- ❌ 初期缺乏数据架构设计
- ❌ 没有使用 Git 版本控制
- ❌ 缺少自动化测试
- ❌ 环境配置管理混乱

### 关键教训
1. **数据先行**：先设计数据结构，再写业务代码
2. **构建分离**：手写代码和生成代码分离
3. **测试守护**：每次提交前自动验证
4. **版本控制**：从第一天就使用 Git

---

*最后更新：2026-04-17*
*维护者：开发团队*

# CLAUDE.md - KET 单词学习小程序

> 项目核心文档，供下次开发时快速上手

---

## 1. 项目名称和功能简介

**项目名称**: KET 单词学习小程序

**目标用户**: 9-12 岁备考 KET 英语考试的儿童

**核心功能**:
- **学习模式** - 单词卡片展示（单词 + 音标 + 自然拼读 + 中文释义 + 例句 + 配图）
- **配对游戏** - 拖拽配对游戏，趣味学习
- **测试模式** - 拼写填空题，支持错题重做
- **艾宾浩斯复习** - 根据遗忘曲线自动生成复习计划
- **单词管理** - 搜索单词、标记"今日必背"、添加自定义单词

---

## 2. 技术栈

### 核心框架
- **微信小程序原生框架** - WXML + WXSS + JavaScript
- **微信开发者工具** - 开发、调试、预览、上传

### 编程语言
- **JavaScript (ES6+)** - 主要开发语言
- **WXML** - 小程序标记语言（类似 HTML）
- **WXSS** - 小程序样式语言（类似 CSS）
- **JSON** - 配置文件

### 开发工具
- **Node.js** - 脚本运行环境
- **npm** - 包管理器

### 依赖库
```json
{
  "devDependencies": {
    "jest": "^29.7.0",      // 单元测试框架
    "eslint": "^8.57.0",    // 代码检查
    "prettier": "^3.2.5",   // 代码格式化
    "husky": "^8.0.3"       // Git 钩子
  }
}
```

### 外部服务
- **Unsplash API** - 单词配图下载（需 API Key）

---

## 3. 文件结构说明

```
ket-vocabulary-miniapp/
├── app.js                      # 小程序入口 - 全局逻辑、生命周期
├── app.json                    # 全局配置 - 页面路由、窗口样式、tabBar
├── app.wxss                    # 全局样式 - 公共 CSS 变量和类
├── package.json                # npm 配置 - 脚本和依赖
├── .gitignore                  # Git 忽略规则
├── README.md                   # 项目说明文档
├── DEVELOPMENT_GUIDE.md        # 详细开发指南
├── CLAUDE.md                   # 本文件 - 项目速查文档
│
├── data/                       # 数据文件
│   ├── words.js               # 完整词库（1,273词）- 主数据入口
│   ├── words-extended.js      # 扩展词汇 1
│   ├── words-extended-2.js    # 扩展词汇 2
│   ├── words-extended-3.js    # 扩展词汇 3
│   ├── words-extended-4.js    # 扩展词汇 4
│   ├── words-extended-5.js    # 扩展词汇 5
│   ├── words-extended-6.js    # 扩展词汇 6
│   ├── words-extended-7.js    # 扩展词汇 7
│   ├── words-extended-8.js    # 扩展词汇 8
│   ├── wordImages.json        # 图片路径映射表
│   └── sources/               # 源数据文件（如有）
│
├── images/                     # 图片资源
│   └── words/                 # 单词配图（1,493张）- 不入版本库
│
├── pages/                      # 小程序页面
│   ├── index/                 # 首页 - 功能入口导航
│   ├── learn/                 # 学习模式 + 配对游戏
│   ├── test/                  # 测试模式 - 拼写填空
│   ├── review/                # 复习页面 - 艾宾浩斯复习
│   └── manage/                # 单词管理 + 搜索 + AI图片
│
├── utils/                      # 工具函数
│   ├── storage.js             # 本地存储管理 - 单词数据、学习进度
│   ├── audio.js               # 音频播放 - 单词发音
│   └── imageLoader.js         # 图片加载辅助
│
└── scripts/                    # 开发脚本
    ├── validate.js            # 数据验证 - 检查词库完整性
    ├── build.js               # 构建脚本 - 生成统计报告
    ├── security-check.js      # 安全检查 - 扫描敏感信息
    └── generate-images.js     # 图片下载 - 从 Unsplash 下载配图
```

### 关键文件详解

| 文件 | 用途 | 修改频率 |
|------|------|----------|
| `app.json` | 页面路由配置、全局样式 | 低 |
| `data/words.js` | 词库数据入口，合并所有扩展 | 中 |
| `data/wordImages.json` | 单词与图片路径映射 | 低 |
| `utils/storage.js` | 本地存储封装，学习进度 | 中 |
| `pages/manage/manage.js` | 单词搜索和管理逻辑 | 中 |
| `scripts/*.js` | 开发和构建工具 | 低 |

---

## 4. 目前的完成状态

### 数据统计

| 指标 | 数值 | 状态 |
|------|------|------|
| 总词汇量 | **1,273 词** | 完成 |
| 配图数量 | **1,493 张** | 完成 (99.5%) |
| 学习模式 | 4 种 | 完成 |
| 测试题型 | 3 种 | 完成 |

### 功能完成度

- [x] 学习模式 - 单词卡片展示
- [x] 配对游戏 - 拖拽配对
- [x] 测试模式 - 拼写填空
- [x] 艾宾浩斯复习 - 自动计划
- [x] 单词搜索 - 实时搜索
- [x] 今日必背 - 标记功能
- [x] 自定义单词 - 添加新词
- [x] 数据验证脚本
- [x] 安全检查脚本
- [x] 构建脚本

### 开发工具链

- [x] npm 脚本配置
- [x] 数据验证 (`npm run validate`)
- [x] 安全检查 (`npm run security-check`)
- [x] 构建脚本 (`npm run build`)
- [x] .gitignore 配置
- [x] 开发文档 (README + DEVELOPMENT_GUIDE)

---

## 5. 尚未完成或已知的问题

### 待优化功能

- [ ] **AI 发音评分** - 接入语音识别评估发音
- [ ] **学习报告统计图表** - 可视化学习进度
- [ ] **自定义词库导入** - 支持用户导入自己的单词
- [ ] **挑战排行榜** - 好友/全球排名
- [ ] **云同步** - 微信云开发数据同步

### 已知问题

1. **Unsplash API 限制** - 每小时 50 次请求，图片下载需要分批进行
2. **小程序 JSON 限制** - 无法直接 `require()` JSON 文件，需转为 JS
3. **图片缓存** - 修改图片后可能需要清除开发者工具缓存

### 技术债务

- 部分工具函数缺少单元测试
- 错误处理可以更加完善
- 缺少性能监控

---

## 6. 下次继续开发时的注意事项

### 环境准备

```bash
# 1. 安装依赖
npm install

# 2. 验证数据完整性
npm run validate

# 3. 安全检查
npm run security-check

# 4. 构建
npm run build
```

### 关键注意事项

#### ⚠️ 数据修改
- **words.js** 是生成的入口，不要直接修改
- 如需添加新词，创建新的 `words-extended-X.js` 文件
- 运行 `npm run validate` 验证数据完整性

#### ⚠️ 图片路径
- 必须使用**绝对路径**：`/images/words/xxx.jpg`
- 相对路径 `images/words/xxx.jpg` 在子页面会解析错误

#### ⚠️ 缓存问题
- 修改代码后仍显示旧数据 → 开发者工具「清缓存」→「清除所有缓存」
- 真机测试前务必清理缓存

#### ⚠️ 敏感信息
- API Key 必须放在 `.env` 文件，不要硬编码
- 提交前运行 `npm run security-check` 检查

#### ⚠️ Git 工作流
```bash
# 创建功能分支
git checkout -b feature/xxx

# 开发完成后
git add .
git commit -m "feat: 描述"

# 合并到主分支
git checkout main
git merge feature/xxx
```

### 常用命令速查

```bash
# 开发
npm run validate          # 验证数据
npm run security-check    # 安全检查
npm run build             # 构建项目
npm run download:images   # 下载图片（需要 API Key）

# 代码质量
npm run lint              # 代码检查
npm run format            # 格式化代码
npm test                  # 运行测试
```

### 调试技巧

1. **数据不更新** - 检查 `storage.js` 是否返回了缓存数据
2. **图片不显示** - 检查路径是否以 `/` 开头
3. **搜索异常** - 区分 `onSearchInput`（实时）和 `onSearchConfirm`（回车）

### 联系与参考

- 详细开发指南: `DEVELOPMENT_GUIDE.md`
- 项目说明: `README.md`
- 小程序官方文档: https://developers.weixin.qq.com/miniprogram/dev/framework/

---

*最后更新: 2026-04-17*
*维护者: 开发团队*

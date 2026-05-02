# KET 单词学习小程序

专为 9-12 岁备考 KET 英语考试的儿童设计的单词学习小程序。

## 📱 功能特点

- 📘 **学习模式**：单词 + 音标 + 自然拼读 + 中文释义 + 例句 + 配图
- 🎮 **配对游戏**：拖拽配对，趣味学习
- 📝 **测试模式**：拼写填空题，支持错题重做
- 🔁 **艾宾浩斯复习**：根据遗忘曲线自动生成复习计划
- 🗂 **单词管理**：搜索单词、标记"今日必背"、添加自定义单词

## 📊 数据统计

| 指标 | 数值 |
|------|------|
| 总词汇量 | **1,273 词** |
| 配图数量 | **1,493 张** (99.5%) |
| 学习模式 | 4 种 |
| 测试题型 | 3 种 |

## 🏗️ 项目结构

```
ket-vocabulary-miniapp/
├── app.js                    # 小程序入口
├── app.json                  # 全局配置
├── app.wxss                  # 全局样式
├── package.json              # npm 配置
├── DEVELOPMENT_GUIDE.md      # 开发指南 ⭐
├── README.md                 # 本文件
├── data/
│   ├── words.js             # 完整词库（1,273词）⭐
│   ├── wordImages.json      # 图片映射
│   └── sources/             # 源数据文件
├── images/
│   └── words/              # 单词配图（1,493张）
├── pages/
│   ├── index/              # 首页
│   ├── learn/              # 学习模式 + 配对游戏
│   ├── test/               # 测试模式
│   ├── review/             # 复习页面
│   └── manage/             # 单词管理 + AI图片
├── utils/
│   ├── storage.js          # 本地存储管理
│   ├── audio.js            # 音频播放
│   └── imageLoader.js      # 图片加载
└── scripts/               # 开发脚本 ⭐
    ├── validate.js         # 数据验证
    ├── build.js            # 构建脚本
    └── security-check.js   # 安全检查
```

## 🚀 快速开始

### 开发前准备

```bash
# 安装依赖
npm install

# 验证数据完整性
npm run validate

# 安全检查
npm run security-check
```

### 运行小程序

1. 打开 [微信开发者工具](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. 点击「导入项目」
3. 选择项目目录
4. AppID 选择「使用测试号」或使用你自己的 AppID
5. 点击「编译」

## 📚 扩展词库历程

- **初始**: 539 词
- **扩展 1-8**: 新增 800+ 词
- **最终**: **1,273 个唯一词汇**

详见各 `data/words-extended-*.js` 文件

## 🔧 开发脚本

```bash
# 验证数据
npm run validate

# 安全检查（扫描敏感信息）
npm run security-check

# 构建项目
npm run build

# 下载图片（需要 Unsplash API Key）
npm run download:images
```

## 📖 相关文档

- [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) - **详细开发指南**
- [小程序官方文档](https://developers.weixin.qq.com/miniprogram/dev/framework/)

## 🎯 后续优化方向

- [ ] 接入 AI 发音评分
- [ ] 添加学习报告统计图表
- [ ] 支持自定义词库导入
- [ ] 添加挑战排行榜
- [ ] 支持云同步

## 📄 许可证

MIT

---

*最后更新: 2026-04-17*
# 单词图片生成脚本

这个脚本用于在**开发阶段**批量为所有单词生成配图，用户不需要自己生成。

## 工作流程

```
开发者运行脚本 → 生成所有单词图片 → 打包到小程序 → 用户直接使用
```

## 使用方法

### 1. 获取 Unsplash Access Key

1. 访问 https://unsplash.com/developers
2. 注册/登录账号
3. 创建新应用
4. 复制 Access Key

### 2. 配置脚本

编辑 `generate-images.js`，填入你的 Access Key：

```javascript
const CONFIG = {
  UNSPLASH_KEY: '你的AccessKey粘贴到这里',
  // ...
}
```

### 3. 运行脚本

```bash
cd scripts
node generate-images.js
```

### 4. 等待完成

脚本会：
- 为每个单词搜索合适的图片
- 下载到 `images/words/` 目录
- 生成 `data/wordImages.json` 映射文件

### 5. 处理失败的单词

如果某些单词找不到图片，会列出来，你可以：
- 手动找图片放到 `images/words/` 目录
- 或者跳过（小程序会使用默认图片）

### 6. 打包到小程序

生成的图片需要放到小程序项目中：

**方案A：本地图片（推荐，加载快）**
- 把 `images/words/` 复制到小程序项目
- 修改代码读取本地图片

**方案B：云存储（省空间）**
- 把图片上传到腾讯云/阿里云OSS
- 修改 `wordImages.json` 中的路径为URL

## 注意事项

1. **免费额度**：Unsplash 每小时 50 次请求，1500 个单词需要分批生成（约 30 小时）
2. **图片质量**：Unsplash 是真实照片，风格可能不统一，如需卡通风格请使用 AI 生成
3. **版权问题**：Unsplash 图片可免费商用，但需要遵守其使用规范

## 替代方案

如果 Unsplash 不合适，可以修改脚本使用：
- **Pexels API**（也是免费图库）
- **SiliconFlow AI**（生成卡通风格图片，付费但便宜）
- **百度图片搜索**（需要处理反爬）

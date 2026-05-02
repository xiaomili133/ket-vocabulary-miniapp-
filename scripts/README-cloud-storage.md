# 微信云存储图片上传指南

## 步骤 1：开通微信云开发

1. 登录 [微信公众平台](https://mp.weixin.qq.com)
2. 左侧菜单 → **开发 → 云开发**
3. 点击"开通"按钮
4. 选择"按量付费"（有免费额度）
5. 记录你的**环境 ID**（如：`ket-vocabulary-xxx`）

## 步骤 2：批量上传图片

### 方法 A：使用微信开发者工具控制台（推荐）

1. 打开微信开发者工具
2. 确保项目已开通云开发
3. 在控制台中执行以下代码：

```javascript
// 1. 初始化云开发
wx.cloud.init({
  env: '你的环境ID', // 替换为你的环境ID
  traceUser: true
})

// 2. 获取文件系统
const fs = wx.getFileSystemManager()

// 3. 上传单张图片的函数
async function uploadToCloud(localPath, cloudPath) {
  try {
    const res = await wx.cloud.uploadFile({
      cloudPath: cloudPath,
      filePath: localPath
    })
    console.log('上传成功:', cloudPath, res.fileID)
    return res.fileID
  } catch (e) {
    console.error('上传失败:', cloudPath, e)
    return null
  }
}

// 4. 批量上传
async function batchUpload() {
  // 从 wordImages.json 获取单词列表
  const wordImages = require('../data/wordImages.json')
  const words = Object.keys(wordImages)
  
  console.log(`共 ${words.length} 个单词需要上传`)
  
  const mapping = {}
  const failed = []
  
  // 分批上传（每批10个）
  for (let i = 0; i < words.length; i += 10) {
    const batch = words.slice(i, i + 10)
    console.log(`正在上传第 ${i + 1} - ${Math.min(i + 10, words.length)} 个...`)
    
    for (const word of batch) {
      const imageName = wordImages[word]
      if (imageName) {
        const localPath = `/images/words/${imageName}`
        const cloudPath = `words/${imageName}`
        const fileID = await uploadToCloud(localPath, cloudPath)
        
        if (fileID) {
          mapping[word.toLowerCase()] = fileID
        } else {
          failed.push(word)
        }
      }
    }
    
    // 延迟1秒，避免请求过快
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  
  // 保存映射关系到本地存储
  wx.setStorageSync('wordImageCloudMapping', mapping)
  
  console.log('上传完成!')
  console.log('成功:', Object.keys(mapping).length)
  console.log('失败:', failed.length)
  if (failed.length > 0) {
    console.log('失败的单词:', failed)
  }
  
  return mapping
}

// 5. 开始上传
batchUpload()
```

### 方法 B：使用 Node.js 脚本（需要配置云开发密钥）

1. 安装依赖：
```bash
npm install wx-server-sdk
```

2. 运行脚本：
```bash
cd scripts
node upload-cloud-node.js
```

## 步骤 3：验证上传

上传完成后，在微信开发者工具控制台执行：

```javascript
const mapping = wx.getStorageSync('wordImageCloudMapping')
console.log('已上传图片数量:', Object.keys(mapping).length)
console.log('示例:', Object.entries(mapping).slice(0, 5))
```

## 步骤 4：测试图片加载

在小程序页面中测试：

```javascript
const { getLocalImage } = require('../../utils/imageLoader.js')

// 测试获取 apple 的图片
getLocalImage('apple').then(url => {
  console.log('apple 图片 URL:', url)
})
```

## 常见问题

### Q: 上传失败怎么办？
- 检查是否已开通云开发
- 检查环境 ID 是否正确
- 检查图片文件是否存在
- 分批上传，减少并发

### Q: 图片加载慢怎么办？
- 云存储图片会自动 CDN 加速
- 可以在小程序中使用 `lazy-load` 属性延迟加载图片
- 使用图片缓存（已实现）

### Q: 费用问题？
- 每月 5GB 存储 + 5GB 下载流量免费
- 1494 张图片约 47MB，完全在免费范围内
- 100 个小朋友每天学 10 个单词，流量约 1.5GB/月，也在免费范围内

### Q: 如何更新某张图片？
```javascript
// 单独上传替换
wx.cloud.uploadFile({
  cloudPath: 'words/apple.jpg',
  filePath: '/images/words/apple.jpg'
})
```

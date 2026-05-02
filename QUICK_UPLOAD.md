# 快速上传图片方法

## 方法：使用更简单直接的代码

在微信开发者工具调试控制台，逐行输入以下代码：

### 第1步：初始化云开发
```javascript
wx.cloud.init({ env: 'cloudbase-d7g8hrr4ydd6e5ae5' });
console.log('云开发初始化完成');
```

### 第2步：准备上传
```javascript
const wordImages = require('./data/wordImages.json');
const words = Object.keys(wordImages);
console.log('共 ' + words.length + ' 个单词');
```

### 第3步：上传一张测试
```javascript
// 先测试上传第一张
const testWord = words[0];
const testPath = wordImages[testWord];
const testName = testPath.split('/').pop();
console.log('测试上传:', testWord, testName);

wx.cloud.uploadFile({
  cloudPath: 'words/' + testName,
  filePath: '/images/words/' + testName,
  success: res => {
    console.log('✓ 成功:', res.fileID);
  },
  fail: err => {
    console.error('✗ 失败:', err);
  }
});
```

如果上面成功，再执行批量上传：

### 第4步：批量上传
```javascript
(async function() {
  const mapping = {};
  let success = 0;
  let fail = 0;
  
  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const path = wordImages[word];
    const name = path.split('/').pop();
    
    try {
      const res = await wx.cloud.uploadFile({
        cloudPath: 'words/' + name,
        filePath: '/images/words/' + name
      });
      mapping[word.toLowerCase()] = res.fileID;
      success++;
      if (i % 10 === 0) {
        console.log('进度: ' + i + '/' + words.length + ' (成功:' + success + ')');
      }
    } catch (e) {
      fail++;
    }
    
    // 每5张暂停1秒
    if (i % 5 === 0 && i > 0) {
      await new Promise(r => setTimeout(r, 1000));
    }
  }
  
  wx.setStorageSync('wordImageCloudMapping', mapping);
  console.log('上传完成! 成功:' + success + ' 失败:' + fail);
})();
```

## 如果控制台无法粘贴

尝试使用"真机调试"：
1. 点击开发者工具顶部的 "真机调试"
2. 用手机微信扫码
3. 在手机上测试

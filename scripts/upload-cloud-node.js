/**
 * 批量上传图片到微信云存储 (Node.js 版本)
 * 运行前需要配置云开发环境
 */

const { cloud } = require('wx-server-sdk');
const fs = require('fs');
const path = require('path');

// ==================== 配置区域 ====================
const CONFIG = {
  // 云开发环境 ID
  env: 'your-env-id-here', // 替换为你的环境 ID

  // 图片本地目录
  localImageDir: path.join(__dirname, '../images/words'),

  // 云存储目录
  cloudBasePath: 'words/',

  // 输出文件
  outputFile: path.join(__dirname, '../data/wordImageCloudMapping.json'),

  // 并发数
  concurrency: 5,

  // 是否覆盖已上传的图片
  overwrite: false
};

// ==================== 初始化云开发 ====================
cloud.init({
  env: CONFIG.env,
  traceUser: true
});

const db = cloud.database();

// ==================== 上传函数 ====================

/**
 * 上传单张图片
 * @param {string} fileName - 文件名
 * @returns {Promise<{success: boolean, fileName: string, fileID?: string, error?: string}>}
 */
async function uploadImage(fileName) {
  const localPath = path.join(CONFIG.localImageDir, fileName);
  const cloudPath = `${CONFIG.cloudBasePath}${fileName}`;

  try {
    // 检查本地文件是否存在
    if (!fs.existsSync(localPath)) {
      console.warn(`文件不存在: ${localPath}`);
      return { success: false, fileName, error: 'File not found' };
    }

    // 读取文件
    const fileContent = fs.readFileSync(localPath);

    // 上传到云存储
    const result = await cloud.uploadFile({
      cloudPath: cloudPath,
      fileContent: fileContent
    });

    console.log(`✓ 上传成功: ${fileName} -> ${result.fileID}`);
    return {
      success: true,
      fileName,
      fileID: result.fileID,
      word: fileName.replace(/\.jpg|\.png|\.jpeg$/i, '')
    };
  } catch (error) {
    console.error(`✗ 上传失败: ${fileName}`, error.message);
    return { success: false, fileName, error: error.message };
  }
}

/**
 * 批量上传图片
 */
async function batchUpload() {
  console.log('========================================');
  console.log('  微信云存储图片批量上传工具');
  console.log('========================================');
  console.log(`环境 ID: ${CONFIG.env}`);
  console.log(`本地目录: ${CONFIG.localImageDir}`);
  console.log(`云存储目录: ${CONFIG.cloudBasePath}`);
  console.log('----------------------------------------\n');

  // 检查目录是否存在
  if (!fs.existsSync(CONFIG.localImageDir)) {
    console.error(`错误: 图片目录不存在: ${CONFIG.localImageDir}`);
    process.exit(1);
  }

  // 获取所有图片文件
  const files = fs.readdirSync(CONFIG.localImageDir)
    .filter(file => /\.(jpg|jpeg|png)$/i.test(file))
    .sort();

  console.log(`找到 ${files.length} 张图片待上传\n`);

  // 创建上传队列
  const queue = [...files];
  const results = [];
  const mapping = {};

  // 并发控制上传
  async function processQueue() {
    while (queue.length > 0) {
      const batch = queue.splice(0, CONFIG.concurrency);
      const batchResults = await Promise.all(batch.map(uploadImage));
      results.push(...batchResults);

      // 更新映射关系
      batchResults.forEach(r => {
        if (r.success) {
          mapping[r.word.toLowerCase()] = r.fileID;
        }
      });

      // 显示进度
      const progress = Math.round((results.length / files.length) * 100);
      process.stdout.write(`\r进度: ${progress}% (${results.length}/${files.length})`);

      // 延迟，避免请求过快
      if (queue.length > 0) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }

  await processQueue();

  console.log('\n\n----------------------------------------');
  console.log('上传完成!');
  console.log('----------------------------------------');

  // 统计结果
  const successCount = results.filter(r => r.success).length;
  const failCount = results.filter(r => !r.success).length;

  console.log(`成功: ${successCount} 张`);
  console.log(`失败: ${failCount} 张`);

  // 保存映射关系到文件
  fs.writeFileSync(CONFIG.outputFile, JSON.stringify(mapping, null, 2));
  console.log(`\n映射关系已保存到: ${CONFIG.outputFile}`);

  // 显示失败的文件
  if (failCount > 0) {
    console.log('\n失败的文件:');
    results.filter(r => !r.success).forEach(r => {
      console.log(`  - ${r.fileName}: ${r.error}`);
    });
  }

  // 生成小程序可用的 JS 文件
  const jsContent = `// 云存储图片映射，由 upload-cloud-node.js 自动生成
module.exports = ${JSON.stringify(mapping, null, 2)};
`;
  fs.writeFileSync(
    path.join(__dirname, '../data/wordImageCloudMapping.js'),
    jsContent
  );
  console.log(`JS 映射文件已保存到: ${path.join(__dirname, '../data/wordImageCloudMapping.js')}`);

  console.log('\n========================================');
  console.log('  上传任务完成！');
  console.log('========================================');

  return { successCount, failCount, mapping };
}

// ==================== 主程序 ====================

// 检查命令行参数
if (process.argv.includes('--help') || process.argv.includes('-h')) {
  console.log(`
用法: node upload-cloud-node.js [选项]

选项:
  --env <env-id>     设置云开发环境 ID
  --overwrite        覆盖已上传的图片
  --concurrent <n>   设置并发数（默认: 5）
  --help, -h         显示帮助

示例:
  node upload-cloud-node.js --env ket-vocab-dev-xxx
  node upload-cloud-node.js --env ket-vocab-dev-xxx --concurrent 10
`);
  process.exit(0);
}

// 解析命令行参数
const envIndex = process.argv.indexOf('--env');
if (envIndex !== -1 && process.argv[envIndex + 1]) {
  CONFIG.env = process.argv[envIndex + 1];
}

if (process.argv.includes('--overwrite')) {
  CONFIG.overwrite = true;
}

const concurrentIndex = process.argv.indexOf('--concurrent');
if (concurrentIndex !== -1 && process.argv[concurrentIndex + 1]) {
  CONFIG.concurrency = parseInt(process.argv[concurrentIndex + 1], 10);
}

// 检查环境 ID
if (CONFIG.env === 'your-env-id-here') {
  console.error('错误: 请先配置云开发环境 ID');
  console.error('方法1: 修改脚本中的 CONFIG.env');
  console.error('方法2: 使用命令行参数: --env your-env-id');
  process.exit(1);
}

// 运行批量上传
batchUpload().catch(error => {
  console.error('程序运行出错:', error);
  process.exit(1);
});

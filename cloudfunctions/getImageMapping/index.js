// 云函数：获取单词图片云存储映射
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const db = cloud.database();

exports.main = async (event, context) => {
  try {
    // 尝试从数据库获取映射
    const { data } = await db.collection('wordImageMapping').get();

    if (data && data.length > 0) {
      // 合并所有映射记录
      const mapping = {};
      data.forEach(doc => {
        if (doc.mapping) {
          Object.assign(mapping, doc.mapping);
        }
      });

      return {
        success: true,
        mapping: mapping,
        count: Object.keys(mapping).length
      };
    }

    // 如果数据库没有，返回空
    return {
      success: true,
      mapping: {},
      count: 0,
      message: '暂无图片映射数据，请先上传图片'
    };
  } catch (error) {
    console.error('获取图片映射失败:', error);
    return {
      success: false,
      error: error.message
    };
  }
};
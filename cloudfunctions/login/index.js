const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

exports.main = async (event, context) => {
  const { code } = event;
  if (!code) {
    return { errCode: 400, errMsg: '缺少 code 参数' };
  }

  try {
    // 调用微信 code2Session API 获取 openid
    const wxResult = await cloud.callCloudData({
      collection: '_cloud_data_api',
      data: { code },
    });

    // 如果云开发支持直接调用微信 API，使用以下方式
    // 否则需要在云函数中通过 https 请求微信接口
    const https = require('https');
    const appID = process.env.WX_APPID || '';
    const appSecret = process.env.WX_SECRET || '';

    const openid = await new Promise((resolve, reject) => {
      const url = `https://api.weixin.qq.com/sns/jscode2session?appid=${appID}&secret=${appSecret}&js_code=${code}&grant_type=authorization_code`;
      https.get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            if (parsed.errcode) {
              reject(new Error(parsed.errmsg));
            } else {
              resolve(parsed.openid);
            }
          } catch (e) {
            reject(e);
          }
        });
      }).on('error', reject);
    });

    // 查找或创建用户
    let userDoc = await db.collection('users').where({ openid }).get();

    if (userDoc.data.length === 0) {
      // 新用户，默认为 child 角色
      const newUser = {
        openid,
        role: 'child',
        nickname: '小朋友',
        balance: 0,
        createdAt: new Date().toISOString(),
      };
      const addResult = await db.collection('users').add({ data: newUser });
      return {
        credentials: {
          openid,
          role: 'child',
          nickname: '小朋友',
        },
        userId: addResult._id,
      };
    } else {
      const user = userDoc.data[0];
      return {
        credentials: {
          openid: user.openid,
          role: user.role,
          nickname: user.nickname || '小朋友',
        },
        userId: user._id,
      };
    }
  } catch (error) {
    return { errCode: 500, errMsg: error.message };
  }
};

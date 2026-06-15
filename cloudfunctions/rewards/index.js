// 奖励市场云函数 — 代理到 plans 云函数以复用逻辑
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });

exports.main = async (event, context) => {
  // 直接复用 plans 云函数的逻辑
  return require('../plans/index.js').main(event, context);
};

const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

// 内置奖励
const DEFAULT_MARKET = [
  { id: 1, name: '看电视 15 分钟', cost: 1, builtIn: true },
  { id: 2, name: '小零食奖励一次', cost: 2, builtIn: true },
  { id: 3, name: '选择一次晚饭菜单', cost: 2, builtIn: true },
  { id: 4, name: '免一次小家务', cost: 2, builtIn: true },
  { id: 5, name: '玩手柄游戏半小时', cost: 3, builtIn: true },
  { id: 6, name: '周末多玩 30 分钟', cost: 4, builtIn: true },
  { id: 7, name: '玩真人 CS 一次', cost: 5, builtIn: true },
  { id: 8, name: '买一本喜欢的书', cost: 6, builtIn: true },
  { id: 9, name: '一次亲子电影夜', cost: 8, builtIn: true },
  { id: 10, name: '公园/游乐场活动一次', cost: 10, builtIn: true },
  { id: 11, name: '和家长一起做一次烘焙', cost: 6, builtIn: true },
  { id: 12, name: '睡前多听一个故事', cost: 1, builtIn: true },
  { id: 13, name: '周末选择一次家庭活动', cost: 8, builtIn: true },
];

function sanitizeCoins(value, defaultValue = 1) {
  try {
    const coins = parseInt(value, 10);
    return isFinite(coins) && coins >= 0 ? coins : defaultValue;
  } catch {
    return defaultValue;
  }
}

function getOpenid(event) {
  return event.openid || event.X_OpenID || '';
}

function getRole(event) {
  return event.role || event.X_Role || 'child';
}

function requireLogin(event) {
  const openid = getOpenid(event);
  if (!openid) {
    return { error: { statusCode: 401, detail: 'login required' } };
  }
  return { openid };
}

function requireAdmin(event) {
  const loginResult = requireLogin(event);
  if (loginResult.error) return loginResult;
  const role = getRole(event);
  if (role !== 'admin') {
    return { error: { statusCode: 403, detail: 'admin account required' } };
  }
  return { openid: loginResult.openid, role };
}

exports.main = async (event, context) => {
  const { action, date, taskId, task, days, reward, rewardId, userName } = event;
  const openid = getOpenid(event);
  const role = getRole(event);

  // ===== 计划相关操作 =====
  if (action === 'getDayPlan') {
    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    try {
      new Date(date);
    } catch {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }
    const plans = await db.collection('plans').where({ date }).get();
    if (plans.data.length === 0) {
      return { date, tasks: [] };
    }
    return plans.data[0];
  }

  if (action === 'createTask') {
    const adminCheck = requireAdmin(event);
    if (adminCheck.error) return adminCheck.error;

    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    if (!task || !task.name || !task.name.trim()) {
      return { error: { statusCode: 400, detail: 'task name cannot be empty' } };
    }

    try { new Date(date); } catch {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }

    const plans = await db.collection('plans').where({ date }).get();
    let planDoc = plans.data[0];
    let tasks = planDoc ? (planDoc.tasks || []) : [];

    const maxId = tasks.reduce((max, t) => Math.max(max, t.id || 0), 0);
    const newTask = {
      id: maxId + 1,
      name: task.name.trim(),
      done: false,
      coins: sanitizeCoins(task.coins, 1),
      rewardClaimedBy: [],
    };
    tasks.push(newTask);

    if (planDoc) {
      await db.collection('plans').doc(planDoc._id).update({ data: { tasks } });
    } else {
      const addResult = await db.collection('plans').add({ data: { date, tasks } });
      planDoc = { _id: addResult._id, date, tasks };
    }

    return { date, tasks };
  }

  if (action === 'updateTask') {
    const loginCheck = requireLogin(event);
    if (loginCheck.error) return loginCheck.error;

    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    if (!taskId) return { error: { statusCode: 400, detail: '缺少 taskId 参数' } };

    try { new Date(date); } catch {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }

    // 孩子只能打卡今天的任务
    const today = new Date().toISOString().slice(0, 10);
    if (role !== 'admin' && date !== today) {
      return { error: { statusCode: 403, detail: 'can only check in today\'s tasks' } };
    }

    const plans = await db.collection('plans').where({ date }).get();
    if (plans.data.length === 0) {
      return { error: { statusCode: 404, detail: 'task not found' } };
    }

    const planDoc = plans.data[0];
    const taskIndex = planDoc.tasks.findIndex(t => t.id === taskId);
    if (taskIndex === -1) {
      return { error: { statusCode: 404, detail: 'task not found' } };
    }

    const task = planDoc.tasks[taskIndex];
    const rewardUser = role === 'admin' ? 'child' : openid;
    const newDone = task.done ? false : task.done === undefined ? true : !task.done;

    // 更新金币
    const rewards = await db.collection('rewards').get();
    const rewardDoc = rewards.data[0] || {};
    const balances = rewardDoc.balances || {};
    const currentBalance = balances[rewardUser] || 0;

    if (newDone && !task.rewardClaimedBy.includes(rewardUser)) {
      balances[rewardUser] = currentBalance + task.coins;
      task.rewardClaimedBy = [...task.rewardClaimedBy, rewardUser];
    } else if (!newDone && task.rewardClaimedBy.includes(rewardUser)) {
      balances[rewardUser] = Math.max(currentBalance - task.coins, 0);
      task.rewardClaimedBy = task.rewardClaimedBy.filter(u => u !== rewardUser);
    }

    task.done = newDone;
    planDoc.tasks[taskIndex] = task;

    await db.collection('plans').doc(planDoc._id).update({ data: { tasks: planDoc.tasks } });

    // 保存余额
    if (rewards.data.length > 0) {
      await db.collection('rewards').doc(rewards.data[0]._id).update({ data: { balances } });
    } else {
      await db.collection('rewards').add({ data: { balances, market: DEFAULT_MARKET, redemptions: [] } });
    }

    return { date, tasks: planDoc.tasks };
  }

  if (action === 'deleteTask') {
    const adminCheck = requireAdmin(event);
    if (adminCheck.error) return adminCheck.error;

    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    if (!taskId) return { error: { statusCode: 400, detail: '缺少 taskId 参数' } };

    try { new Date(date); } catch {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }

    const plans = await db.collection('plans').where({ date }).get();
    if (plans.data.length === 0) {
      return { error: { statusCode: 404, detail: 'task not found' } };
    }

    const planDoc = plans.data[0];
    const filteredTasks = planDoc.tasks.filter(t => t.id !== taskId);
    if (filteredTasks.length === planDoc.tasks.length) {
      return { error: { statusCode: 404, detail: 'task not found' } };
    }

    await db.collection('plans').doc(planDoc._id).update({ data: { tasks: filteredTasks } });
    return { date, tasks: filteredTasks };
  }

  // ===== 奖励相关操作 =====
  if (action === 'getRewards') {
    const targetUser = userName || 'child';
    const rewards = await db.collection('rewards').get();
    const rewardDoc = rewards.data[0] || {};
    const balances = rewardDoc.balances || {};
    const market = rewardDoc.market || DEFAULT_MARKET;
    const redemptions = (rewardDoc.redemptions || [])
      .filter(r => r.userName === targetUser || r.openid === targetUser)
      .sort((a, b) => (b.id || 0) - (a.id || 0));

    return {
      userName: targetUser,
      balance: balances[targetUser] || 0,
      market,
      redemptions,
    };
  }

  if (action === 'createMarketReward') {
    const adminCheck = requireAdmin(event);
    if (adminCheck.error) return adminCheck.error;

    if (!reward || !reward.name || !reward.name.trim()) {
      return { error: { statusCode: 400, detail: 'reward name cannot be empty' } };
    }

    const rewards = await db.collection('rewards').get();
    let rewardDoc = rewards.data[0] || {};
    const market = rewardDoc.market || [];
    const maxId = market.reduce((max, r) => Math.max(max, r.id || 0), 0);

    market.push({
      id: maxId + 1,
      name: reward.name.trim(),
      cost: sanitizeCoins(reward.cost, 0),
      builtIn: false,
    });

    if (rewardDoc._id) {
      await db.collection('rewards').doc(rewardDoc._id).update({ data: { market } });
    } else {
      const addResult = await db.collection('rewards').add({ data: { market, balances: {}, redemptions: [] } });
      rewardDoc = { _id: addResult._id, market, balances: {}, redemptions: [] };
    }

    // 返回 child 账户的奖励汇总
    const balances = rewardDoc.balances || {};
    return {
      userName: 'child',
      balance: balances['child'] || 0,
      market,
      redemptions: [],
    };
  }

  if (action === 'deleteMarketReward') {
    const adminCheck = requireAdmin(event);
    if (adminCheck.error) return adminCheck.error;

    const rewards = await db.collection('rewards').get();
    if (rewards.data.length === 0) {
      return { error: { statusCode: 404, detail: 'reward not found' } };
    }

    const rewardDoc = rewards.data[0];
    const market = rewardDoc.market || [];
    const reward = market.find(r => r.id === rewardId);

    if (!reward) {
      return { error: { statusCode: 404, detail: 'reward not found' } };
    }
    if (reward.builtIn) {
      return { error: { statusCode: 400, detail: 'built-in reward cannot be deleted' } };
    }

    const filteredMarket = market.filter(r => r.id !== rewardId);
    await db.collection('rewards').doc(rewardDoc._id).update({ data: { market: filteredMarket } });

    const balances = rewardDoc.balances || {};
    return {
      userName: 'child',
      balance: balances['child'] || 0,
      market: filteredMarket,
      redemptions: [],
    };
  }

  if (action === 'redeemReward') {
    const loginCheck = requireLogin(event);
    if (loginCheck.error) return loginCheck.error;

    if (role === 'admin') {
      return { error: { statusCode: 403, detail: 'children only' } };
    }

    const rewards = await db.collection('rewards').get();
    if (rewards.data.length === 0) {
      return { error: { statusCode: 404, detail: 'reward not found' } };
    }

    const rewardDoc = rewards.data[0];
    const market = rewardDoc.market || [];
    const reward = market.find(r => r.id === rewardId);

    if (!reward) {
      return { error: { statusCode: 404, detail: 'reward not found' } };
    }

    const balances = rewardDoc.balances || {};
    const currentBalance = balances[openid] || 0;
    if (currentBalance < reward.cost) {
      return { error: { statusCode: 400, detail: 'not enough coins' } };
    }

    balances[openid] = currentBalance - reward.cost;
    await db.collection('rewards').doc(rewardDoc._id).update({ data: { balances } });

    const redemptions = rewardDoc.redemptions || [];
    const maxId = redemptions.reduce((max, r) => Math.max(max, r.id || 0), 0);
    const newRedemption = {
      id: maxId + 1,
      userName: openid,
      openid,
      rewardName: reward.name,
      cost: reward.cost,
      redeemedAt: new Date().toISOString(),
    };
    redemptions.push(newRedemption);
    await db.collection('rewards').doc(rewardDoc._id).update({ data: { redemptions } });

    return {
      userName: openid,
      balance: balances[openid],
      market,
      redemptions: [newRedemption],
    };
  }

  return { error: { statusCode: 400, detail: '未知操作' } };
};

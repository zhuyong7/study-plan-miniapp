const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();
const _ = db.command;

function getOpenid(event) {
  return event.openid || event.X_OpenID || '';
}

function requireAdmin(event) {
  const openid = getOpenid(event);
  if (!openid) {
    return { error: { statusCode: 401, detail: 'login required' } };
  }
  const role = event.role || event.X_Role || 'child';
  if (role !== 'admin') {
    return { error: { statusCode: 403, detail: 'admin account required' } };
  }
  return { openid, role };
}

function parseDate(dateStr) {
  try {
    return new Date(dateStr);
  } catch {
    return null;
  }
}

function getWeekDates(dateStr) {
  const date = parseDate(dateStr);
  if (!date) return [];
  const dayOfWeek = date.getDay();
  // 周一 = 1, 周日 = 0
  const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(date);
  monday.setDate(monday.getDate() + mondayOffset);
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

function sanitizeCoins(value, defaultValue = 1) {
  try {
    const coins = parseInt(value, 10);
    return isFinite(coins) && coins >= 0 ? coins : defaultValue;
  } catch {
    return defaultValue;
  }
}

function taskFromWeekItem(index, item) {
  if (typeof item === 'string') {
    const name = item.trim();
    return name ? { id: index, name, done: false, coins: 1, rewardClaimedBy: [] } : null;
  }
  if (typeof item === 'object' && item !== null) {
    const name = String(item.name || '').trim();
    if (!name) return null;
    const coins = sanitizeCoins(item.coins, 1);
    return { id: index, name, done: false, coins, rewardClaimedBy: [] };
  }
  return null;
}

exports.main = async (event, context) => {
  const { action, date, days } = event;
  const openid = getOpenid(event);
  const role = event.role || event.X_Role || 'child';

  // ===== 获取周计划 =====
  if (action === 'getWeekPlan') {
    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    const weekDates = getWeekDates(date);
    if (weekDates.length === 0) {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }

    const plans = await db.collection('plans').where(_.or(
      weekDates.map(d => ({ date: d }))
    )).get();

    const plansMap = {};
    plans.data.forEach(p => { plansMap[p.date] = p; });

    const weekDays = weekDates.map(dayDate => {
      const planDoc = plansMap[dayDate];
      return {
        date: dayDate,
        tasks: planDoc ? (planDoc.tasks || []) : [],
      };
    });

    return {
      startDate: weekDates[0],
      endDate: weekDates[weekDates.length - 1],
      days: weekDays,
    };
  }

  // ===== 替换周计划 =====
  if (action === 'replaceWeekPlan') {
    const adminCheck = requireAdmin(event);
    if (adminCheck.error) return adminCheck.error;

    if (!date) return { error: { statusCode: 400, detail: '缺少 date 参数' } };
    const weekDates = getWeekDates(date);
    if (weekDates.length === 0) {
      return { error: { statusCode: 400, detail: 'date must use YYYY-MM-DD format' } };
    }

    const submitted = {};
    (days || []).forEach(day => {
      if (weekDates.includes(day.date)) {
        submitted[day.date] = day.tasks || [];
      }
    });

    // 删除该周所有已有计划
    const existingPlans = await db.collection('plans').where(_.or(
      weekDates.map(d => ({ date: d }))
    )).get();
    for (const plan of existingPlans.data) {
      await db.collection('plans').doc(plan._id).remove();
    }

    // 创建新的计划
    for (const weekDate of weekDates) {
      const tasks = [];
      for (const item of (submitted[weekDate] || [])) {
        const task = taskFromWeekItem(tasks.length + 1, item);
        if (task) tasks.push(task);
      }
      if (tasks.length > 0 || submitted[weekDate]) {
        await db.collection('plans').add({
          data: { date: weekDate, tasks },
        });
      }
    }

    // 返回更新后的周计划
    const newPlans = await db.collection('plans').where(_.or(
      weekDates.map(d => ({ date: d }))
    )).get();
    const plansMap = {};
    newPlans.data.forEach(p => { plansMap[p.date] = p; });

    const weekDays = weekDates.map(dayDate => ({
      date: dayDate,
      tasks: (plansMap[dayDate]?.tasks || []),
    }));

    return {
      startDate: weekDates[0],
      endDate: weekDates[weekDates.length - 1],
      days: weekDays,
    };
  }

  return { error: { statusCode: 400, detail: '未知操作' } };
};

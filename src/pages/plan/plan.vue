<template>
  <view class="plan-page">
    <!-- 天空装饰 -->
    <view class="sky-decor cloud-one">☁️</view>
    <view class="sky-decor cloud-two">☁️</view>
    <view class="sky-decor rainbow">🌈</view>

    <!-- 顶部导航栏 -->
    <view class="nav-bar">
      <view class="nav-left">
        <button class="logout-btn" size="mini" type="default" @click="handleLogout">
          退出
        </button>
      </view>
      <view class="nav-center">
        <text class="nav-title">学习计划</text>
      </view>
      <view class="nav-right">
        <view class="coin-pill">
          🪙 {{ rewardBalance }}
        </view>
      </view>
    </view>

    <!-- 日期选择器 -->
    <view class="date-section">
      <text class="date-label">🗓️ 选择日期</text>
      <picker mode="date" :value="selectedDate" @change="onDateChange">
        <view class="date-picker-btn">
          {{ selectedDate }} {{ formatWeekday(selectedDate) }}
        </view>
      </picker>
    </view>

    <!-- 账户标识 -->
    <view class="account-bar">
      <text class="account-text">{{ isAdmin ? '👨‍👩‍👧 家长' : '🧒 孩子' }}</text>
      <text class="account-name">{{ currentNickname }}</text>
    </view>

    <!-- 主内容区 -->
    <scroll-view scroll-y class="main-scroll">
      <!-- 家长模式：添加任务面板 -->
      <view v-if="isAdmin" class="add-task-panel">
        <view class="panel-header">
          <text class="panel-icon">⚡</text>
          <text class="panel-title">预设任务快选</text>
        </view>
        <scroll-view scroll-x class="preset-scroll">
          <view class="preset-grid">
            <button
              v-for="preset in TASK_PRESETS"
              :key="preset"
              :class="['preset-chip', { active: selectedTaskName === preset }]"
              hover-class="preset-chip-hover"
              @click="selectPresetTask(preset)"
            >
              {{ preset }}
            </button>
            <button
              :class="['preset-chip', 'custom-chip', { active: customTaskMode }]"
              hover-class="preset-chip-hover"
              @click="selectCustomTask"
            >
              ✏️ 自定义
            </button>
          </view>
        </scroll-view>

        <view class="task-form">
          <view class="form-label">
            <text class="label-icon">📝</text>
            <text>任务名</text>
          </view>
          <view class="task-create-row">
            <input
              v-model="selectedTaskName"
              class="cartoon-input"
              placeholder="选择预设任务，或点击自定义输入任务名"
              maxlength="60"
            />
            <CoinStepper v-model="taskCoins" :min="0" :max="99" hint="完成即可获得金币" />
            <button
              class="add-btn"
              type="primary"
              :loading="saving"
              @click="handleAddTask"
            >
              <text class="btn-icon">➕</text> 添加任务
            </button>
          </view>
        </view>
      </view>

      <!-- 孩子模式提示 -->
      <view v-else class="child-tip">
        <text class="tip-icon">🧒</text>
        <text class="tip-text">
          {{ isTodaySelected ? '点击任务方块完成今天打卡。' : '可以查看其他日期任务，但只能打卡今天的任务。' }}
        </text>
      </view>

      <!-- 空状态 -->
      <view v-if="!loading && tasks.length === 0" class="empty-state">
        <text class="empty-mascot">🐣</text>
        <text class="empty-text">
          {{ isAdmin ? '可以添加单日任务，或用下方一周创建器批量安排。' : '等家长安排任务后，就能开始打卡啦！' }}
        </text>
      </view>

      <!-- 任务列表 -->
      <view v-else class="tasks-list">
        <view v-for="task in tasks" :key="task.id" :class="['task-item', { done: task.done, locked: !canCheckIn }]">
          <view class="task-main" @click="handleTaskClick(task)">
            <text class="task-status">{{ task.done ? '⭐' : canCheckIn ? '📘' : '🔒' }}</text>
            <text class="task-name">{{ task.name }}</text>
            <text class="coin-reward">+{{ task.coins }} 金币</text>
            <text v-if="task.done" class="task-done-badge">🟫✨ 完成</text>
            <text v-else-if="canCheckIn" class="task-hint">点击打卡</text>
            <text v-else class="task-hint locked-text">仅当天可打卡</text>
          </view>
          <button v-if="isAdmin" class="delete-btn" size="mini" type="warn" @click="handleDeleteTask(task)">
            删除
          </button>
        </view>
      </view>

      <!-- 周计划编辑器（家长） -->
      <view v-if="isAdmin" class="week-editor-card">
        <view class="section-header">
          <view class="header-left">
            <view class="title-badge">🧩 一周创建器</view>
            <text class="section-title">一次安排周一到周日</text>
          </view>
        </view>

        <!-- 通用任务 -->
        <view class="common-task-box">
          <view class="common-header">
            <view>
              <view class="form-label">
                <text class="label-icon">📋</text>
                <text>通用任务（每行一个）</text>
              </view>
              <text class="form-hint">格式：任务名 或 任务名 | 金币，例如：计算小达人 | 2</text>
            </view>
            <button class="copy-btn" size="mini" type="primary" @click="copyToWeek">
              复制到整周
            </button>
          </view>
          <textarea
            v-model="commonWeekTasks"
            class="cartoon-textarea"
            placeholder="语文五星学霸 | 2\n计算小达人 | 1\n英语打卡"
            :show-count="false"
          />
        </view>

        <!-- 每日编辑器 -->
        <view class="week-editor-grid">
          <view v-for="day in weekEditorDays" :key="day.date" class="day-editor">
            <text class="editor-weekday">{{ formatWeekday(day.date) }}</text>
            <text class="editor-date">{{ day.date }}</text>
            <textarea
              v-model="day.text"
              class="cartoon-textarea editor-textarea"
              placeholder="每行一个任务，可写：任务名 | 金币"
              :show-count="false"
            />
          </view>
        </view>

        <button class="save-week-btn" type="primary" :loading="weekSaving" @click="handleSaveWeek">
          💾 保存本周计划（覆盖原有任务）
        </button>
      </view>

      <!-- 成就卡片 -->
      <view class="achievement-card">
        <view class="achievement-mascot">🦊</view>
        <view class="achievement-label">当天成就</view>
        <text class="achievement-count">{{ completedCount }} / {{ tasks.length }}</text>
        <text class="achievement-text">{{ achievementText }}</text>

        <!-- 进度条 -->
        <view class="progress-track">
          <view class="progress-fill" :style="{ width: `${completionPercent}%` }"></view>
        </view>

        <!-- 奖牌 -->
        <view class="medals">
          <view :class="['medal', { active: completionPercent >= 25 }]">⭐</view>
          <view :class="['medal', { active: completionPercent >= 50 }]">🏅</view>
          <view :class="['medal', { active: completionPercent >= 100 }]">🏆</view>
        </view>

        <!-- 周总览 -->
        <view class="week-overview">
          <view class="overview-header">
            <view class="achievement-label">📅 本周总览</view>
            <text class="overview-range">{{ weekRangeText }}</text>
          </view>
          <view class="week-days-grid">
            <view
              v-for="day in weekDays"
              :key="day.date"
              :class="['week-day-card', { active: day.date === selectedDate }]"
              @click="selectDay(day.date)"
            >
              <view class="day-main">
                <text class="weekday-name">{{ formatWeekday(day.date) }}</text>
                <text class="day-num">{{ day.date.slice(5) }}</text>
              </view>
              <view class="day-meta">
                <text class="day-progress">{{ day.done }} / {{ day.total }} 完成</text>
                <view class="mini-progress">
                  <view class="mini-progress-fill" :style="{ width: `${day.percent}%` }"></view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CoinStepper from '@/components/CoinStepper.vue'
import { usePlans } from '@/composables/usePlans'
import { useRewards } from '@/composables/useRewards'

// ===== 常量 =====
const TASK_PRESETS = [
  '语文五星学霸', '默写能手', '计算小达人', '计算小超市',
  '加油站', '写字课的字', '英语打卡', '语文单元复习',
  '数学单元复习', '订正作业', '珠心算',
]

// ===== 状态 =====
const selectedDate = ref(getLocalDateString())
const selectedTaskName = ref(TASK_PRESETS[0])
const customTaskMode = ref(false)
const taskCoins = ref(1)
const commonWeekTasks = ref('')
const currentNickname = ref(uni.getStorageSync('nickname') || 'child')

// ===== 从 composables 获取 =====
const {
  tasks,
  plans,
  loading,
  weekLoading,
  saving,
  weekSaving,
  completedCount,
  completionPercent,
  weekDays,
  isTodaySelected,
  canCheckInSelectedDate: canCheckIn,
  selectedWeekday,
  weekRangeText,
  achievementText,
  isAdmin,
  fetchPlan,
  fetchWeekPlan,
  toggleTask,
  addTask,
  deleteTask,
  saveWeekPlan,
} = usePlans(selectedDate)

// 周编辑器天数
const weekEditorDays = ref<Array<{ date: string; text: string }>>([])

// ===== 初始化周编辑器 =====
function initWeekEditor() {
  const d = new Date(`${selectedDate.value}T00:00:00`)
  const dayOfWeek = d.getDay()
  const monday = new Date(d)
  monday.setDate(d.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
  weekEditorDays.value = []
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday)
    day.setDate(monday.getDate() + i)
    const dateStr = `${day.getFullYear()}-${String(day.getMonth()+1).padStart(2,'0')}-${String(day.getDate()).padStart(2,'0')}`
    const plan = plans.value?.[dateStr]
    weekEditorDays.value.push({
      date: dateStr,
      text: (plan?.tasks || []).map((t: any) => `${t.name} | ${t.coins}`).join('\n'),
    })
  }
}

// ===== 奖励 =====
const rewardBalance = ref(0)

async function fetchRewards() {
  const { rewardSummary, fetchRewards: doFetch } = useRewards()
  await doFetch()
  if (rewardSummary.value) {
    rewardBalance.value = rewardSummary.value.balance
  }
}

// ===== 工具函数 =====
function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatWeekday(date: string) {
  const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const parsed = new Date(`${date}T00:00:00`)
  return WEEKDAY_LABELS[parsed.getDay()]
}

function parseTaskLine(line: string) {
  const [rawName, rawCoins] = line.split('|')
  const name = rawName.trim()
  if (!name) return null
  const parsed = Number.parseInt((rawCoins || '1').trim(), 10)
  return { name, coins: Number.isFinite(parsed) && parsed >= 0 ? parsed : 0 }
}

function parseTaskLines(text: string) {
  return text
    .split('\n')
    .map((line) => parseTaskLine(line))
    .filter((task): task is { name: string; coins: number } => Boolean(task))
}

function formatTaskLine(task: any) {
  return `${task.name} | ${task.coins}`
}

function getPercent(dayTasks: any[]) {
  if (dayTasks.length === 0) return 0
  return Math.round((dayTasks.filter((task: any) => task.done).length / dayTasks.length) * 100)
}

// ===== 同步编辑器 =====
function syncEditorFromWeek(plan: any) {
  weekEditorDays.value = (plan?.days || []).map((day: any) => ({
    date: day.date,
    text: (day.tasks || []).map(formatTaskLine).join('\n'),
  }))
}

// ===== 事件处理 =====
async function onDateChange(e: any) {
  selectedDate.value = e.detail.value
  await loadSelectedDate()
}

async function loadSelectedDate() {
  await Promise.all([fetchPlan(), fetchWeekPlan(), fetchRewards()])
  initWeekEditor()
}

function selectPresetTask(taskName: string) {
  selectedTaskName.value = taskName
  customTaskMode.value = false
}

function selectCustomTask() {
  selectedTaskName.value = ''
  customTaskMode.value = true
}

async function handleAddTask() {
  const taskName = selectedTaskName.value.trim()
  if (!taskName) {
    uni.showToast({ title: '请先选择或输入任务内容', icon: 'none' })
    return
  }
  await addTask(taskName, taskCoins.value)
  if (customTaskMode.value) {
    selectedTaskName.value = ''
  }
}

function handleTaskClick(task: any) {
  if (!canCheckIn.value) {
    uni.showToast({ title: '只能打卡今天的任务', icon: 'none' })
    return
  }
  toggleTask(task.id, !task.done)
}

async function handleDeleteTask(task: any) {
  try {
    await new Promise<void>((resolve, reject) => {
      uni.showModal({
        title: '删除任务',
        content: `确定删除"${task.name}"吗？`,
        success(res) {
          if (res.confirm) resolve()
          else reject('cancel')
        },
        fail: reject,
      })
    })
    await deleteTask(task.id)
  } catch (e: any) {
    if (e === 'cancel') return
  }
}

function copyToWeek() {
  const commonTasks = parseTaskLines(commonWeekTasks.value)
  if (!commonTasks.length) {
    uni.showToast({ title: '请先输入通用任务', icon: 'none' })
    return
  }
  const commonText = commonTasks.map((t) => `${t.name} | ${t.coins}`).join('\n')
  weekEditorDays.value = weekEditorDays.value.map((day) => ({ ...day, text: commonText }))
  uni.showToast({ title: '已复制到周一到周日', icon: 'success' })
}

async function handleSaveWeek() {
  await saveWeekPlan(weekEditorDays.value)
}

function selectDay(date: string) {
  selectedDate.value = date
  loadSelectedDate()
}

function handleLogout() {
  uni.removeStorageSync('openid')
  uni.removeStorageSync('role')
  uni.removeStorageSync('nickname')
  uni.reLaunch({ url: '/pages/login/login' })
}

// ===== 生命周期 =====
onMounted(async () => {
  const openid = uni.getStorageSync('openid')
  if (!openid) {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  await loadSelectedDate()
})
</script>

<style scoped lang="scss">
.plan-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(135deg, #7dd3fc 0%, #b9fbc0 48%, #fff1a8 100%);
}

/* 天空装饰 */
.sky-decor {
  position: absolute;
  z-index: 0;
  pointer-events: none;
  filter: drop-shadow(0 8px 12px rgba(31, 41, 55, 0.12));
}
.cloud-one { top: 28px; left: 44px; font-size: 74px; }
.cloud-two { top: 96px; right: 94px; font-size: 74px; }
.rainbow { top: 28px; right: 250px; font-size: 72px; transform: rotate(-8deg); }

/* 顶部导航 */
.nav-bar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16rpx 24rpx;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(10rpx);
}

.logout-btn {
  font-size: 24rpx;
  color: #64748b;
  background: #f1f5f9;
  border-radius: 12rpx;
  padding: 0 16rpx;
}

.nav-center {
  flex: 1;
  text-align: center;
}

.nav-title {
  font-size: 32rpx;
  font-weight: 900;
  color: #0f766e;
}

.nav-right {
  display: flex;
  align-items: center;
}

.coin-pill {
  padding: 8rpx 16rpx;
  border-radius: 999rpx;
  background: #fef3c7;
  color: #92400e;
  font-size: 24rpx;
  font-weight: 900;
}

/* 日期选择 */
.date-section {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16rpx;
  padding: 12rpx 24rpx;
}

.date-label {
  font-size: 24rpx;
  font-weight: 900;
  color: #075985;
}

.date-picker-btn {
  padding: 10rpx 20rpx;
  border-radius: 16rpx;
  border: 3rpx solid rgba(59, 130, 246, 0.25);
  background: #e0f2fe;
  color: #075985;
  font-size: 24rpx;
  font-weight: 900;
  text-align: center;
}

/* 账户栏 */
.account-bar {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12rpx;
  padding: 8rpx;
}

.account-text {
  font-size: 24rpx;
  font-weight: 900;
  color: #166534;
}

.account-name {
  font-size: 28rpx;
  font-weight: 900;
  color: #0f766e;
}

/* 主滚动区 */
.main-scroll {
  flex: 1;
  width: 100%;
  padding: 0 20rpx 20rpx;
  overflow-y: auto;
  box-sizing: border-box;
}

/* 添加任务面板 */
.add-task-panel {
  margin-bottom: 22rpx;
  padding: 18rpx;
  border: 3rpx solid rgba(244, 114, 182, 0.22);
  border-radius: 28rpx;
  background: linear-gradient(135deg, #fff7ed, #fdf2f8);
}

.panel-header {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 12rpx;
  color: #be123c;
  font-weight: 900;
}

.panel-icon { font-size: 28rpx; }
.panel-title { font-size: 28rpx; }

.preset-scroll {
  width: 100%;
  white-space: nowrap;
  margin-bottom: 16rpx;
}

.preset-grid {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 10rpx;
}

.preset-chip {
  display: inline-block;
  border: 3rpx solid rgba(14, 116, 144, 0.18);
  border-radius: 999rpx;
  padding: 8rpx 12rpx;
  background: #f0f9ff;
  color: #075985;
  font-weight: 900;
  font-size: 22rpx;
  box-shadow: 0 5rpx 0 rgba(14, 116, 144, 0.12);
  white-space: normal;
}

.preset-chip.active,
.preset-chip-hover {
  background: #dcfce7;
  color: #166534;
}

.custom-chip {
  background: #fef3c7;
  color: #92400e;
}

.task-form {
  margin-top: 10rpx;
}

.form-label {
  display: flex;
  align-items: center;
  gap: 8rpx;
  margin-bottom: 12rpx;
  color: #be123c;
  font-weight: 900;
}

.label-icon { font-size: 24rpx; }

.task-create-row {
  display: flex;
  flex-direction: column;
  gap: 12rpx;
}

.cartoon-input {
  width: 100%;
  height: 48rpx;
  padding: 12rpx 16rpx;
  border: 3rpx solid rgba(244, 114, 182, 0.35);
  border-radius: 20rpx;
  background: #fff;
  box-shadow: inset 0 -4rpx 0 rgba(244, 114, 182, 0.08);
  font-size: 26rpx;
}

.cartoon-textarea {
  width: 100%;
  padding: 12rpx;
  border: 3rpx solid rgba(244, 114, 182, 0.35);
  border-radius: 20rpx;
  background: #fff;
  box-shadow: inset 0 -4rpx 0 rgba(244, 114, 182, 0.08);
  font-size: 24rpx;
  font-weight: 700;
  min-height: 120rpx;
}

.add-btn {
  min-height: 46rpx;
  border: 0;
  border-radius: 20rpx;
  color: #fff;
  font-weight: 900;
  background: linear-gradient(135deg, #fb7185, #f97316);
  box-shadow: 0 8rpx 0 #be123c;
}

.add-btn:active {
  transform: translateY(2rpx);
  box-shadow: 0 4rpx 0 #be123c;
}

.btn-icon { font-size: 24rpx; }

/* 孩子模式提示 */
.child-tip {
  margin-bottom: 22rpx;
  padding: 18rpx;
  border: 3rpx dashed rgba(14, 116, 144, 0.22);
  border-radius: 28rpx;
  background: rgba(240, 249, 255, 0.78);
  display: flex;
  align-items: center;
  gap: 12rpx;
  color: #075985;
  font-weight: 900;
}

.tip-icon { font-size: 36rpx; }
.tip-text { font-size: 24rpx; line-height: 1.5; }

/* 空状态 */
.empty-state {
  padding: 18rpx 0 6rpx;
  border: 3rpx dashed rgba(14, 116, 144, 0.22);
  border-radius: 26rpx;
  background: rgba(240, 249, 255, 0.72);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.empty-mascot { font-size: 76rpx; }
.empty-text { font-size: 24rpx; color: #64748b; font-weight: 800; text-align: center; }

/* 任务列表 */
.tasks-list {
  display: flex;
  flex-direction: column;
  gap: 14rpx;
  margin-bottom: 22rpx;
}

.task-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10rpx;
  padding: 12rpx;
  overflow: hidden;
  border: 3rpx solid rgba(14, 116, 144, 0.18);
  border-radius: 24rpx;
  background: linear-gradient(135deg, #dbeafe, #ecfeff);
  box-shadow: 0 8rpx 0 rgba(14, 116, 144, 0.14);
}

.task-item:nth-child(3n + 2) { background: linear-gradient(135deg, #fce7f3, #fff7ed); }
.task-item:nth-child(3n) { background: linear-gradient(135deg, #dcfce7, #fef9c3); }
.task-item.done { border-color: rgba(34, 197, 94, 0.38); background: linear-gradient(135deg, #bbf7d0, #fef3c7); }
.task-item.locked { opacity: 0.7; }

.task-main {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 12rpx;
  min-width: 0;
  padding: 4rpx 0;
}

.task-status {
  flex: 0 0 50rpx;
  width: 50rpx;
  height: 50rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3rpx solid rgba(15, 118, 110, 0.22);
  border-radius: 18rpx;
  background: #fff;
  font-size: 25rpx;
}

.task-name {
  flex: 1;
  min-width: 0;
  color: #1f2937;
  font-size: 26rpx;
  font-weight: 900;
}

.task-item.done .task-name {
  color: #15803d;
  text-decoration: line-through;
}

.coin-reward {
  flex: 0 0 auto;
  padding: 6rpx 9rpx;
  border-radius: 999rpx;
  background: #fef3c7;
  color: #92400e;
  font-size: 22rpx;
  font-weight: 900;
  white-space: nowrap;
}

.task-done-badge {
  padding: 7rpx 10rpx;
  border-radius: 999rpx;
  background: #fef9c3;
  color: #166534;
  font-size: 22rpx;
  font-weight: 900;
}

.task-hint {
  flex: 0 0 auto;
  font-size: 22rpx;
  font-weight: 900;
  color: #0284c7;
  white-space: nowrap;
}

.locked-text { color: #9ca3af !important; }

.delete-btn {
  font-size: 20rpx;
  padding: 0 16rpx;
}

/* 周编辑器 */
.week-editor-card {
  margin-bottom: 16rpx;
  padding: 14rpx 20rpx 18rpx;
  border: 4rpx solid rgba(47, 93, 98, 0.18);
  border-radius: 34rpx;
  background: rgba(255, 253, 240, 0.96);
  box-shadow: 0 18rpx 0 rgba(47, 93, 98, 0.08);
}

.section-header { margin-bottom: 16rpx; }

.header-left {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.title-badge {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 14rpx;
  border: 2rpx solid rgba(251, 146, 60, 0.45);
  border-radius: 999rpx;
  background: #fed7aa;
  color: #7c2d12;
  font-weight: 900;
  font-size: 24rpx;
  width: fit-content;
}

.section-title {
  font-size: 32rpx;
  font-weight: 900;
  color: #0f766e;
}

.common-task-box {
  margin-bottom: 8rpx;
  padding: 10rpx 14rpx;
  border: 2rpx solid rgba(244, 114, 182, 0.18);
  border-radius: 18rpx;
  background: linear-gradient(135deg, #fff7ed, #fdf2f8);
}

.common-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12rpx;
  margin-bottom: 12rpx;
}

.form-hint {
  font-size: 20rpx;
  color: #64748b;
  font-weight: 700;
}

.copy-btn {
  font-size: 22rpx;
  padding: 0 16rpx;
  background: linear-gradient(135deg, #22c55e, #0ea5e9);
  color: #fff;
  border-radius: 12rpx;
  box-shadow: 0 8rpx 0 #047857;
}

.week-editor-grid {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  margin-bottom: 12rpx;
}

.day-editor {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 4rpx;
  padding: 10rpx 16rpx;
  border: 2rpx solid rgba(14, 116, 144, 0.12);
  border-radius: 16rpx;
  background: linear-gradient(135deg, #f0f9ff 0%, #ecfeff 100%);
}

.day-editor:nth-child(even) {
  background: linear-gradient(135deg, #fff7ed 0%, #fef9c3 100%);
}

.editor-weekday {
  color: #0f766e;
  font-size: 24rpx;
  font-weight: 900;
}

.editor-date {
  color: #94a3b8;
  font-size: 18rpx;
  font-weight: 700;
}

.editor-textarea {
  min-height: 60rpx;
  max-height: 120rpx;
}

.save-week-btn {
  width: 100%;
  min-height: 46rpx;
  border: 0;
  border-radius: 20rpx;
  color: #fff;
  font-weight: 900;
  font-size: 28rpx;
  background: linear-gradient(135deg, #22c55e, #0ea5e9);
  box-shadow: 0 8rpx 0 #047857;
}

.save-week-btn:active {
  transform: translateY(2rpx);
  box-shadow: 0 4rpx 0 #047857;
}

/* 成就卡片 */
.achievement-card {
  padding: 22rpx;
  margin-bottom: 22rpx;
  border: 4rpx solid rgba(47, 93, 98, 0.18);
  border-radius: 34rpx;
  background: rgba(255, 253, 240, 0.96);
  box-shadow: 0 18rpx 0 rgba(47, 93, 98, 0.08);
  text-align: center;
}

.achievement-mascot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 80rpx;
  height: 80rpx;
  margin: 0 auto 12rpx;
  border: 4rpx solid rgba(251, 146, 60, 0.42);
  border-radius: 30rpx;
  background: #ffedd5;
  font-size: 50rpx;
}

.achievement-label {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 8rpx 14rpx;
  border: 2rpx solid rgba(251, 146, 60, 0.45);
  border-radius: 999rpx;
  background: #fed7aa;
  color: #7c2d12;
  font-weight: 900;
  font-size: 24rpx;
}

.achievement-count {
  display: block;
  margin: 18rpx 0 4rpx;
  color: #0f766e;
  font-size: 44rpx;
  font-weight: 900;
}

.achievement-text {
  display: block;
  min-height: 44rpx;
  margin: 10rpx 0 18rpx;
  color: #64748b;
  font-size: 24rpx;
  font-weight: 800;
  line-height: 1.45;
}

.progress-track {
  overflow: hidden;
  border: 3rpx solid rgba(15, 118, 110, 0.18);
  border-radius: 999rpx;
  background: #e0f2fe;
  height: 18rpx;
  box-shadow: inset 0 3rpx 8rpx rgba(15, 23, 42, 0.12);
}

.progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #facc15, #fb7185);
  transition: width 0.35s ease;
}

.medals {
  display: flex;
  justify-content: center;
  gap: 12rpx;
  margin-top: 18rpx;
}

.medal {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44rpx;
  height: 44rpx;
  border-radius: 16rpx;
  background: #e5e7eb;
  filter: grayscale(1);
  opacity: 0.55;
  font-size: 28rpx;
}

.medal.active {
  background: #fef3c7;
  filter: grayscale(0);
  opacity: 1;
}

/* 周总览 */
.week-overview {
  margin-top: 20rpx;
  padding-top: 18rpx;
  border-top: 3rpx dashed rgba(251, 146, 60, 0.28);
}

.overview-header {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8rpx;
  margin-bottom: 12rpx;
}

.overview-range {
  font-size: 20rpx;
  color: #64748b;
  font-weight: 900;
}

.week-days-grid {
  display: flex;
  flex-direction: column;
  gap: 9rpx;
}

.week-day-card {
  display: grid;
  grid-template-columns: 88rpx 1fr;
  gap: 6rpx;
  width: 100%;
  padding: 10rpx;
  border: 3rpx solid rgba(14, 116, 144, 0.16);
  border-radius: 20rpx;
  background: linear-gradient(135deg, #eff6ff, #ecfeff);
  color: #075985;
  font-weight: 900;
  box-shadow: 0 6rpx 0 rgba(14, 116, 144, 0.1);
}

.week-day-card:nth-child(2n) {
  background: linear-gradient(135deg, #fff7ed, #fef9c3);
}

.week-day-card.active {
  background: linear-gradient(135deg, #dcfce7, #fef3c7);
  color: #166534;
  box-shadow: 0 8rpx 0 rgba(34, 197, 94, 0.16);
}

.day-main {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 8rpx 6rpx;
  border-radius: 16rpx;
  background: rgba(255, 255, 255, 0.72);
  box-shadow: inset 0 -4rpx 0 rgba(14, 116, 144, 0.08);
}

.weekday-name { color: #be123c; font-size: 20rpx; }
.day-num { color: #0f766e; font-size: 22rpx; }

.day-meta {
  display: flex;
  flex-direction: column;
  gap: 8rpx;
  min-width: 0;
}

.day-progress { color: #475569; font-size: 20rpx; }

.mini-progress {
  overflow: hidden;
  border: 3rpx solid rgba(15, 118, 110, 0.18);
  border-radius: 999rpx;
  background: #e0f2fe;
  height: 12rpx;
}

.mini-progress-fill {
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #22c55e, #facc15, #fb7185);
}
</style>

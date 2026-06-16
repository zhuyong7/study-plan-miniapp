/**
 * 学习计划 Composable - 基于本地 storage 数据
 */
import { ref, computed, type Ref } from 'vue'
import type { DayPlan, WeekEditorDay, WeekSummaryDay } from '@/types'
import { loadPlans, savePlans, getDayPlan, saveDayPlan } from './useLocalData'

export function usePlans(selectedDate: Ref<string>) {
  const loading = ref(false)
  const weekLoading = ref(false)
  const saving = ref(false)
  const weekSaving = ref(false)

  // 从 storage 加载 plans
  const plans = ref<Record<string, DayPlan>>(loadPlans())

  const today = getLocalDateString()
  const isAdmin = computed(() => uni.getStorageSync('role') === 'admin')

  const tasks = computed(() => {
    const plan = getDayPlan(plans.value, selectedDate.value)
    return plan?.tasks || []
  })

  const completedCount = computed(() => tasks.value.filter((t: any) => t.done).length)
  const completionPercent = computed(() => getPercent(tasks.value))

  // weekDays 需要返回 { date, done, total, percent } 供 plan.vue 模板使用
  const weekDays = computed<WeekSummaryDay[]>(() => {
    const result: WeekSummaryDay[] = []
    const d = new Date(`${selectedDate.value}T00:00:00`)
    const dayOfWeek = d.getDay()
    const monday = new Date(d)
    monday.setDate(d.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
    for (let i = 0; i < 7; i++) {
      const day = new Date(monday)
      day.setDate(monday.getDate() + i)
      const dateStr = formatDate(day)
      const plan = getDayPlan(plans.value, dateStr)
      const dayTasks = plan?.tasks || []
      const done = dayTasks.filter((t: any) => t.done).length
      result.push({
        date: dateStr,
        total: dayTasks.length,
        done,
        percent: getPercent(dayTasks),
      })
    }
    return result
  })

  const isTodaySelected = computed(() => selectedDate.value === today)
  const canCheckInSelectedDate = computed(() => isAdmin.value || isTodaySelected.value)
  const selectedWeekday = computed(() => {
    const WEEKDAY_LABELS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
    const d = new Date(`${selectedDate.value}T00:00:00`)
    return WEEKDAY_LABELS[d.getDay()]
  })
  const weekRangeText = computed(() => {
    const d = new Date(selectedDate.value)
    const dayOfWeek = d.getDay()
    const monday = new Date(d)
    monday.setDate(d.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    return `${formatDate(monday)} 至 ${formatDate(sunday)}`
  })
  const achievementText = computed(() => {
    if (tasks.value.length === 0) return '这一天还没有任务，小狐狸正在等待计划。'
    if (completionPercent.value === 100) return '太棒啦！这一天的学习星星全部点亮！'
    if (completionPercent.value >= 50) return '已经完成一大半啦，继续加油！'
    if (completionPercent.value > 0) return '开局很棒，再完成几个任务吧！'
    return '点击任务方块，开始今天的打卡。'
  })

  async function fetchPlan() {
    loading.value = true
    try {
      await new Promise(r => setTimeout(r, 200))
      // 如果当天没有计划，创建一个空计划
      if (!getDayPlan(plans.value, selectedDate.value)) {
        const emptyPlan: DayPlan = { date: selectedDate.value, tasks: [] }
        plans.value = saveDayPlan(plans.value, emptyPlan)
      }
    } finally {
      loading.value = false
    }
  }

  async function fetchWeekPlan() {
    weekLoading.value = true
    try {
      await new Promise(r => setTimeout(r, 100))
    } finally {
      weekLoading.value = false
    }
  }

  async function toggleTask(taskId: number, done: boolean) {
    const plan = getDayPlan(plans.value, selectedDate.value)
    if (!plan) return
    const task = plan.tasks.find((t: any) => t.id === taskId)
    if (task) {
      task.done = done
      if (done && !task.rewardClaimedBy?.includes(uni.getStorageSync('nickname') || 'child')) {
        task.rewardClaimedBy = [...(task.rewardClaimedBy || []), uni.getStorageSync('nickname') || 'child']
        // 更新金币余额
        const rewards = JSON.parse(uni.getStorageSync('local_rewards') || '{}')
        const nickname = uni.getStorageSync('nickname') || 'child'
        if (!rewards.balances) rewards.balances = { child: 5 }
        if (!rewards.balances[nickname]) rewards.balances[nickname] = 0
        rewards.balances[nickname] += task.coins
        uni.setStorageSync('local_rewards', JSON.stringify(rewards))
      }
      savePlans(plans.value)
    }
  }

  async function addTask(taskName: string, coins: number = 1) {
    saving.value = true
    try {
      let plan = getDayPlan(plans.value, selectedDate.value)
      if (!plan) {
        const newPlan: DayPlan = { date: selectedDate.value, tasks: [] }
        plans.value = saveDayPlan(plans.value, newPlan)
      }
      plan = getDayPlan(plans.value, selectedDate.value)
      if (!plan) return
      const newTask = { id: nextTaskId(plan.tasks), name: taskName, done: false, coins, rewardClaimedBy: [] }
      plan.tasks.push(newTask)
      savePlans(plans.value)
      uni.showToast({ title: '任务已添加', icon: 'success' })
    } finally {
      saving.value = false
    }
  }

  async function deleteTask(taskId: number) {
    const plan = getDayPlan(plans.value, selectedDate.value)
    if (!plan) return
    plan.tasks = plan.tasks.filter((t: any) => t.id !== taskId)
    savePlans(plans.value)
    uni.showToast({ title: '任务已删除', icon: 'success' })
  }

  async function saveWeekPlan(editorDays: WeekEditorDay[]) {
    weekSaving.value = true
    try {
      for (const day of editorDays) {
        const lines = day.text.split('\n').filter(l => l.trim())
        const tasks = lines.map((line, idx) => {
          const parsed = parseTaskLine(line)
          return parsed || { name: line.trim(), coins: 1 }
        }).map((t: any, idx: number) => ({
          id: idx + 1,
          name: t.name,
          coins: t.coins,
          done: false,
          rewardClaimedBy: [],
        }))
        const dayPlan: DayPlan = { date: day.date, tasks }
        plans.value = saveDayPlan(plans.value, dayPlan)
      }
      uni.showToast({ title: '本周计划已保存', icon: 'success' })
    } finally {
      weekSaving.value = false
    }
  }

  return {
    tasks, plans, weekLoading, loading, saving, weekSaving,
    completedCount, completionPercent, weekDays,
    isTodaySelected, canCheckInSelectedDate,
    selectedWeekday, weekRangeText, achievementText, isAdmin,
    fetchPlan, fetchWeekPlan, toggleTask, addTask, deleteTask, saveWeekPlan,
  }
}

// ===== 工具函数 =====

function nextTaskId(tasks: any[]): number {
  if (tasks.length === 0) return 1
  return Math.max(...tasks.map((t: any) => t.id)) + 1
}

export function parseTaskLine(line: string) {
  const [rawName, rawCoins] = line.split('|')
  const name = rawName.trim()
  if (!name) return null
  const parsed = Number.parseInt((rawCoins || '1').trim(), 10)
  return { name, coins: Number.isFinite(parsed) && parsed >= 0 ? parsed : 1 }
}

function getPercent(dayTasks: any[]) {
  if (dayTasks.length === 0) return 0
  return Math.round((dayTasks.filter((t: any) => t.done).length / dayTasks.length) * 100)
}

function getLocalDateString(date = new Date()) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDate(d: Date) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/**
 * 学习计划 Composable
 */
import { ref, computed, type Ref } from 'vue'
import type { DayPlan, WeekPlan, WeekSummaryDay, WeekEditorDay } from '@/types'

const plansCloudFunc = 'plans'
const weekCloudFunc = 'week'

export function usePlans(selectedDate: Ref<string>) {
  const tasks = ref<any[]>([])
  const weekPlan = ref<WeekPlan | null>(null)
  const loading = ref(false)
  const weekLoading = ref(false)
  const saving = ref(false)
  const weekSaving = ref(false)

  const today = getLocalDateString()
  const isAdmin = computed(() => uni.getStorageSync('role') === 'admin')

  const completedCount = computed(() => tasks.value.filter((t: any) => t.done).length)
  const completionPercent = computed(() => getPercent(tasks.value))

  const weekDays = computed<WeekSummaryDay[]>(() => {
    return (weekPlan.value?.days || []).map((day) => {
      const done = (day.tasks || []).filter((t: any) => t.done).length
      return {
        date: day.date,
        total: day.tasks?.length || 0,
        done,
        percent: getPercent(day.tasks || []),
      }
    })
  })

  const isTodaySelected = computed(() => selectedDate.value === today)
  const canCheckInSelectedDate = computed(() => isAdmin.value || isTodaySelected.value)

  const selectedWeekday = computed(() => formatWeekday(selectedDate.value))
  const weekRangeText = computed(() => {
    if (!weekPlan.value) return '加载中...'
    return `${weekPlan.value.startDate} 至 ${weekPlan.value.endDate}`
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
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: plansCloudFunc,
          data: { action: 'getDayPlan', date: selectedDate.value },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        tasks.value = res.result.tasks || []
      }
      // #endif
      // #ifndef MP-WEIXIN
      tasks.value = []
      // #endif
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '加载失败', icon: 'none' })
    } finally {
      loading.value = false
    }
  }

  async function fetchWeekPlan() {
    weekLoading.value = true
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: weekCloudFunc,
          data: { action: 'getWeekPlan', date: selectedDate.value },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        weekPlan.value = res.result
      }
      // #endif
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '加载失败', icon: 'none' })
    } finally {
      weekLoading.value = false
    }
  }

  async function toggleTask(taskId: number, done: boolean) {
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: plansCloudFunc,
          data: {
            action: 'updateTask',
            date: selectedDate.value,
            taskId,
            done,
          },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        tasks.value = res.result.tasks || []
        await Promise.all([fetchWeekPlan()])
      }
      // #endif
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '更新失败', icon: 'none' })
    }
  }

  async function addTask(taskName: string, coins: number = 1) {
    saving.value = true
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: plansCloudFunc,
          data: {
            action: 'createTask',
            date: selectedDate.value,
            task: { name: taskName, coins },
          },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        tasks.value = res.result.tasks || []
        await fetchWeekPlan()
      }
      // #endif
      uni.showToast({ title: '任务已添加', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '添加失败', icon: 'none' })
    } finally {
      saving.value = false
    }
  }

  async function deleteTask(taskId: number) {
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: plansCloudFunc,
          data: { action: 'deleteTask', date: selectedDate.value, taskId },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        tasks.value = res.result.tasks || []
        await fetchWeekPlan()
      }
      // #endif
      uni.showToast({ title: '任务已删除', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '删除失败', icon: 'none' })
    }
  }

  async function saveWeekPlan(editorDays: WeekEditorDay[]) {
    weekSaving.value = true
    try {
      const daysData = editorDays.map((day) => ({
        date: day.date,
        tasks: parseTaskLines(day.text),
      }))
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: weekCloudFunc,
          data: { action: 'replaceWeekPlan', date: selectedDate.value, days: daysData },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        weekPlan.value = res.result
      }
      // #endif
      uni.showToast({ title: '本周计划已保存', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '保存失败', icon: 'none' })
    } finally {
      weekSaving.value = false
    }
  }

  return {
    tasks,
    weekPlan,
    loading,
    weekLoading,
    saving,
    weekSaving,
    completedCount,
    completionPercent,
    weekDays,
    isTodaySelected,
    canCheckInSelectedDate,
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
  }
}

// ===== 工具函数 =====

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getPercent(dayTasks: any[]) {
  if (dayTasks.length === 0) return 0
  return Math.round((dayTasks.filter((task: any) => task.done).length / dayTasks.length) * 100)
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

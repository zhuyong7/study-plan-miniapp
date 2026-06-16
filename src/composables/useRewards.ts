/**
 * 奖励市场 Composable - 基于本地 storage 数据
 */
import { ref, computed } from 'vue'
import type { MarketReward, Redemption } from '@/types'

const REWARDS_KEY = 'local_rewards'

const DEFAULT_MARKET: MarketReward[] = [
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
]

interface RawRewards {
  balances?: Record<string, number>
  market?: MarketReward[]
  redemptions?: Redemption[]
}

function getDefaultRewards(): RawRewards {
  return {
    balances: { child: 5, admin: 0 },
    market: DEFAULT_MARKET,
    redemptions: [],
  }
}

function loadRawRewards(): RawRewards {
  try {
    const cached = uni.getStorageSync(REWARDS_KEY)
    if (cached) return JSON.parse(cached)
  } catch {
    // ignore
  }
  return getDefaultRewards()
}

export function useRewards() {
  const rewardSummary = ref<any>(null)
  const marketSaving = ref(false)

  const rawData = ref<RawRewards>(loadRawRewards())

  const isAdmin = computed(() => uni.getStorageSync('role') === 'admin')
  const userName = computed(() => uni.getStorageSync('nickname') || 'child')

  // 计算属性
  const balance = computed(() => {
    return rawData.value.balances?.[userName.value] ?? 0
  })

  const market = computed(() => {
    return rawData.value.market || DEFAULT_MARKET
  })

  const redemptions = computed(() => {
    return rawData.value.redemptions || []
  })

  function updateSummary() {
    rewardSummary.value = {
      userName: userName.value,
      balance: balance.value,
      market: market.value,
      redemptions: redemptions.value,
    }
  }

  async function fetchRewards() {
    updateSummary()
  }

  async function addMarketReward(name: string, cost: number) {
    if (!isAdmin.value) {
      uni.showToast({ title: '只有家长可以添加奖励', icon: 'none' })
      return
    }
    marketSaving.value = true
    try {
      await new Promise(r => setTimeout(r, 200))
      const maxId = market.value.length > 0 ? Math.max(...market.value.map((r: MarketReward) => r.id)) : 0
      const newReward: MarketReward = {
        id: maxId + 1,
        name,
        cost,
        builtIn: false,
      }
      rawData.value.market = [...market.value, newReward]
      saveRewards()
      updateSummary()
      uni.showToast({ title: '奖励已添加', icon: 'success' })
    } finally {
      marketSaving.value = false
    }
  }

  async function deleteMarketReward(rewardId: number) {
    if (!isAdmin.value) {
      uni.showToast({ title: '只有家长可以删除奖励', icon: 'none' })
      return
    }
    marketSaving.value = true
    try {
      await new Promise(r => setTimeout(r, 200))
      const reward = market.value.find((r: MarketReward) => r.id === rewardId)
      if (reward && reward.builtIn) {
        uni.showToast({ title: '内置奖励不能删除', icon: 'none' })
        return
      }
      rawData.value.market = market.value.filter((r: MarketReward) => r.id !== rewardId)
      saveRewards()
      updateSummary()
      uni.showToast({ title: '奖励已删除', icon: 'success' })
    } finally {
      marketSaving.value = false
    }
  }

  async function redeemReward(rewardId: number) {
    if (isAdmin.value) {
      uni.showToast({ title: '只有孩子可以兑换奖励', icon: 'none' })
      return
    }
    marketSaving.value = true
    try {
      await new Promise(r => setTimeout(r, 200))
      const reward = market.value.find((r: MarketReward) => r.id === rewardId)
      if (!reward) {
        uni.showToast({ title: '奖励不存在', icon: 'none' })
        return
      }
      const currentBalance = balance.value
      if (currentBalance < reward.cost) {
        uni.showToast({ title: '金币不足', icon: 'none' })
        return
      }
      // 扣除金币
      if (!rawData.value.balances) rawData.value.balances = { child: 5 }
      rawData.value.balances[userName.value] = currentBalance - reward.cost

      // 添加兑换记录
      const maxRedemptionId = redemptions.value.length > 0
        ? Math.max(...redemptions.value.map((r: Redemption) => r.id))
        : 0
      const newRedemption: Redemption = {
        id: maxRedemptionId + 1,
        userName: userName.value,
        rewardName: reward.name,
        cost: reward.cost,
        redeemedAt: new Date().toISOString(),
      }
      rawData.value.redemptions = [...(rawData.value.redemptions || []), newRedemption]

      saveRewards()
      updateSummary()
      uni.showToast({ title: '兑换成功', icon: 'success' })
    } finally {
      marketSaving.value = false
    }
  }

  function saveRewards() {
    uni.setStorageSync(REWARDS_KEY, JSON.stringify(rawData.value))
  }

  return {
    rewardSummary,
    marketSaving,
    balance,
    market,
    redemptions,
    fetchRewards,
    addMarketReward,
    deleteMarketReward,
    redeemReward,
  }
}

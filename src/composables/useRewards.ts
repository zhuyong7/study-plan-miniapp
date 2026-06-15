/**
 * 奖励市场 Composable
 */
import { ref } from 'vue'
import type { RewardSummary, MarketReward } from '@/types'

const REWARDS_CLOUD_FUNC = 'rewards'

export function useRewards(userName: string = 'child') {
  const rewardSummary = ref<RewardSummary | null>(null)
  const marketSaving = ref(false)

  async function fetchRewards() {
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: REWARDS_CLOUD_FUNC,
          data: { action: 'getRewards', userName },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        rewardSummary.value = res.result
      }
      // #endif
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '加载失败', icon: 'none' })
    }
  }

  async function addMarketReward(name: string, cost: number) {
    marketSaving.value = true
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: REWARDS_CLOUD_FUNC,
          data: { action: 'createMarketReward', reward: { name, cost } },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        rewardSummary.value = res.result
      }
      // #endif
      uni.showToast({ title: '奖励已添加', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '添加失败', icon: 'none' })
    } finally {
      marketSaving.value = false
    }
  }

  async function deleteMarketReward(rewardId: number) {
    marketSaving.value = true
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: REWARDS_CLOUD_FUNC,
          data: { action: 'deleteMarketReward', rewardId },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        rewardSummary.value = res.result
      }
      // #endif
      uni.showToast({ title: '奖励已删除', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '删除失败', icon: 'none' })
    } finally {
      marketSaving.value = false
    }
  }

  async function redeemReward(rewardId: number) {
    marketSaving.value = true
    try {
      // #ifdef MP-WEIXIN
      const res: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: REWARDS_CLOUD_FUNC,
          data: { action: 'redeemReward', rewardId },
        }).then(resolve).catch(reject)
      })
      if (res.result) {
        rewardSummary.value = res.result
      }
      // #endif
      uni.showToast({ title: '兑换成功', icon: 'success' })
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '兑换失败', icon: 'none' })
    } finally {
      marketSaving.value = false
    }
  }

  return {
    rewardSummary,
    marketSaving,
    fetchRewards,
    addMarketReward,
    deleteMarketReward,
    redeemReward,
  }
}

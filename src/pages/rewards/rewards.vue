<template>
  <view class="rewards-page">
    <scroll-view scroll-y class="main-scroll">
      <!-- 余额展示 -->
      <view class="balance-card">
        <view class="balance-icon">🪙</view>
        <view class="balance-info">
          <text class="balance-label">金币余额</text>
          <text class="balance-amount">{{ rewardSummary?.balance ?? 0 }}</text>
        </view>
        <view class="balance-account">
          <text class="account-name">{{ rewardSummary?.userName || 'child' }}</text>
        </view>
      </view>

      <!-- 管理员：添加自定义奖励 -->
      <view v-if="isAdmin" class="admin-form">
        <view class="form-label">
          <text class="label-icon">🎁</text>
          <text>新增奖励</text>
        </view>
        <view class="admin-input-row">
          <input
            v-model="customRewardName"
            class="cartoon-input"
            placeholder="自定义奖励名称"
            maxlength="30"
          />
          <CoinStepper v-model="customRewardCost" :min="0" :max="999" hint="花费金币" />
          <button
            class="add-reward-btn"
            type="primary"
            :loading="marketSaving"
            @click="handleAddReward"
          >
            新增
          </button>
        </view>
      </view>

      <!-- 奖励市场列表 -->
      <view class="market-section">
        <view class="section-header compact">
          <view>
            <view class="achievement-label">🪙 金币市场</view>
            <text class="market-balance">🪙 {{ rewardSummary?.userName || 'child' }} 金币：{{ rewardSummary?.balance ?? 0 }}</text>
          </view>
        </view>

        <view class="market-list">
          <view
            v-for="reward in rewardSummary?.market || []"
            :key="reward.id"
            class="market-item"
          >
            <view class="market-ticket">
              <text class="reward-name">{{ reward.name }}</text>
              <text class="market-cost">🪙 {{ reward.cost }}</text>
            </view>

            <!-- 管理员：删除自定义奖励 -->
            <button
              v-if="isAdmin && !reward.builtIn"
              class="delete-reward-btn"
              size="mini"
              type="warn"
              @click="handleDeleteReward(reward.id)"
            >
              删除
            </button>

            <!-- 孩子：兑换按钮 -->
            <button
              v-else-if="!isAdmin"
              class="redeem-btn"
              size="mini"
              type="primary"
              :disabled="(rewardSummary?.balance ?? 0) < reward.cost"
              @click="handleRedeem(reward.id)"
            >
              兑换
            </button>

            <!-- 内置标记 -->
            <text v-else class="market-built-in">内置</text>
          </view>
        </view>
      </view>

      <!-- 兑换记录 -->
      <view v-if="!isAdmin" class="redemption-section">
        <view class="redemption-header">
          <text class="redemption-title">最近兑换</text>
        </view>
        <view v-if="!(rewardSummary?.redemptions?.length)" class="empty-record">
          <text>还没有兑换记录。</text>
        </view>
        <view
          v-for="record in (rewardSummary?.redemptions || []).slice(0, 5)"
          :key="record.id"
          class="redemption-item"
        >
          <text>{{ record.rewardName }} - {{ record.cost }} 金币</text>
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import CoinStepper from '@/components/CoinStepper.vue'
import { useRewards } from '@/composables/useRewards'

const { rewardSummary, marketSaving, fetchRewards, addMarketReward, deleteMarketReward, redeemReward } = useRewards()

const customRewardName = ref('')
const customRewardCost = ref(1)

const isAdmin = computed(() => uni.getStorageSync('role') === 'admin')

async function handleAddReward() {
  const name = customRewardName.value.trim()
  if (!name) {
    uni.showToast({ title: '请输入奖励名称', icon: 'none' })
    return
  }
  await addMarketReward(name, customRewardCost.value)
  customRewardName.value = ''
  customRewardCost.value = 1
}

async function handleDeleteReward(rewardId: number) {
  await deleteMarketReward(rewardId)
}

async function handleRedeem(rewardId: number) {
  await redeemReward(rewardId)
}

onMounted(async () => {
  const openid = uni.getStorageSync('openid')
  if (!openid) {
    uni.reLaunch({ url: '/pages/login/login' })
    return
  }
  await fetchRewards()
})
</script>

<style scoped lang="scss">
.rewards-page {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
  background: linear-gradient(135deg, #7dd3fc 0%, #b9fbc0 48%, #fff1a8 100%);
}

.main-scroll {
  flex: 1;
  padding: 0 20rpx 20rpx;
  overflow-y: auto;
}

/* 余额卡片 */
.balance-card {
  display: flex;
  align-items: center;
  gap: 20rpx;
  padding: 24rpx;
  margin: 24rpx 0;
  border: 4rpx solid rgba(47, 93, 98, 0.18);
  border-radius: 34rpx;
  background: rgba(255, 253, 240, 0.96);
  box-shadow: 0 18rpx 0 rgba(47, 93, 98, 0.08);
}

.balance-icon {
  font-size: 60rpx;
}

.balance-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8rpx;
}

.balance-label {
  font-size: 22rpx;
  color: #64748b;
  font-weight: 800;
}

.balance-amount {
  font-size: 48rpx;
  font-weight: 900;
  color: #0f766e;
}

.balance-account {
  display: flex;
  align-items: center;
  padding: 10rpx 16rpx;
  border-radius: 16rpx;
  border: 3rpx solid rgba(34, 197, 94, 0.24);
  background: #dcfce7;
  color: #166534;
  font-weight: 900;
}

.account-name {
  font-size: 24rpx;
}

/* 管理员表单 */
.admin-form {
  margin-bottom: 22rpx;
  padding: 18rpx;
  border: 3rpx solid rgba(251, 191, 36, 0.32);
  border-radius: 22rpx;
  background: rgba(255, 247, 237, 0.86);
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

.admin-input-row {
  display: flex;
  flex-direction: column;
  gap: 10rpx;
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

.add-reward-btn {
  min-height: 46rpx;
  border: 0;
  border-radius: 20rpx;
  color: #fff;
  font-weight: 900;
  background: linear-gradient(135deg, #22c55e, #0ea5e9);
  box-shadow: 0 8rpx 0 #047857;
}

/* 奖励市场 */
.market-section {
  margin-bottom: 22rpx;
  padding: 22rpx;
  border: 4rpx solid rgba(47, 93, 98, 0.18);
  border-radius: 34rpx;
  background: rgba(255, 253, 240, 0.96);
  box-shadow: 0 18rpx 0 rgba(47, 93, 98, 0.08);
}

.section-header.compact {
  display: flex;
  align-items: flex-start;
  margin-bottom: 16rpx;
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

.market-balance {
  display: inline-flex;
  align-items: center;
  gap: 4rpx;
  padding: 7rpx 10rpx;
  border-radius: 999rpx;
  background: #fef3c7;
  color: #92400e;
  font-size: 22rpx;
  font-weight: 900;
  box-shadow: inset 0 -4rpx 0 rgba(250, 204, 21, 0.16);
  margin-top: 8rpx;
}

.market-list {
  display: flex;
  flex-wrap: wrap;
  gap: 9rpx;
}

.market-item {
  position: relative;
  width: calc(50% - 5rpx);
  min-height: 96rpx;
  padding: 10rpx;
  border: 3rpx solid rgba(14, 116, 144, 0.16);
  border-radius: 20rpx;
  background: linear-gradient(135deg, #fff7ed, #fefce8);
  color: #92400e;
  font-weight: 900;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.market-ticket {
  display: flex;
  flex-direction: column;
  gap: 6rpx;
}

.reward-name {
  display: -webkit-box;
  overflow: hidden;
  color: #0f766e;
  font-size: 22rpx;
  line-height: 1.25;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  word-break: break-word;
}

.market-cost {
  display: inline-flex;
  width: fit-content;
  align-items: center;
  padding: 4rpx 8rpx;
  border-radius: 999rpx;
  background: #fef3c7;
  color: #b45309;
  font-size: 20rpx;
  font-weight: 900;
  box-shadow: inset 0 -3rpx 0 rgba(250, 204, 21, 0.18);
}

.delete-reward-btn {
  font-size: 20rpx;
  padding: 0 12rpx;
}

.redeem-btn {
  font-size: 20rpx;
  padding: 0 12rpx;
  background: linear-gradient(135deg, #22c55e, #0ea5e9);
  color: #fff;
  border-radius: 12rpx;
}

.redeem-btn[disabled] {
  opacity: 0.5;
}

.market-built-in {
  display: inline-flex;
  width: fit-content;
  padding: 4rpx 8rpx;
  border-radius: 999rpx;
  background: #e0f2fe;
  color: #075985;
  font-size: 20rpx;
  font-weight: 900;
}

/* 兑换记录 */
.redemption-section {
  padding: 12rpx;
  border-radius: 18rpx;
  background: #fff7ed;
  color: #92400e;
  font-weight: 800;
}

.redemption-header {
  margin-bottom: 8rpx;
}

.redemption-title {
  font-size: 24rpx;
  font-weight: 900;
}

.empty-record {
  font-size: 22rpx;
  color: #64748b;
}

.redemption-item {
  padding: 6rpx 0;
  font-size: 22rpx;
  color: #92400e;
}
</style>

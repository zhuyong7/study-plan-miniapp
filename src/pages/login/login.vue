<template>
  <view class="login-page">
    <!-- 天空装饰 -->
    <view class="sky-decor cloud-one">☁️</view>
    <view class="sky-decor cloud-two">☁️</view>
    <view class="sky-decor rainbow">🌈</view>
    <view class="sky-decor sparkle-one">✨</view>
    <view class="sky-decor sparkle-two">⭐</view>

    <!-- 登录卡片 -->
    <view class="login-card">
      <view class="login-mascot">🎒</view>
      <view class="title-badge">🌟 进入学习乐园</view>
      <text class="login-title">欢迎回来</text>
      <text class="login-desc">输入用户名登录，admin 为家长，其他为孩子</text>

      <view class="login-form">
        <view class="input-wrapper">
          <input
            v-model="loginName"
            class="cartoon-input"
            placeholder="admin / xiaoming / 留空默认 child"
            placeholder-class="input-placeholder"
            maxlength="30"
            @confirm="handleLogin"
          />
        </view>
        <button class="login-btn" :loading="loginLoading" @click="handleLogin">
          开始学习
        </button>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuth } from '@/composables/useAuth'

const { login, loginLoading } = useAuth()
const loginName = ref('')

async function handleLogin() {
  if (loginLoading.value) return

  const credentials = await login(loginName.value)
  if (credentials) {
    uni.switchTab({ url: '/pages/plan/plan' })
  } else {
    uni.showToast({ title: '登录失败', icon: 'none' })
  }
}
</script>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #7dd3fc 0%, #b9fbc0 48%, #fff1a8 100%);
  position: relative;
  padding: 120rpx 24rpx 60rpx;
  box-sizing: border-box;
}

/* 天空装饰 */
.sky-decor {
  position: absolute;
  z-index: 0;
  pointer-events: none;
  filter: drop-shadow(0 8px 12px rgba(31, 41, 55, 0.12));
}

.cloud-one {
  top: 28px;
  left: 44px;
  font-size: 74px;
}

.cloud-two {
  top: 96px;
  right: 94px;
  font-size: 74px;
}

.rainbow {
  top: 28px;
  right: 250px;
  font-size: 72px;
  transform: rotate(-8deg);
}

.sparkle-one {
  top: 170px;
  left: 9%;
  font-size: 34px;
}

.sparkle-two {
  right: 8%;
  bottom: 140px;
  font-size: 34px;
}

/* 登录卡片 */
.login-card {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 600rpx;
  padding: 48rpx 36rpx 40rpx;
  text-align: center;
  background: rgba(255, 253, 240, 0.96);
  border: 4rpx solid rgba(47, 93, 98, 0.18);
  border-radius: 34rpx;
  box-shadow: 0 18rpx 0 rgba(47, 93, 98, 0.08), 0 24rpx 42rpx rgba(31, 41, 55, 0.16);
}

.login-mascot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 92rpx;
  height: 92rpx;
  margin: 0 auto 14rpx;
  border: 4rpx solid rgba(251, 146, 60, 0.42);
  border-radius: 32rpx;
  background: #ffedd5;
  font-size: 56rpx;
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
  margin-bottom: 16rpx;
}

.login-title {
  display: block;
  margin: 16rpx 0 8rpx;
  color: #0f766e;
  font-size: 42rpx;
  font-weight: 900;
}

.login-desc {
  display: block;
  max-width: 500rpx;
  margin: 0 auto 28rpx;
  color: #64748b;
  font-weight: 800;
  line-height: 1.6;
  font-size: 24rpx;
}

/* 登录表单 */
.login-form {
  display: grid;
  gap: 14rpx;
  max-width: 500rpx;
  margin: 0 auto;
}

.input-wrapper {
  width: 100%;
}

.cartoon-input {
  width: 100%;
  height: 48rpx;
  padding: 16rpx 20rpx;
  border: 3rpx solid rgba(244, 114, 182, 0.35);
  border-radius: 20rpx;
  background: #fff;
  box-shadow: inset 0 -4rpx 0 rgba(244, 114, 182, 0.08), 0 10rpx 18rpx rgba(244, 114, 182, 0.12);
  font-size: 28rpx;
  color: #333;
}

.input-placeholder {
  color: #bbb;
}

.login-btn {
  min-height: 46rpx;
  border: 0;
  border-radius: 20rpx;
  color: #fff;
  font-weight: 900;
  font-size: 30rpx;
  background: linear-gradient(135deg, #fb7185, #f97316);
  box-shadow: 0 8rpx 0 #be123c, 0 14rpx 24rpx rgba(251, 113, 133, 0.28);
}

.login-btn:active {
  transform: translateY(2rpx);
  box-shadow: 0 4rpx 0 #be123c;
}
</style>

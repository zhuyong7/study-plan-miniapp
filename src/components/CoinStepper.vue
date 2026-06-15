<template>
  <view class="coin-stepper">
    <view class="stepper-controls">
      <view class="stepper-btn minus" :hover-class="hoverClass" @click="decrease">−</view>
      <text class="stepper-value">{{ modelValue }}</text>
      <view class="stepper-btn plus" :hover-class="hoverClass" @click="increase">+</view>
    </view>
    <text v-if="hint" class="stepper-hint">{{ hint }}</text>
  </view>
</template>

<script setup lang="ts">
const props = defineProps<{
  modelValue: number
  min?: number
  max?: number
  hint?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const hoverClass = 'button-hover'

function increase() {
  const next = props.modelValue + 1
  if (next <= (props.max ?? 99)) {
    emit('update:modelValue', next)
  }
}

function decrease() {
  const next = props.modelValue - 1
  if (next >= (props.min ?? 0)) {
    emit('update:modelValue', next)
  }
}
</script>

<style scoped lang="scss">
.coin-stepper {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4rpx;
}

.stepper-controls {
  display: flex;
  align-items: center;
  gap: 16rpx;
}

.stepper-btn {
  width: 56rpx;
  height: 56rpx;
  border-radius: 16rpx;
  background: linear-gradient(135deg, #22c55e, #0ea5e9);
  color: #fff;
  font-size: 32rpx;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4rpx 0 #047857;
}

.stepper-btn:active {
  transform: translateY(2rpx);
  box-shadow: 0 2rpx 0 #047857;
}

.stepper-value {
  min-width: 60rpx;
  text-align: center;
  font-size: 32rpx;
  font-weight: bold;
  color: #166534;
}

.stepper-hint {
  font-size: 20rpx;
  color: #9ca3af;
}
</style>

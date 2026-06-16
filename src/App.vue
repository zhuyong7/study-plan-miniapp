<template>
  <uni-popup ref="popup" type="dialog">
    <uni-popup-dialog title="提示" :content="dialogContent" />
  </uni-popup>
  <router-view />
</template>

<script setup lang="ts">
import { onLaunch } from '@dcloudio/uni-app'

onLaunch(() => {
  console.log('App Launch')
})
</script>

<style>
/* 全局样式 - 通过 index.scss 引入 */
</style>

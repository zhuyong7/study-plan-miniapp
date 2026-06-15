/**
 * 用户状态管理 - Pinia Store
 */
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface UserInfo {
  openid: string
  role: string
  nickname: string
}

export const useUserStore = defineStore('user', () => {
  const userInfo = ref<UserInfo | null>(null)

  const isLoggedIn = computed(() => !!userInfo.value)
  const isAdmin = computed(() => userInfo.value?.role === 'admin')
  const openid = computed(() => userInfo.value?.openid || '')
  const role = computed(() => userInfo.value?.role || 'child')
  const nickname = computed(() => userInfo.value?.nickname || 'child')

  function setUserInfo(info: UserInfo) {
    userInfo.value = info
    uni.setStorageSync('openid', info.openid)
    uni.setStorageSync('role', info.role)
    uni.setStorageSync('nickname', info.nickname)
  }

  function clearUserInfo() {
    userInfo.value = null
    uni.removeStorageSync('openid')
    uni.removeStorageSync('role')
    uni.removeStorageSync('nickname')
  }

  function restoreUserInfo() {
    const openid = uni.getStorageSync('openid')
    const role = uni.getStorageSync('role')
    const nickname = uni.getStorageSync('nickname')
    if (openid) {
      userInfo.value = { openid, role: role || 'child', nickname: nickname || 'child' }
    }
  }

  return {
    userInfo,
    isLoggedIn,
    isAdmin,
    openid,
    role,
    nickname,
    setUserInfo,
    clearUserInfo,
    restoreUserInfo,
  }
})

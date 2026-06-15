/**
 * 认证 Composable - 微信登录流程
 */
import { ref } from 'vue'
import type { UserCredentials } from '@/types'

const LOGIN_CLOUD_FUNC = 'login'

export function useAuth() {
  const loginLoading = ref(false)

  /**
   * 微信登录
   */
  async function login(): Promise<UserCredentials | null> {
    loginLoading.value = true
    try {
      // #ifdef MP-WEIXIN
      const loginRes = await new Promise<WechatMiniprogram.LoginRes>((resolve, reject) => {
        wx.login({ success: resolve, fail: reject })
      })

      const result: any = await new Promise((resolve, reject) => {
        uni.cloud.callFunction({
          name: LOGIN_CLOUD_FUNC,
          data: { code: loginRes.code },
        }).then(resolve).catch(reject)
      })

      if (result.errCode !== undefined && result.errCode !== 0) {
        throw new Error(result.errMsg || '登录失败')
      }

      const credentials = result.credentials as UserCredentials
      uni.setStorageSync('openid', credentials.openid)
      uni.setStorageSync('role', credentials.role)
      uni.setStorageSync('nickname', credentials.nickname || 'child')
      return credentials
      // #endif

      // #ifndef MP-WEIXIN
      // H5 模拟登录
      const openid = `h5_${Date.now()}`
      const role = 'child'
      const nickname = '小朋友'
      uni.setStorageSync('openid', openid)
      uni.setStorageSync('role', role)
      uni.setStorageSync('nickname', nickname)
      return { openid, role, nickname }
      // #endif
    } catch (error) {
      uni.showToast({ title: (error as Error).message || '登录失败', icon: 'none' })
      return null
    } finally {
      loginLoading.value = false
    }
  }

  /**
   * 退出登录
   */
  function logout() {
    uni.removeStorageSync('openid')
    uni.removeStorageSync('role')
    uni.removeStorageSync('nickname')
  }

  /**
   * 恢复登录状态
   */
  function restoreSession(): boolean {
    const openid = uni.getStorageSync('openid')
    const role = uni.getStorageSync('role')
    if (openid) {
      return true
    }
    return false
  }

  return {
    login,
    logout,
    restoreSession,
    loginLoading,
  }
}

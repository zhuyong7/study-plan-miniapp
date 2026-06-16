/**
 * 认证 Composable - 纯前端模拟登录（不依赖云函数/后端）
 */
import { ref } from 'vue'
import type { UserCredentials } from '@/types'

export function useAuth() {
  const loginLoading = ref(false)

  /**
   * 根据输入的用户名返回对应角色
   */
  function parseRole(input: string): { role: string; nickname: string } {
    const name = input.trim()
    if (!name) return { role: 'child', nickname: '小朋友' }
    if (name === 'admin') return { role: 'admin', nickname: '家长' }
    return { role: 'child', nickname: name }
  }

  /**
   * 模拟登录（纯前端，无网络请求）
   * @param username 用户输入的用户名
   */
  async function login(username?: string): Promise<UserCredentials | null> {
    loginLoading.value = true
    try {
      // #ifdef MP-WEIXIN
      // 小程序端仍获取 wx.login code 作为标识
      let sessionKey = ''
      try {
        const loginRes = await new Promise<WechatMiniprogram.LoginRes>((resolve, reject) => {
          wx.login({ success: resolve, fail: reject })
        })
        sessionKey = loginRes.code || ''
      } catch {
        // wx.login 失败也继续
      }

      // #endif

      // #ifndef MP-WEIXIN
      // H5 端直接用时间戳
      const sessionKey = `h5_${Date.now()}`
      // #endif

      // 根据用户名判断角色
      const inputName = (username ?? '').trim()
      let role: string
      let nickname: string

      if (!inputName) {
        role = 'child'
        nickname = '小朋友'
      } else if (inputName === 'admin') {
        role = 'admin'
        nickname = '家长'
      } else {
        role = 'child'
        nickname = inputName
      }

      const openid = `local_${sessionKey || Date.now()}`

      uni.setStorageSync('openid', openid)
      uni.setStorageSync('role', role)
      uni.setStorageSync('nickname', nickname)
      return { openid, role, nickname }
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

/**
 * HTTP 请求封装
 * 在微信小程序环境中使用 wx.cloud.callFunction 调用云函数
 * 在 H5 环境中使用 uni.request 调用远程 API
 */

import type {
  DayPlan,
  WeekPlan,
  RewardSummary,
  TaskUpdateInput,
  WeekPlanUpdateInput,
  RewardCreateInput,
  RewardRedeemInput,
} from '@/types'

const CLOUD_ROOT_ID = 'your-cloudrootid' // 需在 manifest.json 或环境变量中配置

/**
 * 调用云函数
 */
export function callCloudFunction<T = any>(name: string, data: Record<string, any> = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.cloud
      .callFunction({
        name,
        data,
      })
      .then((res: any) => {
        if (res.result && (res.result as any).statusCode !== undefined) {
          // 云函数返回标准 HTTP 格式
          const result = (res.result as any).body
            ? JSON.parse((res.result as any).body)
            : (res.result as any)
          if ((res.result as any).statusCode && (res.result as any).statusCode >= 200 && (res.result as any).statusCode < 300) {
            resolve(result as T)
          } else {
            reject(new Error((result as any).detail || '请求失败'))
          }
        } else {
          resolve((res as any).result as T)
        }
      })
      .catch((err: any) => {
        reject(new Error(err.message || '云函数调用失败'))
      })
    // #endif

    // #ifndef MP-WEIXIN
    // H5 开发模式：直接调用远程 API
    uni.request({
      url: `${getApiBaseUrl()}/api/${name}`,
      method: 'POST',
      data,
      header: getAuthHeaders(),
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
        } else {
          reject(new Error((res.data as any)?.detail || '请求失败'))
        }
      },
      fail: (err) => reject(new Error(err.errMsg || '网络错误')),
    })
    // #endif
  })
}

/**
 * 获取 API 基础 URL（H5 开发模式）
 */
function getApiBaseUrl(): string {
  // #ifdef H5
  return import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'
  // #endif
  // #ifndef H5
  return ''
  // #endif
}

/**
 * 获取认证头
 */
function getAuthHeaders(): Record<string, string> {
  const openid = uni.getStorageSync('openid') || ''
  const role = uni.getStorageSync('role') || ''
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  if (openid) headers['X-OpenID'] = openid
  if (role) headers['X-Role'] = role
  return headers
}

/**
 * 通用云函数调用（支持 GET/POST）
 */
export function cloudCall<T = any>(
  funcName: string,
  method: 'GET' | 'POST' = 'POST',
  data: Record<string, any> = {}
): Promise<T> {
  return new Promise((resolve, reject) => {
    // #ifdef MP-WEIXIN
    uni.cloud
      .callFunction({
        name: funcName,
        data: { method, ...data },
      })
      .then((res: any) => {
        const result = res.result
        if (result && result.statusCode && result.statusCode >= 200 && result.statusCode < 300) {
          const body = result.body ? JSON.parse(result.body) : result
          resolve(body as T)
        } else {
          const errorMsg = result?.detail || result?.error || '请求失败'
          reject(new Error(errorMsg))
        }
      })
      .catch((err: any) => reject(new Error(err.message || '云函数调用失败')))
    // #endif

    // #ifdef H5
    uni.request({
      url: `${getApiBaseUrl()}/${funcName}`,
      method: method === 'GET' ? 'GET' : 'POST',
      data: method === 'GET' ? data : undefined,
      header: { ...getAuthHeaders(), ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}) },
      success: (res) => {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data as T)
        } else {
          reject(new Error((res.data as any)?.detail || '请求失败'))
        }
      },
      fail: (err) => reject(new Error(err.errMsg || '网络错误')),
    })
    // #endif
  })
}

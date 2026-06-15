/**
 * 数据类型定义 - 从原 App.vue 提取
 */

export interface Task {
  id: number
  name: string
  done: boolean
  coins: number
  rewardClaimedBy: string[]
}

export interface DayPlan {
  date: string
  tasks: Task[]
}

export interface WeekPlan {
  startDate: string
  endDate: string
  days: DayPlan[]
}

export interface WeekEditorDay {
  date: string
  text: string
}

export interface MarketReward {
  id: number
  name: string
  cost: number
  builtIn: boolean
}

export interface Redemption {
  id: number
  userName: string
  rewardName: string
  cost: number
  redeemedAt: string
}

export interface RewardSummary {
  userName: string
  balance: number
  market: MarketReward[]
  redemptions: Redemption[]
}

export interface WeekSummaryDay {
  date: string
  total: number
  done: number
  percent: number
}

export interface UserCredentials {
  openid: string
  role: string
  nickname?: string
}

export interface TaskCreateInput {
  name: string
  coins?: number
}

export interface TaskUpdateInput {
  done: boolean
}

export interface WeekPlanUpdateInput {
  days: { date: string; tasks: { name: string; coins: number }[] }[]
}

export interface RewardCreateInput {
  name: string
  cost: number
}

export interface RewardRedeemInput {
  rewardId: number
}

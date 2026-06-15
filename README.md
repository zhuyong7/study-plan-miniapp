# 学习计划 - 微信小程序

儿童学习计划与金币奖励系统的微信小程序版本。

## 技术栈

- **前端**: uni-app (Vue 3 + TypeScript + Vite)
- **后端**: 微信云开发 (Cloud Functions + Cloud DB)
- **状态管理**: Pinia
- **UI 组件**: uni-ui + 自定义组件

## 项目结构

```
study-plan-miniapp/
├── cloudfunctions/          # 微信云函数
│   ├── login/              # 微信登录
│   ├── plans/              # 计划 CRUD + 奖励管理
│   ├── rewards/            # 奖励市场（代理到 plans）
│   └── week/               # 周计划
├── src/
│   ├── pages/              # 页面
│   │   ├── login/          # 登录页
│   │   ├── plan/           # 学习计划主页面
│   │   └── rewards/        # 金币市场
│   ├── components/         # 公共组件
│   │   └── CoinStepper.vue # 金币步进器
│   ├── composables/        # 组合式函数
│   │   ├── useAuth.ts      # 认证
│   │   ├── usePlans.ts     # 计划
│   │   └── useRewards.ts   # 奖励
│   ├── stores/             # Pinia 状态管理
│   │   └── user.ts         # 用户状态
│   ├── api/                # API 客户端
│   │   └── client.ts       # 云函数调用封装
│   ├── types/              # TypeScript 类型
│   │   └── index.ts        # 全部类型定义
│   ├── App.vue             # 根组件
│   ├── main.ts             # 入口
│   ├── pages.json          # 路由配置
│   └── manifest.json       # 小程序配置
├── package.json
├── vite.config.ts
├── tsconfig.json
└── uni.scss
```

## 快速开始

### 1. 安装依赖

```bash
cd F:\vs-project\study-plan-miniapp
npm install
```

### 2. 配置微信云开发

1. 在微信公众平台开通云开发
2. 获取 `CloudID`（云环境 ID）
3. 在 `src/manifest.json` 中填入 `appid`
4. 在云函数 `login/index.js` 中填入微信 AppID 和 Secret

### 3. 上传云函数

使用微信开发者工具：
1. 右键 `cloudfunctions/login` → 上传并部署：云端安装依赖
2. 同样上传 `plans`、`rewards`、`week`

### 4. 运行开发

```bash
# 微信小程序开发
npm run dev:mp-weixin

# H5 开发（调试用）
npm run dev:h5
```

### 5. 构建发布

```bash
# 构建微信小程序
npm run build:mp-weixin

# 在微信开发者工具中导入 dist/build/mp-weixin 目录
# 然后点击「上传」提交审核
```

## 功能说明

### 家长模式 (admin)
- 创建/编辑/删除每日任务
- 批量设置一周计划
- 管理奖励市场（添加/删除自定义奖励）

### 孩子模式 (child)
- 查看每日任务计划
- 打卡完成任务赚取金币
- 浏览和兑换奖励市场

## 注意事项

1. **微信云开发配置**：需要在微信公众平台开通云开发，并将环境 ID 填入项目配置
2. **登录流程**：首次登录需要配置 `WX_APPID` 和 `WX_SECRET` 环境变量
3. **数据迁移**：如需从原 Electron 版迁移数据，可使用 `backend/data/` 中的 JSON 文件导入
4. **小程序审核**：提交审核前需准备软件著作权或相关资质证明

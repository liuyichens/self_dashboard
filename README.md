# 个人工作台 (Self Dashboard)

一个简洁的个人工作台网页应用，基于 Vue 3 + Vite + TypeScript。

## 功能

- **时间/日期**：实时时钟与问候语
- **今日待办**：添加 / 完成 / 删除；拖拽排序；优先级（高 / 中 / 低）；截止日期与逾期提示；归档已完成并查看历史；连续完成天数
- **番茄钟模块**：独立番茄钟卡片，支持自定义专注时长（1–180 分钟）与休息时长（1–60 分钟）并自动保存；可开始 / 暂停 / 继续 / 放弃 / 跳过休息；也支持点待办右侧 ▶ 开始专注；页面标题倒计时、结束提示音与浏览器通知、今日番茄统计
- **快捷入口**：常用网站快捷方式，可自定义
- **便签**：随手记录，自动保存
- **热点资讯**：聚合最近 24–48 小时的科技 / AI / 开发 / 开源资讯（IT之家、InfoQ、少数派、OSCHINA、奇客Solidot、GitHub Blog、OpenSource.org）
  - 点击任意资讯可在**本页面内阅读全文**，不跳转原站点（正文由服务端接口提取并清洗）
- **上周热点**：按北京时间汇总上周一至周日的热点资讯，按时间精选并均衡各来源，带分类数量统计、分类筛选与排名列表，同样支持页内阅读全文
- **今日概览**：待办进度、今日专注、快捷入口、资讯数量与每日一句
- **页面宠物**：右下角的蓝白小猫「皮皮九」，使用 `public/pet/` 下的写实猫咪图片（`sit.webp` 端坐、`paw.webp` 舔爪、`groom.webp` 舔毛、`sleep.webp` 趴卧睡觉），所有状态都是同一只猫；静止时有呼吸起伏、随机眨眼（真实闭眼眼睑贴图 `sit-blink.webp`，只覆盖眼部不换整张图）与尾巴轻摆，动作切换带柔和淡入淡出/缩放过渡；点击头部摸头（眯眼爱心）、点击前爪舔爪、点击身体/胸口舔毛、睡觉时点击唤醒，另有随机理毛、喂食 / 玩耍 / 睡觉、饱食 / 心情 / 精力 / 好感等级；支持拖动并自动保存，离线按时间衰减/恢复；开启番茄钟时进入专注/休息状态并显示倒计时徽章与面板进度
- **整点提醒**：宠物面板可开关「整点提醒休息 & 喝水」，每小时提醒一次（页面气泡 + 可选浏览器通知）
- **主题**：默认 Notion 风格，顶栏可切换「Notion」、「macOS」（磨砂玻璃 / 窗口灯 / 系统蓝）、「Aero」（AeroCore 风格浅灰卡片 + 科技蓝蓝紫渐变）与「暗色」（自动沿用最近一次 Notion / macOS 基底，分别呈现 Notion 暗色或 macOS 暗色）；原版暖色（warm）与自动（auto）保留代码与令牌但不在切换器中显示
- **数据安全**：页脚可导出 / 导入 JSON 备份（覆盖所有 `dashboard.*` 本地数据，不包含同步码）
- **跨浏览器同步**：页脚「同步码」可生成 20 位同步码，自动把待办、归档、便签、快捷入口和宠物状态保存到云端；在另一台浏览器输入同一同步码即可拉取。同步码经 SHA-256 哈希后作为存储键，云端不保存明文同步码；本地仍保留 `localStorage` 离线缓存并自动推送改动
- **PWA**：可安装到桌面 / 主屏，Service Worker 缓存页面外壳、静态资源与最近一次资讯，离线也能打开

## 跨浏览器同步（轻量同步码）

同步依赖 Vercel KV / Upstash Redis（免费额度足够个人使用）：

1. 在 Vercel 项目 **Storage** 中连接 Upstash Redis（Redis 数据库）到本项目，环境变量会自动注入：`KV_REST_API_URL` / `KV_REST_API_TOKEN`（或 `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`）。
2. 重新部署后，页脚点击「同步码」即可生成或输入同步码。
3. 本地 `npm run dev` / `npm run preview` 的 `/api/sync` 会代理到线上 `https://selfdashboard.vercel.app/api/sync`（可用 `SYNC_REMOTE_BASE` 覆盖），因此 localhost 与线上共用同一份云端同步数据。

接口：`GET /api/sync?code=...` 拉取，`POST /api/sync` 推送，`DELETE /api/sync` 删除云端数据。

## 本地运行

```bash
npm install
npm run dev
```

开发端口默认 `24678`（若被占用会自动顺延）。Service Worker 仅在生产构建中注册，`npm run preview` 可验证 PWA。

## 构建

```bash
npm run build
npm run preview
```

## 目录结构

```
src/
├─ main.ts                 # 应用入口：挂载 App、引入样式、注册 Service Worker
├─ App.vue                 # 仅负责布局编排：侧栏 + 主内容 + 弹层
├─ types/index.ts          # 领域类型（Todo、NewsItem、ThemePref…）
├─ utils/                  # 纯工具函数（无状态）
│  ├─ date.ts              # 本地日期 key、友好日期
│  ├─ storage.ts           # localStorage key 常量与 JSON 读写
│  ├─ notify.ts            # 提示音（Web Audio）与通知
│  ├─ dom.ts               # 滚动定位
│  └─ id.ts
├─ composables/            # 模块级单例状态（跨组件共享、自动持久化）
│  ├─ useTheme.ts          # 主题偏好 / 自动模式解析
│  ├─ useClock.ts          # 每秒时钟、问候语、todayKey
│  ├─ useTodos.ts          # 待办 CRUD、优先级、截止日期、归档、拖拽排序
│  ├─ usePomodoro.ts       # 番茄钟状态机、标题倒计时、每日统计
│  ├─ useLinks.ts / useNotes.ts / useNews.ts / useWeeklyNews.ts
│  ├─ useBackup.ts         # 导出 / 导入备份
│  ├─ useSync.ts           # 同步码生成 / 云端推送拉取 / 自动同步引擎
│  └─ useDailyQuote.ts
├─ components/
│  ├─ layout/              # AppSidebar、AppHeader、PageHero、AppFooter
│  ├─ ui/                  # ThemeSwitch、BackToTop、SyncDialog
│  ├─ todo/                # TodoPanel、TodoItem、PomodoroBar、TodoHistory
│  ├─ links/               # LinksPanel、LinkForm
│  ├─ notes/               # NotesPanel
│  ├─ news/                # NewsPanel、WeeklyNewsPanel、NewsReader
│  └─ summary/             # SummaryPanel
└─ styles/
   ├─ tokens.css           # 主题设计令牌（warm / notion / macos / aero / dark，含 macOS 暗色变体）
   ├─ base.css             # Reset + 原版暖色共享原语（面板、按钮、输入框…）
   ├─ notion-theme.css     # Notion / 暗色 / macOS / Aero 共用结构层（按 html[data-theme] 生效）
   ├─ macos-theme.css      # macOS 专属视觉层（浅色与暗色磨砂玻璃、窗口灯、分组卡片、系统蓝）
   ├─ aero-theme.css       # Aero 专属视觉层（AeroCore 风格：科技蓝、蓝紫渐变、白卡片、细网格）
   └─ motion.css           # 统一动效层（缓动令牌、按压反馈、悬停位移、减弱动效适配）
public/
├─ sw.js                   # Service Worker（离线外壳 + 运行时缓存）
├─ manifest.webmanifest    # PWA 清单
└─ icons/                  # 192 / 512 / maskable / apple-touch 图标
api/                       # Vercel Serverless Functions（/api/news、/api/weekly-news、/api/article、/api/sync）
lib/news-core.mjs          # RSS 聚合、过滤、正文提取与清洗
lib/sync-core.mjs          # 同步码哈希、数据校验、Upstash/Vercel KV REST 适配
```

### 约定

- **状态**：每个 composable 在模块顶层创建单例 `ref` / `watch`，组件直接调用即可共享状态，无需 props 逐层透传。
- **持久化**：所有本地数据使用 `dashboard.*` 版本化 key，便于备份与后续迁移。
- **样式分层**：令牌 → 基础原语 → 组件 scoped 样式（原版暖色外观）→ `notion-theme.css` 结构层 → `macos-theme.css` / `aero-theme.css` 视觉层 → `motion.css` 动效层；组件内不写主题判断。
- **页内阅读器**：颜色与材质统一走 `--rd-*` 令牌，每个主题有独立观感（Notion 扁平白、暗色深色、原版羊皮纸、macOS 半透明磨砂 + 窗口灯）。
- **组件**：只负责展示与交互，业务逻辑放在 composable，纯函数放在 `utils/`。

## 部署

项目已包含 `vercel.json` 及 `api/` 下的服务端接口（`/api/news`、`/api/weekly-news`、`/api/article`），可直接导入 Vercel 部署（Framework: Vite，Output: `dist`）。Vercel 会自动将 `api/` 目录部署为 Serverless Functions，无需额外配置；`public/` 下的 PWA 文件会随静态资源一起发布。

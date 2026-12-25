# 个人工作台 (Self Dashboard)

一个简洁的个人工作台网页应用，基于 Vue 3 + Vite + TypeScript。

## 功能

- **时间/日期**：实时时钟与问候语
- **今日待办**：添加/完成/删除任务，本地自动保存
- **快捷入口**：常用网站快捷方式，可自定义
- **便签**：随手记录，自动保存
- **热点资讯**：聚合最近 24–48 小时的中文科技 / AI / 开发资讯（36氪、InfoQ、少数派、IT之家）

## 本地运行

```bash
npm install
npm run dev
```

开发端口默认 `24678`（若被占用会自动顺延）。

## 构建

```bash
npm run build
npm run preview
```

## 部署

项目已包含 `vercel.json`，可直接导入 Vercel 部署（Framework: Vite，Output: `dist`）。

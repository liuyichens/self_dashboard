# 个人工作台 (Self Dashboard)

一个简洁的个人工作台网页应用，基于 Vue 3 + Vite + TypeScript。

## 功能

- **时间/日期**：实时时钟与问候语
- **今日待办**：添加/完成/删除任务，本地自动保存
- **快捷入口**：常用网站快捷方式，可自定义
- **便签**：随手记录，自动保存
- **热点资讯**：聚合最近 24–48 小时的中文科技 / AI / 开发资讯（IT之家、InfoQ、少数派、OSCHINA、奇客Solidot）
  - 点击任意资讯可在**本页面内阅读全文**，不跳转原站点（正文由服务端接口提取并清洗）
- **主题**：默认 Notion 极简风格，右上角可切换「原版」暖色与「暗色」，选择保存在本地浏览器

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

项目已包含 `vercel.json` 及 `api/` 下的服务端接口（`/api/news`、`/api/article`），可直接导入 Vercel 部署（Framework: Vite，Output: `dist`）。Vercel 会自动将 `api/` 目录部署为 Serverless Functions，无需额外配置。

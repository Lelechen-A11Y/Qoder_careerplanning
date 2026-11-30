# Qoder_careerplanning

职业规划辅助项目，当前包含 PathMap 纯前端 MVP。

## 项目结构

- `apps/web`：React + Vite + TypeScript 用户前端。
- `docs/TECH_STACK.md`：技术栈、产品链路和演示能力边界。
- `docs/FRONTEND_GUIDE.md`：问卷回填、存储版本与校验、加权评分、UI 规范和安全锁文件清理步骤。
- `apps/server`、`apps/admin`、`packages/shared`：规划中的后端、管理端和共享包，尚未实现。

## 环境要求

- Node.js 22.12+（或 Node.js 24 LTS）。
- pnpm 9.0.0，与 `package.json` 中的 `packageManager` 一致。

## 本地启动

```bash
pnpm install --frozen-lockfile
pnpm --filter web dev
```

## 验证与构建

```bash
pnpm --filter web test
pnpm --filter web build
pnpm --filter web preview
```

## Qoder Sites 静态演示部署

本次公开演示采用纯静态模式，构建目录为 `apps/web`，发布产物为 `apps/web/dist`。

```bash
corepack enable
corepack pnpm install --frozen-lockfile
corepack pnpm --filter web test
corepack pnpm --filter web build
```

- `apps/web/.env.production` 默认设置 `VITE_STATIC_DEMO=true`，生产构建不会请求不存在的 `/api/*`。
- 问卷、测评、职业匹配、成长计划、微体验记录、本地报告与导出使用浏览器本地数据和规则引擎。
- 导师聊天、微体验 AI 反馈、测评 AI 综合分析和真实模型职业规划在静态演示版中明确标为不可用。
- 用户资料仍只保存在当前浏览器；公开站点不会把问卷答案上传到服务端。
- `vite preview` 仅用于本地预览，不是生产部署方案。发布到 Qoder Sites 后需验证 `/careers/:careerId` 等深链刷新是否回退到 `index.html`。

发布时在 Qoder 站点面板选择 `apps/web/dist` 作为构建产物，发布后将访问范围设置为“任何人都可访问”，并确认“允许公开访问”。

用户资料仅保存在当前浏览器。职业数据和本地职业助手均为演示内容，不提供实时市场信息或真实服务预约。

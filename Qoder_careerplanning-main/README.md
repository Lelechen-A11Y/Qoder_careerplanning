# Qoder_careerplanning

职业规划辅助项目，当前包含 PathMap 前端 MVP（含一个接大模型的生涯参谋）。

## 项目结构

- `apps/web`：React + Vite + TypeScript 用户前端。
- `apps/web/agent-host`：仅 Node 侧运行的模型代理，持有 API Key，**禁止被前端引用**。
- `apps/web/.claude/skills/zhangxuefeng-perspective`：生涯参谋的人格与方法论来源（第三方 skill，MIT）。
- `docs/TECH_STACK.md`：技术栈、产品链路和演示能力边界。
- `docs/MENTOR_AGENT.md`：生涯参谋的架构、护栏、密钥管理和上线替换路径。
- `apps/server`、`apps/admin`、`packages/shared`：规划中的后端、管理端和共享包，尚未实现。

## 环境要求

- Node.js 22.12+（或 Node.js 24 LTS）。
- pnpm 9.0.0，与 `package.json` 中的 `packageManager` 一致。

## 本地启动

```bash
pnpm install --frozen-lockfile
cp apps/web/.env.example apps/web/.env.local   # 填入 DEEPSEEK_API_KEY
pnpm --filter web dev
```

`/mentor` 页面的生涯参谋需要 `DEEPSEEK_API_KEY`（DeepSeek 开放平台申请）。不填也能启动，该页面会提示「服务端未配置 KEY」，其余模块不受影响。改完 `.env.local` 需要重启 dev 服务。

## 验证与构建

```bash
pnpm --filter web test
pnpm --filter web build
pnpm --filter web preview
```

用户资料仅保存在当前浏览器。职业卡片和本地职业助手均为演示内容；生涯参谋是公开言论的风格模拟，不提供实时市场数据，也不做录取或就业承诺。

# 部署前运维检查报告

- 检查日期：2026-11-29
- 检查范围：仓库卫生、构建与测试、部署形态、运行时行为
- 结论：代码质量与测试正常（110 个测试全部通过、生产构建成功、无密钥泄漏），但**若以纯静态站点方式部署，核心 AI 功能将全部失效**。下表按严重程度分级，建议在部署前逐项处理。

## 修复状态（2026-11-30）

本次按“Qoder Sites 静态演示版”完成部署前修复；原始检查结论保留作为历史记录，当前状态如下。

| 项目 | 状态 |
| --- | --- |
| pnpm 锁文件与依赖清单不一致 | 已同步，`pnpm install --frozen-lockfile` 验证通过 |
| npm 锁文件残留 | 已删除 |
| `node_modules` 元数据被跟踪 | 已取消跟踪 40 个文件 |
| `.gitignore` 忽略 pnpm 锁文件 | 已修正 |
| 纯静态部署 API 不可用 | 已知能力边界；生产构建启用 `VITE_STATIC_DEMO=true`，职业功能直接本地降级，导师与模型分析明确显示不可用且不发请求 |
| SPA fallback | 仍需在 Qoder Sites 发布后验证深链刷新 |
| echarts 体积 | 已改为组件级按需加载，异步 chunk 约 458 KB，gzip 约 156 KB |
| Google Fonts | 已移除外链，改用本地字体栈 |
| favicon | 已补充 `apps/web/public/favicon.svg` 并在页面声明 |
| 反代限流 IP、SSE | 静态演示版不涉及；启用服务端 API 时仍需处理 |
| 测试与构建 | 111 个测试通过，生产构建通过 |

## 问题总览

| 级别 | 问题 | 位置 |
| --- | --- | --- |
| 阻断 | 所有 `/api/*` 接口只存在于 Vite dev server，静态部署后 404 | `apps/web/vite.config.ts`、`apps/web/agent-host/*Proxy.ts` |
| 阻断 | 导师聊天无本地降级，接口 404 时用户直接看到报错 | `apps/web/src/agent/mentorClient.ts` |
| 高 | 部署机未安装 pnpm | 环境问题 |
| 高 | npm 锁文件残留且被 git 跟踪 | `package-lock.json`、`apps/web/package-lock.json` |
| 高 | `node_modules/` 下 40 个 pnpm 任务状态文件被 git 跟踪 | `node_modules/.pnpm-task-run-state-v1/` |
| 高 | `.gitignore` 忽略 `pnpm-lock.yaml` 但文件已被跟踪，自相矛盾 | `.gitignore` |
| 中 | SPA 路由需要托管端 fallback 配置 | `apps/web/src/App.tsx` |
| 中 | echarts 单 chunk 1.1 MB，首屏加载偏慢 | 构建产物 |
| 中 | Google Fonts CDN 国内访问不稳定 | `apps/web/index.html` |
| 中 | 限流取 IP 方式在反代后会聚合所有用户 | `apps/web/agent-host/mentorProxy.ts` |
| 中 | SSE 流式响应需确认托管平台支持 | 反代配置 |
| 中 | 缺少 favicon | `apps/web/index.html` |

## 一、阻断级问题

### 1. `/api/*` 接口只存在于 Vite dev server

`careerProxy` 与 `mentorProxy` 是 `apply: 'serve'` 的 Vite 插件（`apps/web/vite.config.ts`、`apps/web/agent-host/mentorProxy.ts` 的 `apply: 'serve'`），仅挂载在开发服务器上。

- `vite build` 产出纯静态 `dist/`，部署到静态托管后 `/api/mentor/chat`、`/api/mentor/experience`、`/api/mentor/assessment-analysis`、`/api/career-matching` 等全部不可用。
- `vite preview` 会执行预览插件钩子：career 插件已实现 `configurePreviewServer`，mentor 插件未实现，因此 preview 下 career API 可用、mentor API 不可用。preview 不能作为生产部署方案。
- DeepSeek / Tavily 的 API Key 在服务端环境变量中读取（见 `apps/web/.env.example`），静态托管没有服务端进程，密钥无从注入。

**必须的部署形态**：常驻 Node 进程（Express / Hono 均可），静态托管 `dist/` 并挂载 `agent-host/` 中已有的 handler，通过环境变量注入 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`、`TAVILY_API_KEY`（后两者可选）。

### 2. 导师聊天无本地降级

职业匹配 4 个接口 404 后会降级到本地计算（`apps/web/src/career/careerClient.ts`），功能可用但界面持续显示"服务接口暂不可用"；而导师聊天 / 微体验反馈 / 测评分析（`apps/web/src/agent/mentorClient.ts` 的 `streamMentorRequest`）在请求失败时直接抛错"AI 服务返回 404"，无兜底文案之外的降级路径。这三个接口是产品核心功能，静态部署即核心功能不可用。

## 二、高优先级：可复现性与仓库卫生

### 3. 部署机未安装 pnpm

当前环境 `pnpm: command not found`。项目要求 pnpm 9.0.0（与根 `package.json` 的 `packageManager` 一致）。部署前执行 `corepack enable`（Node 22+ 自带）或全局安装 pnpm 9。

### 4. npm 锁文件残留且被 git 跟踪

- 根目录 `package-lock.json` 为 0 字节空文件。
- `apps/web/package-lock.json` 约 109 KB，对应旧依赖清单。

两者与 `.npmrc` 中"pnpm 是本项目唯一包管理器"矛盾。仓库已有清理脚本，执行：

```bash
pnpm locks:clean --apply
```

清理后需将删除动作提交。若部署时误用 npm 安装，会装出与 pnpm lock 不一致的依赖。

### 5. `node_modules/` 内文件被 git 跟踪

`node_modules/.pnpm-task-run-state-v1/` 下 40 个 pnpm 任务运行状态文件（`.jsonl` / `.published` / `.finished`）已被提交进版本库。pnpm 10 的运行状态文件不应进仓库。处理：

```bash
git rm -r --cached node_modules
git commit -m "chore: 移除误跟踪的 node_modules 状态文件"
```

（`.gitignore` 已含 `node_modules/`，移除跟踪后不会再回来。）

### 6. `.gitignore` 与锁文件跟踪状态矛盾

`.gitignore` 第 29 行忽略 `pnpm-lock.yaml`，但该文件实际已被 git 跟踪。注意：**锁文件应当进版本库**——README 中的 `pnpm install --frozen-lockfile` 依赖它保证部署可复现。应从 `.gitignore` 中删除 `pnpm-lock.yaml`（以及 `package-lock.json` 一行视清理情况处理），而不是反过来删除锁文件。

## 三、中优先级：体验与运维细节

### 7. SPA 路由 fallback

前端使用 `BrowserRouter` + 12 个路由（含 `/careers/:careerId` 等动态段）。Nginx / OSS / Cloudflare Pages 等托管必须配置 fallback 到 `index.html`，否则刷新或直接访问深链会 404。Nginx 示例：

```nginx
location / {
  try_files $uri $uri/ /index.html;
}
```

### 8. echarts 产物体积过大

`dist/assets/echartsRuntime-*.js` 约 458 KB（gzip 后 156 KB）。项目原本已对图表做动态 `import()` 和页面懒加载，但导入的是完整 echarts 包；本次已改为仅注册 Radar、Tooltip、Legend 和 CanvasRenderer，不再存在 chunk 超限警告。

### 9. Google Fonts 国内可达性

`apps/web/index.html` 从 `fonts.googleapis.com` 加载 Anton / Condiment / Noto Sans SC。该 CDN 在中国大陆访问不稳定，目标用户为中文学生群体：装饰字体会缺字，首屏可能等待字体请求。建议字体文件 self-host，或改用国内镜像。`display=swap` 只能缓解、不能消除。

### 10. 限流的取 IP 方式

`mentorProxy.ts` 用 `req.socket.remoteAddress` 作为限流键。若生产环境置于 Nginx 等反代之后，所有请求的 remoteAddress 都是代理 IP，全部用户共享同一个"30 次 / 10 分钟"限流桶，会被整体限流。需改为读取 `X-Forwarded-For`（同时只信任来自可信代理的该头），或在代理层做限流。

### 11. SSE 流式响应

导师接口为 SSE 流式输出。代码已发送 `X-Accel-Buffering: no`（Nginx 默认尊重该头，不缓冲），但需确认：

- 托管平台/反代支持流式分块响应（部分 Serverless / CDN 平台会整体缓冲）。
- 若自配 Nginx，确认 `proxy_buffering` 未被全局强制开启。

### 12. favicon 缺失

`index.html` 未声明任何图标，浏览器会默认请求 `/favicon.ico` 并 404。补充一个 favicon 并在 `<head>` 中声明。

## 四、检查通过的部分

- 测试：110 个测试全部通过（`pnpm --filter web test`）。
- 构建：`vite build` 成功（仅 chunk 体积警告）。
- 密钥安全：git 跟踪文件中只有 `apps/web/.env.example`，无真实密钥泄漏；`.env*` 已正确忽略。
- 服务端防护：请求体大小限制（64 KB / 128 KB）、同源校验、限流、输出安全护栏（`guardMentorOutput`）、危机内容兜底均已实现。
- `dist/` 已正确 gitignore。
- Node 版本满足要求（README 要求 22.12+）。

## 五、部署前操作清单（建议顺序）

1. 仓库卫生：`pnpm locks:clean --apply`；`git rm -r --cached node_modules`；从 `.gitignore` 移除 `pnpm-lock.yaml`；提交。
2. 提供生产服务器：Node 常驻进程托管 `dist/` + 挂载 agent-host 接口；或改造成独立 server 应用（`apps/server` 本就在规划中）。
3. 配置环境变量：`DEEPSEEK_API_KEY`（必需）、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`、`TAVILY_API_KEY`（可选）。
4. 托管配置：SPA fallback 到 `index.html`；确认支持 SSE；限流取真实 IP。
5. 部署机准备 pnpm 9（`corepack enable`），使用 `pnpm install --frozen-lockfile` 安装。
6. 上线前烟囱测试：首页加载、测评流程、导师聊天（含流式输出）、职业匹配、报告导出。

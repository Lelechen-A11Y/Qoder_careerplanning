# Qoder_careerplanning

职业规划辅助项目，当前包含 PathMap 前端 MVP、六大模块测评、可解释职业匹配与接大模型的生涯参谋。

## 项目结构

- `apps/web`：React + Vite + TypeScript 用户前端。
- `apps/web/src/career`：职业目录、统一画像、独立匹配引擎、差距/成长规划与职业页面。
- `apps/web/agent-host`：仅 Node 侧运行的模型代理与职业 API，持有 API Key，**禁止被前端引用**。
- `apps/web/.claude/skills/zhangxuefeng-perspective`：生涯参谋的人格与方法论来源（第三方 skill，MIT）。
- `docs/CAREER_MATCHING.md`：职业系统架构、算法、数据流、API、测试与已知限制。
- `docs/TECH_STACK.md`：技术栈、产品链路和演示能力边界。
- `docs/MENTOR_AGENT.md`：生涯参谋的架构、护栏、密钥管理和上线替换路径。
- `apps/server`、`apps/admin`、`packages/shared`：规划中的后端、管理端和共享包，尚未实现。

## 环境要求

- Node.js 22.12+（或 Node.js 24 LTS）。
- pnpm 9.0.0，与 `package.json` 中的 `packageManager` 一致。

## 本地启动

```bash
pnpm install --frozen-lockfile
cp apps/web/.env.example apps/web/.env.local   # 按需填入 DEEPSEEK_API_KEY、TAVILY_API_KEY
pnpm --filter web dev
```

打开 `/careers` 使用职业匹配，打开 `/assessment` 完成六大测评。测评支持“完整原创题库”和“职业导向组卷”：前者使用所选模块的全部 118 道原创题，后者默认 60 题并按目标职业重点维度分配新增题量。两种顺序都支持：可先选行业再测评，也可先测评再回到职业匹配。当前职业目录包含计算机与互联网、文娱与新媒体两个行业。没有 API Key 时，匹配、对比、差距和成长路线仍可使用；AI 职业建议会明确显示为规则型降级。生涯参谋同样需要 `DEEPSEEK_API_KEY`；可选配置 `TAVILY_API_KEY`，启用后会在填写专业或目标岗位时检索该方向代表人物的公开观点，并与固定导师交叉验证。未配置搜索密钥时明确降级，不会伪装成已联网。改完 `.env.local` 需要重启 dev 服务。

## 验证与构建

```bash
pnpm --filter web test
pnpm --filter web exec tsc -b --pretty false
pnpm --filter web build
pnpm --filter web preview
```

职业专项测试：

```bash
pnpm --filter web exec vitest run src/assessment/assessment.test.ts src/career/career.test.ts agent-host/careerProxy.test.ts
```

用户资料、收藏、对比和报告仅保存在当前浏览器。当前 35 个职业画像是版本化的产品初始估计，不是官方职业标准；118 道测评题均为项目原创探索题，不是官方 MBTI、DISC、RIASEC/SDS 或标准化心理量表，也未抓取商业版权题库。生涯参谋是公开言论的风格模拟，不提供实时市场数据，也不做录取或就业承诺。匹配分数不是就业成功率。

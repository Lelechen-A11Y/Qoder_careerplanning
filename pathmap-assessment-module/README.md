# PathMap 六维职业测评模块（Codex 集成包）

这是一个可独立移植到 React + TypeScript + Vite 项目的测评模块骨架。包含：
- 六类题库 JSON（原创示例题，可替换为有授权的量表题目）
- 自定义题量（20–180）
- 均衡抽题 / 完全随机抽题
- 单题作答、进度、上一题/下一题
- 六维计分与画像摘要
- localStorage 暂存答题进度
- React 页面示例与集成说明

## 重要说明
1. 当前 JSON 中的题目是**原创演示题**，不是官方 MBTI、DISC、霍兰德、OCEAN、职业锚或能力测验量表，也不能用于诊断、招聘筛选或高风险决策。
2. 若接入外部量表，请先确认许可、翻译和改编权限，并按量表官方计分规则替换 `scoring`。
3. 这份代码使用轻量的自定义 CSS，不依赖 Tailwind；可直接放进 React + TypeScript + Vite 项目。
4. 默认生成的是探索性画像。报告中的分数只代表本次自编题库的回答倾向，不是常模分数或专业能力鉴定。

## 快速集成
将 `src/assessment` 目录复制到你的项目 `src/assessment`。
然后把 `src/pages/AssessmentPage.tsx` 复制到项目页面目录（按需调整 import 路径）。

在路由中添加：
```tsx
import { AssessmentPage } from "./pages/AssessmentPage";

// React Router 示例
<Route path="/assessment" element={<AssessmentPage />} />
```

若项目没有 React Router，也可以在现有页面中直接渲染 `<AssessmentPage />`。

## 题库结构
每道题包含：
- `id`: 唯一 ID
- `module`: 六个测评模块之一
- `dimension`: 该模块内部维度
- `prompt`: 题干
- `options`: 选项及 1–5 分的维度映射
- `reverse`: 是否反向计分（当前示例均为 false）

题目与评分配置位于 `src/assessment/data/questionBanks.ts`。实际部署建议将题库迁移到后端数据库，并对题库版本进行管理。

## Codex 集成提示词
把本目录交给 Codex 后，可以使用：
“请阅读 README.md，将 src/assessment 集成到我现有的 PathMap React + TypeScript 项目中。先检查现有路由、UI 规范和依赖，不要覆盖已有页面；新增 /assessment 路由入口，并在现有导航中增加‘职业测评’入口。保留现有业务代码。运行类型检查和构建，修复集成错误。将测评报告结果结构预留给现有 AI 职业规划 Agent 调用。”

## 后续生产化建议
- 后端保存用户、答卷、题库版本和报告
- 服务端随机组卷，避免用户刷新后题目变化
- 题库去重、题目曝光控制、维度最低题量校验
- 报告注明题量、题库版本、完成时间和解释限制
- AI 只负责解释与建议，不直接伪造量表分数

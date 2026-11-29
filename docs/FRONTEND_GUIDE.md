# PathMap 前端维护说明

## 关键实现

- 完整问卷组件：[Survey.tsx](../apps/web/src/pages/Survey.tsx)。修改点已在代码中注释。
- 完整存储实现：[storage.ts](../apps/web/src/utils/storage.ts)。
- 完整评分实现：[decision.ts](../apps/web/src/utils/decision.ts)。
- 完整拆包配置：[vite.config.ts](../apps/web/vite.config.ts)。
- 全局 UI 配置：[tailwind.config.js](../apps/web/tailwind.config.js)、[index.css](../apps/web/src/index.css)。

## 问卷与存储契约

问卷答案使用 `string[] | null`：`null` 未作答，`[]` 明确无底线，非空数组为底线标签。取消最后一个具体选项会恢复未作答，不会代替用户选中“无底线”。未作答时会提示并阻止提交。

为兼容已有页面，画像仍保留 `bottomLines: string[]`，新增可选标记 `bottomLinesAnswered`。全新画像明确标记为 `false`；选择并提交后为 `true`。旧版画像包含显式 `bottomLines: []` 时按已作答恢复；旧数据缺少这个字段时按未作答处理。旧版没有足够信息区分“历史默认空数组”与“主动无底线”，兼容策略优先恢复已保存的空数组。

初始化沿用 Context 和 `useState` 惰性读取，无需增加会覆盖用户输入的初始化 `useEffect`。

新存储封装：

```json
{ "version": 1, "data": { "major": "统计学", "stage": "大学阶段", "bottomLines": [], "bottomLinesAnswered": true, "preferences": [] } }
```

读取兼容无封装的旧版数据。画像、计划、复盘、微体验、勾选任务、职业选择、服务意向、助手历史分别使用 Zod schema 校验。解析错误、结构异常、非法日期、未知版本及浏览器存储异常均按键返回独立默认值并记录 `console.warn`；不会输出用户原文。保存前也会校验，失败返回 `false`。

Zod 安装命令（本次已安装）：

```bash
pnpm --filter web add zod
```

`safeParse` 用法参照 [Zod 官方文档](https://zod.dev/basics)。

## 评分规则

| 条件 | 处理 |
| --- | --- |
| 触及任一硬底线 | `eligible=false`，分数为 -100，不进入推荐 |
| 专业或擅长技能匹配职业背景标签 | 合计 +20，不重复累加 |
| 每项不同的匹配偏好 | +10 |
| 演示月薪中点低于期望月薪 | -20 |
| 没有填写期望月薪 | 不扣分 |

期望薪资按人民币元/月输入，职业数据的 `salaryMid` 为千元/月，比较时转换单位。这只是演示样本排序，不表示录用概率或收入承诺。主动选择的有效职业仍优先保留，并按加权分数、演示薪资中点补齐候选。函数不修改输入数组。

## UI 规范

| 项目 | 规范 |
| --- | --- |
| 主色 | 低饱和青绿 `brand-600 #347d69`，深色页面强调色 `brand-300 #94cbb9` |
| 页面背景 | 暖灰 `canvas #f7f7f5`，暗色 `night #101c24` |
| H1 | 40px / 52px，700；窄屏可用 H2 规格 |
| H2 | 28px / 40px，650 |
| H3 | 20px / 28px，600 |
| Body | 16px / 28px，400 |
| Caption | 12px / 20px，500 |
| 卡片 | 24px 圆角，白色背景，细边框，统一 `shadow-card`；暗色使用白色低透明度背景 |
| 控件 | 16px 圆角，16–20px 内边距，青绿色焦点环与微弱外发光 |
| 间距 | 默认 4px 标尺，常用 8/16/24/32px；手机单列、宽屏双列或三列 |

首页保留现有状态、点击行为与分镜计时，只调整 JSX 展示与类名。问卷状态变更限于答题修复与薪资选填项。卡片保留原有工作场景及演示边界，增加任务关键词和层次展示。

替换文案：

- 先划下底线：这些事我真的不想干
- 安全区
- 探索区
- 结合你的现状，给自己排个雷
- 填写真实情况即可，这不是考试，不会给你打分。
- 生物信息分析师标签：硬核逻辑、静心钻研、跨学科探索

## 锁文件与构建

项目使用 pnpm 9。`.npmrc` 已设置 `package-lock=false`、`lockfile=true` 与 `shared-workspace-lockfile=true`。pnpm 9 也会读取 npm 的锁文件开关，因此必须显式开启 `lockfile`，避免冻结安装失败。清理脚本只针对根目录和 `apps/web` 的两个 npm 锁文件，不递归删除、不修改 `pnpm-lock.yaml`、不删除 `node_modules`，默认只预览。

在仓库根目录执行：

```bash
# 先确认 pnpm 锁文件与依赖一致
pnpm install --frozen-lockfile

# 预览清理范围
pnpm locks:clean

# 确认预览后执行清理
pnpm locks:clean --apply

pnpm --filter web test
pnpm --filter web build
pnpm --filter web preview
```

Vite 将 React/路由、动效、图标、校验库分别输出为带 hash 的 vendor 文件，其余业务页面按路由拆分。最大 JS 文件由原来的约 502 kB 拆为约 262 kB 的 React vendor 文件；拆包改善单文件大小与缓存粒度，不代表所有资源的总量减少。Zod 增加了运行时校验依赖。

首页保持同步导入，问卷、职业探索、结果、复盘、护航通过 `React.lazy(() => import(...))` 加载。`Layout` 在 `<Outlet />` 外提供 `Suspense` 加载提示，保留导航栏。实现参照 [React 官方 lazy 文档](https://react.dev/reference/react/lazy) 和 [Rollup manualChunks 文档](https://rollupjs.org/configuration-options/#output-manualchunks)。

## 回归验证

现有与新增 Vitest 测试覆盖：助手检索及护栏、推荐底线、加权评分、不可变输入、薪资单位换算、存储结构和版本、旧数据兼容、问卷空答案与明确无底线的保存和回填。交互测试使用真实 Context 与 localStorage，动画替换为同步 DOM 以避免动画时长影响测试。

本次验证：49 项 Vitest 测试通过，TypeScript 与生产构建通过，冻结安装通过。临时 Playwright 验收在 1440px 和 390px 下检查了问卷、回填、职业选择、微体验、计划、打卡留存与下载；在 320px 下检查了全部六个路由的脏数据降级与横向溢出。浏览器工具、字体及系统共享库均只放在 `/tmp`，没有增加到项目运行依赖或安装系统软件。

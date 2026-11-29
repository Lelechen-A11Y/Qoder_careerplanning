# PathMap 职业智能匹配系统

## 1. 范围与边界

本模块复用现有六大测评（RIASEC、MBTI、DISC、OCEAN、ANCHOR、APTITUDE），不另建测评系统。当前开放两个行业：

- 计算机与互联网：7 个职业类别、22 个职业。
- 文娱与新媒体：4 个职业类别、13 个职业，覆盖艺人宣传、娱乐内容与舆情、品牌新媒体、直播、社群、媒介公关、活动、自媒体与市场方向。

支持：

- 先选行业再测评，或先完成测评再选行业。
- 行业 → 类别 → 职业三级过滤。
- 统一 `UserCareerProfile`、独立六维匹配、四项指标、排序与解释。
- 职业详情、2–3 个职业对比、技能差距、规则成长路线、AI 结构化建议。
- 收藏、对比选择与最多 8 份报告保存在浏览器本地。

匹配分数是探索性适配指标，不是就业成功率、岗位胜任保证或职业决定。当前职业目录是 `product-estimate`（产品初始估计），未经本轮外部招聘数据核验，不能称为官方职业标准。

## 2. 技术栈与架构

沿用项目现有技术，不引入 Python、FastAPI 或数据库：

- React 19 + TypeScript 5.7 + React Router 7
- Vite 6 + Node.js HTTP middleware
- Zod 4 输入与 AI 输出校验
- ECharts 6 雷达图
- Vitest 单元与 API 集成测试
- pnpm workspace

```text
浏览器 React 页面
  ├─ 读取已有测评/问卷/本地职业背景
  ├─ POST /api/career-matching 等接口
  │    └─ Vite Node middleware
  │         ├─ 同源检查、限流、128 KB 请求体限制
  │         ├─ Zod 校验
  │         ├─ CareerMatchingEngine（确定性评分与排序）
  │         ├─ gap / growth-plan / rule-advice 服务
  │         └─ /api/agent/career-advice
  │              ├─ 脱敏结构化上下文
  │              ├─ DeepSeek JSON Schema 输出
  │              └─ 校验失败/不可用 → 规则建议
  └─ API 不可用时调用同版 TypeScript 规则引擎降级
```

关键代码：

- `apps/web/src/career/types.ts`：领域契约。
- `apps/web/src/career/data/catalog.ts`：合并行业目录与版本。
- `apps/web/src/career/data/computerCareers.ts`：计算机行业版本化职业目录。
- `apps/web/src/career/data/mediaCareers.ts`：文娱与新媒体职业、任务、项目与证据信号。
- `apps/web/src/assessment/data/questionBanks.ts`：118 道原创题、题型、职业标签与来源元数据。
- `apps/web/src/assessment/services/questionGenerator.ts`：完整题库与职业导向分配。
- `apps/web/src/career/services/profileBuilder.ts`：统一用户画像。
- `apps/web/src/career/services/CareerMatchingEngine.ts`：独立匹配引擎。
- `apps/web/src/career/services/growthPlan.ts`：动态规则成长计划。
- `apps/web/src/career/services/careerAdvice.ts`：规则建议与脱敏 AI 上下文。
- `apps/web/agent-host/careerProxy.ts`：Node API 与 AI 代理。
- `apps/web/src/career/careerClient.ts`：前端客户端与本机降级。

## 3. 数据模型与画像转换

### 职业目录

每个职业包含：基本介绍、日常任务、工作环境、兴趣、性格/行为偏好、能力、价值、技能、沟通/工作方式、学历与入门条件、成长路径、实践项目、来源、版本、置信度与未知项。

来源类型联合：`official`、`job-posting`、`industry-research`、`expert`、`product-estimate`。当前 35 个职业均明确标注 `product-estimate` 和 `low` 置信度。媒体职业使用独立版本 `media-careers-2026.11-v1`，计算机职业保留 `computer-careers-2026.11-v1`。薪资、地区差异、实时招聘通过率等未核实指标不编造，列入未知项。

### UserCareerProfile

测评维度使用 `module:dimension` 作为键，例如 `RIASEC:I`、`MBTI:SN`、`APTITUDE:LOGIC`。MBTI、DISC、OCEAN、RIASEC 分别保存和匹配，不合并为“性格总分”。

画像同时保存教育、毕业状态、工作年限、实习/项目文本、技能自评、地区与工作方式偏好，以及兴趣爱好、追星/社群经历、内容创作、表达沟通、分析证据与作品集目标。完整度是资料覆盖度，不是职业适配分：

- 测评可用性 35%
- 背景证据 30%
- 工作方式 20%
- 专业 7.5%
- 人生阶段 7.5%

完整度参与置信度计算，不直接改变匹配分。

### 原创题库与职业导向组卷

题库版本为 `pathmap-original-v2`，共 118 道项目原创探索题，覆盖 33 个维度。题型分为活动偏好、自我描述、情境判断、任务信心；每题保存 `provenance: "pathmap-original"`，部分题目标注职业线索。商业版权量表未被抓取或冒充，当前题库也不是官方 MBTI、DISC、RIASEC/SDS 或标准化心理量表。

`/assessment` 不再提供多档题量滑块，只提供两种模式：

- 完整原创题库：使用所选模块的全部题目。
- 职业导向组卷：默认 60 题，受模块最少题量与题库容量约束；先为每个维度抽取 1 题，再将约 65% 的新增题量分配给目标职业要求中的重点维度，容量不足时自动回退到其余维度。

目标职业的重点维度来自其 `interests`、`personalityPreferences`、`abilities`、`values` 要求，不把工作方式滑块误当成测评维度。同一维度内轮换题型，生成结果保存按模块、维度、题型统计的 `allocation`，报告页可查看实际比例。

## 4. 核心算法

### 六维权重

权重独立版本化，当前为 `career-weights-2026.11-v1`：

| 维度 | 综合 | 准备度 | 潜力 |
|---|---:|---:|---:|
| 性格与行为 | 20% | 15% | 15% |
| 兴趣 | 20% | 10% | 25% |
| 能力 | 25% | 35% | 30% |
| 价值 | 15% | 10% | 10% |
| 工作方式 | 10% | 10% | 5% |
| 发展条件 | 10% | 20% | 15% |

评分版本为 `career-score-2026.11-v1`，合并目录版本为 `pathmap-careers-2026.11-v2`，各子目录保留独立版本。

### 分项计算

- 测评维度：`high` 方向取 `score / 100`，`low` 方向取 `(100 - score) / 100`，再按职业要求的重要性加权。
- 能力：合并已有能力测评与技能自评。技能按 `none=0`、`learning=1`、`familiar=2`、`proficient=3` 与职业参考等级比较；`unknown` 不参与计算。技能自评不是客观能力考试。
- 工作方式：`max(0, 100 - abs(用户偏好 - 职业参考值))`。沟通偏好缺失但存在表达/沟通自述时，仅对沟通项做保守估计，并明确标注依据。
- 个人经历证据：按职业 `evidenceSignals` 匹配兴趣、社群、内容、沟通、分析、项目和自述优势，区分直接、可迁移与探索线索。已有兴趣分最多修正 20%，已有能力分最多修正 15%；对应测评维度缺失时仍保持 `null`，不用个人兴趣伪造分数。
- 发展条件：只依据学历、工作年限、项目/实习证据是否提供计算覆盖度；已填写的证据计为存在，不评价学历层次、年限长短或项目质量，也不宣称学历准入。

### 缺失值与有效权重

缺失维度返回 `null`，页面显示“待补充”，绝不直接按 0 分处理。只对有证据的维度求和，并重新归一化：

```text
effectiveWeight_i = weight_i / Σ(available weights)
score = Σ(score_i × effectiveWeight_i)
```

如果某维度全部证据缺失，该维度为 `null`，有效权重为 0。覆盖度单独保存并展示；少量证据可能得到较高分，但置信度仍会降低。

### 四项指标

四项指标分别组合不同维度，并再次对缺失项归一化：

- `personJobFit`：性格 30%、兴趣 30%、价值 20%、工作方式 20%。
- `currentReadiness`：能力 40%、发展条件 60%。
- `growthPotential`：能力 50%、兴趣 25%、发展条件 25%。
- `practicalFeasibility`：发展条件 50%、工作方式 30%、价值 20%。

“当前适配”使用六维基础/策略权重。准备度、潜力和可行性不是就业概率。

### 排序与推荐门槛

支持综合、准备度、潜力与自定义维度排序。自定义排序只改变已有结果排序，不写回服务端原始分数。同分按职业中文名和 ID 稳定排序，因此可复现。

推荐标签还必须满足：至少 3 个非空维度，且至少来自 2 个不同测评模块。只有一项 MBTI 维度、只有技能自评或完全没有测评时，不允许产生 `primary` / `secondary` 推荐。

### 置信度

结果置信度取以下三者中的最低等级：用户完整度、职业画像置信度、维度覆盖度。当前职业目录均为 `low`，因此不会伪装成高置信度结论。

## 5. AI Agent 与安全边界

`/api/agent/career-advice` 只接收解释所需信息：

- 公开职业任务、环境、技能、项目、未知项
- 测评模块/维度/标签/分数
- 技能自评、工作方式、每周小时数
- 算法计算的四项指标、六维覆盖度、优势与差距
- 个人证据的派生标签、关系与任务解释，以及入行线索和风险
- 可选反馈（最多 500 字）

不发送姓名、联系方式、地区、完整项目文本、完整实习文本或原始兴趣/社群/内容经历叙述。用户反馈可能自行包含敏感内容，页面已提示不要填写。

AI 必须返回 JSON Schema 对象，字段包括 `careerId`、`explanation`、`advantages`、`priorities`、`projects`、`jobPreparation`、`disclaimer`。服务端再次用 Zod 校验，并检查职业 ID 与安全输出。AI 不接收修改分数的权限，输出中的分数也不会回写算法结果。

未配置 Key、上游不可用、超时、非法 JSON、Schema 不匹配或安全校验失败时，返回 `source: "rules"` 的建议和 `degraded: true`，页面明确标注“规则型降级 · 非 AI 生成”。模型日志只记录请求 ID、职业 ID、耗时与状态，不记录提示词、响应或个人资料。

## 6. API

所有接口同源，返回 `Cache-Control: no-store`。POST 请求体为 JSON，最大 128 KB。默认每个 IP 在 10 分钟内最多 120 次请求。

### 公共响应

错误格式：

```json
{ "error": "请求体不是合法 JSON" }
```

常见状态：`400` 校验失败、`403` 跨源、`404` 资源不存在、`405` 方法不支持、`409` 不支持服务端持久化读取、`413` 请求体过大、`429` 限流、`500` 服务异常。

### GET /api/industries

返回启用行业和目录版本。

### GET /api/industries/:industryId/careers

返回该行业职业、类别和目录版本。未知行业返回 404，不读取其他行业。

### GET /api/careers/:careerId

返回职业详情；不存在返回 404。

### POST /api/career-profile

请求体为完整 `CareerMatchingInput`，返回统一画像、目录版本和免责声明。该接口只计算，不持久化。

### POST /api/career-matching

请求体为完整 `CareerMatchingInput`，返回匹配结果、权重/评分/目录版本和免责声明。

最小请求示例：

```json
{
  "assessment": null,
  "profile": {
    "major": "计算机科学与技术",
    "stage": "college",
    "bottomLines": [],
    "preferences": ["技术成长"],
    "weeklyHours": 8
  },
  "background": {
    "education": "bachelor",
    "graduationStatus": "studying",
    "projectExperience": "完成一个可运行的课程项目",
    "skills": { "HTML/CSS/JavaScript": "familiar" }
  },
  "workStyle": { "independence": 70, "technical": 80 },
  "industryId": "computer",
  "strategy": "balanced"
}
```

`assessment` 可为 `null`。`categoryId` 可选。`strategy` 为 `balanced`、`readiness` 或 `potential`。

### POST /api/career-compare

在匹配输入上增加：

```json
{ "careerIds": ["frontend_engineer", "backend_engineer"] }
```

必须选择 2–3 个职业，且都存在于所选行业。

### POST /api/gap-analysis

```json
{ "careerId": "frontend_engineer", "input": { "完整匹配输入": "见上" } }
```

返回技能差距、优势、未知技能与技能准备度。

### POST /api/growth-plan

请求体同上，返回四阶段规则计划、技能差距、估计周期与免责声明。周期按每周投入低于 8 小时的情况调整，是规划估计，不是完成保证。

### POST /api/agent/career-advice

```json
{
  "careerId": "frontend_engineer",
  "input": { "完整匹配输入": "见上" },
  "feedback": "希望优先补充作品集，每周可投入 6 小时"
}
```

成功返回 `advice`、`degraded`，AI 成功时另有 `requestId`。降级原因可能为 `AI_NOT_CONFIGURED` 或 `AI_UNAVAILABLE`。

### 不支持的服务端读取

- `GET /api/career-profile` 返回 409：画像保存在浏览器。
- `GET /api/career-matching/:resultId` 返回 409：报告保存在浏览器。

项目没有数据库，不伪装服务端持久化能力。

## 7. 数据流与本地存储

1. 用户选择目标职业进行职业导向组卷，或使用完整原创题库，也可以先选择行业。
2. 测评报告与职业背景分别保存；`AppContext` 读取测评、问卷和本地职业背景。
3. 页面构造 `CareerMatchingInput`，调用 Node API。
4. 引擎过滤行业/类别，计算六维、四项指标、差距和解释；个人兴趣与经历只作为有上限的补充证据。
5. 页面保存报告、收藏和对比选择到 `localStorage`。
6. 详情页按当前画像重新计算，展示匹配原因、日常工作、入行线索与风险，并请求差距/成长路线/AI 建议。
7. API 不可用时使用同版规则服务，不影响确定性结果。

存储键：`pathmap-career-background-v1`、`pathmap-work-style-v1`、`pathmap-career-favorites-v1`、`pathmap-career-compare-v1`、`pathmap-career-reports-v1`。刷新后保留；清除浏览器站点数据会删除。不同浏览器不同步。

## 8. 测试与验收

```bash
pnpm install --frozen-lockfile
pnpm --filter web test
pnpm --filter web exec tsc -b --pretty false
pnpm --filter web build
```

测评核心测试：`apps/web/src/assessment/assessment.test.ts`。职业核心测试：`apps/web/src/career/career.test.ts`。API/AI 集成测试：`apps/web/agent-host/careerProxy.test.ts`。

覆盖题库来源与题型、完整题库、职业导向比例、维度覆盖、分配统计、目录完整性、画像转换、权重归一化、缺失值、排序、行业隔离、确定性、个人证据上限、单一兴趣门槛、技能差距、请求隔离、输入校验、跨源拒绝、敏感文本最小化、AI 结构化输出和规则降级。

浏览器验收覆盖：两种组卷模式、目标职业重点维度、空画像匹配、媒体行业个性化匹配、分类过滤、收藏、同行业 2–3 职业对比、详情、技能差距、成长路线、AI 降级、报告与窄屏无横向溢出。

## 9. 已知限制

- 当前仅开放计算机与互联网、文娱与新媒体两个行业；结果按行业独立计算，跨行业职业不能直接对比。
- 118 道题是项目原创探索题，不是商业官方完整量表；若未来引入开放或授权题库，必须单独保存许可、来源与版本，不能与原创题混称。
- 职业画像未经实时招聘数据核验，学历/技能参考不是官方准入标准。
- 发展条件的证据存在性权重和技能权重是可解释的产品启发式，需要后续用真实数据校准。
- 没有账号、数据库、跨设备同步和服务端报告存储。
- Vite middleware 适用于开发与 preview；独立生产部署需要将 Node API 迁移到正式服务进程/反向代理。
- 浏览器 `localStorage` 不是加密存储，公共设备上应清除数据。
- AI 建议依赖外部模型服务质量，不保证实时或完全正确；规则降级不声称是 AI。
- 自定义权重当前用于页面排序，不生成新的服务端权重版本。
- 成长周期是规则估计，未根据项目质量、考试结果或岗位竞争做精确实证预测。

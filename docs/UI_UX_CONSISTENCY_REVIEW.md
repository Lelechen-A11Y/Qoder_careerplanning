# 前端交互与视觉一致性检查报告

- 检查日期：2026-11-29
- 检查范围：路由滚动行为、表单校验提示、主题风格统一性、SPA 导航体验
- 结论：发现 2 个用户直接感知的高优先级问题（路由跳转不回顶部、原生浏览器校验气泡与设计风格不符），以及若干同类隐患（校验静默失败、浅色类名未被深色兼容层映射、整页刷新导航、遗留死文件）。建议按优先级逐项处理。

## 问题总览

| 级别 | 问题 | 位置 |
| --- | --- | --- |
| 高 | 全站无滚动复位，路由跳转后停留在旧滚动高度 | `apps/web/src/App.tsx` |
| 高 | 四问复盘使用浏览器原生校验气泡，与深色设计风格不符 | `apps/web/src/pages/Review.tsx` |
| 高 | 测评答题页"上一题/下一题"切题不回顶 | `apps/web/src/assessment/components/AssessmentPage.tsx` |
| 高 | 问卷"继续/返回"切步不回顶 | `apps/web/src/pages/Survey.tsx` |
| 中 | Survey"现实条件"步超长输入静默失败，无任何提示 | `apps/web/src/pages/Survey.tsx` |
| 中 | Mentor 页安顿层导师标签为近白色亮块，深色页面上刺眼 | `apps/web/src/pages/Mentor.tsx` |
| 中 | 校验提示样式两套并存（错误盒 vs 裸文本） | Survey / AssessmentPage / Mentor |
| 低 | Mentor 页 `focus:` / `hover:` 变体类未被深色兼容层映射 | `apps/web/src/pages/Mentor.tsx` |
| 低 | 总览页快捷入口用原生 `<a>`，触发整页刷新 | `apps/web/src/pages/Overview.tsx` |
| 低 | 遗留浅色主题 CSS 死文件，无引用 | `apps/web/src/assessment/components/assessment.css` |

## 一、路由跳转不回顶部（用户报告）

### 1. 全站无滚动复位

**根源**：`App.tsx` 使用 `BrowserRouter`（react-router v6 不会自动滚顶），全项目无 `ScrollToTop` / `ScrollRestoration` 组件；`Analytics.tsx` 只做埋点，`Layout.tsx` 无 scroll 处理。全项目唯一一处 `scrollIntoView` 是 Mentor 聊天区自动滚底（`Mentor.tsx`），与路由复位无关。

**影响范围**：

- 所有 `Link` / `useNavigate` 跳转：从长页面（如 Careers、Safeguard）滚到底部后跳转，新页面停留在原滚动高度。
- `JourneyGuard.tsx` 的 `<Navigate>` 守卫重定向：同样不回顶。

**修复建议**：在 `App.tsx` 中增加全局 `ScrollToTop` 组件，监听 `pathname` 变化调用 `window.scrollTo(0, 0)`；需读取 `useReducedMotion` / `prefers-reduced-motion`，动画用户使用瞬时滚动。

### 2. 页内步进切换同样不回顶

即使加了路由级复位，以下页内步骤切换仍需单独处理：

- `AssessmentPage.tsx`（测评答题）：题目较长，"上一题/下一题"切题后视窗停在旧位置，是最明显的受影响场景。
- `Survey.tsx`（知己问卷）：长题目场景下切步后停留 mid-page。

## 二、原生浏览器校验气泡（用户报告："第四步提示框不搭"）

### 3. Review 页使用浏览器原生校验

**根源**：`Review.tsx`（四问复盘）的 textarea 写了 `required minLength={15}`（第 4 题"目前最重要的一条证据"，第 1 题为 minLength=3），而 `<form>` 没有 `noValidate`。

**表现**：字数不够时点击提交，弹出浏览器原生灰白色小气泡（"请将此字段内容长度调整为15个字符或更多"），与全站深色 `liquid-glass` + `#6FFF00` 荧光绿风格完全不符；且原生气泡样式不受 CSS 控制、不会自动滚动定位到出错字段。

**对照正确做法**：`Survey.tsx` 的表单加了 `noValidate`，用 react-hook-form + zod 自定义 rose 提示。

**修复建议**：Review 表单加 `noValidate`，改为与 Survey/AssessmentPage 一致的自定义错误提示；可抽一个统一的 `FormError` 组件。

## 三、同类隐患

### 4. Survey"现实条件"步超长输入静默失败

`Survey.tsx` 的 subjects / strengths / scoreRange / schoolTier 字段有 `max(80/160)` 校验，但错误从不渲染（该步只渲染 `weeklyHours` 的错误）。字数超限时最后一步点击"生成我的决策路径"，`handleSubmit` 校验失败且无 `onInvalid` 回调，**界面无任何反馈**，用户被卡在最后一步。

### 5. Mentor 页未映射的浅色类名

全站深色主题依赖 `index.css` 中 `.space-main` 兼容层将旧浅色 Tailwind 类转成深色，但以下类名不在映射表，会漏出 Tailwind 原色：

| 位置 | 类名 | 表现 |
| --- | --- | --- |
| Mentor.tsx「本轮阵容预览」 | `border-violet-200 bg-violet-50 text-violet-800` | `bg-violet-50` 为近白色亮块，深色面板上非常刺眼 |
| Mentor.tsx 三个表单控件 | `focus:border-teal-600` | 聚焦时边框变 teal-600 而非全站荧光绿（兼容层只映射了 `border-teal-600` 类名本身，不覆盖 `focus:` 变体） |
| Mentor.tsx「清空对话」按钮 | `hover:border-teal-500` | hover 时出现另一种绿色 |
| Mentor.tsx 顶部提示条 | `border-amber-300/60` | 带透明度修饰的类名不在映射表，边框为 Tailwind 原 amber |

注：同文件 211 行聊天消息内的导师标签已用暗色变体（`violet-300/30`、`violet-400/10`），与 173 行同一语义但视觉两套。

### 6. 校验提示样式两套并存

同一产品内错误提示风格不统一，属于"提示框不搭"的另一种表现：

- **带边框底色的错误盒**：AssessmentPage（AI 分析、组卷、答题三处）、Mentor——`rounded-xl border-rose-300/25 bg-rose-400/10`。
- **裸 rose 小字**：Survey——`text-xs text-rose-300`，无背景无边框。

建议统一为错误盒样式，或抽成共享组件。

### 7. 总览页快捷入口整页刷新

`Overview.tsx` 右上角快捷入口用原生 `<a href>` 而非 `<Link>`，点击触发整页 reload（丢失内存状态、白屏闪烁），与全站 SPA 导航体验不一致。

### 8. 遗留死文件

`assessment.css` 是一套浅色主题遗留样式（白底、`#e6eaf2` 边框），无任何文件 import。建议删除，避免误导后续维护者以为测评页是浅色主题。

## 四、修复优先级建议

1. **P0（用户直接感知）**：问题 3（Review 原生气泡，改动最小）→ 问题 1（全局 ScrollToTop）→ 问题 2（测评/问卷切步复位）。
2. **P1（功能缺陷与显眼视觉）**：问题 4（Survey 静默失败）→ 问题 5（Mentor violet 亮块）。
3. **P2（打磨项）**：问题 6（提示样式统一）、问题 7（Link 替换）、问题 8（删除死文件）。

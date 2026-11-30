import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, BrainCircuit, Check, ClipboardList, LoaderCircle, RotateCcw, Save, ShieldCheck, Sparkles, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import clsx from "clsx";
import { BANK_METADATA, MODULES, QUESTION_BANKS, getDimensionLabel } from "../data/questionBanks";
import { careerProfiles } from "../../career/data/catalog";
import { useAppContext } from "../../context/AppContext";
import FormError from "../../components/FormError";
import type { AgentSource } from "../../types";
import { streamAssessmentAnalysis } from "../../agent/mentorClient";
import { toAssessmentAgentContext } from "../agentPayload";
import { generateAssessmentInsights } from "../services/careerInsights";
import type { Answers, AssessmentConfig, AssessmentReport, GeneratedAssessment, ModuleId } from "../types";
import { generateAssessment, availableQuestionCount, minimumQuestionCount } from "../services/questionGenerator";
import { scoreAssessment, validAnswerCount } from "../services/scoringEngine";
import { clearDraft, loadDraft, saveDraft } from "../services/storage";
import { isStaticDemo } from "../../utils/deployment";

const ALL_MODULES = MODULES.map(module => module.id);
const CAREER_AWARE_COUNT = 60;
const ITEM_TYPE_LABELS = {
  activity: "活动偏好",
  "self-description": "自我描述",
  scenario: "情境判断",
  "task-confidence": "任务信心",
} as const;

function fitTotal(modules: ModuleId[], current: number, strategy: AssessmentConfig["strategy"]): number {
  if (!modules.length) return current;
  const minimum = Math.max(20, minimumQuestionCount(modules));
  const maximum = Math.min(180, availableQuestionCount(modules));
  const preferred = strategy === "career-aware" ? CAREER_AWARE_COUNT : maximum;
  return Math.min(maximum, Math.max(minimum, preferred));
}

function AnalysisText({ text }: { text: string }) {
  return <div className="space-y-3 text-sm leading-7 text-slate-300">{text.split("\n").map((line, index) => {
    const value = line.trim();
    if (!value) return null;
    if (value.startsWith("## ")) return <h3 key={index} className="pt-3 text-base font-semibold text-white">{value.slice(3)}</h3>;
    if (value.startsWith("# ")) return <h3 key={index} className="text-base font-semibold text-white">{value.slice(2)}</h3>;
    if (/^[-*]\s/.test(value)) return <p key={index} className="flex gap-2"><span className="text-[#6FFF00]">·</span><span>{value.replace(/^[-*]\s/, "")}</span></p>;
    return <p key={index}>{value.replace(/\*\*/g, "")}</p>;
  })}</div>;
}

export function AssessmentPage() {
  const navigate = useNavigate();
  const { assessmentReport, setAssessmentReport, userProfile } = useAppContext();
  const reduceMotion = useReducedMotion();
  const [config, setConfig] = useState<AssessmentConfig>({ totalQuestions: CAREER_AWARE_COUNT, selectedModules: ALL_MODULES, strategy: "career-aware" });
  const [assessment, setAssessment] = useState<GeneratedAssessment | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [index, setIndex] = useState(0);
  const [report, setReport] = useState<AssessmentReport | null>(assessmentReport);
  const [error, setError] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [resumed, setResumed] = useState(false);
  const [analysis, setAnalysis] = useState("");
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisSources, setAnalysisSources] = useState<AgentSource[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const insights = useMemo(() => report ? generateAssessmentInsights(report, userProfile) : null, [report, userProfile]);
  const targetCareer = careerProfiles.find(career => career.id === config.targetCareerId);
  const focusDimensionKeys = useMemo(() => targetCareer
    ? [...new Set([...targetCareer.interests, ...targetCareer.personalityPreferences, ...targetCareer.abilities, ...targetCareer.values]
      .filter(requirement => config.selectedModules.includes(requirement.module))
      .map(requirement => `${requirement.module}:${requirement.dimension}`))]
    : [], [targetCareer, config.selectedModules]);
  const bankTypeCounts = BANK_METADATA.itemTypes.map(type => ({
    type,
    count: QUESTION_BANKS.filter(question => config.selectedModules.includes(question.module) && question.itemType === type).length,
  }));

  const runAnalysis = async () => {
    if (isStaticDemo) { setError("当前为静态演示版，AI 综合分析需要服务端支持，暂未启用。"); return; }
    if (!report || analysisLoading) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setAnalysisLoading(true);
    setAnalysis("");
    setAnalysisSources([]);
    setError("");
    let text = "";
    try {
      for await (const delta of streamAssessmentAnalysis({ ...userProfile, assessment: toAssessmentAgentContext(report) }, controller.signal, setAnalysisSources)) {
        text += delta;
        setAnalysis(text);
      }
      if (!text.trim() && !controller.signal.aborted) setError("AI 没有返回有效内容，请重试。");
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : "AI 综合分析暂不可用，请稍后重试。");
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setAnalysisLoading(false);
      }
    }
  };

  useEffect(() => {
    const draft = loadDraft();
    if (draft) {
      setAssessment(draft.assessment);
      setAnswers(draft.answers);
      setIndex(draft.currentIndex);
      setConfig(draft.assessment.config);
      setReport(null);
      setResumed(true);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && assessment && !report) saveDraft(assessment, answers, index);
  }, [assessment, answers, index, report, hydrated]);

  const minimum = minimumQuestionCount(config.selectedModules);
  const available = availableQuestionCount(config.selectedModules);
  const current = assessment?.questions[index];
  const answeredCount = assessment ? validAnswerCount(assessment, answers) : 0;
  const progress = assessment ? Math.round(answeredCount / assessment.questions.length * 100) : 0;

  const toggleModule = (id: ModuleId, checked: boolean) => {
    setError("");
    const selectedModules = checked ? [...config.selectedModules, id] : config.selectedModules.filter(module => module !== id);
    if (selectedModules.length && availableQuestionCount(selectedModules) < 20) {
      setError("当前模块组合不足 20 道可用题目，请再搭配其他模块。");
      return;
    }
    setConfig({ ...config, selectedModules, totalQuestions: fitTotal(selectedModules, config.totalQuestions, config.strategy) });
  };

  const start = () => {
    setError("");
    setReport(null);
    if (config.strategy === "career-aware" && (!targetCareer || !focusDimensionKeys.length)) {
      setError("请先选择一个目标职业，并确保已选择覆盖该职业重点维度的测评模块。");
      return;
    }
    try {
      const next = generateAssessment({
        ...config,
        totalQuestions: fitTotal(config.selectedModules, config.totalQuestions, config.strategy),
        focusDimensionKeys: config.strategy === "career-aware" ? focusDimensionKeys : undefined,
      });
      setConfig(next.config);
      setAssessment(next);
      setAnswers({});
      setIndex(0);
      setResumed(false);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "组卷失败，请检查配置。");
    }
  };

  const finish = () => {
    if (!assessment) return;
    try {
      const next = scoreAssessment(assessment, answers);
      setReport(next);
      setAssessmentReport(next);
      clearDraft();
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "生成报告失败，请检查答案。");
    }
  };

  const restart = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setAnalysis("");
    setAnalysisSources([]);
    setAnalysisLoading(false);
    setAssessment(null);
    setAnswers({});
    setIndex(0);
    setReport(null);
    setAssessmentReport(null);
    clearDraft();
    setError("");
    setResumed(false);
  };

  const moveToQuestion = (nextIndex: number) => {
    setIndex(nextIndex);
    setError("");
    window.scrollTo({ top: 0, left: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const groupedResults = useMemo(() => {
    if (!report) return [];
    return MODULES.filter(module => report.dimensions.some(dimension => dimension.module === module.id)).map(module => ({
      module,
      dimensions: report.dimensions.filter(dimension => dimension.module === module.id),
    }));
  }, [report]);

  if (report) return <div className="mx-auto max-w-5xl">
    <header>
      <p className="eyebrow flex items-center gap-2"><BrainCircuit size={14} />PATHMAP · CAREER PROFILE</p>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">你的职业探索画像</h1>
      <p className="assessment-muted mt-3">已完成 {report.totalAnswered}/{report.totalQuestions} 道原创探索题 · {assessment?.config.strategy === "career-aware" ? "职业导向组卷" : "完整原创题库"} · {new Date(report.completedAt).toLocaleDateString("zh-CN")}</p>
    </header>
    <section className="surface mt-6 grid lg:grid-cols-[1.25fr_.75fr]">
      <div className="p-6 sm:p-8">
        <p className="eyebrow">如何阅读这份结果</p>
        <h2 className="mt-3 text-xl font-semibold">它是线索，不是标签</h2>
        <p className="mt-4 text-sm leading-7 text-slate-300">{report.profileSummary}</p>
        <div className="mt-5 flex gap-3 rounded-2xl border border-amber-300/25 bg-amber-400/5 p-4 text-xs leading-6 text-amber-100/80"><ShieldCheck size={17} className="mt-0.5 shrink-0" /><p>{report.disclaimer}</p></div>
      </div>
      <div className="flex flex-col justify-between gap-6 border-t border-white/10 p-6 lg:border-l lg:border-t-0">
        <div><p className="eyebrow">下一步</p><h2 className="mt-3 text-lg font-semibold">把倾向变成可验证证据</h2><p className="mt-2 text-xs leading-6 text-slate-400">{isStaticDemo ? '报告已保存在本机；静态演示版未开放 AI 导师，但本地职业探索建议仍可使用。' : '报告已保存在本机，并会以脱敏结构带入「问导师」。不会上传原始答案。'}</p></div>
        <div className="flex flex-col gap-2"><Link to="/mentor" className="button-primary"><Sparkles size={16} />{isStaticDemo ? '查看导师功能说明' : '带画像问导师'}</Link><Link to="/survey" className="button-secondary"><ArrowLeft size={16} />返回知己</Link></div>
      </div>
    </section>
    {insights && <>
      <section className="mt-8">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">CAREER EXPLORATION</p><h2 className="mt-2 text-2xl font-semibold">适合探索，不等于已经适合</h2></div><Link to="/explore" className="inline-flex items-center gap-1 text-xs text-[#6FFF00] hover:underline">查看职业真实任务<ArrowRight size={13} /></Link></div>
        <p className="mt-3 max-w-3xl text-xs leading-6 text-slate-400">以下顺序由本地规则结合测评线索、个人偏好、底线和现实约束生成。分数仅用于模块内比较；排除项保留供复核，不会因测评分数被重新筛掉。</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">{insights.careers.map((item, itemIndex) => <article key={item.careerId} className={clsx("surface flex flex-col p-5", item.status === "excluded" && "border-rose-300/25")}>
          <div className="flex items-center justify-between gap-3"><span className="font-mono text-xs text-slate-500">0{itemIndex + 1}</span><span className={clsx("rounded-full px-2.5 py-1 text-[10px]", item.status === "excluded" ? "bg-rose-400/10 text-rose-200" : item.status === "conditional" ? "bg-amber-400/10 text-amber-100" : "bg-[#6FFF00]/10 text-[#6FFF00]")}>{item.status === "excluded" ? "当前排除" : item.status === "conditional" ? "有条件探索" : "可探索"}</span></div>
          <h3 className="mt-4 text-lg font-semibold">{item.title}</h3><p className="mt-1 text-xs text-slate-500">{item.fitLevel === "excluded" ? "约束优先于倾向" : item.fitLevel === "unknown" ? "证据不足，先体验" : `方向线索强度：${item.fitLevel === "high" ? "较高" : item.fitLevel === "medium" ? "中等" : "较弱"}`}</p>
          <div className="mt-4 space-y-2">{item.reasons.map(reason => <p key={reason} className="text-xs leading-6 text-slate-400">· {reason}</p>)}</div>
          {item.warnings.length > 0 && <div className="mt-4 rounded-xl border border-amber-300/20 bg-amber-400/5 p-3 text-[11px] leading-5 text-amber-100/80">{item.warnings[0]}</div>}
          <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs font-medium text-slate-200">先验证这项任务</p><p className="mt-2 text-xs leading-6 text-slate-400">{item.microExperiment}</p></div>
          <details className="mt-4 rounded-xl border border-white/10 bg-white/[.02] p-3"><summary className="cursor-pointer text-xs text-slate-300">展开能力核验清单</summary><ul className="mt-3 space-y-2">{item.capabilityChecks.map(check => <li key={check} className="text-[11px] leading-5 text-slate-400">· {check}</li>)}</ul></details>
          {item.status !== "excluded" && <Link to="/explore" className="mt-auto pt-5 text-xs text-[#6FFF00] hover:underline">进入职业探索 →</Link>}
        </article>)}</div>
      </section>
      <section className="surface mt-8">
        <div className="p-6 sm:p-8">
          <p className="eyebrow">PERSONAL DEVELOPMENT</p><h2 className="mt-2 text-2xl font-semibold">个人职业发展建议</h2><p className="mt-2 text-xs leading-6 text-slate-400">以行动和产出校准自我认知，而不是继续堆叠人格标签。</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">{insights.developmentSteps.map((step, stepIndex) => <div key={step.title} className="rounded-2xl border border-white/10 bg-white/[.025] p-5"><span className="font-mono text-xs text-[#6FFF00]">STEP 0{stepIndex + 1}</span><h3 className="mt-3 font-medium">{step.title}</h3><p className="mt-2 text-xs leading-6 text-slate-400">{step.detail}</p><p className="mt-3 border-t border-white/10 pt-3 text-xs leading-6 text-slate-300">交付物：{step.deliverable}</p></div>)}</div>
          <p className="mt-5 text-[11px] leading-6 text-slate-500">{insights.decisionBoundary}</p>
        </div>
        <div className="border-t border-white/10 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow flex items-center gap-2"><Sparkles size={13} />AI SYNTHESIS</p><h2 className="mt-2 text-2xl font-semibold">AI 综合分析</h2><p className="mt-2 max-w-2xl text-xs leading-6 text-slate-400">{isStaticDemo ? '当前静态演示版未启用模型分析，请以上方本地规则生成的职业探索顺序和发展建议为准。' : '让 AI 解释模块之间的联系并细化发展建议；职业探索顺序仍由上面的规则结果决定。'}</p></div>{analysisLoading ? <button type="button" onClick={() => abortRef.current?.abort()} className="button-secondary"><Square size={14} />停止生成</button> : <button type="button" disabled={isStaticDemo || !report} onClick={() => void runAnalysis()} className="button-primary disabled:cursor-not-allowed disabled:opacity-40"><Sparkles size={16} />{isStaticDemo ? '静态演示不可用' : analysis ? "重新生成分析" : "生成 AI 综合分析"}</button>}</div>
          <FormError message={error || undefined} />
          {analysisLoading && !analysis && <div role="status" className="mt-6 flex items-center gap-2 text-sm text-slate-400"><LoaderCircle size={17} className="animate-spin" />正在结合画像与规则结果生成解读…</div>}
          {analysis && <div className="mt-6"><AnalysisText text={analysis} />{analysisLoading && <span className="inline-block h-4 w-1.5 animate-pulse bg-[#6FFF00]" />}</div>}
          {analysisSources.length > 0 && <div className="mt-5 border-t border-white/10 pt-4"><p className="text-xs text-slate-500">本轮参考</p>{analysisSources.map(source => <p key={source.id} className="mt-1 text-[11px] text-slate-500">{source.id} · {source.title} · {source.sourceName} · {source.asOf}</p>)}</div>}
          <p className="mt-5 text-[11px] leading-6 text-slate-500">{isStaticDemo ? '静态演示版仅提供本地规则建议，不包含模型生成内容；完整 AI 综合分析需在服务端部署后启用。' : 'AI 可能出错，不提供心理诊断、院校推荐或就业承诺；服务未配置时会显示错误，本地规则建议仍可正常使用。'}</p>
        </div>
      </section>
    </>}
    <section className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">MODULE RESULTS</p><h2 className="mt-2 text-2xl font-semibold">分模块探索结果</h2></div><p className="max-w-xl text-xs leading-6 text-slate-400">只比较同一模块内的相对倾向，不把六个模块当成六种人格，也不跨模块排名。</p></div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">{groupedResults.map(({ module, dimensions }) => <article key={module.id} className="surface p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold">{module.name}</h3><p className="mt-1 text-xs leading-5 text-slate-400">{module.description}</p></div><span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-[10px] text-slate-400">{dimensions.reduce((sum, item) => sum + item.answered, 0)} 题</span></div>
        <div className="mt-5 space-y-4">{dimensions.map(dimension => <div key={dimension.dimension}>
          <div className="flex items-center justify-between gap-3 text-xs"><span className="text-slate-200">{dimension.label}</span><span className="font-mono text-[#6FFF00]">{dimension.score}<span className="text-slate-500"> / 100</span></span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label={dimension.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={dimension.score}><div className="h-full rounded-full bg-gradient-to-r from-[#6FFF00] to-[#36d9c4]" style={{ width: `${dimension.score}%` }} /></div>
          <p className="mt-1.5 text-[10px] text-slate-500">{dimension.answered} 题 · 模块内相对分数</p>
        </div>)}</div>
      </article>)}</div>
    </section>
    <section className="surface mt-8 p-6 sm:p-8">
      <p className="eyebrow">LOW-COST EXPERIMENTS</p><h2 className="mt-2 text-2xl font-semibold">接下来可以验证什么</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">{report.careerExploration.map((item, itemIndex) => <div key={item} className="flex gap-3 rounded-2xl border border-white/10 bg-white/[.025] p-4"><span className="font-mono text-xs text-[#6FFF00]">0{itemIndex + 1}</span><p className="text-xs leading-6 text-slate-300">{item}</p></div>)}</div>
      {assessment && <details className="surface mt-6 p-5 sm:p-6"><summary className="cursor-pointer text-sm text-slate-200">查看本次实际配题与题型比例</summary><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{BANK_METADATA.itemTypes.map(type => {
        const count = assessment.allocation.filter(item => item.itemType === type).reduce((sum, item) => sum + item.count, 0);
        return <div key={type} className="rounded-xl border border-white/10 bg-white/[.025] p-3"><span className="block text-[10px] text-slate-500">{ITEM_TYPE_LABELS[type]}</span><span className="mt-1 block font-mono text-lg text-[#6FFF00]">{count}<small className="ml-1 text-[10px] text-slate-500">题</small></span></div>;
      })}</div><div className="mt-5 max-h-72 overflow-auto rounded-xl border border-white/10"><table className="w-full text-left text-[11px]"><thead className="sticky top-0 bg-[#08132b] text-slate-500"><tr><th className="px-3 py-2 font-medium">模块</th><th className="px-3 py-2 font-medium">维度</th><th className="px-3 py-2 font-medium">题型</th><th className="px-3 py-2 text-right font-medium">题数</th></tr></thead><tbody>{assessment.allocation.map(item => <tr key={`${item.module}:${item.dimension}:${item.itemType}`} className="border-t border-white/5 text-slate-400"><td className="px-3 py-2">{MODULES.find(module => module.id === item.module)?.name}</td><td className="px-3 py-2">{getDimensionLabel(item.module, item.dimension)}</td><td className="px-3 py-2">{ITEM_TYPE_LABELS[item.itemType]}</td><td className="px-3 py-2 text-right font-mono text-slate-200">{item.count}</td></tr>)}</tbody></table></div></details>}
      <button type="button" onClick={restart} className="button-secondary mt-6"><RotateCcw size={15} />重新组卷</button>
    </section>
  </div>;

  if (!assessment) return <div className="mx-auto max-w-5xl">
    <header>
      <p className="eyebrow flex items-center gap-2"><ClipboardList size={14} />PATHMAP · ASSESSMENT CENTER / 知己</p>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">职业测评与人格画像</h1>
      <p className="assessment-muted mt-3 max-w-2xl">从 {BANK_METADATA.itemCount} 道原创探索题中完整作答，或按目标职业的重点维度组卷。它用于连接自我画像与求职探索，不是官方人格类型或能力鉴定。</p>
    </header>
    <div className="mt-6 grid gap-5 lg:grid-cols-[1.3fr_.7fr]">
      <section className="surface p-5 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="eyebrow">01 · 组卷模式</p><h2 className="mt-2 text-xl font-semibold">完整探索，或围绕职业目标组卷</h2></div><span className="font-mono text-2xl text-[#6FFF00]">{config.totalQuestions}<small className="ml-1 text-xs text-slate-500">题</small></span></div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">{([
          ["balanced", "完整原创题库", "使用所选模块的全部原创题，完整覆盖活动、自述、情境与任务信心题型。"],
          ["career-aware", "职业导向组卷", "固定 60 题；先覆盖所有维度，再将约 65% 新增题量分配给目标职业重点维度。"],
        ] as const).map(([value, label, detail]) => <label key={value} className={clsx("cursor-pointer rounded-2xl border p-4", config.strategy === value ? "border-[#6FFF00]/40 bg-[#6FFF00]/[.06]" : "border-white/10 bg-white/[.025]")}><input type="radio" name="strategy" className="peer sr-only" checked={config.strategy === value} onChange={() => setConfig(previous => ({ ...previous, strategy: value, totalQuestions: fitTotal(previous.selectedModules, previous.totalQuestions, value) }))} /><span className="flex items-center justify-between text-sm"><span>{label}</span><span className={clsx("grid size-4 place-items-center rounded-full border", config.strategy === value ? "border-[#6FFF00]" : "border-white/25")}>{config.strategy === value && <span className="size-2 rounded-full bg-[#6FFF00]" />}</span></span><span className="mt-2 block text-[11px] leading-5 text-slate-400">{detail}</span></label>)}</div>
        <p className="mt-3 text-xs leading-6 text-slate-500">当前模块维度覆盖至少需要 {Math.max(20, minimum)} 题，所选题库共 {available} 题；题量会随模式与模块自动调整。</p>

        {config.strategy === "career-aware" && <div className="mt-7 rounded-2xl border border-[#6FFF00]/15 bg-[#6FFF00]/[.035] p-4 sm:p-5">
          <label htmlFor="target-career" className="text-sm font-medium text-slate-100">目标职业</label>
          <select id="target-career" value={config.targetCareerId ?? ""} onChange={event => { setError(""); setConfig(previous => ({ ...previous, targetCareerId: event.target.value || undefined })); }} className="mt-3 w-full rounded-xl border border-white/15 bg-[#08132b] px-4 py-3 text-sm text-slate-200 outline-none focus:border-[#6FFF00]/60">
            <option value="">请选择想求职或探索的方向</option>
            {careerProfiles.map(career => <option key={career.id} value={career.id}>{career.industryId === "media" ? "文娱与新媒体" : "计算机与互联网"} · {career.name}</option>)}
          </select>
          {targetCareer ? <div className="mt-4"><p className="text-xs leading-6 text-slate-400">重点维度来自“{targetCareer.name}”的职业画像要求，不是根据 MBTI 类型直接决定职业。</p><div className="mt-3 flex flex-wrap gap-2">{focusDimensionKeys.map(key => {
            const [moduleId, dimension] = key.split(":");
            const module = MODULES.find(item => item.id === moduleId);
            return module ? <span key={key} className="rounded-full border border-white/10 bg-white/[.04] px-2.5 py-1 text-[10px] text-slate-300">{module.name} · {getDimensionLabel(module.id, dimension)}</span> : null;
          })}</div></div> : <p className="mt-3 text-xs leading-6 text-slate-500">选择职业后，这里会列出对应的兴趣、性格行为、能力与价值观重点维度。</p>}
        </div>}

        <div className="mt-8"><p className="eyebrow">02 · 模块</p><h2 className="mt-2 text-xl font-semibold">选择想探索的方面</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">{MODULES.map(module => {
          const checked = config.selectedModules.includes(module.id);
          return <label key={module.id} className={clsx("flex cursor-pointer gap-3 rounded-2xl border p-4 transition", checked ? "border-[#6FFF00]/40 bg-[#6FFF00]/[.06]" : "border-white/10 bg-white/[.025] hover:border-white/25")}><input type="checkbox" className="peer sr-only" checked={checked} onChange={event => toggleModule(module.id, event.target.checked)} /><span className={clsx("mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-[#6FFF00]", checked ? "border-[#6FFF00] bg-[#6FFF00] text-[#03102a]" : "border-white/25")}>{checked && <Check size={13} />}</span><span><span className="block text-sm font-medium text-slate-100">{module.name}</span><span className="mt-1 block text-[11px] leading-5 text-slate-400">{module.description}</span><span className="mt-2 block font-mono text-[9px] text-slate-500">{module.dimensions.length} 个维度 · 题库 {availableQuestionCount([module.id])} 题</span></span></label>;
        })}</div></div>

        <div className="mt-7 rounded-2xl border border-white/10 bg-white/[.025] p-4"><p className="text-xs font-medium text-slate-300">所选题库的题型构成</p><div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">{bankTypeCounts.map(item => <div key={item.type} className="rounded-xl bg-white/[.035] px-3 py-2"><span className="block text-[10px] text-slate-500">{ITEM_TYPE_LABELS[item.type]}</span><span className="mt-1 block font-mono text-sm text-slate-200">{item.count} 题</span></div>)}</div><p className="mt-3 text-[11px] leading-5 text-slate-500">{BANK_METADATA.rights} 职业导向模式会在生成后展示实际分配。</p></div>
        <FormError message={error || undefined} />
        <button type="button" onClick={start} className="button-primary mt-7 w-full sm:w-auto"><Sparkles size={17} />生成我的测评问卷<ArrowRight size={16} /></button>
      </section>
      <aside className="space-y-4">
        <section className="surface p-5"><ShieldCheck size={20} className="text-[#6FFF00]" /><h2 className="mt-4 font-semibold">结果使用边界</h2><ul className="mt-3 space-y-3 text-xs leading-6 text-slate-400"><li>不生成官方 MBTI 四字母类型或 DISC 定论。</li><li>能力部分只是任务熟悉度与信心自评。</li><li>不用于诊断、招聘筛选或高影响决策。</li><li>原始答案只保存在当前浏览器。</li></ul></section>
        <section className="surface p-5"><Save size={20} className="text-[#6FFF00]" /><h2 className="mt-4 font-semibold">可以随时离开</h2><p className="mt-2 text-xs leading-6 text-slate-400">答题进度会自动保存在本机，刷新或返回「知己」后都能继续。</p><Link to="/survey" className="mt-4 inline-flex items-center gap-1 text-xs text-[#6FFF00] hover:underline"><ArrowLeft size={13} />返回知己问卷</Link></section>
      </aside>
    </div>
  </div>;

  if (!current) return <div className="surface mx-auto max-w-2xl p-8"><p className="text-sm text-slate-300">测评进度读取失败，请重新组卷。</p><button type="button" onClick={restart} className="button-primary mt-5">重新组卷</button></div>;

  return <div className="mx-auto max-w-3xl">
    <section className="surface p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><Link to="/survey" className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"><ArrowLeft size={14} />保存并返回知己</Link><span className="font-mono text-xs text-slate-400">{String(index + 1).padStart(2, "0")} / {assessment.questions.length}</span></div>
      {resumed && <div role="status" className="mt-5 rounded-xl border border-[#6FFF00]/20 bg-[#6FFF00]/5 px-4 py-3 text-xs text-slate-300">已恢复上次答题进度，当前停在第 {index + 1} 题。</div>}
      <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="答题进度" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><div className="h-full rounded-full bg-gradient-to-r from-[#6FFF00] to-[#36d9c4] transition-all" style={{ width: `${progress}%` }} /></div>
      <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500"><span>{MODULES.find(module => module.id === current.module)?.name}</span><span>已回答 {answeredCount} 道 · {progress}%</span></div>
      <AnimatePresence mode="wait" initial={false}><motion.div key={current.id} initial={{ opacity: 0, x: reduceMotion ? 0 : 18 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduceMotion ? 0 : -18 }} transition={{ duration: .18 }} className="mt-10">
        <p className="flex flex-wrap items-center gap-3 font-mono text-[10px] tracking-[.18em] text-slate-500"><span>EXPLORATION QUESTION</span><span className="rounded-full border border-white/10 px-2.5 py-1 tracking-normal text-slate-400">{ITEM_TYPE_LABELS[current.itemType]}</span></p>
        <h1 className="mt-4 text-2xl font-medium leading-relaxed sm:text-3xl">{current.prompt}</h1>
        <p className="mt-3 text-xs leading-6 text-slate-500">按目前较常见的情况选择，不必追求“正确答案”。</p>
        <div className="mt-7 grid gap-3" role="group" aria-label="答案选项">{current.options.map(option => {
          const selected = answers[current.id] === option.id;
          return <button type="button" key={option.id} aria-pressed={selected} onClick={() => { setAnswers(previous => ({ ...previous, [current.id]: option.id })); setError(""); }} className={clsx("flex items-center gap-4 rounded-2xl border p-4 text-left text-sm transition sm:p-5", selected ? "border-[#6FFF00]/60 bg-[#6FFF00]/10 text-white" : "border-white/10 bg-white/[.025] text-slate-300 hover:border-white/25")}><span className={clsx("grid size-6 shrink-0 place-items-center rounded-full border font-mono text-[10px]", selected ? "border-[#6FFF00] bg-[#6FFF00] text-[#03102a]" : "border-white/20 text-slate-500")}>{selected ? <Check size={14} /> : option.id}</span>{option.label}</button>;
        })}</div>
      </motion.div></AnimatePresence>
      <FormError message={error || undefined} />
      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between"><button type="button" className="button-secondary" disabled={index === 0} onClick={() => moveToQuestion(index - 1)}><ArrowLeft size={15} />上一题</button>{index < assessment.questions.length - 1 ? <button type="button" className="button-primary" disabled={!answers[current.id]} onClick={() => moveToQuestion(index + 1)}>下一题<ArrowRight size={15} /></button> : <button type="button" className="button-primary" onClick={finish}>提交并生成画像<Sparkles size={15} /></button>}</div>
      <button type="button" onClick={() => navigate("/survey")} className="mx-auto mt-5 block text-[11px] text-slate-500 hover:text-slate-300">进度已自动保存，可稍后继续</button>
    </section>
  </div>;
}

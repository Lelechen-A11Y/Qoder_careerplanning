import { ArrowLeft, ArrowRight, CheckCircle2, GitCompareArrows, Heart, LoaderCircle, Route, ShieldAlert, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { useAppContext } from '../context/AppContext';
import { requestGapAnalysis, requestGrowthPlan } from '../career/careerClient';
import { careerProfiles } from '../career/data/catalog';
import { CareerMatchingEngine, overallScore } from '../career/services/CareerMatchingEngine';
import type { GapAnalysis, GrowthPlan } from '../career/types';
import { Disclaimer, MatchRadar, MetricBar } from '../career/components/CareerUi';
import CareerAdvicePanel from '../career/components/CareerAdvicePanel';

export default function CareerDetail() {
  const { careerId = '' } = useParams();
  const { userProfile, assessmentReport, careerBackground, workStylePreferences, careerFavorites, setCareerFavorites, careerCompareIds, setCareerCompareIds } = useAppContext();
  const engine = useMemo(() => new CareerMatchingEngine(), []);
  const career = careerProfilesSafe(careerId);
  const input = useMemo(() => ({ assessment: assessmentReport, profile: userProfile, background: careerBackground, workStyle: workStylePreferences, industryId: career?.industryId ?? 'computer', strategy: 'balanced' as const }), [assessmentReport, userProfile, careerBackground, workStylePreferences, career?.industryId]);
  const result = useMemo(() => engine.match(input).find(item => item.careerId === careerId), [engine, input, careerId]);
  const [gap, setGap] = useState<GapAnalysis | null>(null);
  const [plan, setPlan] = useState<GrowthPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisSource, setAnalysisSource] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([requestGapAnalysis(careerId, input), requestGrowthPlan(careerId, input)]).then(([gapData, planData]) => {
      if (!active) return;
      setGap(gapData.analysis); setPlan(planData.plan); setAnalysisSource(gapData.source === 'api' && planData.source === 'api' ? 'API' : '本机规则降级');
    }).catch(() => { if (active) setGap(null); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [careerId, input]);
  if (!career || !result) return <div className="mx-auto max-w-xl py-20 text-center"><h1 className="text-2xl">没有找到这个职业</h1><Link to="/careers" className="mt-5 inline-flex items-center gap-2 text-sm text-[#6FFF00]"><ArrowLeft size={16} />返回职业排行榜</Link></div>;
  const favorite = careerFavorites.includes(careerId);
  const compared = careerCompareIds.includes(careerId);
  const toggleCompare = () => setCareerCompareIds(current => compared ? current.filter(item => item !== careerId) : current.length >= 3 ? current : [...current, careerId]);
  return <div className="space-y-6 pb-14">
    <Link to="/careers" className="inline-flex items-center gap-2 text-xs text-white/40 transition hover:text-white"><ArrowLeft size={15} />返回排行榜</Link>
    <header className="rounded-3xl border border-[#6FFF00]/20 bg-[linear-gradient(135deg,rgba(111,255,0,.07),rgba(255,255,255,.02))] p-6 sm:p-8"><div className="flex flex-col justify-between gap-6 md:flex-row md:items-start"><div><p className="font-mono text-[10px] tracking-[.18em] text-[#6FFF00]">CAREER PROFILE / {career.version}</p><h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{career.name}</h1><p className="mt-4 max-w-2xl text-sm leading-7 text-white/50">{career.description}</p><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full border border-white/10 px-3 py-1 text-[10px] text-white/40">画像置信度：{career.overallConfidence}</span><span className="rounded-full border border-amber-300/20 px-3 py-1 text-[10px] text-amber-100/60">产品初始估计 · 非官方标准</span></div></div><div className="flex gap-2"><button type="button" aria-pressed={favorite} onClick={() => setCareerFavorites(current => favorite ? current.filter(item => item !== careerId) : [...current, careerId])} className={clsx('inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs', favorite ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/50')}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} />{favorite ? '已收藏' : '收藏'}</button><button type="button" aria-pressed={compared} onClick={toggleCompare} className={clsx('inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs', compared ? 'border-[#36d9c4]/30 text-[#36d9c4]' : 'border-white/10 text-white/50')}><GitCompareArrows size={16} />{compared ? '已加入对比' : '加入对比'}</button></div></div></header>
    <Disclaimer />
    <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6">
      <h2 className="text-lg font-medium">匹配分析</h2>
      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">你的匹配结果</h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><MetricBar label="综合适配" value={overallScore(result)} /><MetricBar label="当前准备度" value={result.currentReadiness} /><MetricBar label="发展潜力" value={result.growthPotential} /><MetricBar label="现实可行性" value={result.practicalFeasibility} /></div>
          <p className="mt-5 text-[11px] leading-5 text-white/30">结果由独立规则引擎计算。即使分项偏好接近，也不能替代真实工作体验。</p>
        </div>
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">六维雷达</h3>
          <MatchRadar results={[result]} />
        </div>
      </div>
      <div className="mt-6 border-t border-white/10 pt-6">
        <h3 className="text-sm font-medium">匹配依据可追溯</h3>
        <div className="mt-5 grid gap-3 md:grid-cols-2">{result.dimensions.map(item => <div key={item.key} className="rounded-2xl bg-white/[.03] p-4"><div className="flex justify-between gap-3 text-sm"><span>{item.label}</span><span className="font-mono text-[#6FFF00]">{item.score === null ? '待补充' : item.score.toFixed(1)}</span></div><p className="mt-2 text-[10px] text-white/30">权重 {(item.weight * 100).toFixed(0)}% · 有效权重 {(item.effectiveWeight * 100).toFixed(1)}% · 覆盖 {(item.coverage * 100).toFixed(0)}%</p><ul className="mt-3 space-y-2">{item.evidence.length ? item.evidence.map(evidence => <li key={evidence} className="text-[11px] leading-5 text-white/45">· {evidence}</li>) : <li className="text-[11px] text-amber-100/50">缺少证据，未按 0 分计算。</li>}</ul></div>)}</div>
      </div>
      <div className="mt-6 grid gap-4 border-t border-white/10 pt-6 lg:grid-cols-3">
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">为什么与你相关</h3>
          <div className="mt-4 space-y-3">{result.matchReasons.length ? result.matchReasons.map(reason => <p key={reason} className="text-[11px] leading-5 text-white/50">· {reason}</p>) : <p className="text-[11px] leading-5 text-white/35">暂未识别到个人经历关键词，可补充兴趣、社群或内容经历。</p>}</div>
        </div>
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">入行线索</h3>
          <div className="mt-4 space-y-3">{result.entryAdvantages.length ? result.entryAdvantages.map(item => <p key={item} className="text-[11px] leading-5 text-white/50">· {item}</p>) : <p className="text-[11px] leading-5 text-white/35">先用作品或实践建立可验证证据。</p>}</div>
        </div>
        <div className="rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">风险与代价</h3>
          <div className="mt-4 space-y-3">{result.risks.map(item => <p key={item} className="text-[11px] leading-5 text-white/50">· {item}</p>)}</div>
        </div>
      </div>
    </section>
    <section className="grid gap-5 lg:grid-cols-2"><div className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6"><h2 className="text-lg font-medium">每天都在做什么</h2><ul className="mt-4 space-y-3">{career.dailyTasks.map(task => <li key={task} className="flex gap-3 text-sm leading-6 text-white/55"><CheckCircle2 size={16} className="mt-1 shrink-0 text-[#6FFF00]" />{task}</li>)}</ul><h3 className="mt-7 text-sm font-medium">工作环境</h3><div className="mt-3 flex flex-wrap gap-2">{career.workEnvironment.map(item => <span key={item} className="rounded-full bg-white/5 px-3 py-1.5 text-[11px] text-white/45">{item}</span>)}</div></div><div className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6"><h2 className="text-lg font-medium">进入条件与技能</h2><h3 className="mt-4 text-xs text-white/40">学历与专业提示</h3><ul className="mt-2 space-y-2">{career.educationRequirements.map(item => <li key={item} className="text-xs leading-5 text-white/50">· {item}</li>)}</ul><h3 className="mt-5 text-xs text-white/40">入门证据</h3><ul className="mt-2 space-y-2">{career.entryRequirements.map(item => <li key={item} className="text-xs leading-5 text-white/50">· {item}</li>)}</ul><div className="mt-5 flex flex-wrap gap-2">{career.technicalSkills.map(item => <span key={item.name} className="rounded-full border border-white/10 px-3 py-1.5 text-[10px] text-white/45">{item.name} · {item.requiredLevel}</span>)}</div></div></section>
    <section className="grid gap-5 lg:grid-cols-[.85fr_1.15fr]"><div className="glass-panel rounded-3xl border-white/10 p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-medium">能力差距</h2>{loading && <LoaderCircle size={17} className="animate-spin text-[#6FFF00]" />}</div>{gap ? <><p className="mt-3 text-xs leading-5 text-white/45">{gap.summary}</p><div className="mt-4 space-y-3">{gap.skillGaps.map(item => <div key={item.skill} className="rounded-xl bg-white/[.035] p-3"><div className="flex justify-between gap-3 text-xs"><span>{item.skill}</span><span className={clsx(item.priority === 'high' ? 'text-amber-300' : 'text-white/35')}>{item.priority === 'high' ? '高优先级' : item.priority === 'medium' ? '中优先级' : '低优先级'}</span></div><p className="mt-1 text-[10px] text-white/35">当前 {item.currentLevel} → 参考 {item.requiredLevel}</p><p className="mt-2 text-[11px] leading-5 text-white/45">{item.suggestion}</p></div>)}</div>{!gap.skillGaps.length && <p className="mt-4 text-xs text-white/40">已填写技能均达到参考水平，继续用项目证据验证。</p>}<p className="mt-4 text-[10px] text-white/25">数据来源：{analysisSource}</p></> : !loading && <p className="mt-4 text-xs text-white/40">差距分析暂不可用。</p>}</div><div className="glass-panel rounded-3xl border-white/10 p-5"><div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-lg font-medium"><Route size={18} className="text-[#6FFF00]" />动态成长路线</h2>{plan && <span className="text-[10px] text-white/25">规则估计 {plan.estimatedWeeks[0]}–{plan.estimatedWeeks[1]} 周</span>}</div>{plan ? <div className="mt-5 space-y-4">{plan.stages.map((stage, index) => <div key={stage.title} className="relative rounded-2xl border border-white/10 p-4 pl-12"><span className="absolute left-4 top-4 grid size-6 place-items-center rounded-full bg-[#6FFF00]/10 font-mono text-[10px] text-[#6FFF00]">{index + 1}</span><div className="flex justify-between gap-3"><h3 className="text-sm font-medium">{stage.title}</h3><span className="text-[10px] text-white/30">约 {stage.estimatedWeeks[0]}–{stage.estimatedWeeks[1]} 周</span></div><ul className="mt-2 space-y-1">{stage.goals.map(goal => <li key={goal} className="text-[11px] leading-5 text-white/45">· {goal}</li>)}</ul><p className="mt-2 text-[11px] leading-5 text-white/45"><span className="text-white/25">实践：</span>{stage.practice}</p><p className="mt-1 text-[11px] leading-5 text-[#6FFF00]/70"><span className="text-white/25">验收：</span>{stage.acceptance}</p><p className="mt-1 text-[10px] text-white/25">工具：{stage.tools.join('、')}</p></div>)}</div> : !loading && <p className="mt-4 text-xs text-white/40">成长路线暂不可用。</p>}<p className="mt-4 text-[10px] leading-5 text-white/25">周期是规划估计，不是完成保证。已达标技能不会重复列为差距；下方 AI 可结合反馈进一步解释和规划。</p></div></section>
    <section className="glass-panel rounded-3xl border-white/10 p-5"><h2 className="flex items-center gap-2 text-sm font-medium"><Sparkles size={16} className="text-[#6FFF00]" />可实践项目</h2><div className="mt-4 grid gap-3 md:grid-cols-2">{career.projects.map(project => <div key={project} className="rounded-2xl bg-white/[.035] p-4 text-xs leading-6 text-white/50">{project}</div>)}</div></section>
    <CareerAdvicePanel careerId={careerId} input={input} />
    <section className="glass-panel rounded-3xl border-white/10 p-5"><h2 className="flex items-center gap-2 text-sm font-medium"><ShieldAlert size={16} className="text-amber-300" />数据来源与未知项</h2>{career.dataSources.map(item => <p key={item.name} className="mt-3 text-[11px] leading-5 text-white/40">{item.name} · 类型 {item.type} · 版本 {item.version}。{item.note}</p>)}<ul className="mt-3 space-y-2">{career.unknowns.map(item => <li key={item} className="text-[11px] leading-5 text-amber-100/45">· {item}</li>)}</ul><Link to="/careers/compare" className="mt-5 inline-flex items-center gap-2 text-xs text-[#6FFF00]">前往职业对比<ArrowRight size={14} /></Link></section>
  </div>;
}

function careerProfilesSafe(id: string) {
  return careerProfiles.find(item => item.id === id);
}

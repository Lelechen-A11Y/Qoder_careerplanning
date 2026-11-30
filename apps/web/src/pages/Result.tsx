import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Check, CircleDollarSign, Clock3, Compass, Download, LoaderCircle, Printer, ShieldCheck, TriangleAlert } from 'lucide-react';
import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useAppContext } from '../context/AppContext';
import { careers } from '../data/mockData';
import { getDecisionScenario, getDefaultDecisionScenario, careerDetails } from '../data/productData';
import { dateAfter, rankCareers, type CareerAssessment } from '../utils/decision';
import ParentShareButton from '../components/ParentShareButton';
import { trackEvent } from '../utils/analytics';
import { exportElementToPdf } from '../utils/reportPdf';
import type { ThirtyDayPlan } from '../types';

const weeklyTasks = [
  { week: '第 1 周 · 核实现实', items: ['找 3 份目标岗位招聘信息', '确认学历、技能与时间要求', '完成 20 分钟微体验'] },
  { week: '第 2 周 · 补一项能力', items: ['挑一个最关键的能力缺口', '每周安排两次短时练习', '找一位从业者核实日常任务'] },
  { week: '第 3–4 周 · 形成证据', items: ['交付一个可展示的小作品', '复盘精力、成本和边界', '按退出条件做下一步决定'] },
];
const PathMap = lazy(() => import('../components/PathMap'));

export default function Result() {
  const navigate = useNavigate();
  const { userProfile, selectedCareerIds, experiences, setPlan, storageAvailable } = useAppContext();
  const [saved, setSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const reportRef = useRef<HTMLDivElement>(null);
  const scenario = getDecisionScenario(userProfile.decisionScenario) ?? getDecisionScenario(getDefaultDecisionScenario(userProfile.stage));
  const assessment = useMemo(() => rankCareers(careers, userProfile), [userProfile]);
  const recommended = assessment.filter(item => item.recommendable);
  const excluded = assessment.filter(item => !item.recommendable);
  const selected = recommended.filter(item => selectedCareerIds.includes(item.career.id));
  const primary = selected[0] ?? recommended[0];
  const secondary = recommended.find(item => item.career.id !== primary?.career.id);
  const keyReasons = (['preference', 'feasibility', 'reversibility', 'bottom-line', 'evidence'] as const)
    .flatMap(layer => {
      const reason = primary?.reasons.find(item => item.layer === layer && item.tone !== 'negative');
      return reason ? [reason] : [];
    })
    .slice(0, 3);
  const keyUnknowns = primary?.unknowns.slice(0, 2) ?? [];
  const paths: Array<{ title: string; days: string; icon: typeof ShieldCheck; assessment: CareerAssessment; detail: string }> = [];
  if (secondary) paths.push({ title: '保底出口', days: '第 1 周', icon: ShieldCheck, assessment: secondary, detail: secondary.career.fallback });
  if (primary) {
    paths.push({ title: '补救交叉路径', days: '第 2–3 周', icon: Compass, assessment: primary, detail: primary.career.crossover });
    paths.push({ title: '30 天测试计划', days: '第 4 周', icon: CalendarDays, assessment: primary, detail: primary.career.experiment.join(' ') });
  }
  const careerIds = [secondary?.career.id, primary?.career.id].filter((id): id is string => Boolean(id));
  const startDate = new Date().toISOString().slice(0, 10);
  const endDate = dateAfter(startDate, 30);
  const savePlan = () => {
    if (!primary) return;
    const next: ThirtyDayPlan = {
      createdAt: new Date().toISOString(),
      reviewAt: endDate,
      careerIds,
      milestones: paths.map(path => ({ title: path.title, description: path.detail, days: path.days })),
      tasks: weeklyTasks,
      exitConditions: ['已确认两项以上硬性门槛无法满足', '连续两次微体验精力明显耗竭且无改善假设', '现金成本超过预先设定预算'],
      weeklyHours: userProfile.weeklyHours,
    };
    setPlan(next);
    setSaved(true);
    trackEvent('plan_saved');
    navigate('/safeguard');
  };
  const completedCount = experiences.filter(item => careerIds.includes(item.careerId)).length;
  const exportPdf = async () => {
    if (!reportRef.current || exporting) return;
    setExporting(true);
    setExportError('');
    try {
      await exportElementToPdf(reportRef.current, `PathMap-30天验证计划-${startDate}.pdf`);
      trackEvent('report_exported', { format: 'pdf' });
    } catch {
      setExportError('PDF 生成失败，请使用“打印路径摘要”另存为 PDF。');
    } finally { setExporting(false); }
  };

  return <div ref={reportRef} data-report className="space-y-10 pb-16">
    <header><p className="eyebrow">03 / MAKE A MOVE</p><h1 className="mt-4 text-3xl font-semibold sm:text-4xl">这不是一次押注。<br /><span className="text-slate-400">是可逆的 30 天验证。</span></h1><p className="mt-5 max-w-3xl text-sm leading-7 text-slate-500">{scenario?.goal ?? '先明确决策目标'} · {scenario?.action ?? '用低成本行动补充证据'} · 你的期限是 {userProfile.deadline ?? '待确认'}。下方路径只呈现当前约束下可进入推荐的方向。</p></header>
    <section className="surface grid gap-5 p-6 sm:grid-cols-3 sm:p-7">{[['每周投入', `${userProfile.weeklyHours ?? 3} 小时`, Clock3], ['试错成本', userProfile.budget === 'low' ? '尽量零成本' : userProfile.budget ? '按预算逐步投入' : '先从免费资源开始', CircleDollarSign], ['决策节点', userProfile.deadline ?? '待补充', CalendarDays]].map(([label, value, Icon]) => <div key={label as string} className="flex gap-3"><Icon size={18} className="mt-0.5 text-teal-700" /><div><p className="text-xs text-slate-400">{label as string}</p><p className="mt-1 text-sm font-medium">{value as string}</p></div></div>)}</section>
    {assessment.length > 0 && <Suspense fallback={<div className="surface grid h-72 place-items-center text-sm text-slate-400">正在展开完整决策分析图…</div>}><PathMap profile={userProfile} primary={primary} fallback={secondary} assessments={assessment} evidenceCount={completedCount} /></Suspense>}
    {!primary ? <section className="surface border-rose-200 bg-rose-50 p-6 sm:p-8"><div className="flex gap-3"><TriangleAlert size={20} className="mt-0.5 shrink-0 text-rose-700" /><div><h2 className="text-lg font-semibold text-rose-950">当前约束下暂无可推荐方向</h2><p className="mt-2 text-sm leading-6 text-rose-900">这不是对你的能力做结论。请回到知彼调整底线或预算，或先通过真人核验确认约束是否过严。</p><button type="button" onClick={() => navigate('/explore')} className="button-secondary mt-5">返回职业探索</button></div></div></section> : <div className="relative space-y-7 before:absolute before:bottom-8 before:left-6 before:top-8 before:w-px before:bg-gradient-to-b before:from-[#6FFF00]/60 before:via-white/15 before:to-transparent sm:before:left-8">{paths.map((path, index) => {
      const Icon = path.icon;
      const item = path.assessment;
      const task = item.career.experiment[0];
      return <motion.section key={path.title} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .1 }} className={clsx('surface relative ml-6 p-6 sm:ml-8 sm:p-8', item.status === 'conditional' && 'border-amber-300')}>
        <span className="absolute -left-[41px] top-7 grid size-8 place-items-center rounded-full border-4 border-[#07133d] text-white sm:-left-[49px] sm:size-10 bg-teal-700"><Icon size={17} /></span>
        <div className="flex items-center justify-between"><p className="eyebrow">{path.title}</p><span className="text-xs text-slate-400">{path.days}</span></div>
        <h2 className="mt-3 text-lg font-semibold">{item.career.title}</h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{index === paths.length - 1 ? task : path.detail}</p>
        <div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600">验证约 {careerDetails[item.career.id].evidenceWeeks} 周</span><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600">AI 风险 {item.career.aiRisk}</span><span className={clsx('rounded-full px-3 py-1.5 text-xs', item.status === 'conditional' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800')}>{item.status === 'conditional' ? '有条件候选' : '推荐候选'}</span></div>
        {item.warnings.length > 0 && <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-6 text-amber-900"><p className="font-medium">需要先处理的条件</p>{item.warnings.map(warning => <p key={warning} className="mt-1">· {warning}</p>)}</div>}
        {index === paths.length - 2 && <details className="group mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-xs font-medium text-slate-700 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500 [&::-webkit-details-marker]:hidden">
            <span>推荐依据</span>
            <span className="text-[11px] font-normal text-slate-400"><span className="group-open:hidden">展开查看</span><span className="hidden group-open:inline">收起</span></span>
          </summary>
          <div className="border-t border-slate-200 p-4">
            <div className="grid gap-3 sm:grid-cols-2">{keyReasons.map(reason => <div key={`${reason.layer}-${reason.title}`} className="rounded-xl bg-white/70 p-3"><p className="text-xs font-medium text-slate-700">{reason.title}</p><p className="mt-1 text-xs leading-5 text-slate-500">{reason.detail}</p></div>)}</div>
            {keyUnknowns.length > 0 && <div className="mt-3 rounded-xl border border-slate-200 bg-white/50 p-3"><p className="text-xs font-medium text-slate-600">仍需确认</p>{keyUnknowns.map(unknown => <p key={unknown} className="mt-1 text-xs leading-5 text-slate-500">· {unknown}</p>)}</div>}
          </div>
        </details>}
        {index === paths.length - 2 && <div className="mt-5 rounded-2xl bg-slate-50 p-4"><p className="text-xs font-medium">能力补救动作</p><p className="mt-2 text-sm text-slate-600">{item.career.crossover}</p></div>}
      </motion.section>;
    })}</div>}
    {excluded.length > 0 && <section className="space-y-3"><div><p className="text-xs font-semibold tracking-[.18em] text-rose-700">EXCLUDED PATHS</p><h2 className="mt-2 text-lg font-semibold">这些方向当前未进入推荐</h2></div>{excluded.map(item => <article key={item.career.id} className="rounded-2xl border border-rose-300 bg-rose-50 p-5"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="font-semibold text-rose-950">{item.career.title}</h3><span className="text-xs text-rose-700">{item.exclusionType === 'bottom-line' ? '底线冲突' : '现实约束不满足'}</span></div><p className="mt-2 text-sm leading-6 text-rose-900">{item.career.realScene}</p><p className="mt-3 text-xs leading-5 text-rose-800">{item.conflicts.length ? `触及底线：${item.conflicts.join('、')}。` : item.warnings[0] ?? '当前条件下不建议进入验证。'}该方向不会被排进推荐，但保留在这里供复核。</p></article>)}</section>}
    {primary && <section id="thirty-day-experiment" className="surface scroll-mt-6 p-6 sm:p-8"><div className="flex flex-wrap justify-between gap-3"><div><p className="eyebrow">30-DAY EXPERIMENT</p><h2 className="mt-2 text-xl font-semibold">{startDate} — {endDate}</h2></div><span className="rounded-full bg-teal-50 px-4 py-2 text-xs text-teal-800">可随时调整</span></div><div className="mt-6 grid gap-3 sm:grid-cols-3">{weeklyTasks.map(week => <div key={week.week} className="rounded-2xl bg-slate-50 p-4"><h3 className="text-sm font-medium">{week.week}</h3><ul className="mt-3 space-y-2">{week.items.map(item => <li key={item} className="flex gap-2 text-xs leading-5 text-slate-500"><Check size={13} className="mt-1 shrink-0 text-teal-700" />{item}</li>)}</ul></div>)}</div><div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4"><p className="text-sm font-medium text-amber-950">明确退出条件</p><ul className="mt-2 list-inside list-disc space-y-1 text-xs leading-5 text-amber-900"><li>连续两次任务体验精力明显耗竭，且没有可执行的调整假设</li><li>出现无法满足的硬性资格门槛，或投入成本超出预算</li><li>退出不代表失败，排除不适合本身就是决策证据</li></ul></div><p className="mt-5 flex items-center gap-2 text-xs text-slate-500"><Check size={14} className="text-teal-700" />{completedCount} 项体验证据已留存</p></section>}
    {!storageAvailable && <p role="status" className="text-xs text-amber-700">浏览器存储不可用，刷新页面后资料可能无法保留。</p>}
    {exportError && <p role="alert" className="text-xs text-rose-700">{exportError}</p>}
    <footer className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6"><div className="flex flex-wrap gap-3"><button type="button" onClick={() => window.print()} className="button-secondary"><Printer size={16} />打印路径摘要</button><button type="button" disabled={exporting || !primary} onClick={() => void exportPdf()} className="button-secondary disabled:cursor-not-allowed disabled:opacity-40">{exporting ? <LoaderCircle size={16} className="animate-spin" /> : <Download size={16} />}{exporting ? '正在生成 PDF' : '导出 PDF'}</button><ParentShareButton /></div><button type="button" disabled={!primary} onClick={savePlan} className="button-primary disabled:cursor-not-allowed disabled:opacity-40">{saved ? '打开护航工作台' : '保存计划并继续'}<ArrowRight size={17} /></button></footer>
  </div>;
}

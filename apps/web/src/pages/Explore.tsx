import { motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, FlaskConical, GitCompareArrows, Search, ShieldAlert, LayoutGrid, ListFilter, X } from 'lucide-react';
import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { CareerCharacter } from '../components/SpaceCharacters';
import ExperiencePanel from '../components/ExperiencePanel';
import CareerComparisonChart from '../components/CareerComparisonChart';
import { useAppContext } from '../context/AppContext';
import { careers } from '../data/mockData';
import { bottomLineLabels, careerDetails } from '../data/productData';
import { rankCareers } from '../utils/decision';
import { trackEvent } from '../utils/analytics';
import type { Career } from '../types';

const ExpertDialog = lazy(() => import('../components/ExpertDialog'));

function Metric({ career, name, value, width, color }: { career: Career; name: string; value: string; width: number; color: string }) {
  return <div className="mt-4"><div className="mb-2 flex justify-between gap-3 text-sm"><span className="text-slate-400">{name}</span><span>{value}</span></div><div role="img" aria-label={`${career.title} ${name}：${value}`} className="h-2 rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${width}%` }} className={clsx('h-full rounded-full', color)} /></div></div>;
}

export default function Explore() {
  const navigate = useNavigate();
  const { userProfile, selectedCareerIds, setSelectedCareerIds, setUserProfile } = useAppContext();
  const [active, setActive] = useState<Career | null>(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'ranked'>('cards');
  const [workspaceTab, setWorkspaceTab] = useState<'compare' | 'experience'>('compare');
  const [showConflicts, setShowConflicts] = useState(true);
  const assessment = useMemo(() => rankCareers(careers, userProfile), [userProfile]);
  const filtered = assessment.filter(item => {
    const text = `${item.career.title} ${item.career.realScene}`.toLocaleLowerCase();
    return (!query || text.includes(query.toLocaleLowerCase())) && (showConflicts || item.recommendable);
  });
  const viable = assessment.filter(item => item.recommendable);
  const selected = assessment.filter(item => selectedCareerIds.includes(item.career.id) && item.recommendable).map(item => item.career);
  const toggle = (id: string) => {
    trackEvent('career_compared', { careerId: id, status: selectedCareerIds.includes(id) ? 'removed' : 'added' });
    setSelectedCareerIds(current => {
      if (current.includes(id)) return current.filter(value => value !== id);
      const target = assessment.find(item => item.career.id === id);
      if (!target?.recommendable || current.length >= 2) return current;
      return [...current, id];
    });
  };
  const toggleBottomLine = (value: string) => {
    const next = userProfile.bottomLines.includes(value) ? userProfile.bottomLines.filter(line => line !== value) : [...userProfile.bottomLines, value];
    setUserProfile(current => ({ ...current, bottomLines: next }));
    setSelectedCareerIds(current => current.filter(id => {
      const career = careers.find(item => item.id === id);
      return career && !next.some(line => career.conflictTags.includes(line));
    }));
  };

  return <div className="space-y-7 pb-12">
    <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">02 / 知彼 · 职业探索</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">先看工作日常，<span className="text-slate-400">再选下一步。</span></h1></div><label className="relative md:w-72"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索职业 / 工作场景" className="field pl-11" /></label></header>
    <div className="flex flex-wrap items-center justify-end gap-3"><button type="button" aria-pressed={!showConflicts} onClick={() => setShowConflicts(value => !value)} className={clsx('inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition', !showConflicts ? 'border-rose-400/40 bg-rose-400/10 text-rose-200' : 'border-white/15 text-slate-300 hover:border-white/30')}><ListFilter size={14} />{showConflicts ? '含冲突方向' : '隐藏冲突'}</button><div role="group" aria-label="职业列表视图" className="inline-flex rounded-full border border-white/10 bg-white/5 p-1"><button type="button" aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'cards' ? 'bg-white/15 text-white' : 'text-slate-400')}><LayoutGrid size={13} />任务卡</button><button type="button" aria-pressed={viewMode === 'ranked'} onClick={() => setViewMode('ranked')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'ranked' ? 'bg-white/15 text-white' : 'text-slate-400')}>匹配排序</button></div></div>
    <section className="surface overflow-hidden"><details open className="group"><summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 sm:px-5"><span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-rose-400/10 text-rose-300"><ShieldAlert size={16} /></span><span><span className="block text-sm font-semibold">我的硬边界</span><span className={clsx('mt-1 block text-xs', userProfile.bottomLines.length ? 'text-slate-400' : 'text-amber-300')}>{userProfile.bottomLines.length ? `已设 ${userProfile.bottomLines.length} 项 · 冲突职业会从建议中移除` : '暂未设置 · 建议勾选底线，以过滤不合适的方向'}</span></span></span><ChevronDown size={16} className="text-slate-400 transition group-open:rotate-180" /></summary><div className="border-t border-white/10 px-4 py-4 sm:px-5"><div className="flex flex-wrap gap-2">{Object.entries(bottomLineLabels).map(([value, label]) => { const checked = userProfile.bottomLines.includes(value); return <button type="button" key={value} aria-pressed={checked} onClick={() => toggleBottomLine(value)} className={clsx('rounded-full border px-3.5 py-2 text-xs transition', checked ? 'border-rose-400/40 bg-rose-400/10 text-rose-200' : 'border-white/15 text-slate-400 hover:border-white/30')}>{checked && <Check size={13} className="mr-1 inline" />}{label}</button>; })}</div><p className="mt-3 text-xs leading-5 text-slate-400">调整后即时更新建议。它不是永久决定，任何时候都可以修改。</p></div></details>
    <div className="border-t border-white/10 p-4 sm:p-5">{viewMode === 'cards' ? <div className="grid gap-5 lg:grid-cols-3">{filtered.map(item => {
      const { career } = item;
      const checked = selectedCareerIds.includes(career.id);
      const blocked = !item.recommendable;
      const statusLabel = blocked ? item.exclusionType === 'bottom-line' ? '底线冲突' : '当前约束下暂不推荐' : item.status === 'conditional' ? '有条件候选' : '推荐候选';
      return <motion.article layout key={career.id} className={clsx('flex flex-col overflow-hidden rounded-3xl border text-slate-900 shadow-sm transition-opacity', checked ? 'border-teal-600 bg-white ring-1 ring-teal-600' : blocked ? 'border-rose-200 bg-slate-50 opacity-60' : 'border-slate-200 bg-white')}><button type="button" onClick={() => setActive(career)} className="flex flex-1 flex-col p-5 text-left"><div className="flex items-start justify-between gap-3"><div className="min-w-0"><h2 className="text-xl font-semibold">{career.title}</h2><span className={clsx('mt-2 inline-flex w-fit rounded-full px-3 py-1 text-[11px]', blocked ? 'bg-rose-50 text-rose-700' : item.status === 'conditional' ? 'bg-amber-50 text-amber-800' : 'bg-teal-50 text-teal-800')}>{statusLabel}</span></div><CareerCharacter careerId={career.id} className="-mt-2 h-14 w-12 shrink-0" /></div><p className="mb-2 mt-4 text-xs font-medium text-teal-700">每天大致在做</p><p className="text-sm leading-7 text-slate-600">{career.realScene}</p><p className="mb-2 mt-4 text-xs font-medium text-slate-500">能力消耗</p><p className="text-sm leading-6 text-slate-600">{careerDetails[career.id].drain}</p><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs">验证约 {careerDetails[career.id].evidenceWeeks} 周</span><span className={clsx('rounded-full px-3 py-1.5 text-xs', career.riskScore > 75 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>AI 风险 · {career.aiRisk}</span></div>{blocked && <p className="mt-4 flex gap-2 text-xs leading-5 text-rose-700"><ShieldAlert size={14} className="mt-0.5 shrink-0" />{item.conflicts.length ? `与底线冲突：${item.conflicts.join('、')}` : item.warnings[0] ?? '当前约束下暂不推荐'}</p>}</button><div className="px-5 pb-5"><button type="button" aria-pressed={checked} disabled={!checked && (blocked || selected.length === 2)} onClick={() => toggle(career.id)} className={clsx('flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40', checked ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 hover:border-teal-600')}>{checked && <Check size={16} />}{blocked ? '不纳入推荐' : checked ? '已加入对比' : '加入 PK'}</button></div></motion.article>;
    })}</div> : <div className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">{viable.map((item, index) => <motion.button layout key={item.career.id} type="button" onClick={() => setActive(item.career)} className="grid w-full gap-4 p-5 text-left transition hover:bg-white/5 sm:grid-cols-[3rem_1fr_10rem_12rem] sm:items-center"><span className="font-mono text-xs text-slate-400">0{index + 1}</span><span><strong className="block text-sm">{item.career.title}</strong><span className="mt-1 block text-xs leading-5 text-slate-400">{item.career.realScene}</span>{item.warnings[0] && <span className="mt-1 block text-[11px] leading-5 text-amber-300">{item.warnings[0]}</span>}</span><span className="text-xs text-slate-400">匹配 {item.score} 项偏好</span><span className="text-xs text-slate-400">验证约 {careerDetails[item.career.id].evidenceWeeks} 周 · AI {item.career.aiRisk}</span></motion.button>)}</div>}</div></section>
    <section className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 p-4 sm:px-5"><div><p className="text-sm font-semibold">决策工作台</p><p className="mt-1 text-xs text-slate-400">先比较，再用一项小任务验证体感</p></div><span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-slate-300">{selected.length} / 2 已选</span></div>
      <div className="grid grid-cols-2 border-b border-white/10 p-2"><button type="button" onClick={() => setWorkspaceTab('compare')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'compare' ? 'bg-white/10 font-medium text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')}><GitCompareArrows size={14} />职业 PK</button><button type="button" onClick={() => setWorkspaceTab('experience')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'experience' ? 'bg-white/10 font-medium text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')}><FlaskConical size={14} />微体验</button></div>
      {workspaceTab === 'compare' ? selected.length === 2 ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}><CareerComparisonChart assessments={selected.map(career => assessment.find(entry => entry.career.id === career.id)!)} profile={userProfile} /><div className="grid gap-6 p-5 sm:grid-cols-2">{selected.map(career => { const detail = careerDetails[career.id]; return <div key={career.id}><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{career.title}</h3><button type="button" onClick={() => toggle(career.id)} aria-label={`移除${career.title}`} className="rounded-full p-1.5 text-slate-400 hover:bg-white/10"><X size={14} /></button></div><Metric career={career} name="AI 影响 · 示意分值" value={`${career.aiRisk} · ${career.riskScore}/100`} width={career.riskScore} color="bg-rose-400" /><p className="mt-4 text-xs leading-5 text-slate-400">需求趋势：{detail.demand}</p><p className="mt-2 text-xs leading-5 text-slate-400">退出成本：{detail.exitCost}</p><p className="mt-2 text-xs leading-5 text-slate-400">{detail.reversible}</p></div>; })}<p className="text-[10px] leading-4 text-slate-400 sm:col-span-2">需求与风险为演示样本，不代表实时市场数据或预测；薪资不设无来源数值。</p></div></motion.div> : <div className="p-6 text-center"><p className="text-sm font-medium">{selected.length === 1 ? '再选一个方向进行并排比较' : '选中最多两个职业进行比较'}</p><p className="mt-2 text-xs leading-5 text-slate-400">验证周期、AI 风险、需求、退出成本和可逆性会放在同一视图。</p></div> : selected.length ? <div className="space-y-4 p-4">{selected.map(career => <ExperiencePanel key={career.id} career={career} />)}</div> : <div className="p-6 text-center"><p className="text-sm font-medium">先选一个可行职业</p><p className="mt-2 text-xs leading-5 text-slate-400">15–20 分钟微体验会在这里展开，产出保存在本机。</p></div>}
    </section>
    <footer className="flex flex-wrap items-center justify-end gap-5 border-b border-white/10 pb-6">{!viable.length && <span className="mr-auto text-sm text-slate-400">当前约束下暂无可推荐方向</span>}<button type="button" disabled={!selected.length && viable.length > 0} onClick={() => navigate('/result')} className="button-primary">{viable.length ? '生成可逆路径' : '查看约束分析'}<ArrowRight size={17} /></button></footer>
    {active && <Suspense fallback={null}><ExpertDialog key={active.id} career={active} onClose={() => setActive(null)} /></Suspense>}
  </div>;
}

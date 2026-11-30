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
  const [boundariesOpen, setBoundariesOpen] = useState(true);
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
    <section className="surface overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <button type="button" onClick={() => setBoundariesOpen(value => !value)} aria-expanded={boundariesOpen} aria-controls="career-boundaries" className="flex min-w-0 items-center gap-3 text-left">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-rose-400/10 text-rose-300"><ShieldAlert size={16} /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">我的硬边界</span>
            <span className={clsx('mt-1 block text-xs', userProfile.bottomLines.length ? 'text-slate-400' : 'text-amber-300')}>{userProfile.bottomLines.length ? `已设 ${userProfile.bottomLines.length} 项 · 冲突职业会从建议中移除` : '暂未设置 · 建议勾选底线，以过滤不合适的方向'}</span>
          </span>
          <ChevronDown size={16} className={clsx('shrink-0 text-slate-400 transition', boundariesOpen && 'rotate-180')} />
        </button>
        <div className="flex flex-wrap items-center gap-3 lg:justify-end">
          <button type="button" aria-pressed={!showConflicts} onClick={() => setShowConflicts(value => !value)} className={clsx('inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition', !showConflicts ? 'border-rose-400/40 bg-rose-400/10 text-rose-200' : 'border-white/15 text-slate-300 hover:border-white/30')}><ListFilter size={14} />{showConflicts ? '含冲突方向' : '隐藏冲突'}</button>
          <div role="group" aria-label="职业列表视图" className="inline-flex rounded-full border border-white/10 bg-white/5 p-1">
            <button type="button" aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'cards' ? 'bg-white/15 text-white' : 'text-slate-400')}><LayoutGrid size={13} />任务卡</button>
            <button type="button" aria-pressed={viewMode === 'ranked'} onClick={() => setViewMode('ranked')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'ranked' ? 'bg-white/15 text-white' : 'text-slate-400')}>匹配排序</button>
          </div>
        </div>
      </div>
      {boundariesOpen && <div id="career-boundaries" className="border-t border-white/10 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap gap-2">{Object.entries(bottomLineLabels).map(([value, label]) => { const checked = userProfile.bottomLines.includes(value); return <button type="button" key={value} aria-pressed={checked} onClick={() => toggleBottomLine(value)} className={clsx('rounded-full border px-3.5 py-2 text-xs transition', checked ? 'border-rose-400/40 bg-rose-400/10 text-rose-200' : 'border-white/15 text-slate-400 hover:border-white/30')}>{checked && <Check size={13} className="mr-1 inline" />}{label}</button>; })}</div>
        <p className="mt-3 text-xs leading-5 text-slate-400">调整后即时更新建议。它不是永久决定，任何时候都可以修改。</p>
      </div>}
    <div className="border-t border-white/10 p-4 sm:p-6">{viewMode === 'cards' ? <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">{filtered.map(item => {
      const { career } = item;
      const checked = selectedCareerIds.includes(career.id);
      const blocked = !item.recommendable;
      const statusLabel = blocked ? item.exclusionType === 'bottom-line' ? '底线冲突' : '当前约束下暂不推荐' : item.status === 'conditional' ? '有条件候选' : '推荐候选';
      return <motion.article layout key={career.id} className={clsx('glass-panel flex flex-col overflow-hidden rounded-3xl border text-slate-900 shadow-sm transition-opacity', checked ? 'border-[#6FFF00]/50 ring-1 ring-[#6FFF00]/30' : blocked ? 'border-rose-200/35 opacity-70' : 'border-white/15')}>
        <button type="button" onClick={() => setActive(career)} className="flex flex-1 flex-col p-6 text-left sm:p-7">
          <div className="flex items-start justify-between gap-5">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-semibold leading-tight sm:text-2xl">{career.title}</h2>
              <span className={clsx('mt-3 inline-flex w-fit items-center rounded-full border px-3 py-1 text-[11px] font-medium leading-none', blocked ? 'border-rose-300/15 bg-rose-400/[.08] text-rose-200' : item.status === 'conditional' ? 'border-amber-300/15 bg-amber-300/[.08] text-amber-100' : 'border-[#6FFF00]/15 bg-[#6FFF00]/[.08] text-[#6FFF00]')}>{statusLabel}</span>
            </div>
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/10 bg-white/[.035]">
              <CareerCharacter careerId={career.id} className="h-12 w-10" />
            </span>
          </div>
          <div className="mt-6">
            <p className="text-xs font-medium text-[#6FFF00]/75">每天大致在做</p>
            <p className="mt-2 text-sm leading-7 text-slate-400">{career.realScene}</p>
          </div>
          <div className="mt-5">
            <p className="text-xs font-medium text-white/35">能力消耗</p>
            <p className="mt-2 text-sm leading-7 text-slate-400">{careerDetails[career.id].drain}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="rounded-full border border-white/10 bg-white/[.035] px-3 py-1 text-[11px] text-white/45">验证约 {careerDetails[career.id].evidenceWeeks} 周</span>
            <span className={clsx('rounded-full border px-3 py-1 text-[11px]', career.riskScore > 75 ? 'border-rose-300/15 bg-rose-400/[.08] text-rose-200' : 'border-amber-300/15 bg-amber-300/[.08] text-amber-100')}>AI 风险 · {career.aiRisk}</span>
          </div>
          {blocked && <p className="mt-5 flex gap-2 rounded-2xl border border-rose-300/15 bg-rose-400/[.06] p-3 text-xs leading-6 text-rose-200/80"><ShieldAlert size={14} className="mt-1 shrink-0" />{item.conflicts.length ? `与底线冲突：${item.conflicts.join('、')}` : item.warnings[0] ?? '当前约束下暂不推荐'}</p>}
        </button>
        <div className="border-t border-white/10 px-6 pb-6 pt-5 sm:px-7 sm:pb-7">
          <button type="button" aria-pressed={checked} disabled={!checked && (blocked || selected.length === 2)} onClick={() => toggle(career.id)} className={clsx('flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40', checked ? 'border-[#6FFF00]/40 bg-[#6FFF00]/15 text-[#6FFF00]' : 'border-white/15 bg-white/[.035] text-white/65 hover:border-[#6FFF00]/40 hover:text-[#6FFF00]')}>{checked && <Check size={16} />}{blocked ? '不纳入推荐' : checked ? '已加入对比' : '加入 PK'}</button>
        </div>
      </motion.article>;
    })}</div> : <div className="glass-panel divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10">{viable.map((item, index) => <motion.button layout key={item.career.id} type="button" onClick={() => setActive(item.career)} className="grid w-full gap-4 p-5 text-left transition hover:bg-white/5 sm:grid-cols-[3rem_1fr_10rem_12rem] sm:items-center"><span className="font-mono text-xs text-slate-400">0{index + 1}</span><span><strong className="block text-sm">{item.career.title}</strong><span className="mt-1 block text-xs leading-5 text-slate-400">{item.career.realScene}</span>{item.warnings[0] && <span className="mt-1 block text-[11px] leading-5 text-amber-300">{item.warnings[0]}</span>}</span><span className="text-xs text-slate-400">匹配 {item.score} 项偏好</span><span className="text-xs text-slate-400">验证约 {careerDetails[item.career.id].evidenceWeeks} 周 · AI {item.career.aiRisk}</span></motion.button>)}</div>}</div></section>
    <section className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 p-4 sm:px-5"><div><p className="text-sm font-semibold">决策工作台</p><p className="mt-1 text-xs text-slate-400">先比较，再用一项小任务验证体感</p></div><span className="rounded-full bg-white/10 px-3 py-1.5 text-xs text-slate-300">{selected.length} / 2 已选</span></div>
      <div className="grid grid-cols-2 border-b border-white/10 p-2"><button type="button" onClick={() => setWorkspaceTab('compare')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'compare' ? 'bg-white/10 font-medium text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')}><GitCompareArrows size={14} />职业 PK</button><button type="button" onClick={() => setWorkspaceTab('experience')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'experience' ? 'bg-white/10 font-medium text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200')}><FlaskConical size={14} />微体验</button></div>
      {workspaceTab === 'compare' ? selected.length === 2 ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}><CareerComparisonChart assessments={selected.map(career => assessment.find(entry => entry.career.id === career.id)!)} profile={userProfile} /><div className="grid gap-6 p-5 sm:grid-cols-2">{selected.map(career => { const detail = careerDetails[career.id]; return <div key={career.id}><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{career.title}</h3><button type="button" onClick={() => toggle(career.id)} aria-label={`移除${career.title}`} className="rounded-full p-1.5 text-slate-400 hover:bg-white/10"><X size={14} /></button></div><Metric career={career} name="AI 影响 · 示意分值" value={`${career.aiRisk} · ${career.riskScore}/100`} width={career.riskScore} color="bg-rose-400" /><p className="mt-4 text-xs leading-5 text-slate-400">需求趋势：{detail.demand}</p><p className="mt-2 text-xs leading-5 text-slate-400">退出成本：{detail.exitCost}</p><p className="mt-2 text-xs leading-5 text-slate-400">{detail.reversible}</p></div>; })}<p className="text-[10px] leading-4 text-slate-400 sm:col-span-2">需求与风险为演示样本，不代表实时市场数据或预测；薪资不设无来源数值。</p></div></motion.div> : <div className="p-6 text-center"><p className="text-sm font-medium">{selected.length === 1 ? '再选一个方向进行并排比较' : '选中最多两个职业进行比较'}</p><p className="mt-2 text-xs leading-5 text-slate-400">验证周期、AI 风险、需求、退出成本和可逆性会放在同一视图。</p></div> : selected.length ? <div className="space-y-4 p-4">{selected.map(career => <ExperiencePanel key={career.id} career={career} />)}</div> : <div className="p-6 text-center"><p className="text-sm font-medium">先选一个可行职业</p><p className="mt-2 text-xs leading-5 text-slate-400">15–20 分钟微体验会在这里展开，产出保存在本机。</p></div>}
    </section>
    <footer className="flex flex-wrap items-center justify-end gap-5 border-b border-white/10 pb-6">{!viable.length && <span className="mr-auto text-sm text-slate-400">当前约束下暂无可推荐方向</span>}<button type="button" disabled={!selected.length && viable.length > 0} onClick={() => navigate('/result')} className="button-primary">{viable.length ? '生成可逆路径' : '查看约束分析'}<ArrowRight size={17} /></button></footer>
    {active && <Suspense fallback={null}><ExpertDialog key={active.id} career={active} onClose={() => setActive(null)} /></Suspense>}
  </div>;
}

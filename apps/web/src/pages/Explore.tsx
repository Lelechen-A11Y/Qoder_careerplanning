import { motion } from 'framer-motion';
import { ArrowRight, Check, ChevronDown, FlaskConical, GitCompareArrows, MessageCircle, Search, ShieldAlert, LayoutGrid, ListFilter, X } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import ExperiencePanel from '../components/ExperiencePanel';
import { useAppContext } from '../context/AppContext';
import { careers } from '../data/mockData';
import { careerDetails, preferenceLabels } from '../data/productData';
import { assessCareer } from '../utils/decision';
import type { Career } from '../types';

const ExpertDialog = lazy(() => import('../components/ExpertDialog'));
const taskLabels: Record<string, string[]> = {
  bioinformatics: ['数据质控', '流程分析', '结果解释'],
  'new-media-operations': ['内容创作', '热点追踪', '转化复盘'],
  'data-analyst': ['数据清洗', '指标核对', '业务沟通'],
};
const careerHighlights: Record<string, string[]> = {
  bioinformatics: ['硬核逻辑', '静心钻研', '跨学科探索'],
  'new-media-operations': ['创意表达', '紧跟变化', '快速试错'],
  'data-analyst': ['逻辑推理', '细节耐心', '业务理解'],
};

function Metric({ career, name, value, width, color }: { career: Career; name: string; value: string; width: number; color: string }) {
  return <div className="mt-5"><div className="mb-3 flex justify-between gap-3 text-sm"><span className="text-slate-400">{name}</span><span>{value}</span></div><div role="img" aria-label={`${career.title} ${name}：${value}`} className="h-2 rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: `${width}%` }} className={clsx('h-full rounded-full', color)} /></div></div>;
}

export default function Explore() {
  const navigate = useNavigate();
  const { userProfile, selectedCareerIds, setSelectedCareerIds, setUserProfile } = useAppContext();
  const [active, setActive] = useState<Career | null>(null);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'ranked'>('cards');
  const [workspaceTab, setWorkspaceTab] = useState<'compare' | 'experience'>('compare');
  const [showConflicts, setShowConflicts] = useState(true);
  const [selectedBottomLines, setSelectedBottomLines] = useState(userProfile.bottomLines);
  const filtered = careers.filter(career => (!query || `${career.title} ${career.realScene}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())) && (showConflicts || !selectedBottomLines.some(line => career.conflictTags.includes(line))));
  const selected = careers.filter(career => selectedCareerIds.includes(career.id) && assessCareer(career, userProfile).eligible);
  const assessment = careers.map(career => assessCareer(career, { ...userProfile, bottomLines: selectedBottomLines }));
  const viable = assessment.filter(item => item.eligible);
  const toggle = (id: string) => setSelectedCareerIds(current => {
    const eligible = current.filter(value => assessment.some(item => item.career.id === value && item.eligible));
    return eligible.includes(id) ? eligible.filter(value => value !== id) : eligible.length < 2 ? [...eligible, id] : eligible;
  });
  const bottomOptions = [
    { value: 'boring', label: '无法忍受枯燥' },
    { value: 'copywriting', label: '受不了写文案' },
    { value: 'long-overtime', label: '无法接受长期加班' },
    { value: 'frequent-travel', label: '无法接受频繁出差' },
  ];

  return <div className="space-y-7 pb-12">
    <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
      <div><p className="eyebrow">02 / 知彼 · 职业探索</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">先看工作日常，<span className="text-slate-400">再选下一步。</span></h1><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">底线决定哪些方向不进入建议；偏好帮助解释排序。所有市场数字均为演示样本。</p></div>
      <label className="relative md:w-72"><Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索职业 / 工作场景" className="field pl-11"/></label>
    </header>

    <div className="flex flex-wrap items-center justify-between gap-4 border-y border-slate-200 py-4">
      <div className="flex items-center gap-3"><span className="text-sm font-medium">{filtered.length} 个方向</span><span className="text-xs text-slate-400">按你的底线与偏好即时更新</span></div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" aria-pressed={!showConflicts} onClick={() => setShowConflicts(value => !value)} className={clsx('inline-flex items-center gap-2 rounded-full border px-3 py-2 text-xs transition', !showConflicts ? 'border-rose-300 bg-rose-50 text-rose-800' : 'border-slate-200 text-slate-600 hover:border-slate-400')}><ListFilter size={14}/>{showConflicts ? '含冲突方向' : '隐藏冲突'}</button>
        <div role="group" aria-label="职业列表视图" className="inline-flex rounded-full border border-slate-200 bg-white p-1"><button type="button" aria-pressed={viewMode === 'cards'} onClick={() => setViewMode('cards')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-500')}><LayoutGrid size={13}/>任务卡</button><button type="button" aria-pressed={viewMode === 'ranked'} onClick={() => setViewMode('ranked')} className={clsx('inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs', viewMode === 'ranked' ? 'bg-slate-900 text-white' : 'text-slate-500')}>匹配排序</button></div>
      </div>
    </div>

    <details className="surface group overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 sm:px-5"><span className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-rose-50 text-rose-700"><ShieldAlert size={16}/></span><span><span className="block text-sm font-semibold">我的硬边界</span><span className="mt-1 block text-xs text-slate-500">{selectedBottomLines.length ? '已设 ' + selectedBottomLines.length + ' 项 · 冲突职业会从建议中移除' : '暂未设置 · 设置后筛选建议方向'}</span></span></span><ChevronDown size={16} className="text-slate-400 transition group-open:rotate-180"/></summary>
      <div className="border-t border-slate-100 px-4 py-4 sm:px-5"><div className="flex flex-wrap gap-2">{bottomOptions.map(option => {
        const checked = selectedBottomLines.includes(option.value);
        return <button type="button" key={option.value} aria-pressed={checked} onClick={() => {
          const next = checked ? selectedBottomLines.filter(line => line !== option.value) : [...selectedBottomLines, option.value];
          setSelectedBottomLines(next);
          setUserProfile(current => ({ ...current, bottomLines: next, bottomLinesAnswered: true }));
          setSelectedCareerIds(current => current.filter(id => {
            const career = careers.find(item => item.id === id);
            return career && !next.some(line => career.conflictTags.includes(line));
          }));
        }} className={clsx('rounded-full border px-3.5 py-2 text-xs transition', checked ? 'border-rose-300 bg-rose-50 text-rose-800' : 'border-slate-200 text-slate-500 hover:border-slate-400')}>{checked && <Check size={13} className="mr-1 inline"/>}{option.label}</button>;
      })}</div><p className="mt-3 text-xs leading-5 text-slate-400">调整后即时更新建议。它不是永久决定，任何时候都可以修改。</p></div>
    </details>

    <details className="group rounded-2xl border border-slate-200 bg-white/70"><summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3"><span className="text-xs font-medium text-slate-600">偏好参考 <span className="ml-2 font-normal text-slate-400">偏好用于解释排序，不会否决职业</span></span><ChevronDown size={15} className="text-slate-400 transition group-open:rotate-180"/></summary><div className="flex flex-wrap gap-2 border-t border-slate-100 px-4 py-3">{Object.entries(preferenceLabels).filter(([key]) => userProfile.preferences.includes(key)).map(([key, label]) => <span key={key} className="rounded-full bg-teal-50 px-3 py-1.5 text-xs text-teal-800">{label}</span>)}{!userProfile.preferences.length && <span className="text-xs text-slate-400">问卷中还没有偏好记录，可以继续探索。</span>}</div></details>

    {viewMode === 'cards' ? <div className="grid gap-5 lg:grid-cols-3">{filtered.map((career, index) => {
      const checked = selected.some(item => item.id === career.id);
      const score = assessment.find(item => item.career.id === career.id)!;
      const blocked = !score.eligible;
      return <motion.article layout key={career.id} className={clsx('flex flex-col overflow-hidden rounded-3xl border bg-white shadow-sm', checked ? 'border-teal-600 ring-1 ring-teal-600' : blocked ? 'border-rose-200' : 'border-slate-200')}>
        <button type="button" onClick={() => setActive(career)} className="flex flex-1 flex-col p-7 text-left">
          <div className="flex justify-between"><span className="font-mono text-xs text-slate-400">TASK PROFILE / 0{index + 1}</span><MessageCircle size={20} className="text-teal-700"/></div>
          <h2 className="mt-6 text-xl font-semibold">{career.title}</h2>
          <div className="mt-4 flex flex-wrap gap-2">{careerHighlights[career.id].map(tag => <span key={tag} className="rounded-full bg-stone-100 px-3 py-1 text-xs text-slate-600">{tag}</span>)}</div>
          <p className="mb-3 mt-6 text-xs font-medium text-teal-700">每天大致在做</p>
          <div className="flex flex-wrap gap-2">{taskLabels[career.id].map(task => <span key={task} className="task-tag">{task}</span>)}</div>
          <p className="mt-4 text-sm leading-7 text-slate-600">{career.realScene}</p>
          <p className="mb-2 mt-5 text-xs font-medium text-slate-500">能力消耗</p><p className="text-sm leading-6 text-slate-600">{careerDetails[career.id].drain}</p>
          <div className="mt-5 flex flex-wrap gap-2"><span className="metric-tag">{career.salary}</span><span className={clsx('inline-flex items-center rounded-lg px-3 py-2 text-xs font-medium', career.riskScore > 75 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800')}>AI 风险 · {career.aiRisk}</span></div>
          {blocked && <p className="mt-4 flex items-center gap-2 text-xs text-rose-700"><ShieldAlert size={14}/>与所选底线冲突 · 点击仍可查看</p>}
          <span className="mt-5 text-xs text-teal-700">展开任务细节与过来人校准 ↗</span>
        </button>
        <div className="px-7 pb-7"><button type="button" aria-pressed={checked} disabled={!checked && (blocked || selected.length === 2)} onClick={() => toggle(career.id)} className={clsx('flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-40', checked ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 hover:border-teal-600')}>{checked && <Check size={16}/>} {blocked ? '底线冲突，不纳入 PK' : checked ? '已加入对比' : '加入 PK'}</button></div>
      </motion.article>;
    })}</div> : <div className="surface divide-y divide-slate-100 overflow-hidden">{viable.filter(item => filtered.some(career => career.id === item.career.id)).sort((a, b) => b.score - a.score || b.career.salaryMid - a.career.salaryMid).map((item, index) => <motion.button layout key={item.career.id} type="button" onClick={() => setActive(item.career)} className="grid w-full gap-4 p-5 text-left transition hover:bg-slate-50 sm:grid-cols-[3rem_1fr_10rem_12rem] sm:items-center"><span className="font-mono text-xs text-slate-400">0{index + 1}</span><span><strong className="block text-sm">{item.career.title}</strong><span className="mt-1 block text-xs leading-5 text-slate-500">{item.career.realScene}</span></span><span className="text-xs text-slate-500">加权评分 {item.score} 分 · 偏好 {item.matches.length} 项</span><span className="text-xs text-slate-500">{item.career.salary} · AI {item.career.aiRisk}</span></motion.button>)}</div>}

    <section className="surface overflow-hidden">
      <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-4 sm:px-5"><div><p className="text-sm font-semibold">决策工作台</p><p className="mt-1 text-xs text-slate-500">先比较，再用一项小任务验证体感</p></div><span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-500">{selected.length} / 2 已选</span></div>
      <div className="grid grid-cols-2 border-b border-slate-100 p-2"><button type="button" onClick={() => setWorkspaceTab('compare')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'compare' ? 'bg-slate-900 font-medium text-white' : 'text-slate-500 hover:bg-slate-50')}><GitCompareArrows size={14}/>职业 PK</button><button type="button" onClick={() => setWorkspaceTab('experience')} className={clsx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs transition', workspaceTab === 'experience' ? 'bg-slate-900 font-medium text-white' : 'text-slate-500 hover:bg-slate-50')}><FlaskConical size={14}/>微体验</button></div>
      {workspaceTab === 'compare' ? selected.length === 2 ? <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-6 p-5 sm:grid-cols-2">{selected.map(career => {
        const detail = careerDetails[career.id];
        return <div key={career.id}><div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{career.title}</h3><button type="button" onClick={() => toggle(career.id)} aria-label={`移除${career.title}`} className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100"><X size={14}/></button></div><Metric career={career} name="薪资范围 · 情景估算" value={career.salary} width={career.salaryMid / 30 * 100} color="bg-teal-600"/><Metric career={career} name="AI 影响 · 示意分值" value={`${career.aiRisk} · ${career.riskScore}/100`} width={career.riskScore} color="bg-rose-400"/><p className="mt-4 text-xs leading-5 text-slate-500">退出成本：{detail.exitCost}</p><p className="mt-2 text-xs leading-5 text-slate-500">{detail.reversible}</p></div>;
      })}<p className="text-[10px] leading-4 text-slate-400 sm:col-span-2">薪资、需求和风险均为演示样本，不代表实时市场数据或预测。</p></motion.div> : <div className="p-6 text-center"><p className="text-sm font-medium">{selected.length === 1 ? '再选一个方向进行并排比较' : '选中最多两个职业进行比较'}</p><p className="mt-2 text-xs leading-5 text-slate-500">薪资、AI 风险和退出成本会放在同一视图。</p></div> : selected.length ? <div className="space-y-4 p-4">{selected.map(career => <ExperiencePanel key={career.id} career={career}/>)}</div> : <div className="p-6 text-center"><p className="text-sm font-medium">先选一个可行职业</p><p className="mt-2 text-xs leading-5 text-slate-500">15–20 分钟微体验会在这里展开，产出保存在本机。</p></div>}
    </section>

    <details className="group rounded-2xl border border-slate-200 bg-white"><summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5"><span className="text-xs font-medium text-slate-600">查看偏好匹配依据</span><ChevronDown size={15} className="text-slate-400 transition group-open:rotate-180"/></summary><div className="grid gap-2 border-t border-slate-100 p-4 sm:grid-cols-3">{viable.slice().sort((a, b) => b.score - a.score).map(item => <div key={item.career.id} className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-medium">{item.career.title}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">加权评分 {item.score} 分 · 偏好 {item.matches.length} 项 · {item.constraints.join(' · ')}</p></div>)}{!viable.length && <p className="text-xs text-slate-500">当前边界下暂无可行样本，可调整底线或先找真人核验。</p>}</div></details>

    <footer className="flex flex-wrap items-center justify-between gap-5 border-t border-slate-200 pt-6"><span className="text-sm text-slate-500">已选 {selected.length} / 2 个 PK 方向</span><button type="button" disabled={!selected.length} onClick={() => navigate('/result')} className="button-primary">生成可逆路径<ArrowRight size={17}/></button></footer>
    {active && <Suspense fallback={null}><ExpertDialog key={active.id} career={active} onClose={() => setActive(null)}/></Suspense>}
  </div>;
}

import { ArrowUpRight, Check, ClipboardList, Compass, LockKeyhole, MessageCircle, Route, ShieldCheck, Sparkles, Waypoints } from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import type { JourneyProgress } from '../utils/journey';

const stages = [
  { path: '/survey', label: '知己', detail: '厘清条件与底线', icon: Sparkles },
  { path: '/explore', label: '知彼', detail: '看清职业日常', icon: Compass },
  { path: '/result', label: '执行', detail: '开始 30 天验证', icon: Waypoints },
  { path: '/safeguard', label: '护航', detail: '复盘与持续校准', icon: ShieldCheck },
];

export default function JourneySidebar({ currentPath, pathname, progress, onNavigate }: {
  currentPath: string;
  pathname: string;
  progress: JourneyProgress;
  onNavigate?: () => void;
}) {
  return <aside className="flex h-full w-72 flex-col border-r border-white/10 bg-[#04102b]/92 px-4 py-5 backdrop-blur-2xl">
    <Link to="/" onClick={onNavigate} className="flex items-center gap-3 px-2" aria-label="返回 PathMap 入口">
      <span className="grid size-10 place-items-center rounded-xl bg-[#6FFF00]/10 text-[#6FFF00]"><Route size={20} /></span>
      <span><span className="block text-base font-semibold tracking-tight">PathMap<span className="text-[#6FFF00]">.</span></span><span className="block text-[9px] tracking-[.18em] text-white/35">CAREER CONTROL</span></span>
    </Link>
    <div className="mt-8 px-2"><p className="font-mono text-[9px] uppercase tracking-[.22em] text-white/30">Journey workspace</p><h2 className="mt-2 text-sm font-medium text-white/75">生涯控制台</h2></div>
    <nav aria-label="决策流程" className="mt-4 space-y-1.5">
      {stages.map((stage, index) => {
        const Icon = stage.icon;
        const active = currentPath === stage.path;
        const complete = progress.stages[index]?.complete ?? false;
        return <Link key={stage.path} to={stage.path} onClick={onNavigate} aria-current={active ? 'step' : undefined} className={clsx('group relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3 py-3 transition', active ? 'border-[#6FFF00]/25 bg-[#6FFF00]/10 text-white' : 'border-transparent text-white/45 hover:border-white/10 hover:bg-white/5 hover:text-white')}>
          {active && <span className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-[#6FFF00]" />}
          <span className={clsx('grid size-9 shrink-0 place-items-center rounded-xl', active ? 'bg-[#6FFF00] text-[#03102a]' : complete ? 'bg-[#6FFF00]/10 text-[#6FFF00]' : 'bg-white/5 text-white/35')}><Icon size={16} /></span>
          <span className="min-w-0 flex-1"><span className="flex items-center gap-2 text-sm font-medium"><span>{stage.label}</span><span className="font-mono text-[9px] text-white/25">0{index + 1}</span></span><span className="mt-0.5 block truncate text-[10px] text-white/35">{stage.detail}</span></span>
          {complete && !active && <Check size={14} className="text-[#6FFF00]" />}
        </Link>;
      })}
    </nav>
    <div className="mt-7 px-2"><p className="font-mono text-[9px] uppercase tracking-[.22em] text-white/30">Tools</p></div>
    <div className="mt-3 space-y-1.5">
      <Link to="/assessment" onClick={onNavigate} aria-current={pathname === '/assessment' ? 'page' : undefined} className={clsx('flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition', pathname === '/assessment' ? 'bg-white/10 text-white' : 'text-white/45 hover:bg-white/5 hover:text-white')}><ClipboardList size={17} /><span className="flex-1">职业测评</span><span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] text-white/35">知己</span></Link>
      <Link to="/careers" onClick={onNavigate} aria-current={pathname.startsWith('/careers') ? 'page' : undefined} className={clsx('flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition', pathname.startsWith('/careers') ? 'bg-[#6FFF00]/10 text-[#6FFF00]' : 'text-white/45 hover:bg-white/5 hover:text-white')}><Sparkles size={17} /><span className="flex-1">AI 职业匹配</span><span className="rounded-full bg-[#6FFF00]/10 px-2 py-0.5 text-[9px] text-[#6FFF00]">NEW</span></Link>
      <Link to="/mentor" onClick={onNavigate} aria-current={pathname === '/mentor' ? 'page' : undefined} className={clsx('flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition', pathname === '/mentor' ? 'bg-white/10 text-white' : 'text-white/45 hover:bg-white/5 hover:text-white')}><MessageCircle size={17} /><span className="flex-1">问导师</span><span className="rounded-full bg-[#6FFF00]/10 px-2 py-0.5 text-[9px] text-[#6FFF00]">AI</span></Link>
      <Link to="/overview" onClick={onNavigate} aria-disabled={!progress.overviewUnlocked} className={clsx('flex items-center gap-3 rounded-2xl px-3 py-3 text-sm transition', pathname === '/overview' ? 'bg-white/10 text-white' : progress.overviewUnlocked ? 'text-white/45 hover:bg-white/5 hover:text-white' : 'cursor-not-allowed text-white/20')}><span className="grid size-5 place-items-center">{progress.overviewUnlocked ? <ArrowUpRight size={16} /> : <LockKeyhole size={14} />}</span><span className="flex-1">总览</span><span className="font-mono text-[9px] text-white/25">{progress.completedCount}/4</span></Link>
    </div>
    <div className="mt-auto pt-6">
      <div className="rounded-2xl border border-white/10 bg-white/[.035] p-4">
        <div className="flex items-center justify-between"><span className="text-xs text-white/55">旅程进度</span><span className="font-mono text-xs text-[#6FFF00]">{progress.completedCount}/4</span></div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-gradient-to-r from-[#6FFF00] to-[#36d9c4] transition-all duration-500" style={{ width: `${progress.completedCount * 25}%` }} /></div>
        <p className="mt-3 text-[10px] leading-5 text-white/35">{progress.overviewUnlocked ? '四阶段已完成，总览已解锁。' : '完成当前阶段，下一步会逐步点亮。'}</p>
      </div>
      <p className="mt-4 px-2 font-mono text-[9px] tracking-[.12em] text-white/20">LOCAL-FIRST · YOUR DATA STAYS HERE</p>
    </div>
  </aside>;
}

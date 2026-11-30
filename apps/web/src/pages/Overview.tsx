import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, Clock3, Compass, GraduationCap, LockKeyhole, MessageCircle, Orbit, Route, Sparkles, Split, Telescope } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import StoryIntro from '../components/StoryIntro';
import { useAppContext } from '../context/AppContext';
import { careers } from '../data/mockData';
import { careerDetails, getCompatibleDecisionScenarios, getDefaultDecisionScenario, lifeStages } from '../data/productData';
import { getJourneyProgress } from '../utils/journey';
import { useDeviceCapabilities } from '../utils/device';
import type { DecisionScenarioId, LifeStageId } from '../types';

const videos = {
  hero: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_045634_e1c98c76-1265-4f5c-882a-4276f2080894.mp4',
  intro: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_151551_992053d1-3d3e-4b8c-abac-45f22158f411.mp4',
  final: 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055729_72d66327-b59e-4ae9-bb70-de6ccb5ecdb0.mp4',
};

const careerVideos = [
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_053923_22c0a6a5-313c-474c-85ff-3b50d25e944a.mp4',
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_054411_511c1b7a-fb2f-42ef-bf6c-32c0b1a06e79.mp4',
  'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_055427_ac7035b5-9f3b-4289-86fc-941b2432317d.mp4',
];

const stageIcons = {
  'high-school': GraduationCap,
  college: Compass,
  'job-seeking': Split,
  employed: BriefcaseBusiness,
};

function SpaceVideo({ src, className, cover = true }: { src: string; className?: string; cover?: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const { lowEnd } = useDeviceCapabilities();
  useEffect(() => {
    if (reduce) ref.current?.pause();
  }, [reduce]);
  if (lowEnd) return <div aria-hidden="true" className={clsx('pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_65%_35%,rgba(67,125,183,.6),transparent_50%),radial-gradient(circle_at_20%_85%,rgba(111,255,0,.14),transparent_38%),linear-gradient(145deg,#061c43,#020a22)]', cover ? 'object-cover' : 'object-contain', className)} />;
  return <video ref={ref} src={src} autoPlay={!reduce} loop muted playsInline preload="metadata" aria-hidden="true" className={clsx('pointer-events-none absolute inset-0 h-full w-full', cover ? 'object-cover' : 'object-contain', className)} />;
}

export default function Overview() {
  const navigate = useNavigate();
  const { setUserProfile, setSelectedCareerIds, selectedCareerIds, plan, userProfile, reviewRecords } = useAppContext();
  const reduce = useReducedMotion();
  const progress = getJourneyProgress({ userProfile, selectedCareerIds, plan, reviewRecords });

  if (!progress.overviewUnlocked) {
    return <div className="mx-auto max-w-3xl py-10 sm:py-16">
      <header className="liquid-glass rounded-[2rem] p-6 sm:p-9">
        <span className="grid size-12 place-items-center rounded-2xl bg-white/5 text-white/35"><LockKeyhole size={22} /></span>
        <p className="eyebrow mt-7">YOUR OVERVIEW / LOCKED</p>
        <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">总览会在四阶段完成后打开。</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-slate-400">先把现实条件、职业方向、30 天计划和一次复盘走完。总览会汇总你的选择依据，而不是提前替你下结论。</p>
        <div className="mt-7 grid gap-3 sm:grid-cols-4">{progress.stages.map((stage, index) => <div key={stage.id} className={clsx('rounded-2xl border p-4', stage.complete ? 'border-[#6FFF00]/30 bg-[#6FFF00]/10' : 'border-white/10 bg-white/[.03]')}><div className="flex items-center justify-between"><span className="font-mono text-[10px] text-white/35">0{index + 1}</span>{stage.complete ? <Check size={15} className="text-[#6FFF00]" /> : <LockKeyhole size={13} className="text-white/25" />}</div><p className="mt-3 text-sm font-medium">{stage.label}</p></div>)}</div>
        <button type="button" onClick={() => navigate(progress.nextPath)} className="button-primary mt-8">继续当前阶段<ArrowRight size={16} /></button>
      </header>
    </div>;
  }

  const activeStage = lifeStages.find(item => item.id === userProfile.stage) ?? lifeStages[1];
  const compatibleScenarios = getCompatibleDecisionScenarios(activeStage.id);
  const activeScenario = compatibleScenarios.find(item => item.id === userProfile.decisionScenario) ?? compatibleScenarios[0];
  const currentStep = progress.completedCount;

  const selectStage = (stage: LifeStageId) => {
    setUserProfile(current => ({ ...current, stage, decisionScenario: getDefaultDecisionScenario(stage) }));
  };
  const selectScenario = (decisionScenario: DecisionScenarioId) => {
    setUserProfile(current => ({ ...current, decisionScenario }));
  };
  const start = () => {
    setUserProfile(current => ({
      ...current,
      stage: current.stage || activeStage.id,
      decisionScenario: current.decisionScenario && compatibleScenarios.some(item => item.id === current.decisionScenario)
        ? current.decisionScenario
        : activeScenario.id,
    }));
    navigate('/survey');
  };
  const openCareer = (careerId: string) => {
    setSelectedCareerIds([careerId]);
    navigate('/explore');
  };
  const quickActions = [
    { label: '开始梳理', path: '/survey', icon: Sparkles },
    { label: '职业探索', path: '/explore', icon: Telescope },
    { label: '问导师', path: '/mentor', icon: MessageCircle },
  ];

  return (
    <div className="home-shell relative isolate overflow-hidden bg-[#010828] text-[#EFF4FF]">
      <div className="space-texture" aria-hidden="true" />
      <section className="relative flex min-h-[calc(100svh-4.5rem)] items-end overflow-hidden pb-10 pt-24 sm:pb-14 sm:pt-28 lg:min-h-[calc(100svh-4.5rem)] lg:pb-20">
        <SpaceVideo src={videos.hero} />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(1,8,40,.9)_0%,rgba(1,8,40,.42)_48%,rgba(1,8,40,.16)_100%)]" />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(1,8,40,.5)_0%,transparent_30%,transparent_60%,#010828_100%)]" />
        <div className="relative mx-auto w-full max-w-[1831px] px-5 sm:px-8 lg:px-12">
          <motion.div initial={{ opacity: 0, y: reduce ? 0 : 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .7 }} className="max-w-4xl lg:ml-24">
            <p className="mb-6 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[.28em] text-[#6FFF00] sm:text-xs"><span className="h-px w-10 bg-[#6FFF00]" />PathMap · Career Decision Studio</p>
            <div className="relative">
              <h1 className="font-display text-[clamp(1.85rem,8vw,6.6rem)] uppercase leading-[1.08] tracking-[-.02em]">Your next chapter<br /><span className="text-white/55">starts with a small step.</span></h1>
              <p className="font-script relative mt-3 -rotate-6 text-3xl text-[#6FFF00] mix-blend-exclusion sm:absolute sm:-right-2 sm:-top-10 sm:mt-0 sm:text-6xl lg:-right-24 lg:top-16 lg:text-7xl">grow beyond</p>
            </div>
            <p className="mt-7 max-w-xl font-mono text-sm leading-7 text-[#EFF4FF]/70 sm:text-base">你的方向，藏在真实体验里。PathMap 把模糊的向往变成可验证的行动，让每一步都更接近适合自己的生活。</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button type="button" onClick={start} className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-[#6FFF00] px-7 py-3.5 text-sm font-semibold text-[#03102a] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6FFF00]">开始梳理<ArrowRight size={17} className="transition group-hover:translate-x-1" /></button>
              <button type="button" onClick={() => navigate('/explore')} className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-sm text-white backdrop-blur-md transition hover:border-[#6FFF00]/60 hover:text-[#6FFF00]">先看看职业<ArrowUpRight size={16} /></button>
            </div>
          </motion.div>
          <motion.aside initial={{ opacity: 0, x: reduce ? 0 : 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: .25, duration: .6 }} className="liquid-glass mt-12 hidden max-w-sm rounded-[1.75rem] p-5 lg:absolute lg:bottom-20 lg:right-12 lg:mt-0 lg:w-80">
            <div className="flex items-center justify-between"><span className="font-mono text-[10px] tracking-[.2em] text-white/50">YOUR NEXT ORBIT</span><Orbit size={20} className="text-[#6FFF00]" /></div>
            <p className="mt-5 text-sm text-white/50">当前坐标</p><p className="mt-1 text-xl font-semibold">{activeStage.label} · {activeScenario.title}</p>
            <div className="mt-5 flex items-center gap-2 text-xs text-white/55"><Clock3 size={14} />约 5 分钟，先完成一次方向校准</div>
            <div className="mt-5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#6FFF00] transition-all duration-500" style={{ width: `${Math.max(12, currentStep * 25)}%` }} /></div>
          </motion.aside>
          <div className="absolute right-5 top-6 hidden flex-col gap-3 lg:flex">
            {quickActions.map(action => <Link key={action.path} to={action.path} aria-label={action.label} className="liquid-glass grid size-14 place-items-center rounded-2xl text-white/75 transition hover:bg-white/10 hover:text-[#6FFF00]"><action.icon size={20} /></Link>)}
          </div>
          <div className="mt-12 flex items-center justify-between border-t border-white/10 pt-5 font-mono text-[10px] uppercase tracking-[.2em] text-white/40"><span>Know yourself · Test the path · Keep growing</span><span className="hidden sm:block">Scroll to explore ↓</span></div>
          {plan && <button type="button" onClick={() => navigate('/review')} className="mt-5 flex w-full items-center justify-between rounded-2xl border border-[#6FFF00]/25 bg-[#6FFF00]/10 px-5 py-4 text-left text-sm text-[#EFF4FF] transition hover:bg-[#6FFF00]/15"><span><span className="block font-medium">继续你的 30 天成长实验</span><span className="mt-1 block text-xs text-white/50">行动记录与复盘仍在这里</span></span><ArrowUpRight size={18} /></button>}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-b-[2rem] border-y border-white/10">
        <SpaceVideo src={videos.intro} />
        <div className="absolute inset-0 bg-[#010828]/65" />
        <div className="relative mx-auto max-w-[1831px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_.8fr]">
            <div className="relative w-fit"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.28em] text-[#6FFF00]">01 / Know yourself</p><h2 className="font-display text-[clamp(2.4rem,5vw,4.8rem)] uppercase leading-[1.05]">先认识自己，<br /><span className="text-white/50">再看见更大的世界。</span></h2><span className="font-script absolute -bottom-8 right-0 rotate-[-5deg] text-4xl text-[#6FFF00] mix-blend-exclusion sm:text-6xl">know yourself</span></div>
            <p className="max-w-md font-mono text-sm leading-7 text-white/65 lg:justify-self-end">专业、偏好、底线和现实条件，都不是给你贴标签，而是帮你找到更适合验证的起点。不替你定义人生，只让选择更有依据。</p>
          </div>
          <div className="liquid-glass mt-16 rounded-[2rem] p-6 sm:p-8">
            <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_.85fr]">
              <div><StoryIntro /></div>
              <div id="scenario-cards" className="scroll-mt-28">
                <div className="flex items-center justify-between gap-4"><div><p className="font-mono text-[10px] tracking-[.2em] text-[#6FFF00]">YOUR DECISION BRIEF</p><h3 className="mt-2 text-xl font-semibold">此刻的岔路口</h3></div><Route size={22} className="text-[#6FFF00]" /></div>
                <div className="mt-6 grid grid-cols-2 gap-2">{lifeStages.map(stage => { const Icon = stageIcons[stage.id]; const selected = activeStage.id === stage.id; return <button key={stage.id} type="button" onClick={() => selectStage(stage.id)} aria-pressed={selected} className={clsx('flex items-center gap-2 rounded-xl border px-3 py-3 text-left text-xs transition', selected ? 'border-[#6FFF00]/60 bg-[#6FFF00]/10 text-white' : 'border-white/10 bg-white/[.03] text-white/55 hover:border-white/30 hover:text-white')}><Icon size={15} className={selected ? 'text-[#6FFF00]' : ''} />{stage.label}</button>; })}</div>
                <p className="mt-6 text-xs text-white/45">这次最想解决什么</p>
                <div className="mt-3 flex flex-wrap gap-2">{compatibleScenarios.map(scenario => { const selected = activeScenario.id === scenario.id; return <button key={scenario.id} type="button" onClick={() => selectScenario(scenario.id)} aria-pressed={selected} className={clsx('rounded-full border px-3.5 py-2 text-xs transition', selected ? 'border-[#6FFF00]/60 bg-[#6FFF00]/10 text-white' : 'border-white/10 text-white/55 hover:border-white/30 hover:text-white')}>{scenario.title}</button>; })}</div>
                <div className="mt-6 rounded-2xl border border-white/10 bg-[#010828]/45 p-4"><p className="text-[10px] tracking-[.15em] text-white/35">第一步可以先做</p><p className="mt-2 text-sm leading-6 text-white/75">{activeScenario.action}</p></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative mx-auto max-w-[1831px] px-5 py-20 sm:px-8 sm:py-24 lg:px-12 lg:py-32">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="relative"><p className="mb-4 font-mono text-[10px] uppercase tracking-[.28em] text-[#6FFF00]">02 / Explore real work</p><h2 className="font-display text-[clamp(2.4rem,5vw,4.8rem)] uppercase leading-[1.08]">把模糊的向往，<br /><span className="ml-8 text-white/50 sm:ml-16">变成可验证的方向。</span></h2><span className="font-script absolute -bottom-9 left-1/3 -rotate-3 text-4xl text-[#6FFF00] mix-blend-exclusion sm:text-6xl">test your path</span></div>
          <button type="button" onClick={() => navigate('/explore')} className="group shrink-0 self-start border-b-2 border-[#6FFF00] pb-2 text-left lg:self-auto"><span className="font-display text-3xl uppercase transition group-hover:text-[#6FFF00] sm:text-4xl">See all paths</span><span className="mt-1 block font-mono text-[10px] tracking-[.18em] text-white/45">查看全部职业方向 ↗</span></button>
        </div>
        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{careers.map((career, index) => { const detail = careerDetails[career.id]; return <button key={career.id} type="button" onClick={() => openCareer(career.id)} className="liquid-glass group rounded-[2rem] p-4 text-left transition duration-300 hover:-translate-y-1 hover:bg-white/[.07] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6FFF00]">
          <div className="relative aspect-square overflow-hidden rounded-[1.5rem] bg-[#07133d]"><SpaceVideo src={careerVideos[index]} /><div className="absolute inset-0 bg-gradient-to-t from-[#010828]/80 via-transparent to-transparent" /><span className="absolute left-4 top-4 rounded-full border border-white/15 bg-[#010828]/40 px-3 py-1.5 font-mono text-[9px] uppercase tracking-[.15em] text-white/70 backdrop-blur-md">Path 0{index + 1}</span></div>
          <div className="px-2 pb-2 pt-5"><p className="text-xs text-[#6FFF00]">低成本验证 · 约 {detail.evidenceWeeks} 周</p><h3 className="mt-2 text-xl font-semibold">{career.title}</h3><p className="mt-3 line-clamp-2 text-sm leading-6 text-white/50">{career.realScene}</p><div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4"><div><p className="font-mono text-[9px] tracking-[.14em] text-white/35">FIRST EVIDENCE</p><p className="mt-1 text-xs text-white/70">约 {detail.evidenceWeeks} 周 · 可逆性{detail.reversibilityLevel === 'high' ? '高' : detail.reversibilityLevel === 'medium' ? '中' : '低'}</p></div><span className="grid size-11 place-items-center rounded-full bg-gradient-to-br from-[#6FFF00] to-[#19b6a5] text-[#03102a] shadow-lg shadow-[#6FFF00]/20 transition group-hover:scale-110"><ArrowUpRight size={18} /></span></div></div>
        </button>; })}</div>
        <p className="mt-6 font-mono text-[10px] leading-5 text-white/30">职业信息为演示样本，用于展示决策方法，不代表实时市场数据或就业承诺。</p>
      </section>

      <section className="relative overflow-hidden border-t border-white/10">
        <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[16/7]"><SpaceVideo src={videos.final} cover={false} /><div className="absolute inset-0 bg-gradient-to-r from-[#010828]/75 via-[#010828]/15 to-[#010828]/65" />
          <div className="absolute inset-0 mx-auto flex max-w-[1831px] items-center px-5 sm:px-8 lg:px-12"><div className="ml-auto w-full max-w-2xl py-16 lg:pr-[8%]">
            <div className="relative"><span className="font-script relative mt-12 block -rotate-6 text-3xl text-[#6FFF00] mix-blend-exclusion sm:absolute sm:-left-2 sm:-top-12 sm:mt-0 sm:text-5xl lg:-left-10 lg:-top-16 lg:text-6xl">one small step</span><p className="font-mono text-[10px] uppercase tracking-[.28em] text-[#6FFF00]">03 / Make a move</p><h2 className="mt-5 font-display text-[clamp(2rem,4.6vw,4.4rem)] uppercase leading-[1.12]">下一步，<br /><span className="text-white/55">不必一次走对。</span></h2></div>
            <p className="mt-6 max-w-lg font-mono text-sm leading-7 text-white/65">用一次微体验、一份小作品和一次真实访谈，替自己做决定。排除不适合，也是重要的成长证据。</p>
            <button type="button" onClick={start} className="group mt-8 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#6FFF00] px-7 py-3.5 text-sm font-semibold text-[#03102a] transition hover:bg-white">生成我的成长路径<ArrowRight size={17} className="transition group-hover:translate-x-1" /></button>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-white/45">{['底线一票否决', '偏好解释排序', '30 天低成本验证'].map(item => <span key={item} className="flex items-center gap-1.5"><Check size={13} className="text-[#6FFF00]" />{item}</span>)}</div>
          </div></div>
          <div className="absolute bottom-[8%] left-5 hidden flex-col overflow-hidden rounded-2xl border border-white/15 bg-white/[.04] backdrop-blur-md sm:left-8 sm:flex lg:left-12">{quickActions.map((action, index) => <button key={action.path} type="button" onClick={() => navigate(action.path)} className={clsx('flex items-center gap-3 px-5 py-4 text-xs text-white/65 transition hover:bg-white/10 hover:text-[#6FFF00]', index < quickActions.length - 1 && 'border-b border-white/10')}><action.icon size={16} />{action.label}</button>)}</div>
        </div>
      </section>
      <footer className="mx-auto flex max-w-[1831px] flex-col gap-4 px-5 py-8 font-mono text-[10px] uppercase tracking-[.15em] text-white/30 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12"><span>PathMap · Your life, your orbit.</span><span>数据仅保存在本机 · 不替代个人决定</span></footer>
    </div>
  );
}

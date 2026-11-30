import { ArrowRight, MessageCircle, Orbit } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { getJourneyProgress } from '../utils/journey';
import { useDeviceCapabilities } from '../utils/device';

const heroVideo = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260331_045634_e1c98c76-1265-4f5c-882a-4276f2080894.mp4';

function SpaceVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const reduce = useReducedMotion();
  const { lowEnd } = useDeviceCapabilities();
  useEffect(() => {
    if (reduce) ref.current?.pause();
  }, [reduce]);
  if (lowEnd) return <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_70%_35%,rgba(40,86,142,.65),transparent_45%),radial-gradient(circle_at_20%_80%,rgba(111,255,0,.12),transparent_35%),linear-gradient(145deg,#03143c,#010828_65%)]" />;
  return <video ref={ref} src={heroVideo} autoPlay={!reduce} loop muted playsInline preload="metadata" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full object-cover" />;
}

export default function Home() {
  const navigate = useNavigate();
  const { userProfile, selectedCareerIds, plan, reviewRecords } = useAppContext();
  const reduce = useReducedMotion();
  const progress = getJourneyProgress({ userProfile, selectedCareerIds, plan, reviewRecords });
  const startLabel = progress.overviewUnlocked ? '查看我的总览' : progress.completedCount ? '继续梳理' : '开始梳理';

  return (
    <div className="home-shell relative isolate min-h-[calc(100svh-4.5rem)] overflow-hidden bg-[#010828] text-[#EFF4FF]">
      <div className="space-texture" aria-hidden="true" />
      <section className="relative flex min-h-[calc(100svh-4.5rem)] items-end overflow-hidden pb-10 pt-24 sm:pb-14 sm:pt-28 lg:pb-20">
        <SpaceVideo />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_38%,rgba(111,255,0,.09),transparent_28%),radial-gradient(circle_at_18%_18%,rgba(54,217,196,.055),transparent_32%)]" />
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
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <button type="button" onClick={() => navigate(progress.nextPath)} className="group inline-flex min-h-12 items-center gap-3 rounded-full bg-[#6FFF00] px-7 py-3.5 text-sm font-semibold text-[#03102a] transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6FFF00]">{startLabel}<ArrowRight size={17} className="transition group-hover:translate-x-1" /></button>
              <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[.18em] text-white/35"><Orbit size={14} />{progress.completedCount} / 4 stages</div>
            </div>
          </motion.div>
          <Link to="/mentor" aria-label="问导师" className="liquid-glass absolute right-5 top-6 hidden size-14 place-items-center rounded-2xl text-white/75 transition hover:bg-white/10 hover:text-[#6FFF00] lg:grid"><MessageCircle size={20} /></Link>
          <div className="mt-12 flex items-center justify-between border-t border-white/10 pt-5 font-mono text-[10px] uppercase tracking-[.2em] text-white/40"><span>Know yourself · Test the path · Keep growing</span><span className="hidden sm:block">One step at a time</span></div>
        </div>
      </section>
    </div>
  );
}

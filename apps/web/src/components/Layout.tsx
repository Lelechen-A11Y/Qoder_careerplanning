import { ArrowUpRight, Menu, MessageCircle, Route, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import InteractiveSpaceBackdrop from './InteractiveSpaceBackdrop';
import JourneySidebar from './JourneySidebar';
import { useAppContext } from '../context/AppContext';
import { getJourneyProgress } from '../utils/journey';
import { useDeviceCapabilities } from '../utils/device';
import { isStaticDemo, staticDemoMessage } from '../utils/deployment';

function Brand() {
  return <Link to="/" className="flex shrink-0 items-center gap-3" aria-label="PathMap 首页">
    <span className="grid size-9 place-items-center rounded-xl bg-[#6FFF00]/10 text-[#6FFF00]"><Route size={19} /></span>
    <span><span className="block text-base font-semibold tracking-tight">PathMap<span className="text-[#6FFF00]">.</span></span><span className="hidden text-[10px] text-white/35 sm:block">CAREER DECISION STUDIO</span></span>
  </Link>;
}

export default function Layout() {
  const { pathname } = useLocation();
  const { userProfile, selectedCareerIds, plan, reviewRecords } = useAppContext();
  const { lowEnd } = useDeviceCapabilities();
  const [menuOpen, setMenuOpen] = useState(false);
  const isHome = pathname === '/';
  const currentPath = pathname === '/review' ? '/safeguard' : pathname === '/mentor' ? '/explore' : pathname === '/assessment' ? '/survey' : pathname.startsWith('/careers') ? '/explore' : pathname;
  const progress = getJourneyProgress({ userProfile, selectedCareerIds, plan, reviewRecords });
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [menuOpen]);

  return <div className="relative flex min-h-screen bg-[#010828] text-[#EFF4FF]">
    {!isHome && <div className="pointer-events-none fixed inset-0 overflow-hidden bg-[linear-gradient(180deg,#06102a_0%,#030b20_100%)]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_8%,rgba(111,255,0,.075),transparent_30%),radial-gradient(circle_at_82%_12%,rgba(100,116,160,.12),transparent_32%),radial-gradient(circle_at_12%_86%,rgba(71,85,125,.08),transparent_28%)]" />
      {!lowEnd && <><div className="orbit-ring orbit-ring-one" /><div className="orbit-ring orbit-ring-two" /><InteractiveSpaceBackdrop /></>}
      <div className="space-texture" />
    </div>}

    {isHome ? <header className="absolute inset-x-0 top-0 z-40 border-b border-white/10 bg-[#010828]/35 backdrop-blur-md">
      <div className="mx-auto flex h-[4.5rem] max-w-[1831px] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand />
        <div className="flex items-center gap-2">
          {progress.overviewUnlocked && <Link to="/overview" className="hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs text-white/50 transition hover:text-[#6FFF00] sm:flex">总览<ArrowUpRight size={13} /></Link>}
          <Link to="/mentor" className="flex items-center gap-1.5 rounded-full border border-[#6FFF00]/20 px-3 py-2 text-xs font-medium text-[#6FFF00] transition hover:bg-white/5"><MessageCircle size={14} /><span className="hidden sm:inline">问导师</span></Link>
        </div>
      </div>
    </header> : <>
      <div className="fixed inset-y-0 left-0 z-40 hidden w-[260px] lg:block"><JourneySidebar currentPath={currentPath} pathname={pathname} progress={progress} /></div>
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-white/10 bg-[#04102b]/88 px-4 backdrop-blur-2xl lg:hidden">
        <Brand />
        <button type="button" onClick={() => setMenuOpen(true)} aria-label="打开生涯控制台" className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 text-white/70"><Menu size={19} /></button>
      </header>
      {menuOpen && <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="生涯控制台">
        <button type="button" aria-label="关闭导航" onClick={() => setMenuOpen(false)} className="absolute inset-0 bg-[#010828]/75 backdrop-blur-sm" />
        <div className="relative h-full w-[min(20rem,88vw)] shadow-2xl"><JourneySidebar currentPath={currentPath} pathname={pathname} progress={progress} onNavigate={() => setMenuOpen(false)} /><button type="button" onClick={() => setMenuOpen(false)} aria-label="关闭导航" className="absolute right-3 top-3 grid size-9 place-items-center rounded-xl bg-white/5 text-white/50"><X size={17} /></button></div>
      </div>}
    </>}

    <div className={clsx('flex min-w-0 flex-1 flex-col', !isHome && 'lg:pl-[260px]')}>
      <main className={clsx('space-main relative z-10 w-full flex-1', isHome ? '' : 'px-5 py-8 sm:px-8 sm:py-10 xl:px-12')}>
        {isStaticDemo && !isHome && <p role="note" className="mx-auto mb-6 max-w-5xl rounded-2xl border border-amber-300/20 bg-amber-400/5 px-4 py-3 text-xs leading-6 text-amber-100/80">{staticDemoMessage}</p>}
        <Outlet />
      </main>
    </div>
  </div>;
}

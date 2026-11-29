import { Check, Copy, Link2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { careers } from '../data/mockData';
import { trackEvent } from '../utils/analytics';
import { dateAfter, rankCareers } from '../utils/decision';
import { buildParentShareUrl, buildParentSummary } from '../utils/parentSummary';

export default function ParentShareButton({ label = '生成家长只读链接' }: { label?: string }) {
  const { userProfile, plan, checkedTasks } = useAppContext();
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!url) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setUrl(''); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [url]);

  const createLink = () => {
    const titles = rankCareers(careers, userProfile).filter(item => item.recommendable).slice(0, 3).map(item => item.career.title);
    const reviewDate = plan?.reviewAt ?? dateAfter(new Date().toISOString().slice(0, 10), 30);
    setUrl(buildParentShareUrl(buildParentSummary(userProfile, titles, plan, checkedTasks, reviewDate), window.location.origin));
    setCopied(false);
    trackEvent('parent_share_created');
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      inputRef.current?.select();
      document.execCommand('copy');
      setCopied(true);
    }
  };

  return <>
    <button type="button" onClick={createLink} className="button-secondary"><Link2 size={16} />{label}</button>
    {url && <div className="fixed inset-0 z-[80] grid place-items-center bg-[#010828]/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="parent-share-title" onClick={event => { if (event.target === event.currentTarget) setUrl(''); }}>
      <div className="w-full max-w-lg rounded-3xl border border-white/15 bg-[#07133d] p-6 text-white shadow-2xl">
        <div className="flex items-start justify-between gap-4"><div><p className="eyebrow">READ-ONLY FAMILY VIEW</p><h2 id="parent-share-title" className="mt-2 text-xl font-semibold">家长只读链接</h2></div><button type="button" onClick={() => setUrl('')} aria-label="关闭家长分享" className="rounded-full p-2 text-slate-400 hover:bg-white/10"><X size={18} /></button></div>
        <p className="mt-4 text-sm leading-6 text-slate-400">链接只包含脱敏摘要：阶段、候选方向、里程碑和进度。不包含专业、底线原文、聊天或体验产出，也不能编辑你的计划。</p>
        <label className="mt-5 block text-xs text-slate-400">分享链接<input ref={inputRef} readOnly value={url} onFocus={event => event.target.select()} className="mt-2 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-3 text-xs text-slate-300 outline-none" /></label>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] leading-5 text-slate-500">摘要保存在链接片段中，不会上传服务器；请只发给信任的人。</p><button type="button" onClick={() => void copy()} className="button-primary">{copied ? <Check size={15} /> : <Copy size={15} />}{copied ? '已复制' : '复制链接'}</button></div>
      </div>
    </div>}
  </>;
}

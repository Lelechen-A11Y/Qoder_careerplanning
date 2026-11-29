import { lazy, Suspense, useMemo } from 'react';
import { ArrowUpRight, Route } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useDeviceCapabilities } from '../utils/device';
import { buildPathMap, type PathMapInput, type PathNodeKind } from '../utils/pathMap';

const PathMapGraph = lazy(() => import('./PathMapGraph'));

const groups: Array<{ title: string; description: string; kinds: PathNodeKind[] }> = [
  { title: '01 · 看清自己', description: '个人情况、目标与现实约束', kinds: ['profile', 'goal', 'constraint'] },
  { title: '02 · 展开方向', description: '主验证、保底出口、能力缺口与排除项', kinds: ['direction', 'gap'] },
  { title: '03 · 用证据复盘', description: '微体验、复盘与真人校准', kinds: ['evidence', 'review', 'support'] },
];

export default function PathMap(props: PathMapInput) {
  const { lowEnd } = useDeviceCapabilities();
  const navigate = useNavigate();
  const { profile, primary, fallback, assessments = [], evidenceCount = 0 } = props;
  const { nodes } = useMemo(
    () => buildPathMap({ profile, primary, fallback, assessments, evidenceCount }),
    [profile, primary, fallback, assessments, evidenceCount],
  );

  if (!lowEnd) {
    return (
      <Suspense fallback={<section className="surface grid h-96 place-items-center text-sm text-slate-500">正在展开完整决策分析图…</section>}>
        <PathMapGraph profile={profile} primary={primary} fallback={fallback} assessments={assessments} evidenceCount={evidenceCount} />
      </Suspense>
    );
  }

  const root = nodes.find(item => item.data.kind === 'root');

  return <section className="surface p-5 sm:p-7">
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div><p className="eyebrow">COMPLETE DECISION MAP</p><h2 className="mt-2 text-xl font-semibold">完整决策分析图</h2><p className="mt-2 text-xs leading-5 text-slate-500">当前为轻量静态视图，保留完整的分析结构与回退逻辑。</p></div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-[11px] text-slate-500"><Route size={13} />轻量视图</span>
    </div>
    {root && <article className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="text-[10px] font-semibold tracking-[.16em] text-slate-400">{root.data.eyebrow}</p>
      <h3 className="mt-1 text-base font-semibold !text-slate-900">{root.data.title}</h3>
      <p className="mt-2 text-xs leading-5 !text-slate-500">{root.data.description}</p>
      <p className="mt-2 text-xs leading-5 !text-slate-600">{root.data.detail}</p>
    </article>}
    <div className="mt-5 space-y-6">
      {groups.map(group => {
        const items = nodes.filter(item => group.kinds.includes(item.data.kind));
        if (items.length === 0) return null;
        return <section key={group.title}>
          <h3 className="text-sm font-semibold">{group.title}</h3>
          <p className="mt-1 text-[11px] text-slate-500">{group.description}</p>
          <div className="mt-3 grid gap-3 xl:grid-cols-2">{items.map(item => <article key={item.id} className={`rounded-2xl border p-4 ${item.data.tone === 'negative' ? 'border-rose-200 bg-rose-50' : item.data.tone === 'warning' ? 'border-amber-200 bg-amber-50' : item.data.tone === 'positive' ? 'border-teal-200 bg-teal-50' : 'border-slate-200 bg-slate-50'}`}>
            <p className="text-[10px] font-semibold tracking-[.16em] !text-slate-400">{item.data.eyebrow}</p>
            <h4 className="mt-1 text-sm font-semibold !text-slate-900">{item.data.title}</h4>
            <p className="mt-2 text-xs leading-5 !text-slate-500">{item.data.description}</p>
            <p className="mt-2 text-xs leading-5 !text-slate-600">{item.data.detail}</p>
            {item.data.items.length > 0 && <ul className="mt-3 space-y-1">{item.data.items.map(detail => <li key={detail} className="text-[10px] leading-5 !text-slate-500">· {detail}</li>)}</ul>}
          </article>)}</div>
        </section>;
      })}
    </div>
    {primary && <button type="button" onClick={() => navigate('/explore')} className="button-secondary mt-5">查看职业任务<ArrowUpRight size={15} /></button>}
  </section>;
}

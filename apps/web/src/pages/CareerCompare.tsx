import { ArrowRight, Check, GitCompareArrows, LoaderCircle, Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useAppContext } from '../context/AppContext';
import { careerProfiles } from '../career/data/catalog';
import { requestCareerComparison } from '../career/careerClient';
import type { CareerMatchResult } from '../career/types';
import { Disclaimer, MatchRadar } from '../career/components/CareerUi';

export default function CareerCompare() {
  const { userProfile, assessmentReport, careerBackground, workStylePreferences, careerCompareIds, setCareerCompareIds } = useAppContext();
  const [results, setResults] = useState<CareerMatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [computed, setComputed] = useState(false);
  const selected = careerCompareIds.map(id => careerProfiles.find(item => item.id === id)).filter((item): item is NonNullable<typeof item> => Boolean(item));
  const compareIndustryId = selected[0]?.industryId ?? 'computer';
  const sameIndustry = selected.every(item => item.industryId === compareIndustryId);
  const input = useMemo(() => ({ assessment: assessmentReport, profile: userProfile, background: careerBackground, workStyle: workStylePreferences, industryId: compareIndustryId, strategy: 'balanced' as const }), [assessmentReport, userProfile, careerBackground, workStylePreferences, compareIndustryId]);
  const toggle = (id: string) => setCareerCompareIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length >= 3 ? current : [...current, id]);
  const compare = async () => {
    if (careerCompareIds.length < 2) return;
    setLoading(true); setError('');
    try { const data = await requestCareerComparison(careerCompareIds, input); setResults(data.results); setComputed(true); setComputation(data.computation); }
    catch { setError('对比计算失败，请稍后重试。'); }
    finally { setLoading(false); }
  };
  const [computation, setComputation] = useState('');
  const currentResults = computed ? results : [];
  return <div className="space-y-6 pb-14"><header><p className="eyebrow">CAREER COMPARE / 2–3 DIRECTIONS</p><h1 className="mt-3 text-3xl font-semibold sm:text-4xl">把差异放在同一张图上。</h1><p className="mt-3 text-sm text-white/40">同时比较两到三个职业，避免只凭名称或单一测评维度做决定。</p></header><Disclaimer />
    <section className="glass-panel rounded-3xl border-white/10 p-5"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-sm font-medium">选择对比职业</h2><p className="mt-1 text-[11px] text-white/30">已选 {selected.length}/3 · {sameIndustry ? '收藏与对比记录保存在本机' : '跨行业职业不能直接对比，请先移出其他行业职业'}</p></div><button type="button" disabled={selected.length < 2 || !sameIndustry || loading} onClick={compare} className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl bg-[#6FFF00] px-5 py-3 text-sm font-semibold text-[#03102a] disabled:opacity-40">{loading ? <LoaderCircle size={16} className="animate-spin" /> : <GitCompareArrows size={16} />}{loading ? '计算中…' : '开始对比'}</button></div><div className="mt-4 flex flex-wrap gap-2">{careerProfiles.filter(career => career.industryId === compareIndustryId || careerCompareIds.includes(career.id)).map(career => { const checked = careerCompareIds.includes(career.id); return <button type="button" key={career.id} aria-pressed={checked} disabled={!checked && careerCompareIds.length >= 3} onClick={() => toggle(career.id)} className={clsx('inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] disabled:opacity-30', checked ? 'border-[#6FFF00]/30 bg-[#6FFF00]/10 text-[#6FFF00]' : 'border-white/10 text-white/40')}>{checked ? <Check size={12} /> : <Plus size={12} />}{career.name}</button>; })}</div>{error && <p role="alert" className="mt-4 text-xs text-rose-200">{error}</p>}</section>
    {currentResults.length >= 2 ? <>
      <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6">
        <h2 className="text-lg font-medium">对比概览</h2>
        <div className="mt-5 grid gap-4 xl:grid-cols-[1.1fr_1fr]">
          <div className="rounded-2xl bg-white/[.02] p-5">
            <h3 className="text-sm font-medium">六维匹配雷达</h3>
            <MatchRadar results={currentResults} />
          </div>
          <div className="rounded-2xl bg-white/[.02] p-5">
            <h3 className="text-sm font-medium">四项核心指标</h3>
            <div className="mt-5 space-y-4">{currentResults.map(result => <div key={result.careerId}><div className="mb-2 flex items-center justify-between text-xs"><Link to={`/careers/${result.careerId}`} className="text-white/65 hover:text-[#6FFF00]">{result.careerName}</Link><button type="button" aria-label={`移除${result.careerName}`} onClick={() => { toggle(result.careerId); setComputed(false); }} className="text-white/25"><X size={13} /></button></div><div className="grid grid-cols-4 gap-2">{[
              ['人职适配', result.personJobFit], ['当前准备', result.currentReadiness], ['发展潜力', result.growthPotential], ['现实可行', result.practicalFeasibility],
            ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-white/[.035] p-2 text-center"><span className="block text-[9px] text-white/30">{label}</span><span className="mt-1 block font-mono text-sm text-[#6FFF00]">{value === null ? '—' : Number(value).toFixed(1)}</span></div>)}</div></div>)}</div>
            <p className="mt-4 text-[10px] text-white/25">计算来源：{computation === 'api' ? 'Node API' : '本机规则降级'}</p>
          </div>
        </div>
      </section>
      <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6">
        <h2 className="text-lg font-medium">对比详情</h2>
        <div className="mt-5 overflow-x-auto rounded-2xl bg-white/[.02] p-5">
          <h3 className="text-sm font-medium">逐维度对照</h3>
          <table className="mt-5 w-full min-w-[680px] border-collapse text-left text-xs"><thead><tr><th className="p-3 text-white/30">维度</th>{currentResults.map(result => <th key={result.careerId} className="p-3 font-medium text-white/65">{result.careerName}</th>)}</tr></thead><tbody>{currentResults[0].dimensions.map((dimension, index) => <tr key={dimension.key} className="border-t border-white/10"><th className="p-3 font-normal text-white/40">{dimension.label}</th>{currentResults.map(result => <td key={result.careerId} className="p-3"><span className="font-mono text-[#6FFF00]">{result.dimensions[index].score?.toFixed(1) ?? '待补充'}</span><span className="ml-2 text-[10px] text-white/25">覆盖 {(result.dimensions[index].coverage * 100).toFixed(0)}%</span></td>)}</tr>)}</tbody></table>
        </div>
        <div className="mt-6 grid gap-4 border-t border-white/10 pt-6 md:grid-cols-2 lg:grid-cols-3">{currentResults.map(result => { const career = careerProfiles.find(item => item.id === result.careerId)!; return <div key={result.careerId} className="rounded-2xl bg-white/[.03] p-5"><h3 className="text-base font-medium">{career.name}</h3><h4 className="mt-4 text-[11px] text-white/35">专业技能参考</h4><ul className="mt-2 space-y-2">{career.technicalSkills.map(item => <li key={item.name} className="flex justify-between gap-3 text-[11px] text-white/50"><span>{item.name}</span><span className="text-white/25">{item.requiredLevel}</span></li>)}</ul><h4 className="mt-4 text-[11px] text-white/35">主要差距</h4>{result.gaps.slice(0, 3).map(item => <p key={item} className="mt-2 text-[11px] leading-5 text-white/45">· {item}</p>)}<h4 className="mt-4 text-[11px] text-white/35">入门证据</h4>{career.entryRequirements.map(item => <p key={item} className="mt-2 text-[11px] leading-5 text-white/45">· {item}</p>)}<Link to={`/careers/${result.careerId}`} className="mt-5 inline-flex items-center gap-2 text-xs text-[#6FFF00]">查看完整成长路线<ArrowRight size={14} /></Link></div>; })}</div>
      </section>
    </> : <section className="grid min-h-56 place-items-center rounded-3xl border border-dashed border-white/15 p-8 text-center"><div><GitCompareArrows size={28} className="mx-auto text-white/20" /><h2 className="mt-4 text-lg">至少选择两个职业</h2><p className="mt-2 text-xs text-white/35">从上方列表加入方向，然后点击“开始对比”。</p></div></section>}
  </div>;
}

import { ArrowUpRight, GitCompareArrows, Heart, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import EChart from '../../components/EChart';
import { overallScore } from '../services/CareerMatchingEngine';
import type { CareerMatchResult, MatchStrategy } from '../types';

export function MetricBar({ label, value, hint }: { label: string; value: number | null; hint?: string }) {
  return <div><div className="mb-1.5 flex items-center justify-between gap-3 text-[11px]"><span className="text-white/50">{label}</span><span className={clsx('font-mono', value === null ? 'text-white/25' : 'text-white/85')}>{value === null ? '待补充' : `${value.toFixed(1)}`}</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={clsx('h-full rounded-full', value === null ? 'bg-white/10' : 'bg-gradient-to-r from-[#6FFF00] to-[#36d9c4]')} style={{ width: `${value ?? 0}%` }} /></div>{hint && <p className="mt-1 text-[10px] text-white/25">{hint}</p>}</div>;
}

export function MatchRadar({ results }: { results: CareerMatchResult[] }) {
  if (!results.length) return null;
  const option = {
    backgroundColor: 'transparent',
    tooltip: { trigger: 'item' as const },
    legend: { bottom: 0, textStyle: { color: 'rgba(255,255,255,.55)', fontSize: 11 } },
    radar: { indicator: results[0].dimensions.map(item => ({ name: item.label, max: 100 })), radius: '62%', center: ['50%', '46%'], splitNumber: 4, axisName: { color: 'rgba(255,255,255,.45)', fontSize: 10 }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } }, splitArea: { areaStyle: { color: ['rgba(111,255,0,.02)', 'rgba(255,255,255,.02)'] } }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.08)' } } },
    series: [{ type: 'radar' as const, data: results.map((result, index) => ({ name: result.careerName, value: result.dimensions.map(item => item.score ?? 0), lineStyle: { color: ['#6FFF00', '#36d9c4', '#a78bfa'][index % 3], width: 2 }, areaStyle: { opacity: 0.12 }, symbolSize: 3 })) }],
  };
  return <EChart option={option} height={330} label="职业六维匹配雷达图" fallback="图表不可用，请查看下方各维度数值。" />;
}

export function CareerCard({ result, strategy, favorite, compared, onFavorite, onCompare, compact = false }: {
  result: CareerMatchResult;
  strategy: MatchStrategy;
  favorite: boolean;
  compared: boolean;
  onFavorite: () => void;
  onCompare: () => void;
  compact?: boolean;
}) {
  const score = overallScore(result, strategy);
  return <article className={clsx('rounded-3xl border p-5 transition', result.rank <= 3 ? 'border-[#6FFF00]/20 bg-[#6FFF00]/[.035]' : 'border-white/10 bg-white/[.025]')}>
    <div className="flex items-start justify-between gap-3"><div><div className="flex items-center gap-2"><span className="font-mono text-[10px] text-[#6FFF00]">#{String(result.rank).padStart(2, '0')}</span><span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] text-white/35">{result.recommendation === 'primary' ? '优先探索' : result.recommendation === 'secondary' ? '备选探索' : '证据不足 / 继续核验'}</span></div><h3 className="mt-3 text-lg font-semibold">{result.careerName}</h3></div><div className="text-right"><span className="font-mono text-2xl text-[#6FFF00]">{score === null ? '—' : score.toFixed(1)}</span><span className="block text-[9px] text-white/30">综合适配</span></div></div>
    <p className="mt-3 text-[11px] text-white/35">可信度 {result.confidence} · {result.catalogVersion}</p>
    <div className={clsx('mt-5 grid gap-3', compact ? 'grid-cols-2' : 'sm:grid-cols-2')}><MetricBar label="当前准备度" value={result.currentReadiness} /><MetricBar label="发展潜力" value={result.growthPotential} /><MetricBar label="人职适配" value={result.personJobFit} /><MetricBar label="现实可行性" value={result.practicalFeasibility} /></div>
    {!compact && <div className="mt-5"><p className="mb-2 text-[11px] font-medium text-white/55">六维依据</p><div className="grid gap-2 sm:grid-cols-2">{result.dimensions.map(item => <div key={item.key} className="rounded-xl bg-white/[.035] p-2.5"><div className="flex justify-between text-[10px]"><span className="text-white/45">{item.label}</span><span className="font-mono text-white/65">{item.score === null ? '待补充' : item.score.toFixed(1)}</span></div><div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#6FFF00]/70" style={{ width: `${item.score ?? 0}%` }} /></div></div>)}</div></div>}
    <div className="mt-5 space-y-2 text-[11px] leading-5"><p className="text-white/45"><span className="text-[#6FFF00]">优势：</span>{result.strengths[0] ?? '暂无足够证据，先补充技能与真实项目。'}</p><p className="text-white/40"><span className="text-amber-300">差距：</span>{result.gaps[0] ?? '尚无已识别技能差距，仍需真实任务验证。'}</p></div>
    <details className="mt-4 rounded-xl border border-white/10 bg-white/[.02] p-3"><summary className="cursor-pointer text-[11px] text-white/55">查看匹配点、工作内容与风险</summary><div className="mt-3 space-y-3 text-[11px] leading-5"><div><p className="text-[#6FFF00]">匹配点</p>{result.matchReasons.length ? result.matchReasons.slice(0, 3).map(reason => <p key={reason} className="text-white/45">· {reason}</p>) : <p className="text-white/35">尚无个人经历匹配线索。</p>}</div><div><p className="text-white/70">日常工作</p>{result.dailyWorkPreview.map(task => <p key={task} className="text-white/45">· {task}</p>)}</div><div><p className="text-white/70">入行线索</p>{result.entryAdvantages.length ? result.entryAdvantages.map(item => <p key={item} className="text-white/45">· {item}</p>) : <p className="text-white/35">需先用作品或实践建立证据。</p>}</div><div><p className="text-amber-300">风险与代价</p>{result.risks.map(item => <p key={item} className="text-white/45">· {item}</p>)}</div></div></details>
    <div className="mt-5 flex flex-wrap gap-2"><Link to={`/careers/${result.careerId}`} className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#6FFF00] px-3 py-2.5 text-xs font-semibold text-[#03102a]">查看详情<ArrowUpRight size={14} /></Link><button type="button" aria-label={`${favorite ? '取消收藏' : '收藏'}${result.careerName}`} aria-pressed={favorite} onClick={onFavorite} className={clsx('grid size-10 place-items-center rounded-xl border', favorite ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/40')}><Heart size={16} fill={favorite ? 'currentColor' : 'none'} /></button><button type="button" aria-label={`${compared ? '移出对比' : '加入对比'}${result.careerName}`} aria-pressed={compared} onClick={onCompare} className={clsx('grid size-10 place-items-center rounded-xl border', compared ? 'border-[#36d9c4]/40 text-[#36d9c4]' : 'border-white/10 text-white/40')}><GitCompareArrows size={16} /></button></div>
  </article>;
}

export function Disclaimer({ children }: { children?: React.ReactNode }) {
  return <div className="flex gap-2 rounded-2xl border border-amber-300/15 bg-amber-300/[.04] p-4 text-[11px] leading-5 text-amber-100/55"><ShieldAlert size={16} className="mt-0.5 shrink-0" /><p>{children ?? '结果仅用于职业探索，不是就业成功率或岗位胜任保证。当前职业画像来自产品初始估计，具体要求请核验最新招聘原文与官方公告。'}</p></div>;
}

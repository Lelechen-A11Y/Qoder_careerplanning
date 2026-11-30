import { ArrowRight, BarChart3, BriefcaseBusiness, Check, Clock3, GitCompareArrows, Heart, History, LoaderCircle, RefreshCw, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { useAppContext } from '../context/AppContext';
import { CATALOG_VERSION, careerCategories, careerProfiles, industries } from '../career/data/catalog';
import type { CareerMatchingInput, CareerMatchingReport, CareerMatchResult, MatchDimensionKey, MatchStrategy } from '../career/types';
import { requestCareerMatch } from '../career/careerClient';
import { overallScore } from '../career/services/CareerMatchingEngine';
import { buildUserCareerProfile } from '../career/services/profileBuilder';
import CareerProfileForm from '../career/components/CareerProfileForm';
import { CareerCard, Disclaimer, MatchRadar } from '../career/components/CareerUi';
import { trackEvent } from '../utils/analytics';

const initialWeights: Record<MatchDimensionKey, number> = { personality: 20, interests: 20, abilities: 25, values: 15, workStyle: 10, development: 10 };
const dimensionLabels: Record<MatchDimensionKey, string> = { personality: '性格行为', interests: '兴趣', abilities: '能力', values: '价值观', workStyle: '工作方式', development: '发展条件' };

function customScore(result: CareerMatchResult, weights: Record<MatchDimensionKey, number>) {
  const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
  if (!total) return null;
  const available = result.dimensions.filter(item => item.score !== null);
  const availableWeight = available.reduce((sum, item) => sum + weights[item.key], 0);
  return availableWeight ? available.reduce((sum, item) => sum + (item.score ?? 0) * weights[item.key], 0) / availableWeight : null;
}

export default function Careers() {
  const { userProfile, assessmentReport, careerBackground, workStylePreferences, careerFavorites, setCareerFavorites, careerCompareIds, setCareerCompareIds, careerReports, setCareerReports, storageAvailable } = useAppContext();
  const [industryId, setIndustryId] = useState(/新媒体|传媒|新闻|广告|影视|传播/.test(userProfile.major) ? 'media' : 'computer');
  const [categoryId, setCategoryId] = useState('');
  const [strategy, setStrategy] = useState<MatchStrategy>('balanced');
  const [sort, setSort] = useState<'balanced' | 'readiness' | 'potential' | 'custom'>('balanced');
  const [weights, setWeights] = useState(initialWeights);
  const [results, setResults] = useState<CareerMatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [computation, setComputation] = useState<'api' | 'local' | ''>('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const input: CareerMatchingInput = useMemo(() => ({ assessment: assessmentReport, profile: userProfile, background: careerBackground, workStyle: workStylePreferences, industryId, categoryId: categoryId || undefined, strategy }), [assessmentReport, userProfile, careerBackground, workStylePreferences, industryId, categoryId, strategy]);
  const sortedResults = useMemo(() => {
    const list = onlyFavorites ? results.filter(item => careerFavorites.includes(item.careerId)) : [...results];
    return list.sort((a, b) => {
      const score = sort === 'custom' ? customScore : (item: CareerMatchResult) => sort === 'readiness' ? item.currentReadiness : sort === 'potential' ? item.growthPotential : overallScore(item, strategy);
      return (score(b, weights) ?? -1) - (score(a, weights) ?? -1) || a.rank - b.rank;
    });
  }, [results, onlyFavorites, careerFavorites, sort, strategy, weights]);

  const runMatch = async () => {
    if (loading) return;
    setLoading(true); setError('');
    try {
      const data = await requestCareerMatch(input);
      setResults(data.results); setComputation(data.computation);
      const report: CareerMatchingReport = { version: 1, id: globalThis.crypto?.randomUUID?.() ?? `report-${Date.now()}`, createdAt: new Date().toISOString(), input, userProfile: buildUserCareerProfile(input), results: data.results, weightsVersion: 'career-weights-2026.11-v1', catalogVersion: CATALOG_VERSION, disclaimer: data.disclaimer };
      setCareerReports(current => [report, ...current].slice(0, 8));
      trackEvent('career_match_generated', { mode: `${industryId}:${categoryId || 'all'}:${strategy}`, status: data.computation });
    } catch (caught) { setError(caught instanceof Error ? caught.message : '匹配失败，请检查资料后重试。'); }
    finally { setLoading(false); }
  };
  const toggleFavorite = (id: string) => setCareerFavorites(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);
  const toggleCompare = (id: string) => {
    setCareerCompareIds(current => current.includes(id) ? current.filter(item => item !== id) : current.length >= 3 ? current : [...current, id]);
    trackEvent('career_compared', { careerId: id, count: careerCompareIds.length });
  };

  return <div className="space-y-7 pb-14">
    <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end"><div><p className="eyebrow">AI CAREER MATCH / {industries.find(item => item.id === industryId)?.name ?? '职业探索'}</p><h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">从自画像，到具体职业。</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/45">六大测评独立计算，个人兴趣与经历作为可追溯补充证据，规则引擎负责评分与排序，AI 只解释和规划。分数不是就业成功率。</p></div><div className="flex flex-wrap gap-2"><Link to="/careers/compare" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/65"><GitCompareArrows size={15} />职业对比 {careerCompareIds.length}/3</Link><Link to="/careers/report" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-white/65"><History size={15} />职业报告</Link></div></header>
    <Disclaimer />
    {!storageAvailable && <p className="rounded-xl border border-amber-300/20 p-3 text-xs text-amber-200">浏览器存储不可用，本次刷新后数据可能丢失。</p>}

    <section className="glass-panel rounded-3xl border-white/10">
      <div className="p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3"><div><p className="font-mono text-[9px] uppercase tracking-[.2em] text-[#6FFF00]">Step 01 / Target</p><h2 className="mt-2 text-lg font-medium">匹配输入</h2></div><BriefcaseBusiness className="text-white/20" /></div>
        <div className="mt-5"><h3 className="text-lg font-medium">先选行业与职业类别</h3><div className="mt-3 grid gap-3 sm:grid-cols-3">{industries.filter(item => item.enabled).map(item => <button type="button" key={item.id} aria-pressed={industryId === item.id} onClick={() => { setIndustryId(item.id); setCategoryId(''); setResults([]); }} className={clsx('rounded-2xl border p-4 text-left transition', industryId === item.id ? 'border-[#6FFF00]/35 bg-[#6FFF00]/10' : 'border-white/10 bg-white/[.02] hover:border-white/20')}><span className="flex items-center justify-between text-sm font-medium">{item.name}{industryId === item.id && <Check size={15} className="text-[#6FFF00]" />}</span><span className="mt-2 block text-[11px] leading-5 text-white/35">{item.description}</span></button>)}</div><div className="mt-3 flex flex-wrap gap-2"><button type="button" aria-pressed={!categoryId} onClick={() => setCategoryId('')} className={clsx('rounded-full border px-3 py-1.5 text-[11px]', !categoryId ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/40')}>全部职业 · {careerProfiles.filter(item => item.industryId === industryId).length}</button>{careerCategories.filter(category => category.industryId === industryId).map(category => <button type="button" key={category.id} aria-pressed={categoryId === category.id} onClick={() => setCategoryId(category.id)} className={clsx('rounded-full border px-3 py-1.5 text-[11px]', categoryId === category.id ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/40')}>{category.name} · {careerProfiles.filter(item => item.categoryId === category.id).length}</button>)}</div><p className="mt-3 text-[10px] text-white/25">行业之间独立计算，当前不会把未选择行业的职业混入结果；个人证据只在所选行业内匹配。</p></div>
      </div>
      <CareerProfileForm input={input} />
    </section>

    <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6"><div className="flex flex-col justify-between gap-4 md:flex-row md:items-end"><div><p className="font-mono text-[9px] uppercase tracking-[.2em] text-[#6FFF00]">Step 02 / Compute</p><h2 className="mt-2 text-lg font-medium">运行可解释匹配</h2><p className="mt-2 text-xs text-white/35">默认权重：性格 20% · 兴趣 20% · 能力 25% · 价值 15% · 工作方式 10% · 发展条件 10%</p></div><button type="button" disabled={loading} onClick={runMatch} className="inline-flex min-w-44 items-center justify-center gap-2 rounded-xl bg-[#6FFF00] px-5 py-3 text-sm font-semibold text-[#03102a] disabled:opacity-50">{loading ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}{loading ? '正在计算…' : results.length ? '重新计算匹配' : '生成职业匹配'}</button></div><div className="mt-5 flex flex-wrap gap-2"><select aria-label="匹配策略" className="field w-auto" value={strategy} onChange={event => setStrategy(event.target.value as MatchStrategy)}><option value="balanced">综合适配优先</option><option value="readiness">当前准备度优先</option><option value="potential">兴趣与潜力优先</option></select><select aria-label="结果排序" className="field w-auto" value={sort} onChange={event => setSort(event.target.value as typeof sort)}><option value="balanced">按综合适配排序</option><option value="readiness">按当前准备度排序</option><option value="potential">按发展潜力排序</option><option value="custom">自定义维度排序</option></select><button type="button" aria-pressed={onlyFavorites} onClick={() => setOnlyFavorites(value => !value)} className={clsx('inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs', onlyFavorites ? 'border-[#6FFF00]/30 text-[#6FFF00]' : 'border-white/10 text-white/45')}><Heart size={14} />只看收藏</button>{computation && <span className="self-center text-[10px] text-white/30">{computation === 'api' ? 'Node API 计算' : '接口不可用 · 本机同版算法降级'}</span>}</div>{sort === 'custom' && <div className="mt-5 grid gap-4 rounded-2xl border border-white/10 p-4 sm:grid-cols-2 lg:grid-cols-3">{(Object.keys(initialWeights) as MatchDimensionKey[]).map(key => <label key={key} className="text-[11px] text-white/50"><span className="flex justify-between"><span>{dimensionLabels[key]}</span><span className="font-mono text-[#6FFF00]">{weights[key]}%</span></span><input aria-label={`自定义${dimensionLabels[key]}权重`} type="range" min="0" max="50" step="5" value={weights[key]} onChange={event => setWeights(current => ({ ...current, [key]: Number(event.target.value) }))} className="mt-2 w-full accent-[#6FFF00]" /></label>)}</div>}{error && <p role="alert" className="mt-4 rounded-xl border border-rose-300/20 bg-rose-300/5 p-3 text-xs text-rose-200">{error}</p>}</section>

    {results.length > 0 ? <>
      <section className="glass-panel rounded-3xl border-white/10 p-5 sm:p-6">
        <div className="flex items-center gap-2"><BarChart3 size={17} className="text-[#6FFF00]" /><h2 className="text-sm font-medium">结果解读</h2></div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_1fr]">
          <div><div className="flex items-center gap-2"><BarChart3 size={17} className="text-[#6FFF00]" /><h3 className="text-sm font-medium">前三方向 · 六维对照</h3></div><MatchRadar results={results.slice(0, 3)} /></div>
          <div className="border-t border-white/10 pt-5 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0"><p className="font-mono text-[9px] tracking-[.2em] text-white/30">READINESS ≠ POTENTIAL</p><h3 className="mt-3 text-lg">兴趣高，不等于现在已准备好。</h3><p className="mt-3 text-sm leading-6 text-white/45">系统分别呈现适配、准备度、潜力与可行性。某项分数较低只代表当前证据不足或需要训练，不会自动否决职业方向。</p><div className="mt-5 space-y-3">{results.slice(0, 3).map(item => <Link key={item.careerId} to={`/careers/${item.careerId}`} className="flex items-center justify-between rounded-xl bg-white/[.035] px-4 py-3 text-xs transition hover:bg-white/[.06]"><span><strong className="font-medium">{item.careerName}</strong><span className="ml-2 text-white/30">准备度 {item.currentReadiness ?? '待补充'} · 潜力 {item.growthPotential ?? '待补充'}</span></span><ArrowRight size={14} className="text-[#6FFF00]" /></Link>)}</div></div>
        </div>
      </section>
      <section><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-medium">职业探索排行榜</h2><span className="font-mono text-[10px] text-white/30">{sortedResults.length} RESULTS</span></div>{sortedResults.length ? <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">{sortedResults.map(result => <CareerCard key={result.careerId} result={result} strategy={strategy} favorite={careerFavorites.includes(result.careerId)} compared={careerCompareIds.includes(result.careerId)} onFavorite={() => toggleFavorite(result.careerId)} onCompare={() => toggleCompare(result.careerId)} />)}</div> : <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-sm text-white/40">还没有收藏职业。点击职业卡片上的爱心即可加入。</div>}</section>
    </> : <section className="grid min-h-64 place-items-center rounded-3xl border border-dashed border-white/15 bg-white/[.015] p-8 text-center"><div><span className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#6FFF00]/10 text-[#6FFF00]"><RefreshCw size={24} /></span><h2 className="mt-5 text-lg font-medium">资料准备好后，开始真实计算</h2><p className="mt-2 text-sm text-white/35">无需先完成测评也可以计算；缺失维度会显示“待补充”并降低置信度。</p></div></section>}

    {careerReports.length > 0 && <section className="glass-panel rounded-3xl border-white/10 p-5"><div className="flex items-center gap-2"><Clock3 size={17} className="text-[#6FFF00]" /><h2 className="text-sm font-medium">本机历史报告</h2><span className="text-[10px] text-white/25">最多保留 8 份</span></div><div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{careerReports.slice(0, 4).map(report => <Link key={report.id} to={`/careers/report/${report.id}`} className="rounded-xl border border-white/10 p-3 transition hover:border-[#6FFF00]/25"><span className="block text-xs text-white/65">{report.results[0]?.careerName ?? '无结果'}</span><span className="mt-1 block text-[10px] text-white/25">{new Date(report.createdAt).toLocaleString('zh-CN')} · {report.results.length} 个职业</span></Link>)}</div></section>}
  </div>;
}

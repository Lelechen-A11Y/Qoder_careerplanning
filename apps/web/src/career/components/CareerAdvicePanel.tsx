import { LoaderCircle, MessageSquareText, RotateCcw, Sparkles, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { requestCareerAdvice } from '../careerClient';
import type { CareerAdvice, CareerMatchingInput } from '../types';
import { isStaticDemo } from '../../utils/deployment';

export default function CareerAdvicePanel({ careerId, input }: { careerId: string; input: CareerMatchingInput }) {
  const [advice, setAdvice] = useState<CareerAdvice | null>(null);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [degraded, setDegraded] = useState(false);
  const [error, setError] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const generate = async () => {
    if (loading) return;
    const controller = new AbortController(); abortRef.current = controller;
    setLoading(true); setError('');
    try {
      const data = await requestCareerAdvice(careerId, input, controller.signal, feedback);
      if (!controller.signal.aborted) { setAdvice(data.advice); setDegraded(data.degraded); }
    } catch (caught) { if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : '规划暂不可用。'); }
    finally { if (abortRef.current === controller) { abortRef.current = null; setLoading(false); } }
  };
  return <section className="glass-panel rounded-3xl border border-[#6FFF00]/15 p-5 sm:p-6"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="font-mono text-[9px] tracking-[.18em] text-[#6FFF00]">{isStaticDemo ? 'LOCAL RULES / STRUCTURED OUTPUT' : 'AI PLANNING / STRUCTURED OUTPUT'}</p><h2 className="mt-2 flex items-center gap-2 text-lg font-medium"><Sparkles size={18} />{isStaticDemo ? '职业规划解释' : 'AI 职业规划解释'}</h2><p className="mt-2 max-w-2xl text-xs leading-5 text-white/35">{isStaticDemo ? '当前静态演示版使用本地规则结合你的测评与约束生成建议，不发送模型请求，也不会生成真实 AI 内容。' : 'AI 接收脱敏后的维度、技能、差距和算法指标，不接收姓名、联系方式、地区或完整项目文本。它不能修改原始分数。'}</p></div><div className="flex gap-2">{loading ? <button type="button" onClick={() => abortRef.current?.abort()} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-xs text-white/55"><Square size={13} />停止</button> : <button type="button" onClick={generate} className="inline-flex items-center gap-2 rounded-xl bg-[#6FFF00] px-4 py-2.5 text-xs font-semibold text-[#03102a]">{advice ? <RotateCcw size={14} /> : <Sparkles size={14} />}{isStaticDemo ? advice ? '按反馈重新生成本地建议' : '生成本地规划建议' : advice ? '按反馈重新规划' : '生成 AI 规划'}</button>}</div></div>
    <label className="mt-5 block text-xs text-white/45"><span className="flex items-center gap-2"><MessageSquareText size={14} />反馈或目标（可选）</span><textarea className="field mt-2 min-h-20" maxLength={500} value={feedback} onChange={event => setFeedback(event.target.value)} placeholder="例如：我每周只有 5 小时，希望先做一个可展示项目。" /></label>
    <p className="mt-2 text-[10px] leading-5 text-white/25">{isStaticDemo ? '反馈仅用于本地规则调整，不会发送到模型，请勿填写敏感信息。' : '反馈会发送给模型，请勿填写姓名、联系方式等敏感信息。'}</p>
    {loading && <p className="mt-4 flex items-center gap-2 text-xs text-white/40"><LoaderCircle size={15} className="animate-spin" />正在生成并校验结构化建议…</p>}{error && <p role="alert" className="mt-4 text-xs text-rose-200">{error}</p>}
    {advice && !loading && <div className="mt-6 space-y-5"><div className="flex flex-wrap items-center gap-2 text-[10px]"><span className={`rounded-full border px-2.5 py-1 ${advice.source === 'ai' ? 'border-[#6FFF00]/25 text-[#6FFF00]' : 'border-amber-300/20 text-amber-100/60'}`}>{advice.source === 'ai' ? '真实模型输出 · 已通过 Schema 校验' : '规则型降级 · 非 AI 生成'}</span>{degraded && <span className="text-white/30">{isStaticDemo ? '静态演示版未连接模型服务' : '模型未配置、不可用或输出未通过校验'}</span>}</div><p className="text-sm leading-7 text-white/60">{advice.explanation}</p><div className="grid gap-4 md:grid-cols-2"><AdviceList title="核心优势" items={advice.advantages} /><AdviceList title="下一步优先级" items={advice.priorities} /><AdviceList title="实践项目" items={advice.projects} /><AdviceList title="求职准备" items={advice.jobPreparation} /></div><p className="text-[10px] leading-5 text-white/25">{advice.disclaimer}</p></div>}
  </section>;
}

function AdviceList({ title, items }: { title: string; items: string[] }) {
  return <div className="rounded-2xl border border-white/10 bg-white/[.025] p-4"><h3 className="text-xs font-medium text-white/65">{title}</h3><ul className="mt-3 space-y-2">{items.map((item, index) => <li key={`${index}-${item}`} className="text-[11px] leading-5 text-white/45">· {item}</li>)}</ul></div>;
}

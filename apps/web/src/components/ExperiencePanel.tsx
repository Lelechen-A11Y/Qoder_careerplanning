import { Check, Clock3, FlaskConical, LoaderCircle, Sparkles, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { streamExperienceFeedback } from '../agent/mentorClient';
import { trackEvent } from '../utils/analytics';
import { careerDetails } from '../data/productData';
import { useAppContext } from '../context/AppContext';
import { isStaticDemo, staticDemoMessage } from '../utils/deployment';
import type { AgentSource, Career, ExperienceRecord } from '../types';

export default function ExperiencePanel({ career }: { career: Career }) {
  const { experiences, setExperiences } = useAppContext();
  const previous = experiences.filter(record => record.careerId === career.id).at(-1);
  const [output, setOutput] = useState(previous?.output ?? '');
  const [energy, setEnergy] = useState<ExperienceRecord['energy']>(previous?.energy ?? 'neutral');
  const [crossed, setCrossed] = useState(previous?.crossedBottomLine ?? false);
  const [saved, setSaved] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackSources, setFeedbackSources] = useState<AgentSource[]>([]);
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');
  const abortRef = useRef<AbortController | null>(null);
  const task = careerDetails[career.id].microTask;

  useEffect(() => () => abortRef.current?.abort(), []);

  const askFeedback = async () => {
    if (isStaticDemo) { setFeedbackError(staticDemoMessage); return; }
    if (output.trim().length < 10 || feedbackBusy) return;
    setFeedbackBusy(true);
    trackEvent('ai_feedback_requested', { careerId: career.id });
    setFeedbackError('');
    setFeedback('');
    setFeedbackSources([]);
    const controller = new AbortController();
    abortRef.current = controller;
    let streamed = '';
    try {
      for await (const chunk of streamExperienceFeedback({ careerId: career.id, output: output.trim(), energy, crossedBottomLine: crossed }, controller.signal, undefined, setFeedbackSources)) {
        streamed += chunk;
        setFeedback(streamed);
      }
      if (!streamed) throw new Error('这次没有生成反馈，可以修改产出后再试。');
    } catch (error) {
      if (controller.signal.aborted) return;
      setFeedbackError(error instanceof Error ? error.message : '反馈生成失败，请重试。');
    } finally {
      abortRef.current = null;
      setFeedbackBusy(false);
    }
  };

  return <section className="surface p-6 sm:p-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><span className="eyebrow flex items-center gap-2"><FlaskConical size={16} />先试一下</span><span className="flex items-center gap-2 text-xs text-slate-500"><Clock3 size={14} />建议 {task.minutes} 分钟</span></div>
    <h3 className="mt-4 text-xl font-semibold">{task.brief}</h3><p className="mt-2 text-sm text-slate-500">{career.title} · 不求标准答案，记录你做这件事的真实感受。</p>
    <pre className="my-5 whitespace-pre-wrap rounded-2xl bg-slate-950 p-5 font-sans text-sm leading-7 text-slate-300">{task.material}</pre>
    <ol className="space-y-2 text-sm leading-6 text-slate-600">{task.steps.map((step, index) => <li key={step}>{index + 1}. {step}</li>)}</ol>
    <label className="mt-6 block text-sm font-medium">体验产出<textarea value={output} onChange={event => { setOutput(event.target.value); setSaved(false); setFeedback(''); setFeedbackError(''); }} placeholder={task.deliverable} rows={4} className="field mt-3" /></label>
    <fieldset className="mt-5"><legend className="text-sm font-medium">做完后的精力状态</legend><div className="mt-3 flex flex-wrap gap-2">{([['energized', '更有投入感'], ['neutral', '可以接受'], ['drained', '明显被消耗']] as const).map(([value, label]) => <label key={value} className={`cursor-pointer rounded-xl border px-4 py-3 text-sm ${energy === value ? 'border-teal-600 bg-teal-50' : 'border-slate-200'}`}><input type="radio" name={`energy-${career.id}`} checked={energy === value} onChange={() => { setEnergy(value); setSaved(false); }} className="mr-2 accent-teal-700" />{label}</label>)}</div></fieldset>
    <label className="mt-5 flex items-center gap-3 text-sm text-slate-600"><input type="checkbox" checked={crossed} onChange={event => { setCrossed(event.target.checked); setSaved(false); }} className="size-4 accent-rose-600" />这次任务触碰了我的底线</label>
    <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="flex items-center gap-2 text-sm font-medium"><Sparkles size={15} className="text-teal-700" />AI 体验反馈</p><p className="mt-1 text-xs leading-5 text-slate-500">{isStaticDemo ? '静态演示版未启用 AI 反馈，体验内容仍可保存在本机。' : '只分析这份产出，不替你决定职业，也不作就业预测。'}</p></div>{feedbackBusy ? <button type="button" onClick={() => abortRef.current?.abort()} className="button-secondary"><Square size={13} />停止生成</button> : <button type="button" disabled={isStaticDemo || output.trim().length < 10} onClick={() => void askFeedback()} className="button-secondary disabled:cursor-not-allowed disabled:opacity-40"><Sparkles size={14} />{isStaticDemo ? '静态演示不可用' : '获取反馈'}</button>}</div>
      {feedbackBusy && !feedback && <p className="mt-4 flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={14} className="animate-spin" />正在核对任务与产出…</p>}
      {feedback && <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{feedback}</p>}
      {feedbackSources.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{feedbackSources.map(source => <span key={source.id} title={`${source.sourceName} · ${source.asOf}`} className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-400">来源 · {source.title}</span>)}</div>}
      {feedbackError && <p role="alert" className="mt-3 text-xs leading-5 text-rose-700">{feedbackError}</p>}
    </div>
    <div className="mt-6 flex flex-wrap items-center gap-4"><button type="button" disabled={output.trim().length < 10} onClick={() => { setExperiences(records => [...records, { careerId: career.id, output: output.trim(), energy, crossedBottomLine: crossed, createdAt: new Date().toISOString() }]); setSaved(true); trackEvent('experience_saved', { careerId: career.id, energy }); }} className="button-primary disabled:cursor-not-allowed disabled:opacity-40"><Check size={16} />保存体验证据</button><span role="status" className="text-xs text-slate-500">{saved ? '已保存到我的资产' : '至少记录 10 个字再保存'}</span></div>
  </section>;
}

import { ArrowRight, Eraser, LoaderCircle, Send, ShieldCheck, Sparkles, Square, UserRound } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { streamMentorReply, type MentorProfilePayload, type MentorTurn } from '../agent/mentorClient';
import { useAppContext } from '../context/AppContext';
import { bottomLineLabels, preferenceLabels } from '../data/productData';
import { getData, saveData } from '../utils/storage';
import type { AgentMessage, UserProfile } from '../types';

const STORAGE_KEY = 'pathmap-mentor-thread';

const starters = [
  '我是软件工程大二，绩点不高，考研还是秋招？',
  '双非本科想进大厂，现实吗？',
  '家里条件一般，该不该选一个稳定但不喜欢的方向？',
  '我现在这个专业，五年后还有人要吗？',
];

function toPayload(profile: UserProfile): MentorProfilePayload {
  return {
    major: profile.major || undefined,
    stage: profile.stage || undefined,
    schoolTier: profile.schoolTier || undefined,
    scoreRange: profile.scoreRange || undefined,
    subjects: profile.subjects || undefined,
    strengths: profile.strengths || undefined,
    decisionGoal: profile.decisionGoal || undefined,
    budget: profile.budget || undefined,
    weeklyHours: profile.weeklyHours,
    preferences: profile.preferences.length ? profile.preferences.map(item => preferenceLabels[item] ?? item) : undefined,
    bottomLines: profile.bottomLines.length ? profile.bottomLines.map(item => bottomLineLabels[item] ?? item) : undefined,
  };
}

export default function Mentor() {
  const { userProfile } = useAppContext();
  const [messages, setMessages] = useState<AgentMessage[]>(() => getData<AgentMessage[]>(STORAGE_KEY, []));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const payload = toPayload(userProfile);
  const hasProfile = Boolean(payload.major || payload.stage);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const ask = async (value: string) => {
    const content = value.trim();
    if (!content || busy) return;
    setError(null);
    setQuestion('');
    setBusy(true);

    const userMessage: AgentMessage = { id: crypto.randomUUID(), role: 'user', content, createdAt: new Date().toISOString() };
    const draft: AgentMessage = { id: crypto.randomUUID(), role: 'assistant', content: '', createdAt: new Date().toISOString() };
    const history = [...messages, userMessage];
    setMessages([...history, draft]);

    const turns: MentorTurn[] = history.slice(-16).map(item => ({ role: item.role, content: item.content }));
    const controller = new AbortController();
    abortRef.current = controller;
    let streamed = '';

    try {
      for await (const chunk of streamMentorReply(turns, payload, controller.signal)) {
        streamed += chunk;
        setMessages(previous => previous.map(item => (item.id === draft.id ? { ...item, content: streamed } : item)));
      }
      if (!streamed) throw new Error('这次没生成出内容，再问一次试试。');
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : '回答出错了，请重试。';
      setError(message);
      setMessages(previous => previous.map(item => (item.id === draft.id ? { ...item, content: streamed || '（这次没有生成回答）' } : item)));
    } finally {
      abortRef.current = null;
      setBusy(false);
      const settled = streamed ? history.concat({ ...draft, content: streamed }) : history;
      saveData(STORAGE_KEY, settled.slice(-20));
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void ask(question);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void ask(question);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs tracking-[0.18em] text-teal-700"><Sparkles size={14} />PATHMAP MENTOR / 05</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">雪峰视角 · 生涯参谋</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">用张雪峰公开言论里提炼的思维框架帮你看长远：先看中间那 50% 的人过成什么样，再决定今天往哪走。</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => { setMessages([]); saveData(STORAGE_KEY, []); setError(null); }} className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs text-slate-600 hover:border-teal-500 hover:text-teal-700">
            <Eraser size={13} />清空对话
          </button>
        )}
      </div>

      <div className="mt-5 flex gap-3 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-xs leading-6 text-amber-900">
        <ShieldCheck size={16} className="mt-0.5 shrink-0" />
        <p>这是基于公开言论提炼的风格模拟，不是张雪峰本人，也不代表他的真实观点。它会给你明确判断，但不会编造就业率、薪资、分数线这类数字，也不替你做最终决定。涉及录取、薪资承诺时，请以官方信息和招聘原帖为准。</p>
      </div>

      {hasProfile ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-slate-600">已带入你的画像</span>
          {[payload.major, payload.stage, payload.schoolTier].filter(Boolean).map(item => <span key={item} className="rounded-full border border-slate-300 px-2.5 py-1">{item}</span>)}
          {payload.bottomLines?.map(item => <span key={item} className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-700">{item}</span>)}
        </div>
      ) : (
        <p className="mt-3 text-xs leading-6 text-slate-500">还没填画像。填过「知己」问卷，参谋会自动带上你的专业、阶段和底线，回答会具体很多。<Link to="/survey" className="ml-1 inline-flex items-center gap-1 text-teal-700 hover:underline">去填画像<ArrowRight size={12} /></Link></p>
      )}

      <div className="mt-6 rounded-3xl bg-[#111c2e] p-4 text-white shadow-xl sm:p-6">
        <div className="max-h-[58svh] space-y-4 overflow-y-auto pr-1">
          {!messages.length && (
            <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
              <p className="text-sm text-slate-300">别急着问「我这个专业好不好」。先挑一句，或者直接说你现在卡在哪。</p>
              <div className="mt-3 flex flex-col gap-2">
                {starters.map(prompt => (
                  <button key={prompt} type="button" onClick={() => void ask(prompt)} disabled={busy} className="rounded-xl border border-white/10 px-3 py-2 text-left text-xs leading-5 text-slate-300 transition hover:border-teal-300/50 hover:text-teal-100 disabled:opacity-40">{prompt}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map(message => (
            <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-teal-300/10 text-teal-200"><Sparkles size={14} /></span>}
              <div className={`max-w-[88%] rounded-2xl p-4 ${message.role === 'user' ? 'bg-teal-300 text-slate-950' : 'border border-white/10 bg-white/[.045]'}`}>
                {message.role === 'assistant' && !message.content
                  ? <p className="flex items-center gap-2 text-sm text-slate-400"><LoaderCircle size={14} className="animate-spin" />正在组织回答…</p>
                  : <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>}
              </div>
              {message.role === 'user' && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-slate-300"><UserRound size={14} /></span>}
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/30 bg-rose-400/10 px-3 py-2 text-xs leading-5 text-rose-200">
            <span>{error}</span>
            {error.includes('DEEPSEEK_API_KEY') && <span className="text-rose-100/70">在 apps/web/.env.local 里填 key，重启 dev。</span>}
          </div>
        )}

        <form onSubmit={submit} className="mt-4 flex items-end gap-2 border-t border-white/10 pt-4">
          <textarea
            value={question}
            onChange={event => setQuestion(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={500}
            placeholder="比如：我妈让我考公，我自己想先工作两年，怎么权衡？"
            className="min-h-[52px] min-w-0 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-teal-300/50"
          />
          {busy
            ? <button type="button" onClick={() => abortRef.current?.abort()} aria-label="停止生成" className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"><Square size={14} /></button>
            : <button type="submit" disabled={!question.trim()} aria-label="发送问题" className="grid size-11 shrink-0 place-items-center rounded-xl bg-teal-300 text-slate-950 hover:bg-teal-200 disabled:opacity-40"><Send size={16} /></button>}
        </form>
        <p className="mt-2 text-center text-[10px] leading-5 text-slate-500">Enter 发送，Shift + Enter 换行。对话只存在这台电脑的浏览器里，刷新不丢，清空即删。参谋不给数字、不做保证，决定权在你。</p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-700">它擅长什么</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">判断一个选择经不经得起社会筛选、算机会成本、把「要不要」拆成「先验证什么」、帮你把话说清楚给家里人听。</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-700">它不会做什么</p>
          <p className="mt-2 text-xs leading-6 text-slate-500">不报具体就业率和薪资数字、不保你上岸、不替你填志愿、不推荐付费机构。需要真实数据时，它会让你把查到的材料发给它一起判断。</p>
        </div>
      </div>
    </div>
  );
}

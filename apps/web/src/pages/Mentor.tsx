import { ArrowRight, Eraser, LoaderCircle, Send, ShieldCheck, Sparkles, Square, UserRound } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import FormError from '../components/FormError';
import { streamMentorReply, type MentorProfilePayload, type MentorTurn } from '../agent/mentorClient';
import { toAssessmentAgentContext } from '../assessment/agentPayload';
import { mentorLayers, mentorModes, type MentorLayer, type MentorMode } from '../agent/mentorModes';
import { routeMentorTeam, type MentorRouteMetadata, type MentorScenarioId } from '../agent/mentorCatalog';
import { useAppContext } from '../context/AppContext';
import { bottomLineLabels, getDecisionScenario, getLifeStageLabel, preferenceLabels } from '../data/productData';
import { getData, saveData } from '../utils/storage';
import { isStaticDemo, staticDemoMessage } from '../utils/deployment';
import type { AgentMessage, UserProfile } from '../types';

const STORAGE_KEY = 'pathmap-mentor-thread';

const scenarioStarters: Record<MentorScenarioId, string[]> = {
  'college-entrance': ['学校、专业、城市怎么排？先给我三条路线。', '父母想让我回县城，但我不甘心，怎么算这笔账？'],
  employment: ['我不知道该投什么岗位，先给我三个方向和硬门槛。', '我喜欢追星，也能写能剪，哪些新媒体岗位值得试？'],
  'public-service': ['考公还是考编，地区和岗位层级怎么选？', '最多备考几年，考不上后的第一退路是什么？'],
  postgraduate: ['考研还是直接就业，把投入和失败预案列出来。', '我是不是该用读研再拖两年，舒伯会怎么判断阶段任务？'],
  'three-way': ['考公、考研、就业三选一，给我主路径、保底和时间节点。', '三条路都想要，但只能选一条，怎么避免押错？'],
  general: ['我现在很迷茫，但不知道具体卡在哪。', '怎么判断一个选择是事实问题，还是价值冲突？'],
};

const starters = [
  '学校、专业、城市怎么排？先给我三条路线。',
  '我不知道该投什么岗位，先给我三个方向和硬门槛。',
  '考公最多备考几年，考不上后的第一退路是什么？',
  '考研还是直接就业，把投入和失败预案列出来。',
];

function toPayload(profile: UserProfile): MentorProfilePayload {
  return {
    major: profile.major || undefined,
    stage: profile.stage ? getLifeStageLabel(profile.stage) : undefined,
    schoolTier: profile.schoolTier || undefined,
    scoreRange: profile.scoreRange || undefined,
    subjects: profile.subjects || undefined,
    strengths: profile.strengths || undefined,
    decisionGoal: profile.decisionScenario ? getDecisionScenario(profile.decisionScenario)?.title : undefined,
    decisionScenario: profile.decisionScenario,
    deadline: profile.deadline || undefined,
    workStyle: profile.workStyle || undefined,
    budget: profile.budget || undefined,
    weeklyHours: profile.weeklyHours,
    preferences: profile.preferences.length ? profile.preferences.map(item => preferenceLabels[item] ?? item) : undefined,
    bottomLines: profile.bottomLines.length ? profile.bottomLines.map(item => bottomLineLabels[item] ?? item) : undefined,
  };
}

export default function Mentor() {
  const { userProfile, assessmentReport } = useAppContext();
  const [messages, setMessages] = useState<AgentMessage[]>(() => getData<AgentMessage[]>(STORAGE_KEY, []));
  const [question, setQuestion] = useState('');
  const [busy, setBusy] = useState(false);
  const [scenario, setScenario] = useState<MentorMode>('auto');
  const [layer, setLayer] = useState<MentorLayer>('auto');
  const [targetRole, setTargetRole] = useState('');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  const payload: MentorProfilePayload = { ...toPayload(userProfile), targetRole: targetRole.trim() || undefined, assessment: assessmentReport ? toAssessmentAgentContext(assessmentReport) : undefined, scenario, layer };
  const previewRoute = routeMentorTeam({ message: question, history: messages.slice(-6), profile: payload, scenario, layer });
  const visibleStarters = scenario === 'auto' ? starters : scenarioStarters[scenario];
  const hasProfile = Boolean(payload.major || payload.targetRole || payload.stage || payload.assessment);

  useEffect(() => {
    chatRef.current?.scrollTo({ top: chatRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);
  useEffect(() => () => { abortRef.current?.abort(); }, []);

  const ask = async (value: string) => {
    const content = value.trim();
    if (isStaticDemo) { setError(staticDemoMessage); return; }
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
    let routedSkill: { id: string; label: string } | undefined;
    let routedRoute: MentorRouteMetadata | undefined;
    let routedResearch: AgentMessage['research'];
    let routedSources: AgentMessage['sources'];

    try {
      for await (const chunk of streamMentorReply(turns, payload, controller.signal, (id, label, metadata) => {
        routedSkill = { id, label };
        routedRoute = metadata;
        setMessages(previous => previous.map(item => item.id === draft.id ? { ...item, agentSkillId: id, agentSkillLabel: label, scenario: metadata?.scenario, scenarioLabel: metadata?.scenarioLabel, layers: metadata?.layers, mentors: metadata?.mentors } : item));
      }, sources => {
        routedSources = sources;
        setMessages(previous => previous.map(item => item.id === draft.id ? { ...item, sources } : item));
      }, research => {
        routedResearch = research;
        setMessages(previous => previous.map(item => item.id === draft.id ? { ...item, research } : item));
      })) {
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
      const settled = streamed ? history.concat({ ...draft, content: streamed, sources: routedSources, research: routedResearch, agentSkillId: routedSkill?.id, agentSkillLabel: routedSkill?.label, scenario: routedRoute?.scenario, scenarioLabel: routedRoute?.scenarioLabel, layers: routedRoute?.layers, mentors: routedRoute?.mentors }) : history;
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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs tracking-[0.18em] text-[#6FFF00]"><Sparkles size={14} />PATHMAP MENTOR / 05</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">多导师 · 生涯参谋</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{isStaticDemo ? '当前公开站点为静态演示版，可查看导师能力边界与本地对话历史；AI 对话需要服务端支持，暂未启用。' : '固定导师先算清信息、规则、成本和风险；再按你的专业或目标岗位检索领域人物的公开方法，交叉验证后再给出下一步。'}</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => { setMessages([]); saveData(STORAGE_KEY, []); setError(null); }} className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-2 text-xs text-slate-300 hover:border-[#6FFF00]/50 hover:text-[#6FFF00]">
            <Eraser size={13} />清空对话
          </button>
        )}
      </header>

      <div className="glass-panel mt-5 grid gap-4 rounded-2xl border border-white/10 p-4 sm:grid-cols-2">
        <div className="flex gap-3 rounded-2xl border border-amber-300/25 bg-amber-400/5 p-4 text-xs leading-6 text-amber-100/80 sm:col-span-2">
          <ShieldCheck size={16} className="mt-0.5 shrink-0" />
          <p>固定导师与领域人物都只模拟公开表达中的分析方法，不是任何本人，也不代表其真实观点。领域人物来自联网检索，不构成官方权威排名；未配置检索或资料不足时会明确降级。默认先算账定路，出现“我不甘心”“家里逼我”等信号才加入安顿层。它不会编造就业率、薪资、分数线，也不替你做最终决定。</p>
        </div>
        <label className="block text-xs font-medium text-slate-700">决策场景
          <select aria-label="选择导师场景" value={scenario} onChange={event => setScenario(event.target.value as MentorMode)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#08132b] px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#6FFF00]/60">
            {mentorModes.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <span className="mt-1 block text-[11px] leading-5 text-slate-500">{mentorModes.find(option => option.value === scenario)?.description}</span>
        </label>
        <label className="block text-xs font-medium text-slate-700">分析层级
          <select aria-label="选择导师分析层级" value={layer} onChange={event => setLayer(event.target.value as MentorLayer)} className="mt-2 w-full rounded-xl border border-white/15 bg-[#08132b] px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#6FFF00]/60">
            {mentorLayers.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <span className="mt-1 block text-[11px] leading-5 text-slate-500">{mentorLayers.find(option => option.value === layer)?.description}</span>
        </label>
        <label className="block text-xs font-medium text-slate-700 sm:col-span-2">目标岗位 / 就业方向（可选）
          <input value={targetRole} onChange={event => setTargetRole(event.target.value)} maxLength={60} aria-label="目标岗位或就业方向" placeholder="例如：新媒体运营、前端工程师、产品经理" className="mt-2 w-full rounded-xl border border-white/15 bg-[#08132b] px-3 py-2 text-xs text-slate-200 outline-none placeholder:text-slate-400 focus:border-[#6FFF00]/60" />
          <span className="mt-1 block text-[11px] leading-5 text-slate-500">填写后会结合画像中的专业，检索该方向代表人物的访谈、论文或公开分享；不会抓取任何私人提示词。</span>
        </label>
        <div className="sm:col-span-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-medium text-slate-700">本轮阵容预览 · {previewRoute.scenario.label}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {previewRoute.mentors.map(mentor => <span key={mentor.id} title={mentor.expertise} className={`rounded-full border px-2.5 py-1 text-[11px] ${mentor.layer === 'inner' ? 'border-violet-300/30 bg-violet-400/10 text-violet-200' : 'border-[#6FFF00]/20 bg-[#6FFF00]/5 text-lime-200'}`}>{mentor.name} · {mentor.layer === 'inner' ? '安顿' : '算账'}</span>)}
          </div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">{previewRoute.innerTriggered ? '已加入第二层：先完成算账分析，再处理情绪与价值冲突。' : '当前只启用算账层。随着你输入问题，家庭或情绪信号可能触发额外导师。'}</p>
          {(payload.major || payload.targetRole) && <p className="mt-1 text-[11px] leading-5 text-teal-700">领域研究：{payload.targetRole || payload.major}{payload.major && payload.targetRole ? ` · 结合专业 ${payload.major}` : ''}。发送时尝试联网检索，结果与来源会显示在回答中。</p>}
        </div>
      </div>

      {hasProfile ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="rounded-full bg-slate-200/70 px-2.5 py-1 text-slate-600">已带入你的画像</span>
          {assessmentReport && <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-teal-800">职业测评 · {assessmentReport.dimensions.length} 个维度</span>}
          {[payload.major, payload.targetRole, payload.stage, payload.schoolTier].filter(Boolean).map(item => <span key={item} className="rounded-full border border-slate-300 px-2.5 py-1">{item}</span>)}
          {payload.bottomLines?.map(item => <span key={item} className="rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-rose-700">{item}</span>)}
        </div>
      ) : (
        <p className="mt-3 text-xs leading-6 text-slate-500">还没填画像。填过「知己」问卷，参谋会自动带上你的专业、阶段和底线，回答会具体很多。<Link to="/survey" className="ml-1 inline-flex items-center gap-1 text-[#6FFF00] hover:underline">去填画像<ArrowRight size={12} /></Link></p>
      )}

      <div className="liquid-glass mt-6 rounded-3xl border border-white/10 bg-[#07133d]/70 p-4 text-white shadow-xl sm:p-6">
        <div ref={chatRef} className="max-h-[58svh] space-y-4 overflow-y-auto pr-1">
          {!messages.length && (
            <div className="rounded-2xl border border-white/10 bg-white/[.04] p-4">
              {isStaticDemo ? <>
                <p className="text-sm text-slate-300">AI 导师暂未在静态演示版中开放。</p>
                <p className="mt-2 text-xs leading-6 text-slate-400">{staticDemoMessage}</p>
                <Link to="/survey" className="mt-4 inline-flex items-center gap-1 text-xs text-[#6FFF00] hover:underline">继续完善我的画像<ArrowRight size={12} /></Link>
              </> : <>
                <p className="text-sm text-slate-300">别急着问「我这个专业好不好」。先挑一句，或者直接说你现在卡在哪。</p>
                <div className="mt-3 flex flex-col gap-2">
                  {visibleStarters.map(prompt => (
                    <button key={prompt} type="button" onClick={() => void ask(prompt)} disabled={busy} className="rounded-xl border border-white/10 px-3 py-2 text-left text-xs leading-5 text-slate-300 transition hover:border-[#6FFF00]/50 hover:text-[#EFF4FF] disabled:opacity-40">{prompt}</button>
                  ))}
                </div>
              </>}
            </div>
          )}

          {messages.map(message => (
            <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#6FFF00]/10 text-[#6FFF00]"><Sparkles size={14} /></span>}
              <div className={`max-w-[88%] rounded-2xl p-4 ${message.role === 'user' ? 'bg-[#6FFF00] text-[#03102a]' : 'border border-white/10 bg-white/[.045]'}`}>
                {message.role === 'assistant' && (message.scenarioLabel || message.agentSkillLabel || message.mentors?.length) && (
                  <div className="mb-2 space-y-1.5">
                    <p className="text-[10px] tracking-wide text-[#6FFF00]">{message.scenarioLabel || message.agentSkillLabel}{message.layers?.length ? ` · ${message.layers.map(item => item === 'practical' ? '算账定路' : '安顿内心').join(' + ')}` : ''}</p>
                    {Boolean(message.mentors?.length) && <div className="flex flex-wrap gap-1">{message.mentors?.map(mentor => <span key={mentor.id} className={`rounded-md border px-1.5 py-0.5 text-[9px] ${mentor.layer === 'inner' ? 'border-violet-300/30 bg-violet-400/10 text-violet-200' : 'border-[#6FFF00]/20 bg-[#6FFF00]/5 text-lime-200'}`}>{mentor.name}</span>)}</div>}
                    {message.research?.status === 'completed' && <div className="flex flex-wrap items-center gap-1 text-[9px] text-amber-200"><span className="mr-1">领域人物</span>{message.research.figures.map(figure => <span key={figure.id} title={`${figure.role}：${figure.perspective}`} className="rounded-md border border-amber-300/30 bg-amber-300/10 px-1.5 py-0.5">{figure.name}</span>)}</div>}
                    {message.research && message.research.status !== 'not-applicable' && message.research.notice && <p className="text-[9px] leading-4 text-slate-400">{message.research.notice}</p>}
                  </div>
                )}
                {message.role === 'assistant' && !message.content
                  ? <p className="flex items-center gap-2 text-sm text-slate-400"><LoaderCircle size={14} className="animate-spin" />{payload.major || payload.targetRole ? '正在检索领域人物并组织回答…' : '正在组织回答…'}</p>
                  : <p className="whitespace-pre-wrap text-sm leading-7">{message.content}</p>}
                {message.role === 'assistant' && Boolean(message.sources?.length) && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">{message.sources?.map(source => source.url ? <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer" title={`${source.sourceName} · ${source.asOf} · ${source.scope}`} className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-slate-300 underline decoration-white/20 underline-offset-2 hover:text-white">来源 · {source.title}</a> : <span key={source.id} title={`${source.sourceName} · ${source.asOf} · ${source.scope}`} className="rounded-md bg-white/5 px-2 py-1 text-[10px] text-slate-400">来源 · {source.title}</span>)}</div>}
              </div>
              {message.role === 'user' && <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/10 text-slate-300"><UserRound size={14} /></span>}
            </div>
          ))}
        </div>

        <FormError message={error ?? undefined} />
        {error?.includes('DEEPSEEK_API_KEY') && <p className="mt-2 text-xs text-rose-100/70">在 apps/web/.env.local 里填 key，重启 dev。</p>}

        {isStaticDemo ? <div className="mt-4 rounded-2xl border border-amber-300/20 bg-amber-400/5 p-4 text-xs leading-6 text-amber-100/80">静态演示版不发送导师对话。你仍可完成问卷、测评、职业匹配、微体验记录和本地报告导出。</div> : <>
          <form onSubmit={submit} className="mt-4 flex items-end gap-2 border-t border-white/10 pt-4">
            <textarea
              value={question}
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              maxLength={500}
              placeholder="比如：我妈让我考公，我自己想先工作两年，怎么权衡？"
              className="min-h-[52px] min-w-0 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm leading-6 text-white outline-none placeholder:text-slate-500 focus:border-[#6FFF00]/50"
            />
            {busy
              ? <button type="button" onClick={() => abortRef.current?.abort()} aria-label="停止生成" className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-slate-200 hover:bg-white/20"><Square size={14} /></button>
              : <button type="submit" disabled={!question.trim()} aria-label="发送问题" className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#6FFF00] text-[#03102a] hover:bg-white disabled:opacity-40"><Send size={16} /></button>}
          </form>
          <p className="mt-2 text-center text-[10px] leading-5 text-slate-500">Enter 发送，Shift + Enter 换行。对话只存在这台电脑的浏览器里，刷新不丢，清空即删。参谋不给数字、不做保证，决定权在你。</p>
        </>}
      </div>

      <div className="glass-panel mt-6 rounded-3xl border border-white/10 p-6">
        <h2 className="text-sm font-semibold text-slate-800">能力边界</h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-700">它擅长什么</p>
            <p className="mt-2 text-xs leading-6 text-slate-500">把张雪峰的就业倒推、陆铭的城市与产业视角、韦伯的组织规则、霍兰德的兴趣匹配，与你在目标方向检索到的代表人物公开方法放在一起，标出分歧和证据，再综合成可执行下一步。</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-700">它不会做什么</p>
            <p className="mt-2 text-xs leading-6 text-slate-500">不把尼采、叔本华、巴菲特硬套给所有学生；不抓取私人提示词、不冒充人物本人、不把检索摘要包装成官方排名，不编市场数字、不保上岸、不替你填志愿、不推荐付费机构。</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { useAppContext } from '../context/AppContext';
import { careers, questionnaire } from '../data/mockData';
import { scenarios } from '../data/productData';
import { calculateProgress } from '../utils/ruleEngine';
import type { UserProfile } from '../types';

const stages = ['高中阶段', '大学阶段', '求职准备中', '已工作'];
// 修改点 1：null=未作答；[]=明确无底线；非空数组=具体选择。
type QuestionAnswer = string[] | null;

function initialAnswers(userProfile: UserProfile): Record<string, QuestionAnswer> {
  return Object.fromEntries(questionnaire.map(question => {
    if (question.id === 'bottom-lines') {
      return [question.id, userProfile.bottomLinesAnswered || userProfile.bottomLines.length > 0
        ? [...userProfile.bottomLines] : null];
    }
    const values = question.id === 'work-style' ? userProfile.workStyle ? [userProfile.workStyle] : []
      : userProfile.preferences.filter(value => question.options?.some(option => option.value === value));
    return [question.id, values.length ? values : null];
  }));
}

export default function Survey() {
  const navigate = useNavigate();
  const { userProfile, setUserProfile, setAvailableCareers, setProgress, selectedScenario, setSelectedCareerIds } = useAppContext();
  const scenario = scenarios.find(item => item.id === selectedScenario) ?? scenarios[1];
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<UserProfile>({ ...userProfile, stage: userProfile.stage || scenario.stage, decisionGoal: selectedScenario });
  // 修改点 2：Context 已惰性读取并校验 localStorage；只初始化一次，避免 effect 覆盖正在填写的答案。
  const [answers, setAnswers] = useState<Record<string, QuestionAnswer>>(() => initialAnswers(userProfile));
  const [validationMessage, setValidationMessage] = useState('');
  const reduce = useReducedMotion();
  const total = questionnaire.length + 4;
  const question = step >= 4 ? questionnaire[step - 4] : undefined;
  const last = step === total - 1;
  const selected = question ? answers[question.id] ?? null : null;
  const ready = step === 0 ? Boolean(draft.major.trim()) : step === 1 ? Boolean(draft.stage) : step === 2 ? Boolean(draft.deadline) : step === 3 ? true : last ? selected !== null : Boolean(selected?.length);
  const update = (field: keyof UserProfile, value: string | number | undefined) => setDraft(current => ({ ...current, [field]: value }));
  // 修改点 3：数组接口保持兼容，通过标记避免未完成问卷被误判为“无底线”。
  const profile = (): UserProfile => ({ ...draft, major: draft.major.trim(), bottomLines: answers['bottom-lines'] ?? [], bottomLinesAnswered: answers['bottom-lines'] !== null, preferences: [...(answers['work-values'] ?? []), ...(answers.interests ?? [])], workStyle: answers['work-style']?.[0] });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // 修改点 4：未作答不能静默保存为空数组，明确提示后等待选择。
    if (!ready || (last && answers['bottom-lines'] === null)) {
      setValidationMessage(last ? '请选择一项底线，或选择“目前没有明确底线”。' : '先回答这一题，我们再往下走。');
      return;
    }
    setValidationMessage('');
    setUserProfile(profile());
    if (!last) { setStep(step + 1); return; }
    setProgress(calculateProgress(profile())); setAvailableCareers(careers); setSelectedCareerIds([]); navigate('/explore');
  };
  const toggle = (value: string) => {
    if (!question) return;
    setValidationMessage('');
    setAnswers(current => {
      const previous = current[question.id];
      // 修改点 5：“无底线”用 [] 表示；取消最后一项恢复 null，不自动替用户作答。
      if (value === 'none') return { ...current, [question.id]: previous?.length === 0 ? null : [] };
      const values = previous ?? [];
      const next = question.type === 'single' ? [value]
        : values.includes(value) ? values.filter(item => item !== value) : [...values, value];
      return { ...current, [question.id]: next.length ? next : null };
    });
  };
  const options = step === 1 ? stages.map(value => ({ value, label: value })) : [...(question?.options ?? []), ...(last ? [{ value: 'none', label: '目前没有明确底线，先通过体验确认' }] : [])];
  const titles = ['你正在学习什么，或擅长什么？', '此刻，你站在人生的哪一站？', '你最晚需要在什么时候做决定？', '结合你的现状，给自己排个雷'];
  const optionalFields = [['subjects', '选科组合', '例如：物化生'], ['strengths', '优势学科 / 技能', '例如：生物、写作'], ['scoreRange', '成绩区间', '可不填'], ['schoolTier', '学校背景', '可不填，仅供沟通参考']] as const;
  return <div className="min-h-[calc(100svh-5rem)] bg-[radial-gradient(ellipse_at_90%_0%,#25443f_0%,#101c24_60%)] px-6 py-10 sm:py-16"><form onSubmit={submit} className="mx-auto max-w-3xl pb-28">
    <div className="mb-8 flex items-center justify-between"><button type="button" onClick={() => step ? setStep(step - 1) : navigate('/')} className="flex items-center gap-2 text-sm text-slate-400 hover:text-white"><ArrowLeft size={16} />返回</button><span className="text-xs tracking-widest text-teal-300">01 / 知己</span></div>
    <p className="mb-5 text-xs leading-6 text-slate-400">{scenario.title} · {scenario.goal}</p>
    <div className="flex gap-2" aria-label={`第 ${step + 1} 题，共 ${total} 题`}>{Array.from({ length: total }, (_, index) => <div key={index} className={clsx('h-2 flex-1 rounded-full transition-colors', index < step ? 'bg-brand-300' : index === step ? 'bg-brand-200 ring-2 ring-brand-200/20' : 'bg-slate-700')} />)}</div>
    <AnimatePresence mode="wait" initial={false}><motion.section key={step} initial={{ opacity: 0, x: reduce ? 0 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -20 }} transition={{ duration: .2 }} className="mt-10">
      <p className="font-mono text-xs tracking-widest text-slate-500">QUESTION {String(step + 1).padStart(2, '0')} / {total}</p><h1 className="mt-5 text-heading-2 sm:text-heading-1">{titles[step] ?? question?.prompt}</h1>
      <p className="mb-8 mt-4 text-body text-slate-400">{step === 3 ? '填写真实情况即可，这不是考试，不会给你打分。以下都可选填，先按你舒服的节奏来。' : last ? '先把不愿承受的代价说清楚。遇到冲突方向，我们会提醒你，也保留查看的入口。' : step >= 4 ? '按此刻的感受选就好，之后有新发现，随时可以回来调整。' : '如实填写即可，不必把暂时的状态当成永久定义。'}</p>
      {step === 0 ? <input aria-label="专业或擅长方向" autoFocus value={draft.major} onChange={event => update('major', event.target.value)} placeholder="例如：生物科学 / 暂未确定" className="dark-field" /> : step === 2 ? <input aria-label="紧迫决策节点" type="date" required value={draft.deadline ?? ''} onChange={event => update('deadline', event.target.value)} className="dark-field [color-scheme:dark]" /> : step === 3 ? <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">{optionalFields.map(([key, label, placeholder]) => <label key={key} className="text-xs text-slate-400">{label}<input value={draft[key] ?? ''} onChange={event => update(key, event.target.value)} placeholder={placeholder} className="dark-field mt-2" /></label>)}<label className="text-xs text-slate-400">家庭试错预算<select value={draft.budget ?? ''} onChange={event => update('budget', event.target.value)} className="dark-field mt-2"><option value="">暂不填写</option><option value="low">尽量零成本</option><option value="medium">可承担少量课程 / 项目费用</option><option value="flexible">可讨论更多投入</option></select></label><label className="text-xs text-slate-400">每周可投入小时数<input type="number" min={1} max={40} value={draft.weeklyHours ?? ''} onChange={event => update('weeklyHours', Math.min(40, Math.max(1, Number(event.target.value))))} className="dark-field mt-2" /></label><label className="text-xs text-slate-400 sm:col-span-2">期望月薪（元，选填）<input type="number" min={0} step={1} value={draft.expectedSalary ?? ''} onChange={event => update('expectedSalary', event.target.value === '' ? undefined : Math.max(0, Number(event.target.value)))} placeholder="例如：12000；留空不参与薪资评分" className="dark-field mt-2" /></label></div> : <div className="space-y-3">{options.map(option => {
        // 修改点 6：显式 [] 在 UI 中恢复“无明确底线”的选中状态。
        const checked = step === 1 ? draft.stage === option.value : option.value === 'none' ? selected !== null && selected.length === 0 : selected?.includes(option.value) ?? false;
        return <motion.label layout key={option.value} className={clsx('flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-colors', checked ? 'border-teal-300 bg-teal-300/10' : 'border-white/10 bg-white/[.035] hover:border-white/30')}><input className="peer sr-only" type={question?.type === 'multiple' ? 'checkbox' : 'radio'} name={`step-${step}`} checked={checked} onChange={() => step === 1 ? update('stage', option.value) : toggle(option.value)} /><span className={clsx('grid size-6 shrink-0 place-items-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-teal-200', checked ? 'border-teal-300 bg-teal-300 text-slate-950' : 'border-white/20')}>{checked && <Check size={16} />}</span><span className={checked ? 'text-teal-50' : 'text-slate-300'}>{option.label}</span></motion.label>;
      })}</div>}
    </motion.section></AnimatePresence>
    {validationMessage && <p role="alert" className="mt-4 text-sm text-rose-200">{validationMessage}</p>}
    {last && selected === null && !validationMessage && <p role="status" className="mt-4 text-sm text-slate-400">请选择一项底线，或选择“目前没有明确底线”。</p>}
    {!last && <button type="submit" disabled={!ready} className="mt-9 flex items-center gap-3 rounded-full bg-teal-300 px-7 py-3.5 font-medium text-slate-950 hover:bg-teal-200 disabled:opacity-30">{step === 3 ? '保存条件并继续' : '继续'}<ArrowRight size={17} /></button>}
    <AnimatePresence>{last && ready && <motion.div initial={{ y: reduce ? 0 : 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-0 z-20 border-t border-teal-300/20 bg-[#0c1220]/95 px-6 py-5 backdrop-blur-xl"><button type="submit" className="mx-auto flex w-full max-w-2xl items-center justify-center gap-3 rounded-xl bg-teal-300 py-4 font-semibold text-slate-950"><Sparkles size={19} />生成我的决策路径<ArrowRight size={18} /></button></motion.div>}</AnimatePresence>
  </form></div>;
}

import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, ArrowRight, BrainCircuit, Check, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { SpaceCrewScene } from '../components/SpaceCharacters';
import PreferenceRadar from '../components/PreferenceRadar';
import DatePicker from '../components/DatePicker';
import FormError from '../components/FormError';
import { useAppContext } from '../context/AppContext';
import { questionnaire } from '../data/mockData';
import { getCompatibleDecisionScenarios, getDecisionScenario, getDefaultDecisionScenario, lifeStages } from '../data/productData';
import type { DecisionScenarioId, LifeStageId, UserProfile } from '../types';
import { trackEvent } from '../utils/analytics';
import { getData, removeData, saveData } from '../utils/storage';
import { surveyDraftSchema, surveySchema, toProfile, type SurveyValues } from '../utils/survey';

const DRAFT_KEY = 'pathmap-survey-draft-v1';
const total = questionnaire.length + 5;
const optionalFields = [
  ['subjects', '选科组合', '例如：物化生'],
  ['strengths', '优势学科 / 技能', '例如：生物、写作'],
  ['scoreRange', '成绩区间', '可不填'],
  ['schoolTier', '学校背景', '可不填，仅供沟通参考'],
] as const;

function initialValues(profile: UserProfile): SurveyValues {
  const stage = profile.stage || 'college';
  const decisionScenario = profile.decisionScenario && getCompatibleDecisionScenarios(stage).some(item => item.id === profile.decisionScenario)
    ? profile.decisionScenario
    : getDefaultDecisionScenario(stage);
  return {
    major: profile.major,
    stage,
    decisionScenario,
    deadline: profile.deadline ?? '',
    subjects: profile.subjects,
    strengths: profile.strengths,
    scoreRange: profile.scoreRange,
    schoolTier: profile.schoolTier,
    budget: profile.budget as SurveyValues['budget'],
    weeklyHours: profile.weeklyHours,
    workStyle: profile.workStyle as SurveyValues['workStyle'],
    bottomLines: profile.bottomLines,
    preferences: profile.preferences,
  };
}

export default function Survey() {
  const navigate = useNavigate();
  const { userProfile, setUserProfile, setSelectedCareerIds } = useAppContext();
  const form = useForm<SurveyValues>({ resolver: zodResolver(surveySchema), defaultValues: initialValues(userProfile), mode: 'onChange' });
  const [step, setStep] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [resumed, setResumed] = useState(false);
  const submitted = useRef(false);
  const reduce = useReducedMotion();
  const values = form.watch();
  const question = step >= 5 ? questionnaire[step - 5] : undefined;
  const last = step === total - 1;
  const scenario = getDecisionScenario(values.decisionScenario);
  const titles = ['你正在学习什么，或擅长什么？', '此刻，你站在人生的哪一站？', '这次最想解决哪个决策问题？', '你最晚需要在什么时候做决定？', '这次尝试，你有哪些现实条件？'];
  const optionValues = question?.options?.map(option => option.value) ?? [];
  const selected = question?.id === 'work-style'
    ? values.workStyle ? [values.workStyle] : []
    : question?.id === 'bottom-lines'
      ? values.bottomLines
      : values.preferences.filter(value => optionValues.includes(value));

  useEffect(() => {
    const draft = surveyDraftSchema.safeParse(getData<unknown>(DRAFT_KEY, null));
    if (draft.success) {
      form.reset({ ...initialValues(userProfile), ...draft.data.values });
      setStep(draft.data.step);
      setResumed(true);
    }
    setHydrated(true);
  }, [form]);

  useEffect(() => {
    if (!hydrated || submitted.current) return;
    saveData(DRAFT_KEY, { version: 1, step, values: form.getValues() });
  }, [form, hydrated, step, values]);

  const updateStage = (stage: LifeStageId) => {
    form.setValue('stage', stage, { shouldValidate: true });
    if (!values.decisionScenario || !getCompatibleDecisionScenarios(stage).some(item => item.id === values.decisionScenario)) {
      form.setValue('decisionScenario', getDefaultDecisionScenario(stage), { shouldValidate: true });
    }
  };

  const toggle = (value: string) => {
    if (!question) return;
    if (question.id === 'work-style') {
      form.setValue('workStyle', value as SurveyValues['workStyle'], { shouldValidate: true });
      return;
    }
    if (question.id === 'bottom-lines') {
      const current = values.bottomLines;
      form.setValue('bottomLines', value === 'none' ? ['none'] : current.includes(value) ? current.filter(item => item !== value) : [...current.filter(item => item !== 'none'), value], { shouldValidate: true });
      return;
    }
    const current = values.preferences.filter(item => optionValues.includes(item));
    form.setValue('preferences', [...values.preferences.filter(item => !optionValues.includes(item)), ...(current.includes(value) ? current.filter(item => item !== value) : [...current, value])], { shouldValidate: true });
  };

  const changeStep = (nextStep: number) => {
    setStep(nextStep);
    window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
  };

  const validateStep = () => {
    const current = form.getValues();
    if (step === 0) return surveySchema.shape.major.safeParse(current.major).success ? null : form.formState.errors.major?.message ?? '请填写专业或擅长方向';
    if (step === 1) return surveySchema.shape.stage.safeParse(current.stage).success ? null : '请选择当前人生阶段';
    if (step === 2) return surveySchema.shape.decisionScenario.safeParse(current.decisionScenario).success ? null : '请选择决策场景';
    if (step === 3) return surveySchema.shape.deadline.safeParse(current.deadline).success ? null : form.formState.errors.deadline?.message ?? '请选择有效决策节点';
    if (step === 4) {
      for (const key of ['subjects', 'strengths', 'scoreRange', 'schoolTier', 'budget', 'weeklyHours'] as const) {
        const parsed = surveySchema.shape[key].safeParse(current[key]);
        if (!parsed.success) return parsed.error.issues[0]?.message ?? '请检查现实条件';
      }
      return null;
    }
    if (step === 5 || step === 6) return selected.length ? null : '请至少选择一项';
    if (step === 7) return surveySchema.shape.workStyle.safeParse(current.workStyle).success ? null : '请选择一种工作日常';
    return current.bottomLines.length ? null : '请选择底线，或明确当前暂无明确底线';
  };

  const next = () => {
    const error = validateStep();
    form.clearErrors('root');
    if (error) { form.setError('root', { message: error }); return; }
    if (!last) changeStep(step + 1);
  };

  const submit = form.handleSubmit(current => {
    submitted.current = true;
    setUserProfile(toProfile(current));
    removeData(DRAFT_KEY);
    setSelectedCareerIds([]);
    trackEvent('survey_completed');
    navigate('/explore');
  }, errors => {
    const hasRealityError = optionalFields.some(([key]) => Boolean(errors[key]));
    if (hasRealityError) changeStep(4);
    else window.scrollTo({ top: 0, left: 0, behavior: reduce ? 'auto' : 'smooth' });
    form.setError('root', { message: hasRealityError ? '请修正现实条件中标记的内容后继续。' : '请检查未完成的必填项后继续。' });
  });

  const options = step === 1
    ? lifeStages.map(item => ({ value: item.id, label: item.label }))
    : step === 2
      ? getCompatibleDecisionScenarios(values.stage).map(item => ({ value: item.id, label: item.title }))
      : [...(question?.options ?? []), ...(last ? [{ value: 'none', label: '目前没有明确底线，先通过体验确认' }] : [])];
  const checked = (value: string) => step === 1 ? values.stage === value : step === 2 ? values.decisionScenario === value : selected.includes(value);
  const choose = (value: string) => {
    if (step === 1) updateStage(value as LifeStageId);
    else if (step === 2) form.setValue('decisionScenario', value as DecisionScenarioId, { shouldValidate: true });
    else toggle(value);
  };

  return <div className="relative isolate min-h-[calc(100svh-5rem)] overflow-hidden bg-[radial-gradient(ellipse_at_90%_0%,rgba(23,51,59,.55)_0%,rgba(12,18,32,.25)_60%,transparent_100%)] px-4 py-8 sm:px-6 sm:py-12">
    <SpaceCrewScene className="absolute inset-0 opacity-45 [mask-image:linear-gradient(to_bottom,black_15%,transparent_92%)]" />
    <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(1,8,40,.12),rgba(1,8,40,.58)_55%,#010828_100%)]" />
    <form onSubmit={submit} noValidate className="liquid-glass relative z-10 w-full rounded-[2rem] p-5 pb-28 sm:p-8 sm:pb-28">
      <div className="mb-6 flex justify-end"><span className="text-xs tracking-widest text-[#6FFF00]">01 / 知己</span></div>
      <Link to="/assessment" className="mb-6 flex items-center gap-4 rounded-2xl border border-[#6FFF00]/20 bg-[#6FFF00]/[.045] p-4 transition hover:border-[#6FFF00]/45 hover:bg-[#6FFF00]/[.08]"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#6FFF00]/10 text-[#6FFF00]"><BrainCircuit size={19} /></span><span className="min-w-0 flex-1"><span className="block text-sm font-medium text-white">可选 · 职业测评与人格画像</span><span className="mt-1 block text-[11px] leading-5 text-slate-400">探索兴趣、偏好、价值观与任务自评，结果可带入生涯参谋。</span></span><ArrowRight size={16} className="shrink-0 text-[#6FFF00]" /></Link>
      {resumed && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-2xl border border-[#6FFF00]/20 bg-[#6FFF00]/5 px-4 py-3 text-xs text-white/60"><span>已恢复上次填写进度，草稿会自动保存在本机。</span><button type="button" onClick={() => setResumed(false)} className="shrink-0 text-white/35 hover:text-white" aria-label="关闭恢复提示"><RotateCcw size={14} /></button></div>}
      <p className="mb-5 max-w-3xl text-xs leading-6 text-slate-400">{scenario?.title ?? '生涯探索'} · {scenario?.goal ?? '先厘清当下的决策目标'}</p>
      <div className="flex gap-2" aria-label={`第 ${step + 1} 题，共 ${total} 题`}>{Array.from({ length: total }, (_, index) => <div key={index} className={clsx('h-1 flex-1 rounded-full', index <= step ? 'bg-[#6FFF00]' : 'bg-white/10')} />)}</div>
      <AnimatePresence mode="wait" initial={false}><motion.section key={step} initial={{ opacity: 0, x: reduce ? 0 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: reduce ? 0 : -20 }} transition={{ duration: .2 }} className="mt-10">
        <p className="font-mono text-xs tracking-widest text-slate-500">QUESTION {String(step + 1).padStart(2, '0')} / {total}</p><h1 className="mt-5 max-w-4xl text-3xl font-medium leading-snug sm:text-4xl">{titles[step] ?? question?.prompt}</h1>
        <p className="mb-8 mt-4 max-w-3xl text-sm leading-6 text-slate-400">{step === 2 ? '人生阶段与决策场景是两回事。不同场景会进入不同的行动与复盘流程。' : step === 4 ? '全部选填。不根据学校或家庭条件替你下结论，只调整尝试成本。' : last ? '底线会从推荐中硬过滤。你仍可主动查看冲突方向的风险。' : step >= 5 ? '这是偏好探索，不是标准化心理测评，不生成 MBTI 人格标签。' : '如实填写即可，不必把暂时的状态当成永久定义。'}</p>
        {step === 0 ? <div className="max-w-4xl"><input aria-label="专业或擅长方向" autoFocus {...form.register('major')} placeholder="例如：生物科学 / 暂未确定" className="dark-field" /><FormError message={form.formState.errors.major?.message} /></div>
          : step === 3 ? <div className="max-w-xl">
            <div className="mb-3 flex items-center justify-between gap-4"><label htmlFor="survey-deadline" className="text-xs font-medium text-slate-300">决策节点</label><span className="text-[11px] text-slate-500">今天及之前不可选</span></div>
            <Controller
              name="deadline"
              control={form.control}
              render={({ field }) => <DatePicker
                id="survey-deadline"
                label="紧迫决策节点"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                invalid={Boolean(form.formState.errors.deadline)}
                describedBy={form.formState.errors.deadline ? 'survey-deadline-error' : undefined}
              />}
            />
            <FormError id="survey-deadline-error" message={form.formState.errors.deadline?.message} />
          </div>
          : step === 4 ? <div className="grid max-w-5xl gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {optionalFields.map(([key, label, placeholder]) => <div key={key} className="text-xs text-slate-400"><label htmlFor={`survey-${key}`}>{label}</label><input id={`survey-${key}`} {...form.register(key)} placeholder={placeholder} className="dark-field mt-2" aria-invalid={Boolean(form.formState.errors[key])} aria-describedby={form.formState.errors[key] ? `survey-${key}-error` : undefined} /><FormError id={`survey-${key}-error`} message={form.formState.errors[key]?.message} /></div>)}
            <label className="text-xs text-slate-400">家庭试错预算<select {...form.register('budget')} className="dark-field mt-2"><option value="">暂不填写</option><option value="low">尽量零成本</option><option value="medium">可承担少量课程 / 项目费用</option><option value="flexible">可讨论更多投入</option></select></label>
            <div className="text-xs text-slate-400"><label htmlFor="survey-weekly-hours">每周可投入小时数</label><input id="survey-weekly-hours" type="number" min={1} max={40} {...form.register('weeklyHours', { setValueAs: value => value === '' ? undefined : Number(value) })} placeholder="选填，1–40" className="dark-field mt-2" aria-invalid={Boolean(form.formState.errors.weeklyHours)} aria-describedby={form.formState.errors.weeklyHours ? 'survey-weekly-hours-error' : undefined} /><FormError id="survey-weekly-hours-error" message={form.formState.errors.weeklyHours?.message} /></div>
          </div>
          : <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">{options.map(option => {
            const isChecked = checked(option.value);
            return <motion.label layout key={option.value} className={clsx('flex cursor-pointer items-center gap-4 rounded-2xl border p-5 transition-colors', isChecked ? 'border-[#6FFF00]/60 bg-[#6FFF00]/10' : 'border-white/10 bg-white/[.035] hover:border-white/30')}><input className="peer sr-only" type={question?.type === 'multiple' ? 'checkbox' : 'radio'} name={`step-${step}`} checked={isChecked} onChange={() => choose(option.value)} /><span className={clsx('grid size-6 shrink-0 place-items-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-teal-200', isChecked ? 'border-[#6FFF00]/60 bg-[#6FFF00] text-slate-950' : 'border-white/20')}>{isChecked && <Check size={16} />}</span><span className={isChecked ? 'text-teal-50' : 'text-slate-300'}>{option.label}</span></motion.label>;
          })}</div>}
        <FormError message={form.formState.errors.root?.message} />
      </motion.section></AnimatePresence>
      {last && <div className="mt-8"><PreferenceRadar profile={toProfile(values)} compact /></div>}
      {!last && <div className="mt-9 flex items-center justify-between gap-4">
        <button type="button" onClick={() => changeStep(step - 1)} disabled={step === 0} className="button-secondary disabled:cursor-not-allowed disabled:opacity-40"><ArrowLeft size={17} />上一步</button>
        <button type="button" onClick={next} className="button-primary">{step === 4 ? '保存条件并继续' : '下一步'}<ArrowRight size={17} /></button>
      </div>}
      <AnimatePresence>{last && selected.length > 0 && <motion.div initial={{ y: reduce ? 0 : 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} className="fixed inset-x-0 bottom-0 z-20 border-t border-[#6FFF00]/20 bg-[#010828]/95 px-6 py-5 backdrop-blur-xl"><button type="submit" className="mx-auto flex w-full max-w-2xl items-center justify-center gap-3 rounded-xl bg-[#6FFF00] py-4 font-semibold text-slate-950"><Sparkles size={19} />生成我的决策路径<ArrowRight size={18} /></button></motion.div>}</AnimatePresence>
    </form>
  </div>;
}

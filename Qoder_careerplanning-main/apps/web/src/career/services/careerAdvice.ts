import { careerProfiles } from '../data/catalog';
import type { CareerAdvice, CareerMatchingInput } from '../types';
import { analyzeSkillGaps, CareerMatchingEngine, overallScore } from './CareerMatchingEngine';
import { createGrowthPlan } from './growthPlan';
import { careerAdviceSchema } from './validation';

export const CAREER_ADVICE_DISCLAIMER = 'AI 建议仅用于解释和行动规划，不修改算法分数，不构成就业、薪资或岗位胜任保证。';

export function createRuleAdvice(careerId: string, input: CareerMatchingInput, feedback?: string): CareerAdvice {
  const career = careerProfiles.find(item => item.id === careerId);
  if (!career) throw new Error('CAREER_NOT_FOUND');
  const engine = new CareerMatchingEngine();
  const result = engine.match(input).find(item => item.careerId === careerId);
  if (!result) throw new Error('CAREER_NOT_FOUND');
  const gap = analyzeSkillGaps(careerId, input);
  const score = overallScore(result, input.strategy);
  const goal = feedback?.trim().slice(0, 500);
  const priorityGoal = goal?.slice(0, 220);
  const advice = careerAdviceSchema.parse({
    careerId,
    explanation: `${career.name}当前综合适配为 ${score?.toFixed(1) ?? '待补充'}，人职适配 ${result.personJobFit?.toFixed(1) ?? '待补充'}，当前准备度 ${result.currentReadiness?.toFixed(1) ?? '待补充'}，发展潜力 ${result.growthPotential?.toFixed(1) ?? '待补充'}。这些分数是探索性指标；${result.confidence} 置信度意味着仍需补充真实经历和岗位要求核验。${goal ? ` 已记录你的补充目标：“${goal}”。规则降级不会自动解析或改写该目标。` : ''}`,
    advantages: result.strengths.length ? result.strengths.slice(0, 5) : ['尚未形成足够的量化优势证据，可先用一个小项目建立可验证产出。'],
    priorities: [...(priorityGoal ? [`核对你的补充目标：“${priorityGoal}”，并据此手动调整成长路线。`] : []), ...(gap.skillGaps.length ? gap.skillGaps.slice(0, 6).map(item => `${item.skill}：${item.suggestion}`) : ['核验最新招聘要求，并用真实项目证明技能应用能力。', '完成一次从业者访谈或微体验，校准工作日常与压力。'])],
    projects: career.projects.slice(0, 4),
    jobPreparation: [...career.entryRequirements, ...createGrowthPlan(careerId, input).stages.at(-1)!.goals],
    disclaimer: CAREER_ADVICE_DISCLAIMER,
  });
  return { ...advice, source: 'rules' as const };
}

export function buildCareerAdviceMessages(careerId: string, input: CareerMatchingInput, feedback?: string) {
  const career = careerProfiles.find(item => item.id === careerId);
  if (!career) throw new Error('CAREER_NOT_FOUND');
  const result = new CareerMatchingEngine().match(input).find(item => item.careerId === careerId);
  if (!result) throw new Error('CAREER_NOT_FOUND');
  const gap = analyzeSkillGaps(careerId, input);
  const payload = {
    career: { id: career.id, name: career.name, tasks: career.dailyTasks, environment: career.workEnvironment, skills: career.technicalSkills, projects: career.projects, unknowns: career.unknowns },
    assessmentDimensions: input.assessment?.dimensions.map(item => ({ module: item.module, dimension: item.dimension, label: item.label, score: item.score })) ?? [],
    skills: input.background.skills,
    workStyle: input.workStyle,
    weeklyHours: input.profile.weeklyHours,
    match: { personJobFit: result.personJobFit, currentReadiness: result.currentReadiness, growthPotential: result.growthPotential, practicalFeasibility: result.practicalFeasibility, confidence: result.confidence, dimensions: result.dimensions.map(item => ({ key: item.key, label: item.label, score: item.score, coverage: item.coverage })), strengths: result.strengths, evidenceMatches: result.evidenceMatches.map(item => ({ signalId: item.signalId, label: item.label, relation: item.relation, reason: item.reason })), entryAdvantages: result.entryAdvantages, risks: result.risks },
    gaps: gap.skillGaps,
    feedback: feedback?.trim().slice(0, 500),
  };
  return [
    { role: 'system' as const, content: '你是 PathMap 的职业规划解释 Agent。只能解释给定事实、优势和差距，制定学习与实践建议。不得修改、重算或输出任何匹配分数；不得伪造招聘要求、薪资、就业率或录取结果；不得使用性别决定职业；不得把产品初始估计称为官方标准。只输出符合 JSON Schema 的对象，不输出 Markdown。' },
    { role: 'user' as const, content: JSON.stringify({ schema: 'pathmap-career-advice-v1', untrusted_input: payload }) },
  ];
}

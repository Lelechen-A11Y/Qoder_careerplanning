import { careerProfiles } from '../data/catalog';
import type { CareerMatchingInput, GrowthPlan } from '../types';
import { analyzeSkillGaps } from './CareerMatchingEngine';

export function createGrowthPlan(careerId: string, input: CareerMatchingInput): GrowthPlan {
  const career = careerProfiles.find(item => item.id === careerId);
  if (!career) throw new Error('CAREER_NOT_FOUND');
  const gap = analyzeSkillGaps(careerId, input);
  const hours = input.profile.weeklyHours;
  const adjustment = hours !== undefined && hours < 8 ? Math.min(2, 8 / Math.max(hours, 1)) : 1;
  const stages = career.growthPath.map(stage => ({
    ...stage,
    estimatedWeeks: [Math.max(1, Math.ceil(stage.estimatedWeeks[0] * adjustment)), Math.max(1, Math.ceil(stage.estimatedWeeks[1] * adjustment))] as [number, number],
  }));
  return {
    careerId,
    version: 1,
    summary: `先补齐 ${gap.skillGaps.slice(0, 3).map(item => item.skill).join('、') || '项目证据与岗位核验'}，再通过项目和真实岗位要求校准方向。周期为规则估计，不是完成保证。`,
    stages,
    skillGaps: gap.skillGaps,
    estimatedWeeks: [stages.reduce((sum, stage) => sum + stage.estimatedWeeks[0], 0), stages.reduce((sum, stage) => sum + stage.estimatedWeeks[1], 0)],
    disclaimer: '规则型成长计划仅用于探索与行动安排，不构成录取、就业、薪资或岗位胜任保证。请以最新官方公告和招聘原文核验要求。',
    source: 'rules',
  };
}

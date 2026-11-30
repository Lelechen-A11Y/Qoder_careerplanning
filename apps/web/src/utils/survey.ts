import { z } from 'zod';
import { preferenceLabels } from '../data/productData';
import type { UserProfile } from '../types';

const lifeStages = ['high-school', 'college', 'job-seeking', 'employed'] as const;
const scenarios = ['major-remediation', 'direction-uncertainty', 'exam-education-employment', 'role-mismatch'] as const;
const workStyles = ['deep-focus', 'collaboration', 'varied'] as const;

export const surveySchema = z.object({
  major: z.string().trim().min(1, '请填写专业或擅长方向').max(80, '内容请控制在 80 字以内'),
  stage: z.enum(lifeStages, { message: '请选择当前人生阶段' }),
  decisionScenario: z.enum(scenarios, { message: '请选择决策场景' }),
  deadline: z.string().min(1, '请选择决策节点').refine(value => {
    const timestamp = Date.parse(`${value}T00:00:00`);
    const now = new Date();
    const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    return Number.isFinite(timestamp) && timestamp >= tomorrow.getTime();
  }, '决策节点需晚于今天'),
  subjects: z.string().max(80, '内容请控制在 80 字以内').optional(),
  strengths: z.string().max(160, '内容请控制在 160 字以内').optional(),
  scoreRange: z.string().max(80, '内容请控制在 80 字以内').optional(),
  schoolTier: z.string().max(80, '内容请控制在 80 字以内').optional(),
  budget: z.enum(['', 'low', 'medium', 'flexible']).optional(),
  weeklyHours: z.number().int().min(1, '每周至少 1 小时').max(40, '每周最多 40 小时').optional(),
  workStyle: z.enum(workStyles).optional(),
  bottomLines: z.array(z.string().max(40)).max(8),
  preferences: z.array(z.string().max(40)).min(1, '请至少选择一项偏好').max(8),
});

export type SurveyValues = z.infer<typeof surveySchema>;

export const surveyDraftSchema = z.object({
  version: z.literal(1),
  step: z.number().int().min(0).max(8),
  values: surveySchema.partial(),
});

export function toProfile(values: SurveyValues): UserProfile {
  return {
    ...values,
    bottomLines: values.bottomLines.filter(value => value !== 'none'),
  };
}

export function buildPreferenceRadar(profile: UserProfile) {
  return Object.entries(preferenceLabels).map(([value, label]) => ({
    name: label,
    value: profile.preferences.includes(value) ? 80 : 25,
    selected: profile.preferences.includes(value),
  }));
}

import { z } from 'zod';
import { getDecisionScenario, getLifeStageLabel } from '../data/productData';
import type { ThirtyDayPlan, UserProfile } from '../types';

const parentSummarySchema = z.object({
  version: z.literal(1),
  generatedAt: z.string().max(40),
  stage: z.string().max(40),
  scenario: z.string().max(80),
  reviewDate: z.string().max(20),
  weeklyHours: z.number().min(0).max(120).optional(),
  budget: z.string().max(40).optional(),
  careers: z.array(z.string().max(80)).max(4),
  milestones: z.array(z.string().max(120)).max(8),
  completedTasks: z.number().int().min(0).max(100),
  totalTasks: z.number().int().min(0).max(100),
  boundaryCount: z.number().int().min(0).max(20),
});

export type ParentSummary = z.infer<typeof parentSummarySchema>;

export function buildParentSummary(profile: UserProfile, careerTitles: string[], plan: ThirtyDayPlan | null, checkedTasks: string[], reviewDate: string): ParentSummary {
  const taskIds = new Set(plan?.tasks.flatMap(week => week.items.map(item => `${week.week}:${item}`)) ?? []);
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    stage: getLifeStageLabel(profile.stage),
    scenario: getDecisionScenario(profile.decisionScenario)?.title ?? '生涯探索',
    reviewDate,
    weeklyHours: profile.weeklyHours,
    budget: profile.budget === 'low' ? '尽量零成本' : profile.budget === 'medium' ? '有限预算' : profile.budget === 'flexible' ? '预算可调整' : undefined,
    careers: careerTitles.slice(0, 3),
    milestones: plan?.milestones.map(item => item.title).slice(0, 6) ?? [],
    completedTasks: checkedTasks.filter(id => taskIds.has(id)).length,
    totalTasks: taskIds.size,
    boundaryCount: profile.bottomLines.length,
  };
}

export function encodeParentSummary(summary: ParentSummary): string {
  const bytes = new TextEncoder().encode(JSON.stringify(summary));
  let binary = '';
  bytes.forEach(byte => { binary += String.fromCharCode(byte); });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function decodeParentSummary(value: string): ParentSummary | null {
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const result = parentSummarySchema.safeParse(parsed);
    return result.success ? result.data : null;
  } catch { return null; }
}

export function buildParentShareUrl(summary: ParentSummary, origin: string): string {
  return `${origin}/parent#summary=${encodeParentSummary(summary)}`;
}

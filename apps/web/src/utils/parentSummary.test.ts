import { describe, expect, it } from 'vitest';
import { buildParentShareUrl, buildParentSummary, decodeParentSummary, encodeParentSummary } from './parentSummary';
import type { ThirtyDayPlan, UserProfile } from '../types';

const profile: UserProfile = { major: '敏感专业名称', stage: 'college', decisionScenario: 'direction-uncertainty', bottomLines: ['boring'], preferences: ['research'], weeklyHours: 4 };
const plan: ThirtyDayPlan = {
  createdAt: '2026-11-28T00:00:00.000Z', reviewAt: '2026-12-28', careerIds: ['bioinformatics'],
  milestones: [{ title: '30 天测试计划', description: '敏感描述', days: '第 4 周' }],
  tasks: [{ week: '第 1 周', items: ['完成任务'] }], exitConditions: ['隐私退出条件'],
};

describe('parent summary', () => {
  it('round-trips a read-only summary without sensitive free text', () => {
    const summary = buildParentSummary(profile, ['生物信息分析师'], plan, ['第 1 周:完成任务'], '2026-12-28');
    const encoded = encodeParentSummary(summary);
    expect(decodeParentSummary(encoded)).toEqual(summary);
    expect(encoded).not.toContain('敏感专业名称');
    expect(JSON.stringify(summary)).not.toContain('隐私退出条件');
    expect(summary).toMatchObject({ completedTasks: 1, totalTasks: 1, boundaryCount: 1 });
  });

  it('builds a fragment link and rejects malformed data', () => {
    const summary = buildParentSummary(profile, [], null, [], '2026-12-28');
    expect(buildParentShareUrl(summary, 'https://example.test')).toContain('/parent#summary=');
    expect(decodeParentSummary('not-valid')).toBeNull();
  });
});

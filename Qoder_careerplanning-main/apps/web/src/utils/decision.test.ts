import { describe, expect, it } from 'vitest';
import { getCompatibleDecisionScenarios, getDefaultDecisionScenario, normalizeUserProfile } from '../data/productData';
import { careers } from '../data/mockData';
import type { Career, UserProfile } from '../types';
import { assessCareer, isCostWithinBudget, rankCareers } from './decision';
import { filterCareersByBottomLines } from './ruleEngine';

const now = new Date('2026-11-28T12:00:00Z');
const baseProfile: UserProfile = {
  major: '生物科学',
  stage: 'college',
  decisionScenario: 'direction-uncertainty',
  bottomLines: [],
  preferences: [],
  weeklyHours: 10,
};

describe('decision scenario model', () => {
  it('migrates legacy stage and decision goal into separate fields', () => {
    const profile = normalizeUserProfile({ major: '统计学', stage: '大学阶段', decisionGoal: 'choice', bottomLines: [], preferences: [] });
    expect(profile.stage).toBe('college');
    expect(profile.decisionScenario).toBe('exam-education-employment');
  });

  it('uses the legacy selected scenario when the profile has no scenario', () => {
    const profile = normalizeUserProfile({ major: '运营', stage: '已工作', bottomLines: [], preferences: [] }, 'working');
    expect(profile.stage).toBe('employed');
    expect(profile.decisionScenario).toBe('role-mismatch');
  });

  it('replaces an incompatible scenario with the stage default', () => {
    const profile = normalizeUserProfile({ major: '未定', stage: 'high-school', decisionScenario: 'role-mismatch', bottomLines: [], preferences: [] });
    expect(profile.decisionScenario).toBe('direction-uncertainty');
    expect(getCompatibleDecisionScenarios('high-school').map(item => item.id)).toEqual(['direction-uncertainty']);
    expect(getDefaultDecisionScenario('employed')).toBe('role-mismatch');
  });
});

describe('recommendation engine', () => {
  it('excludes a career when it conflicts with a hard bottom line', () => {
    const result = assessCareer(careers[0], { ...baseProfile, bottomLines: ['boring'] }, now);
    expect(result.status).toBe('excluded');
    expect(result.exclusionType).toBe('bottom-line');
    expect(result.conflicts).toContain('无法忍受枯燥');
    expect(result.reasons).toContainEqual(expect.objectContaining({ layer: 'bottom-line', tone: 'negative' }));
  });

  it('checks budget against structured verification cost', () => {
    expect(isCostWithinBudget('low', 'free')).toBe(true);
    expect(isCostWithinBudget('low', 'low')).toBe(true);
    expect(isCostWithinBudget('low', 'medium')).toBe(false);
    expect(isCostWithinBudget('medium', 'medium')).toBe(true);
    expect(isCostWithinBudget(undefined, 'high')).toBe(true);
  });

  it('marks a career conditional when weekly time is insufficient', () => {
    const result = assessCareer(careers[0], { ...baseProfile, weeklyHours: 2 }, now);
    expect(result.status).toBe('conditional');
    expect(result.warnings.join(' ')).toContain('每周可投入 2 小时');
  });

  it('marks a career conditional when the verification window is too short', () => {
    const result = assessCareer(careers[0], { ...baseProfile, deadline: '2026-12-05' }, now);
    expect(result.status).toBe('conditional');
    expect(result.warnings.join(' ')).toContain('短于形成首轮证据所需的 4 周');
  });

  it('uses decision scenario fit as an explainable ranking factor', () => {
    const result = assessCareer(careers[0], { ...baseProfile, stage: 'employed', decisionScenario: 'role-mismatch' }, now);
    expect(result.status).toBe('conditional');
    expect(result.reasons).toContainEqual(expect.objectContaining({ title: '场景匹配较弱', tone: 'warning' }));
  });

  it('does not use unsourced compensation as an implicit tie-breaker', () => {
    expect(careers.every(career => !('salary' in career))).toBe(true);
    const ranked = rankCareers(careers, baseProfile, now);
    const mediaIndex = ranked.findIndex(item => item.career.id === 'new-media-operations');
    const bioIndex = ranked.findIndex(item => item.career.id === 'bioinformatics');
    expect(mediaIndex).toBeLessThan(bioIndex);
  });

  it('surfaces low evidence confidence and unknown qualification gates', () => {
    const result = assessCareer(careers[2], baseProfile, now);
    expect(result.evidenceConfidence).toBe('low');
    expect(result.unknowns.join(' ')).toContain('演示样本');
    expect(result.unknowns.join(' ')).toContain('SQL');
  });

  it('keeps bottom-line filtering based on canonical conflict tags', () => {
    const career: Career = { ...careers[0], tasks: ['写代码'], conflictTags: ['boring'] };
    expect(filterCareersByBottomLines([career], ['boring'])).toHaveLength(0);
  });
});

import { describe, expect, it } from 'vitest';
import { careers } from '../data/mockData';
import type { UserProfile } from '../types';
import { assessCareer, selectPlanCareers } from './decision';

const profile: UserProfile = { major: '统计学', stage: '大学阶段', preferences: [], bottomLines: [] };

describe('plan career selection', () => {
  it('keeps user selections in their chosen order', () => {
    expect(selectPlanCareers(careers, profile, ['new-media-operations', 'data-analyst']).map(career => career.id))
      .toEqual(['new-media-operations', 'data-analyst']);
  });

  it('excludes a previously selected career after boundaries change', () => {
    const result = selectPlanCareers(careers, { ...profile, bottomLines: ['boring'] }, ['data-analyst']);
    expect(result.map(career => career.id)).toEqual(['new-media-operations']);
  });

  it('returns no recommendations when every career conflicts', () => {
    expect(selectPlanCareers(careers, { ...profile, bottomLines: ['boring', 'copywriting'] }, ['data-analyst']))
      .toEqual([]);
  });

  it('uses preferences for fallback selection and ignores unknown or duplicate IDs', () => {
    const result = selectPlanCareers(careers, { ...profile, preferences: ['growth'] }, ['missing', 'data-analyst', 'data-analyst']);
    expect(result.map(career => career.id)).toEqual(['data-analyst', 'bioinformatics']);
  });
});

describe('weighted career assessment', () => {
  it('adds 20 once for matching background and 10 per distinct preference', () => {
    const result = assessCareer(careers[2], { ...profile, strengths: 'SQL、Python', preferences: ['income', 'research', 'research'] });
    expect(result.score).toBe(40);
    expect(result.matches).toEqual(['income', 'research']);
  });

  it('matches skills without awarding points for a single letter inside another word', () => {
    expect(assessCareer(careers[0], { ...profile, major: 'research' }).score).toBe(0);
    expect(assessCareer(careers[0], { ...profile, major: 'R 语言' }).score).toBe(20);
    expect(assessCareer(careers[2], { ...profile, major: '未确定', strengths: 'ＳＱＬ' }).score).toBe(20);
  });

  it('vetoes a conflict even when background and all preferences match', () => {
    const result = assessCareer(careers[2], { ...profile, bottomLines: ['boring'], preferences: ['income', 'research', 'structure'] });
    expect(result.eligible).toBe(false);
    expect(result.score).toBe(-100);
    expect(result.conflicts).toEqual(['无法忍受枯燥']);
  });

  it('compares yuan per month to the salary midpoint in thousands, deducting only below expectation', () => {
    expect(assessCareer(careers[2], { ...profile, expectedSalary: 17000 }).score).toBe(20);
    expect(assessCareer(careers[2], { ...profile, expectedSalary: 17001 }).score).toBe(0);
    expect(assessCareer(careers[2], { ...profile, expectedSalary: 0 }).score).toBe(20);
    expect(assessCareer(careers[2], profile).score).toBe(20);
  });

  it('changes recommendation order when a background match outweighs one preference', () => {
    const result = selectPlanCareers(careers, { ...profile, major: '新闻传播', preferences: ['growth'] }, []);
    expect(result[0].id).toBe('new-media-operations');
  });

  it('does not mutate frozen inputs while ranking', () => {
    const candidates = structuredClone(careers);
    const user = structuredClone(profile);
    candidates.forEach(career => { Object.freeze(career.backgroundTags); Object.freeze(career.conflictTags); Object.freeze(career); });
    Object.freeze(candidates); Object.freeze(user.bottomLines); Object.freeze(user.preferences); Object.freeze(user);
    const ids = Object.freeze(['data-analyst']);
    const before = JSON.stringify({ candidates, user });
    expect(selectPlanCareers(candidates, user, [...ids])[0].id).toBe('data-analyst');
    expect(JSON.stringify({ candidates, user })).toBe(before);
  });
});

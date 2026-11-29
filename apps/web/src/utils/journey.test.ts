import { describe, expect, it } from 'vitest';
import type { ReviewRecord, ThirtyDayPlan, UserProfile } from '../types';
import { canOpenResult, getJourneyProgress } from './journey';

const profile: UserProfile = {
  major: '生物科学',
  stage: 'college',
  decisionScenario: 'direction-uncertainty',
  bottomLines: [],
  preferences: ['research'],
  deadline: '2027-06-30',
  workStyle: 'deep-focus',
};

const plan: ThirtyDayPlan = {
  createdAt: '2026-11-01T00:00:00.000Z',
  careerIds: ['data-analyst'],
  milestones: [],
  tasks: [],
};

const review: ReviewRecord = {
  careerId: 'data-analyst',
  status: 'completed',
  answers: [],
  createdAt: '2026-12-01T00:00:00.000Z',
};

describe('canOpenResult', () => {
  it('allows the result view when every career is excluded', () => {
    const constrainedProfile: UserProfile = { ...profile, bottomLines: ['boring', 'copywriting', 'long-overtime', 'frequent-travel'] };
    expect(canOpenResult(constrainedProfile, [])).toBe(true);
  });

  it('requires a selected career while viable options remain', () => {
    expect(canOpenResult(profile, [])).toBe(false);
    expect(canOpenResult(profile, ['data-analyst'])).toBe(true);
  });
});

describe('getJourneyProgress', () => {
  it('keeps the overview locked until every stage is complete', () => {
    const progress = getJourneyProgress({ userProfile: profile, selectedCareerIds: [], plan: null, reviewRecords: [] });
    expect(progress.overviewUnlocked).toBe(false);
    expect(progress.completedCount).toBe(1);
    expect(progress.nextPath).toBe('/explore');
  });

  it('advances through exploration, planning and review in order', () => {
    expect(getJourneyProgress({ userProfile: profile, selectedCareerIds: ['data-analyst'], plan: null, reviewRecords: [] }).nextPath).toBe('/result');
    expect(getJourneyProgress({ userProfile: profile, selectedCareerIds: ['data-analyst'], plan, reviewRecords: [] }).nextPath).toBe('/safeguard');
  });

  it('unlocks the overview after a completed review', () => {
    const progress = getJourneyProgress({ userProfile: profile, selectedCareerIds: ['data-analyst'], plan, reviewRecords: [review] });
    expect(progress.overviewUnlocked).toBe(true);
    expect(progress.completedCount).toBe(4);
    expect(progress.nextPath).toBe('/overview');
  });

  it('does not count an unfinished survey as complete', () => {
    const progress = getJourneyProgress({ userProfile: { ...profile, workStyle: undefined }, selectedCareerIds: ['data-analyst'], plan, reviewRecords: [review] });
    expect(progress.overviewUnlocked).toBe(false);
    expect(progress.nextPath).toBe('/survey');
  });
});

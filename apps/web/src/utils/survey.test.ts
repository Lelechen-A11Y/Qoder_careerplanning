import { describe, expect, it } from 'vitest';
import { buildPreferenceRadar, surveyDraftSchema, surveySchema, toProfile, type SurveyValues } from './survey';

const validValues: SurveyValues = {
  major: '生物科学',
  stage: 'college',
  decisionScenario: 'direction-uncertainty',
  deadline: '2099-12-31',
  budget: 'low',
  weeklyHours: 4,
  workStyle: 'deep-focus',
  bottomLines: ['none'],
  preferences: ['research', 'structure'],
};

describe('survey schema', () => {
  it('accepts a complete survey and removes the explicit no-bottom-line option', () => {
    expect(surveySchema.safeParse(validValues).success).toBe(true);
    expect(toProfile(validValues).bottomLines).toEqual([]);
  });

  it('rejects past deadlines and today, accepts tomorrow, and rejects invalid weekly hours', () => {
    const now = new Date();
    const localKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    const today = localKey(now);
    const tomorrow = localKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
    expect(surveySchema.safeParse({ ...validValues, deadline: '2000-01-01' }).success).toBe(false);
    expect(surveySchema.safeParse({ ...validValues, deadline: today }).success).toBe(false);
    expect(surveySchema.safeParse({ ...validValues, deadline: tomorrow }).success).toBe(true);
    expect(surveySchema.safeParse({ ...validValues, weeklyHours: 41 }).success).toBe(false);
  });

  it('validates persisted drafts before restoring them', () => {
    expect(surveyDraftSchema.safeParse({ version: 1, step: 8, values: validValues }).success).toBe(true);
    expect(surveyDraftSchema.safeParse({ version: 1, step: 99, values: validValues }).success).toBe(false);
  });

  it('accepts incomplete drafts saved before required answers are complete', () => {
    expect(surveyDraftSchema.safeParse({ version: 1, step: 0, values: { major: '生物科学' } }).success).toBe(true);
    expect(surveyDraftSchema.safeParse({ version: 1, step: 4, values: { major: '生物科学', weeklyHours: 0 } }).success).toBe(false);
  });

  it('builds a deterministic preference radar without ability claims', () => {
    const radar = buildPreferenceRadar(toProfile(validValues));
    expect(radar.find(item => item.name === '研究探索')).toMatchObject({ value: 80, selected: true });
    expect(radar.find(item => item.name === '沟通协作')).toMatchObject({ value: 25, selected: false });
  });
});

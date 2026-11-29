import { afterEach, describe, expect, it, vi } from 'vitest';
import { BANK_METADATA, BANK_VERSION, MODULES, QUESTION_BANKS } from './data/questionBanks';
import { generateAssessment, minimumQuestionCount } from './services/questionGenerator';
import { scoreAssessment, validAnswerCount } from './services/scoringEngine';
import { clearDraft, loadDraft, saveDraft } from './services/storage';
import { toAssessmentAgentContext } from './agentPayload';
import { generateAssessmentInsights } from './services/careerInsights';
import type { UserProfile } from '../types';
import type { Answers, AssessmentConfig, ModuleId } from './types';

const allModules: ModuleId[] = MODULES.map(module => module.id);
const config: AssessmentConfig = { totalQuestions: 40, selectedModules: allModules, strategy: 'balanced', seed: 'assessment-test-seed' };

function answerAll(assessment: ReturnType<typeof generateAssessment>): Answers {
  return Object.fromEntries(assessment.questions.map(question => [question.id, '5']));
}

afterEach(() => vi.unstubAllGlobals());

describe('assessment generation', () => {
  it('creates the default 40-question assessment without duplicates and covers every selected dimension', () => {
    const assessment = generateAssessment(config);
    expect(assessment.questions).toHaveLength(40);
    expect(new Set(assessment.questions.map(question => question.id)).size).toBe(40);
    expect(assessment.bankVersion).toBe('pathmap-original-v2');
    for (const module of MODULES) {
      for (const dimension of module.dimensions) {
        expect(assessment.questions.some(question => question.module === module.id && question.dimension === dimension)).toBe(true);
      }
    }
  });

  it('keeps random generation duplicate-free while preserving dimension coverage', () => {
    const assessment = generateAssessment({ ...config, strategy: 'random' });
    expect(new Set(assessment.questions.map(question => question.id)).size).toBe(40);
    for (const module of MODULES) {
      expect(new Set(assessment.questions.filter(question => question.module === module.id).map(question => question.dimension)).size).toBe(module.dimensions.length);
    }
  });

  it('uses the seed deterministically', () => {
    const first = generateAssessment(config).questions.map(question => question.id);
    const second = generateAssessment(config).questions.map(question => question.id);
    expect(second).toEqual(first);
  });

  it('records original provenance, four item types and complete-bank allocation', () => {
    expect(BANK_VERSION).toBe('pathmap-original-v2');
    expect(QUESTION_BANKS).toHaveLength(118);
    expect(BANK_METADATA.itemCount).toBe(QUESTION_BANKS.length);
    expect(QUESTION_BANKS.every(question => question.provenance === 'pathmap-original')).toBe(true);
    expect(new Set(QUESTION_BANKS.map(question => question.itemType))).toEqual(new Set(BANK_METADATA.itemTypes));
    const assessment = generateAssessment({ ...config, totalQuestions: 118 });
    expect(new Set(assessment.questions.map(question => question.id))).toEqual(new Set(QUESTION_BANKS.map(question => question.id)));
    expect(assessment.allocation.reduce((sum, item) => sum + item.count, 0)).toBe(118);
  });

  it('allocates about 65 percent of extra career-aware questions to focused dimensions', () => {
    const focusDimensionKeys = ['RIASEC:A', 'RIASEC:S', 'MBTI:EI', 'DISC:I', 'OCEAN:E', 'APTITUDE:VERBAL', 'ANCHOR:AUTONOMY'];
    const assessment = generateAssessment({ ...config, totalQuestions: 60, strategy: 'career-aware', focusDimensionKeys, targetCareerId: 'entertainment_social_media' });
    expect(assessment.questions).toHaveLength(60);
    expect(new Set(assessment.questions.map(question => question.id)).size).toBe(60);
    expect(assessment.allocation.reduce((sum, item) => sum + item.count, 0)).toBe(60);
    for (const module of MODULES) {
      for (const dimension of module.dimensions) {
        expect(assessment.questions.some(question => question.module === module.id && question.dimension === dimension)).toBe(true);
      }
    }
    const focusedCount = assessment.questions.filter(question => focusDimensionKeys.includes(`${question.module}:${question.dimension}`)).length;
    const extraCount = 60 - minimumQuestionCount(allModules);
    expect(focusedCount - focusDimensionKeys.length).toBe(Math.round(extraCount * 0.65));
    expect(new Set(assessment.questions.map(question => question.itemType))).toEqual(new Set(BANK_METADATA.itemTypes));
  });

  it('rejects impossible totals and invalid module selections', () => {
    expect(() => generateAssessment({ ...config, totalQuestions: minimumQuestionCount(allModules) - 1 })).toThrow(/至少需要/);
    expect(() => generateAssessment({ ...config, totalQuestions: 119 })).toThrow(/只有 118 道/);
    expect(() => generateAssessment({ ...config, selectedModules: [] })).toThrow(/至少选择/);
    expect(() => generateAssessment({ ...config, selectedModules: ['RIASEC', 'RIASEC'] })).toThrow(/重复/);
  });
});

describe('assessment scoring', () => {
  it('requires complete valid answers and ignores unrelated answer keys when counting', () => {
    const assessment = generateAssessment(config);
    const answers = answerAll(assessment);
    expect(validAnswerCount(assessment, { ...answers, unknown: '5' })).toBe(40);
    expect(() => scoreAssessment(assessment, { ...answers, [assessment.questions[0].id]: 'invalid' })).toThrow(/未完成|答案无效/);
    delete answers[assessment.questions[0].id];
    expect(() => scoreAssessment(assessment, answers)).toThrow(/未完成|答案无效/);
  });

  it('applies reverse scoring and keeps module interpretation separate', () => {
    const assessment = generateAssessment({ ...config, totalQuestions: QUESTION_BANKS.length });
    const report = scoreAssessment(assessment, answerAll(assessment));
    const reversed = report.dimensions.find(item => item.module === 'MBTI' && item.dimension === 'SN');
    expect(reversed?.answered).toBe(4);
    expect(reversed?.score).toBe(60);
    expect(report.dimensions).toHaveLength(MODULES.reduce((sum, module) => sum + module.dimensions.length, 0));
    expect(report.profileSummary).toContain('不能跨模块直接排名');
    expect(report.disclaimer).toContain('不是官方 MBTI');
    expect(Object.keys(report.moduleHighlights)).toHaveLength(6);
  });

  it('builds a versioned agent context without raw answers or assessment identifiers', () => {
    const assessment = generateAssessment(config);
    const report = scoreAssessment(assessment, answerAll(assessment));
    const payload = toAssessmentAgentContext(report);
    expect(payload.schemaVersion).toBe('pathmap-assessment-agent-v1');
    expect(payload).not.toHaveProperty('answers');
    expect(payload).not.toHaveProperty('assessmentId');
    expect(payload.dimensions).toHaveLength(report.dimensions.length);
  });
});

describe('rule-driven career insights', () => {
  const profile: UserProfile = { major: '生物科学', stage: 'college', decisionScenario: 'direction-uncertainty', bottomLines: [], preferences: ['research'], weeklyHours: 5, budget: 'low' };

  it('creates career exploration and concrete development deliverables', () => {
    const report = scoreAssessment(generateAssessment(config), answerAll(generateAssessment(config)));
    const insights = generateAssessmentInsights(report, profile, new Date('2026-11-28T00:00:00Z'));
    expect(insights.careers).toHaveLength(3);
    expect(insights.careers.every(item => item.microExperiment && item.reasons.length && item.capabilityChecks.length)).toBe(true);
    expect(insights.developmentSteps.length).toBeGreaterThanOrEqual(2);
    expect(insights.developmentSteps.every(step => step.deliverable)).toBe(true);
    expect(insights.decisionBoundary).toContain('AI 不参与筛选');
  });

  it('keeps hard bottom lines ahead of assessment affinity', () => {
    const generated = generateAssessment(config);
    const report = scoreAssessment(generated, answerAll(generated));
    const insights = generateAssessmentInsights(report, { ...profile, bottomLines: ['boring', 'copywriting', 'long-overtime', 'frequent-travel'] });
    expect(insights.careers.every(item => item.status === 'excluded')).toBe(true);
    expect(insights.careers.every(item => item.fitLevel === 'excluded')).toBe(true);
    expect(insights.developmentSteps[0].title).toBe('复核约束');
  });

  it('retains excluded careers for review instead of hiding them', () => {
    const generated = generateAssessment(config);
    const report = scoreAssessment(generated, answerAll(generated));
    const insights = generateAssessmentInsights(report, { ...profile, bottomLines: ['copywriting'] });
    expect(insights.careers.find(item => item.careerId === 'new-media-operations')?.status).toBe('excluded');
    expect(insights.careers.map(item => item.careerId)).toContain('new-media-operations');
  });
});

describe('assessment draft storage', () => {
  it('restores answers and the current question index', () => {
    const values = new Map<string, string>();
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    } });
    const assessment = generateAssessment(config);
    const answers = { [assessment.questions[0].id]: '4' };
    saveDraft(assessment, answers, 7);
    expect(loadDraft()).toMatchObject({ currentIndex: 7, answers, assessment: { id: assessment.id } });
    clearDraft();
    expect(loadDraft()).toBeNull();
  });

  it('rejects malformed or stale drafts', () => {
    const values = new Map<string, string>([['pathmap-assessment-draft-v2', '{bad json']]);
    vi.stubGlobal('window', { localStorage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    } });
    expect(loadDraft()).toBeNull();
  });
});
